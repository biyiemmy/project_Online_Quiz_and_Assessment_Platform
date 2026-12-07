from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func

from database import get_db
from models import (
    Quiz,
    QuizAttempt,
    User,
    Question,
    StudentAnswer,
    AttemptQuestion,
    AnswerOption
)


router = APIRouter(
    prefix="/analytics",
    tags=["Performance Analytics"]
)



@router.get("/overview")
def get_overall_analytics(db: Session = Depends(get_db)):
    total_quizzes = db.query(func.count(Quiz.id)).scalar()

    total_attempts = db.query(func.count(QuizAttempt.id)).scalar()

    completed_attempts = db.query(func.count(QuizAttempt.id)).filter(
        QuizAttempt.is_completed == True
    ).scalar()

    average_score = db.query(func.avg(QuizAttempt.score)).filter(
        QuizAttempt.is_completed == True
    ).scalar()

    completion_rate = (
        (completed_attempts / total_attempts) * 100
        if total_attempts else 0
    )

    return {
        "total_quizzes": total_quizzes,
        "total_attempts": total_attempts,
        "completed_attempts": completed_attempts,
        "incomplete_attempts": total_attempts - completed_attempts,
        "average_score": round(average_score or 0, 2),
        "completion_rate": round(completion_rate, 2)
    }



@router.get("/quizzes/{quiz_id}")
def get_quiz_analytics(
    quiz_id: int,
    db: Session = Depends(get_db)
):
    quiz = db.query(Quiz).filter(Quiz.id == quiz_id).first()

    if not quiz:
        from fastapi import HTTPException, status
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Quiz not found"
        )

    attempts = db.query(QuizAttempt).filter(
        QuizAttempt.quiz_id == quiz_id
    ).all()

    completed = [
        attempt for attempt in attempts
        if attempt.is_completed
    ]

    scores = [
        attempt.score for attempt in completed
        if attempt.score is not None
    ]

    return {
        "quiz_id": quiz.id,
        "quiz_title": quiz.title,
        "total_questions": len(quiz.questions),
        "total_attempts": len(attempts),
        "completed_attempts": len(completed),
        "incomplete_attempts": len(attempts) - len(completed),
        "average_score": round(
            sum(scores) / len(scores), 2
        ) if scores else 0,
        "highest_score": max(scores) if scores else 0,
        "lowest_score": min(scores) if scores else 0,
        "completion_rate": round(
            len(completed) / len(attempts) * 100, 2
        ) if attempts else 0
    }



@router.get("/students/{user_id}")
def get_student_analytics(
    user_id: int,
    db: Session = Depends(get_db)
):
    from fastapi import HTTPException, status

    student = db.query(User).filter(User.id == user_id).first()

    if not student:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student not found"
        )

    attempts = db.query(QuizAttempt).filter(
        QuizAttempt.user_id == user_id
    ).order_by(
        QuizAttempt.started_at.desc()
    ).all()

    completed = [
        attempt for attempt in attempts
        if attempt.is_completed
    ]

    scores = [
        attempt.score for attempt in completed
        if attempt.score is not None
    ]

    return {
        "user_id": student.id,
        "student_name": student.name,
        "total_attempts": len(attempts),
        "completed_attempts": len(completed),
        "incomplete_attempts": len(attempts) - len(completed),
        "average_score": round(
            sum(scores) / len(scores), 2
        ) if scores else 0,
        "best_score": max(scores) if scores else 0,
        "performance_history": [
            {
                "attempt_id": attempt.id,
                "quiz_id": attempt.quiz_id,
                "quiz_title": attempt.quiz.title,
                "score": attempt.score,
                "submitted_at": attempt.submitted_at
            }
            for attempt in completed
        ]
    }



from fastapi import HTTPException, status


@router.get("/questions/{question_id}")
def get_question_analytics(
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

    correct_option_ids = {
        option.id for option in question.options
        if option.is_correct
    }

    assigned_attempts = db.query(QuizAttempt).join(
        AttemptQuestion,
        AttemptQuestion.attempt_id == QuizAttempt.id
    ).filter(
        AttemptQuestion.question_id == question_id,
        QuizAttempt.is_completed == True
    ).all()

    correct_count = 0

    for attempt in assigned_attempts:
        selected_option_ids = {
            answer.selected_option_id
            for answer in attempt.answers
            if answer.question_id == question_id
        }

        if selected_option_ids == correct_option_ids:
            correct_count += 1

    total_attempts = len(assigned_attempts)
    incorrect_count = total_attempts - correct_count

    accuracy_rate = (
        correct_count / total_attempts * 100
        if total_attempts else 0
    )

    return {
        "question_id": question.id,
        "question_text": question.question_text,
        "question_type": question.question_type,
        "total_attempts": total_attempts,
        "correct_answers": correct_count,
        "incorrect_answers": incorrect_count,
        "accuracy_rate": round(accuracy_rate, 2),
        "difficulty_rate": round(100 - accuracy_rate, 2)
        if total_attempts else 0
    }
