
import secrets
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from database import get_db
from models import Quiz, User, Subject, QuizAttempt
from schemas import QuizCreate, QuizUpdate, QuizResponse


router = APIRouter(
    prefix="/quizzes",
    tags=["Quizzes"]
)


# Create a quiz
@router.post(
    "/",
    response_model=QuizResponse,
    status_code=status.HTTP_201_CREATED
)
def create_quiz(
    quiz: QuizCreate,
    user_id: int,
    db: Session = Depends(get_db)
):
    user = db.query(User).filter(User.id == user_id).first()

    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )

    subject = db.query(Subject).filter(
        Subject.id == quiz.subject_id
    ).first()

    if not subject:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Subject not found"
        )

    new_quiz = Quiz(
        title=quiz.title,
        description=quiz.description,
        user_id=user_id,
        subject_id=quiz.subject_id,
        is_public=quiz.is_public,
        duration_minutes=quiz.duration_minutes
    )

    db.add(new_quiz)
    db.commit()
    db.refresh(new_quiz)

    return new_quiz


# Get all quizzes
@router.get("/", response_model=List[QuizResponse])
def get_quizzes(
    user_id: int,
    db: Session = Depends(get_db)
):
    return db.query(Quiz).filter(
        (Quiz.is_public == True) | (Quiz.user_id == user_id)
    ).all()


# Generate or regenerate a quiz invitation link
@router.post("/{quiz_id}/invitation-link")
def generate_invitation_link(
    quiz_id: int,
    user_id: int,
    db: Session = Depends(get_db)
):
    quiz = db.query(Quiz).filter(
        Quiz.id == quiz_id,
        Quiz.user_id == user_id
    ).first()

    if not quiz:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Quiz not found or you are not the quiz owner"
        )

    quiz.invitation_token = secrets.token_urlsafe(32)

    db.commit()
    db.refresh(quiz)

    return {
        "message": "Invitation link generated successfully",
        "quiz_id": quiz.id,
        "invitation_token": quiz.invitation_token,
        "start_attempt_endpoint": (
            f"/quizzes/{quiz.id}/attempts"
            f"?user_id=STUDENT_USER_ID"
            f"&invitation_token={quiz.invitation_token}"
        ),
        "take_quiz_endpoint": (
            f"/quizzes/{quiz.id}/take"
            f"?user_id=STUDENT_USER_ID"
            f"&attempt_id=ATTEMPT_ID"
            f"&invitation_token={quiz.invitation_token}"
        )
    }


# Get one quiz
@router.get("/{quiz_id}", response_model=QuizResponse)
def get_quiz(
    quiz_id: int,
    user_id: int,
    db: Session = Depends(get_db)
):
    quiz = db.query(Quiz).filter(
        Quiz.id == quiz_id,
        (Quiz.is_public == True) | (Quiz.user_id == user_id)
    ).first()

    if not quiz:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Quiz not found"
        )

    return quiz


# Update a quiz
@router.put("/{quiz_id}", response_model=QuizResponse)
def update_quiz(
    quiz_id: int,
    updated_quiz: QuizUpdate,
    user_id: int,
    db: Session = Depends(get_db)
):
    quiz = db.query(Quiz).filter(
        Quiz.id == quiz_id,
        Quiz.user_id == user_id
    ).first()

    if not quiz:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Quiz not found"
        )

    update_data = updated_quiz.model_dump(exclude_unset=True)

    if "subject_id" in update_data:
        if update_data["subject_id"] is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Subject ID cannot be null"
            )

        subject = db.query(Subject).filter(
            Subject.id == update_data["subject_id"]
        ).first()

        if not subject:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Subject not found"
            )

    for key, value in update_data.items():
        setattr(quiz, key, value)

    db.commit()
    db.refresh(quiz)

    return quiz


# Delete a quiz
@router.delete("/{quiz_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_quiz(
        quiz_id: int,
        user_id: int,
        db: Session = Depends(get_db)
    ):
    quiz = db.query(Quiz).filter(
        Quiz.id == quiz_id,
        Quiz.user_id == user_id
    ).first()

    if not quiz:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Quiz not found"
        )

    existing_attempt = db.query(QuizAttempt).filter(
        QuizAttempt.quiz_id == quiz_id
    ).first()

    if existing_attempt:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete a quiz that has existing attempts"
        )

    db.delete(quiz)
    db.commit()
