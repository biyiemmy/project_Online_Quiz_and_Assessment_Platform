from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func

from database import get_db
from models import User, Quiz, QuizAttempt
from schemas import LeaderboardResponse


router = APIRouter(
    prefix="/leaderboard",
    tags=["Leaderboard"]
)


# Global leaderboard
@router.get("/", response_model=list[LeaderboardResponse])
def get_leaderboard(db: Session = Depends(get_db)):
    results = db.query(
        User.id.label("user_id"),
        User.name.label("student_name"),
        func.count(QuizAttempt.id).label("quizzes_completed"),
        func.avg(QuizAttempt.score).label("average_score"),
        func.max(QuizAttempt.score).label("highest_score")
    ).join(
        QuizAttempt,
        QuizAttempt.user_id == User.id
    ).filter(
        QuizAttempt.is_completed.is_(True),
        QuizAttempt.score.isnot(None)
    ).group_by(
        User.id,
        User.name
    ).order_by(
        func.avg(QuizAttempt.score).desc(),
        func.max(QuizAttempt.score).desc(),
        func.count(QuizAttempt.id).desc()
    ).all()

    leaderboard = []

    for rank, result in enumerate(results, start=1):
        leaderboard.append({
            "rank": rank,
            "user_id": result.user_id,
            "student_name": result.student_name,
            "quizzes_completed": result.quizzes_completed,
            "average_score": round(float(result.average_score), 2),
            "highest_score": float(result.highest_score)
        })

    return leaderboard


# Quiz-specific leaderboard
@router.get("/{quiz_id}", response_model=list[LeaderboardResponse])
def get_quiz_leaderboard(
    quiz_id: int,
    db: Session = Depends(get_db)
):
    # Check whether the quiz exists
    quiz = db.query(Quiz).filter(
        Quiz.id == quiz_id
    ).first()

    if not quiz:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Quiz not found"
        )

    results = db.query(
        User.id.label("user_id"),
        User.name.label("student_name"),
        func.count(QuizAttempt.id).label("quizzes_completed"),
        func.avg(QuizAttempt.score).label("average_score"),
        func.max(QuizAttempt.score).label("highest_score")
    ).join(
        QuizAttempt,
        QuizAttempt.user_id == User.id
    ).filter(
        QuizAttempt.quiz_id == quiz_id,
        QuizAttempt.is_completed.is_(True),
        QuizAttempt.score.isnot(None)
    ).group_by(
        User.id,
        User.name
    ).order_by(
        func.avg(QuizAttempt.score).desc(),
        func.max(QuizAttempt.score).desc(),
        func.count(QuizAttempt.id).desc()
    ).all()

    return [
        {
            "rank": rank,
            "user_id": result.user_id,
            "student_name": result.student_name,
            "quizzes_completed": result.quizzes_completed,
            "average_score": round(float(result.average_score), 2),
            "highest_score": float(result.highest_score)
        }
        for rank, result in enumerate(results, start=1)
    ]
