from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from database import get_db
from models import Subject, Quiz
from schemas import SubjectCreate, SubjectUpdate, SubjectResponse


router = APIRouter(
    prefix="/subjects",
    tags=["Subjects"]
)


# Create a subject
@router.post(
    "/",
    response_model=SubjectResponse,
    status_code=status.HTTP_201_CREATED
)
def create_subject(
    subject_data: SubjectCreate,
    db: Session = Depends(get_db)
):
    existing_subject = db.query(Subject).filter(
        Subject.name == subject_data.name
    ).first()

    if existing_subject:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Subject already exists"
        )

    new_subject = Subject(**subject_data.model_dump())

    db.add(new_subject)
    db.commit()
    db.refresh(new_subject)

    return new_subject


# Get all subjects
@router.get(
    "/",
    response_model=List[SubjectResponse]
)
def get_subjects(db: Session = Depends(get_db)):
    return db.query(Subject).order_by(Subject.name).all()


# Get a subject by ID
@router.get(
    "/{subject_id}",
    response_model=SubjectResponse
)
def get_subject(
    subject_id: int,
    db: Session = Depends(get_db)
):
    subject = db.query(Subject).filter(
        Subject.id == subject_id
    ).first()

    if not subject:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Subject not found"
        )

    return subject


# Update a subject
@router.put(
    "/{subject_id}",
    response_model=SubjectResponse
)
def update_subject(
    subject_id: int,
    updated_subject: SubjectUpdate,
    db: Session = Depends(get_db)
):
    subject = db.query(Subject).filter(
        Subject.id == subject_id
    ).first()

    if not subject:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Subject not found"
        )

    update_data = updated_subject.model_dump(exclude_unset=True)

    if "name" in update_data:
        existing_subject = db.query(Subject).filter(
            Subject.name == update_data["name"],
            Subject.id != subject_id
        ).first()

        if existing_subject:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Subject name already exists"
            )

    for key, value in update_data.items():
        setattr(subject, key, value)

    db.commit()
    db.refresh(subject)

    return subject


# Delete a subject
@router.delete(
    "/{subject_id}",
    status_code=status.HTTP_204_NO_CONTENT
)
def delete_subject(
    subject_id: int,
    db: Session = Depends(get_db)
):
    subject = db.query(Subject).filter(
        Subject.id == subject_id
    ).first()

    if not subject:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Subject not found"
        )

    existing_quiz = db.query(Quiz).filter(
        Quiz.subject_id == subject_id
    ).first()

    if existing_quiz:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete a subject that has quizzes"
        )

    db.delete(subject)
    db.commit()
