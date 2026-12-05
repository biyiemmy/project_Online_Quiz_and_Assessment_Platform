from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from database import get_db
from models import Quiz, Question, AnswerOption
from schemas import (
    QuestionCreate,
    QuestionUpdate,
    QuestionResponse,
    AnswerOptionCreate,
    AnswerOptionResponse,
    AnswerOptionUpdate
)


router = APIRouter(
    prefix="/quizzes",
    tags=["Questions"]
)


# Create a question
@router.post(
    "/{quiz_id}/questions",
    response_model=QuestionResponse,
    status_code=status.HTTP_201_CREATED
)
def create_question(
    quiz_id: int,
    question: QuestionCreate,
    db: Session = Depends(get_db)
):
    quiz = db.query(Quiz).filter(Quiz.id == quiz_id).first()

    if not quiz:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Quiz not found"
        )

    new_question = Question(
        quiz_id=quiz_id,
        question_text=question.question_text
    )

    db.add(new_question)
    db.commit()
    db.refresh(new_question)

    return new_question


# Get all questions in a quiz
@router.get(
    "/{quiz_id}/questions",
    response_model=List[QuestionResponse]
)
def get_questions(quiz_id: int, db: Session = Depends(get_db)):
    quiz = db.query(Quiz).filter(Quiz.id == quiz_id).first()

    if not quiz:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Quiz not found"
        )

    return db.query(Question).filter(
        Question.quiz_id == quiz_id
    ).all()


# Update a question
@router.put(
    "/questions/{question_id}",
    response_model=QuestionResponse
)
def update_question(
    question_id: int,
    updated_question: QuestionUpdate,
    db: Session = Depends(get_db)
):
    question = db.query(Question).filter(
        Question.id == question_id
    ).first()

    if not question:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Question not found"
        )

    update_data = updated_question.model_dump(exclude_unset=True)

    for key, value in update_data.items():
        setattr(question, key, value)

    db.commit()
    db.refresh(question)

    return question


# Delete a question
@router.delete(
    "/questions/{question_id}",
    status_code=status.HTTP_204_NO_CONTENT
)
def delete_question(
    question_id: int,
    db: Session = Depends(get_db)
):
    question = db.query(Question).filter(
        Question.id == question_id
    ).first()

    if not question:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Question not found"
        )

    db.delete(question)
    db.commit()


# Create an answer option
@router.post(
    "/questions/{question_id}/options",
    response_model=AnswerOptionResponse,
    status_code=status.HTTP_201_CREATED
)
def create_answer_option(
    question_id: int,
    option: AnswerOptionCreate,
    db: Session = Depends(get_db)
):
    question = db.query(Question).filter(
        Question.id == question_id
    ).first()

    if not question:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Question not found"
        )

    new_option = AnswerOption(
        question_id=question_id,
        option_text=option.option_text,
        is_correct=option.is_correct
    )

    db.add(new_option)
    db.commit()
    db.refresh(new_option)

    return new_option


# Get all answer options for a question
@router.get(
    "/questions/{question_id}/options",
    response_model=List[AnswerOptionResponse]
)
def get_answer_options(
    question_id: int,
    db: Session = Depends(get_db)
):
    question = db.query(Question).filter(
        Question.id == question_id
    ).first()

    if not question:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Question not found"
        )

    return db.query(AnswerOption).filter(
        AnswerOption.question_id == question_id
    ).all()


# Update an answer option
@router.put(
    "/options/{option_id}",
    response_model=AnswerOptionResponse
)
def update_answer_option(
    option_id: int,
    updated_option: AnswerOptionUpdate,
    db: Session = Depends(get_db)
):
    option = db.query(AnswerOption).filter(
        AnswerOption.id == option_id
    ).first()

    if not option:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Answer option not found"
        )

    update_data = updated_option.model_dump(exclude_unset=True)

    for key, value in update_data.items():
        setattr(option, key, value)

    db.commit()
    db.refresh(option)

    return option


# Delete an answer option
@router.delete(
    "/options/{option_id}",
    status_code=status.HTTP_204_NO_CONTENT
)
def delete_answer_option(
    option_id: int,
    db: Session = Depends(get_db)
):
    option = db.query(AnswerOption).filter(
        AnswerOption.id == option_id
    ).first()

    if not option:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Answer option not found"
        )

    db.delete(option)
    db.commit()