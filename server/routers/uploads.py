from fastapi import (
    APIRouter,
    Depends,
    UploadFile,
    File,
    Form,
    HTTPException
)
from sqlalchemy.orm import Session
from pathlib import Path
from io import BytesIO

from database import get_db
from models import Quiz, Question, AnswerOption, User, Subject

from pypdf import PdfReader
from docx import Document
from openpyxl import load_workbook

import re

router = APIRouter(prefix="/admin", tags=["Admin Uploads"])


def extract_file_content(file_bytes: bytes, extension: str) -> str:
    try:
        if extension == ".pdf":
            reader = PdfReader(BytesIO(file_bytes))
            return "\n".join(
                page.extract_text() or ""
                for page in reader.pages
            )

        elif extension == ".docx":
            document = Document(BytesIO(file_bytes))
            return "\n".join(
                paragraph.text
                for paragraph in document.paragraphs
            )

    except Exception:
        raise HTTPException(
            status_code=400,
            detail="Could not read the uploaded file"
        )


def parse_text_questions(content: str):
    questions = []
    blocks = re.split(r"(?im)^Question:\s*", content)

    for block in blocks[1:]:
        lines = [
            line.strip()
            for line in block.splitlines()
            if line.strip()
        ]

        if not lines:
            continue

        question_text = lines[0]
        question_type = "single_choice"
        options = []
        correct_answers = []

        for line in lines[1:]:
            if line.lower().startswith("type:"):
                question_type = line.split(":", 1)[1].strip().lower()

            elif re.match(r"^[A-D]:", line, re.IGNORECASE):
                label, option_text = line.split(":", 1)
                options.append({
                    "label": label.strip().upper(),
                    "option_text": option_text.strip()
                })

            elif line.lower().startswith("correct:"):
                correct_answers = [
                    answer.strip().upper()
                    for answer in line.split(":", 1)[1].split(",")
                ]

        if question_type not in ("single_choice", "multiple_choice"):
            raise ValueError("Invalid question type")

        if len(options) < 2:
            raise ValueError(
                f"Question '{question_text}' must have at least two options"
            )

        labels = [option["label"] for option in options]

        if (
            not correct_answers
            or not set(correct_answers).issubset(labels)
            or len(set(correct_answers)) != len(correct_answers)
        ):
            raise ValueError(
                f"Invalid correct answers for question: {question_text}"
            )

        if question_type == "single_choice" and len(correct_answers) != 1:
            raise ValueError(
                "Single-choice questions must have exactly one correct answer"
            )

        if question_type == "multiple_choice" and len(correct_answers) < 2:
            raise ValueError(
                "Multiple-choice questions must have at least two correct answers"
            )

        questions.append({
            "question_text": question_text,
            "question_type": question_type,
            "options": [
                {
                    "option_text": option["option_text"],
                    "is_correct": option["label"] in correct_answers
                }
                for option in options
            ]
        })

    if not questions:
        raise ValueError("No valid questions found in the uploaded file")

    return questions


def parse_excel_questions(file_bytes: bytes):
    workbook = load_workbook(
        BytesIO(file_bytes),
        read_only=True,
        data_only=True
    )

    try:
        sheet = workbook.active

        header_row = next(sheet.iter_rows(
            min_row=1,
            max_row=1,
            values_only=True
        ))

        headers = {
            str(value).strip().lower(): index
            for index, value in enumerate(header_row)
            if value is not None
        }

        # print("RAW HEADER ROW:", repr(header_row))
        # print("HEADER DICTIONARY:", repr(headers))
        # print("OPTION A LOOKUP:", headers.get("option a"))
        # print("OPTION B LOOKUP:", headers.get("option b"))

        required = [
            "question",
            "type",
            "option a",
            "option b",
            "correct"
        ]

        if not all(header in headers for header in required):
            raise ValueError("Excel file is missing required columns")

        questions = []

        for row in sheet.iter_rows(min_row=2, values_only=True):
            if not row or not row[headers["question"]]:
                continue

            question_text = str(
                row[headers["question"]]
            ).strip()

            question_type = str(
                row[headers["type"]]
            ).strip().lower()

            options = []

            for index, label in enumerate(["A", "B", "C", "D"], start=2):
                value = row[index]

                if value is not None and str(value).strip():
                    options.append({
                        "label": label,
                        "option_text": str(value).strip()
                    })

            # print("FINAL OPTIONS:", options)

            # print("Row inside parser:", row)
            # print("Row length:", len(row))
            # print("Parsed options:", options)

            correct_value = row[headers["correct"]]

            if correct_value is None:
                raise ValueError(
                    f"Correct answer is missing: {question_text}"
                )

            correct_answers = [
                answer.strip().upper()
                for answer in str(correct_value).split(",")
                if answer.strip()
            ]

            labels = [option["label"] for option in options]

            if question_type not in ("single_choice", "multiple_choice"):
                raise ValueError(
                    f"Invalid question type: {question_text}"
                )

            if len(options) < 2:
                raise ValueError(
                    f"Not enough options: {question_text}"
                )

            if (
                not correct_answers
                or not set(correct_answers).issubset(labels)
                or len(set(correct_answers)) != len(correct_answers)
            ):
                raise ValueError(
                    f"Invalid correct answers: {question_text}"
                )

            if question_type == "single_choice" and len(correct_answers) != 1:
                raise ValueError(
                    "Single-choice questions need exactly one correct answer"
                )

            if question_type == "multiple_choice" and len(correct_answers) < 2:
                raise ValueError(
                    "Multiple-choice questions need at least two correct answers"
                )

            questions.append({
                "question_text": question_text,
                "question_type": question_type,
                "options": [
                    {
                        "option_text": option["option_text"],
                        "is_correct": option["label"] in correct_answers
                    }
                    for option in options
                ]
            })

        if not questions:
            raise ValueError("No valid questions found in the Excel file")

        return questions

    finally:
        workbook.close()


@router.post("/upload-quiz")
async def upload_quiz(
    file: UploadFile = File(...),
    title: str = Form(...),
    subject_id: int = Form(...),
    user_id: int = Form(...),
    description: str = Form(None),
    duration_minutes: int = Form(None),
    is_public: bool = Form(True),
    db: Session = Depends(get_db)
):
    extension = Path(file.filename).suffix.lower()

    if extension not in [".pdf", ".docx", ".xlsx"]:
        raise HTTPException(
            status_code=400,
            detail="Only PDF, DOCX and XLSX files are supported"
        )

    if duration_minutes is not None and duration_minutes < 1:
        raise HTTPException(
            status_code=400,
            detail="Duration must be at least 1 minute"
        )

    user = db.query(User).filter(User.id == user_id).first()

    if not user:
        raise HTTPException(
            status_code=404,
            detail="User not found"
        )

    subject = db.query(Subject).filter(
        Subject.id == subject_id
    ).first()

    if not subject:
        raise HTTPException(
            status_code=404,
            detail="Subject not found"
        )

    file_bytes = await file.read(10 * 1024 * 1024 + 1)

    if not file_bytes:
        raise HTTPException(
            status_code=400,
            detail="Uploaded file is empty"
        )

    if len(file_bytes) > 10 * 1024 * 1024:
        raise HTTPException(
            status_code=413,
            detail="File size cannot exceed 10 MB"
        )

    try:
        if extension == ".xlsx":
            questions = parse_excel_questions(file_bytes)

        else:
            content = extract_file_content(file_bytes, extension)

            if not content or not content.strip():
                raise ValueError(
                    "No readable text found in the uploaded file"
                )

            questions = parse_text_questions(content)

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    try:
        new_quiz = Quiz(
            title=title,
            description=description,
            user_id=user_id,
            subject_id=subject_id,
            duration_minutes=duration_minutes,
            is_public=is_public
        )

        db.add(new_quiz)
        db.flush()

        for question_data in questions:
            new_question = Question(
                quiz_id=new_quiz.id,
                question_text=question_data["question_text"],
                question_type=question_data["question_type"]
            )

            db.add(new_question)
            db.flush()

            new_options = [
                AnswerOption(
                    question_id=new_question.id,
                    option_text=option["option_text"],
                    is_correct=option["is_correct"]
                )
                for option in question_data["options"]
            ]

            db.add_all(new_options)

        db.commit()
        db.refresh(new_quiz)

        return {
            "message": "Quiz uploaded successfully",
            "quiz_id": new_quiz.id,
            "title": new_quiz.title,
            "questions_imported": len(questions),
            "file_name": file.filename
        }

    except Exception:
        db.rollback()
        raise
