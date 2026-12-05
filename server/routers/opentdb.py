import html
from urllib.parse import unquote
import random
from typing import Literal, Optional

import httpx
from fastapi import APIRouter, HTTPException, Query, Depends
from sqlalchemy.orm import Session
from pydantic import BaseModel, Field

from database import get_db
from models import Quiz, Question, AnswerOption

router = APIRouter(
    prefix="/opentdb",
    tags=["Open Trivia Database"]
)

BASE_URL = "https://opentdb.com"


# Fetch available question categories
@router.get("/categories")
async def get_opentdb_categories():
    async with httpx.AsyncClient(timeout=10) as client:
        try:
            response = await client.get(
                f"{BASE_URL}/api_category.php"
            )
            response.raise_for_status()
            return response.json()

        except httpx.HTTPError:
            raise HTTPException(
                status_code=502,
                detail="Unable to retrieve OpenTDB categories"
            )


# Fetch questions for preview
@router.get("/questions")
async def fetch_opentdb_questions(
    amount: int = Query(default=10, ge=1, le=50),
    category: Optional[int] = Query(default=None, gt=0),
    difficulty: Optional[
        Literal["easy", "medium", "hard"]
    ] = None,
    question_type: Literal["multiple", "boolean"] = "multiple"
):
    params = {
        "amount": amount,
        "encode": "url3986",
        "type": question_type
    }

    if category is not None:
        params["category"] = category

    if difficulty is not None:
        params["difficulty"] = difficulty

    async with httpx.AsyncClient(timeout=10) as client:
        try:
            response = await client.get(
                f"{BASE_URL}/api.php",
                params=params
            )

            if response.status_code == 429:
                raise HTTPException(
                    status_code=429,
                    detail="OpenTDB rate limit reached. Please wait 5 seconds."
                )

            response.raise_for_status()
            data = response.json()

        except httpx.HTTPError:
            raise HTTPException(
                status_code=502,
                detail="Unable to connect to OpenTDB"
            )

    response_code = data.get("response_code")

    if response_code == 1:
        raise HTTPException(
            status_code=404,
            detail="Not enough questions available for these filters"
        )

    if response_code == 2:
        raise HTTPException(
            status_code=400,
            detail="Invalid OpenTDB request parameters"
        )

    if response_code == 5:
        raise HTTPException(
            status_code=429,
            detail="OpenTDB rate limit reached. Please wait 5 seconds."
        )

    if response_code != 0:
        raise HTTPException(
            status_code=502,
            detail=f"OpenTDB returned response code {response_code}"
        )

    questions = []

    for item in data["results"]:
        questions.append({
            "category": html.unescape(unquote(item["category"])),
            "difficulty": item["difficulty"],
            "type": item["type"],
            "question": html.unescape(unquote(item["question"])),
            "correct_answer": html.unescape(unquote(item["correct_answer"])),
            "incorrect_answers": [
                html.unescape(unquote(answer))
                for answer in item["incorrect_answers"]
            ]
        })

    return {
        "total_questions": len(questions),
        "questions": questions
    }


class OpenTDBQuestionImport(BaseModel):
    question: str = Field(min_length=1)
    correct_answer: str = Field(min_length=1)
    incorrect_answers: list[str] = Field(min_length=1)


class OpenTDBImportRequest(BaseModel):
    user_id: int = Field(gt=0)
    questions: list[OpenTDBQuestionImport] = Field(min_length=1)


@router.post("/import/{quiz_id}")
def import_opentdb_questions(
    quiz_id: int,
    import_data: OpenTDBImportRequest,
    db: Session = Depends(get_db)
):
    quiz = db.query(Quiz).filter(
        Quiz.id == quiz_id,
        Quiz.user_id == import_data.user_id
    ).first()

    if not quiz:
        raise HTTPException(
            status_code=404,
            detail="Quiz not found or you do not own this quiz"
        )

    imported_count = 0

    try:
        for item in import_data.questions:
            if len(item.incorrect_answers) != 3:
                raise HTTPException(
                    status_code=400,
                    detail="Each multiple-choice question must have exactly 3 incorrect answers"
                )

            if item.correct_answer in item.incorrect_answers:
                raise HTTPException(
                    status_code=400,
                    detail="Correct answer must not appear among incorrect answers"
                )

            new_question = Question(
                quiz_id=quiz_id,
                question_text=item.question
            )

            db.add(new_question)
            db.flush()

            options = [
                AnswerOption(
                    question_id=new_question.id,
                    option_text=item.correct_answer,
                    is_correct=True
                )
            ]

            options.extend([
                AnswerOption(
                    question_id=new_question.id,
                    option_text=answer,
                    is_correct=False
                )
                for answer in item.incorrect_answers
            ])

            random.shuffle(options)
            db.add_all(options)

            imported_count += 1

        db.commit()

    except Exception:
        db.rollback()
        raise

    return {
        "message": "Questions imported successfully",
        "quiz_id": quiz_id,
        "imported_questions": imported_count
    }