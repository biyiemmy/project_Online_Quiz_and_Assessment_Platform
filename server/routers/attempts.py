import random
from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from database import get_db
from models import (
    Quiz,
    QuizAttempt,
    User,
    Question,
    AnswerOption,
    StudentAnswer,
    AttemptQuestion
)
from schemas import (
    QuizResultResponse,
    QuizQuestionResponse,
    QuizAttemptCreate,
    UserAttemptResponse,
    QuizAttemptDetailResponse
)


router = APIRouter(
    prefix="/quizzes",
    tags=["Quiz Attempts"]
)


# Validate quiz questions before allowing an attempt
def validate_quiz_readiness(quiz_id: int, db: Session):
    questions = db.query(Question).filter(
        Question.quiz_id == quiz_id
    ).all()

    if not questions:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This quiz has no questions"
        )

    for question in questions:
        options = db.query(AnswerOption).filter(
            AnswerOption.question_id == question.id
        ).all()

        correct_options = [
            option for option in options if option.is_correct
        ]

        if len(options) < 2 or len(correct_options) != 1:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Quiz is not ready: every question must have at least two options and exactly one correct answer"
            )

    return questions


# Start a quiz attempt
@router.post(
    "/{quiz_id}/attempts",
    response_model=QuizResultResponse,
    status_code=status.HTTP_201_CREATED
)
def start_quiz_attempt(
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

    user = db.query(User).filter(
        User.id == user_id
    ).first()

    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )

    questions = validate_quiz_readiness(quiz_id, db)

    # Randomise the question order for this attempt
    random.shuffle(questions)

    total_questions = len(questions)

    # Use UTC consistently for timer calculations
    started_at = datetime.utcnow()

    expires_at = None

    if quiz.duration_minutes is not None:
        expires_at = started_at + timedelta(
            minutes=quiz.duration_minutes
        )

    new_attempt = QuizAttempt(
        user_id=user_id,
        quiz_id=quiz_id,
        total_questions=total_questions,
        started_at=started_at,
        expires_at=expires_at,
        is_completed=False
    )

    db.add(new_attempt)
    db.flush()

    # Save the randomised question order
    for position, question in enumerate(questions, start=1):
        attempt_question = AttemptQuestion(
            attempt_id=new_attempt.id,
            question_id=question.id,
            position=position
        )

        db.add(attempt_question)

    db.commit()
    db.refresh(new_attempt)

    return new_attempt


# Get questions and options for a specific quiz attempt
@router.get(
    "/{quiz_id}/take",
    response_model=list[QuizQuestionResponse]
)
def get_quiz_for_taking(
    quiz_id: int,
    user_id: int,
    attempt_id: int,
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

    attempt = db.query(QuizAttempt).filter(
        QuizAttempt.id == attempt_id,
        QuizAttempt.quiz_id == quiz_id,
        QuizAttempt.user_id == user_id
    ).first()

    if not attempt:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Quiz attempt not found"
        )

    if attempt.is_completed:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This quiz attempt has already been completed"
        )

    # Retrieve the saved question order
    attempt_questions = db.query(AttemptQuestion).filter(
        AttemptQuestion.attempt_id == attempt_id
    ).order_by(
        AttemptQuestion.position
    ).all()

    if not attempt_questions:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No questions are assigned to this attempt. Please start a new attempt."
        )

    quiz_questions = []

    for attempt_question in attempt_questions:
        question = db.query(Question).filter(
            Question.id == attempt_question.question_id,
            Question.quiz_id == quiz_id
        ).first()

        if not question:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="An assigned quiz question could not be found"
            )

        options = db.query(AnswerOption).filter(
            AnswerOption.question_id == question.id
        ).all()

        quiz_questions.append({
            "id": question.id,
            "question_text": question.question_text,
            "options": options
        })

    return quiz_questions


# Submit quiz answers and calculate score
@router.post(
    "/attempts/{attempt_id}/submit",
    response_model=QuizResultResponse
)
def submit_quiz_answers(
    attempt_id: int,
    submission: QuizAttemptCreate,
    db: Session = Depends(get_db)
):
    attempt = db.query(QuizAttempt).filter(
        QuizAttempt.id == attempt_id
    ).first()

    if not attempt:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Quiz attempt not found"
        )

    if attempt.is_completed:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This quiz attempt has already been completed"
        )

    # Enforce the backend countdown timer
    now = datetime.utcnow()

    if attempt.expires_at is not None and now >= attempt.expires_at:
        attempt.is_completed = True
        attempt.score = 0
        attempt.submitted_at = now

        db.commit()

        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The quiz time has expired. Your attempt has been completed."
        )

    # Use only questions assigned to this attempt
    attempt_questions = db.query(AttemptQuestion).filter(
        AttemptQuestion.attempt_id == attempt_id
    ).all()

    question_ids = {
        item.question_id for item in attempt_questions
    }

    if not question_ids:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No questions are assigned to this attempt"
        )

    submitted_question_ids = {
        answer.question_id for answer in submission.answers
    }

    if (
        len(submission.answers) != len(question_ids)
        or submitted_question_ids != question_ids
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You must submit exactly one answer for every assigned question"
        )

    score = 0

    for answer in submission.answers:
        if answer.question_id not in question_ids:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Question does not belong to this attempt"
            )

        option = db.query(AnswerOption).filter(
            AnswerOption.id == answer.selected_option_id,
            AnswerOption.question_id == answer.question_id
        ).first()

        if not option:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid answer option"
            )

        if option.is_correct:
            score += 1

        student_answer = StudentAnswer(
            attempt_id=attempt_id,
            question_id=answer.question_id,
            selected_option_id=answer.selected_option_id
        )

        db.add(student_answer)

    attempt.score = (
        score / attempt.total_questions
    ) * 100

    attempt.submitted_at = now
    attempt.is_completed = True

    db.commit()
    db.refresh(attempt)

    return attempt


# Get a user's previous quiz attempts
@router.get(
    "/users/{user_id}/attempts",
    response_model=list[UserAttemptResponse]
)
def get_user_attempts(
    user_id: int,
    db: Session = Depends(get_db)
):
    user = db.query(User).filter(
        User.id == user_id
    ).first()

    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )

    attempts = db.query(QuizAttempt).filter(
        QuizAttempt.user_id == user_id
    ).order_by(
        QuizAttempt.submitted_at.desc()
    ).all()

    return [
        {
            "id": attempt.id,
            "quiz_id": attempt.quiz_id,
            "quiz_title": attempt.quiz.title,
            "score": attempt.score,
            "total_questions": attempt.total_questions,
            "started_at": attempt.started_at,
            "expires_at": attempt.expires_at,
            "submitted_at": attempt.submitted_at,
            "is_completed": attempt.is_completed
        }
        for attempt in attempts
    ]


# Get detailed results for a quiz attempt
@router.get(
    "/attempts/{attempt_id}",
    response_model=QuizAttemptDetailResponse
)
def get_attempt_result(
    attempt_id: int,
    db: Session = Depends(get_db)
):
    attempt = db.query(QuizAttempt).filter(
        QuizAttempt.id == attempt_id
    ).first()

    if not attempt:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Quiz attempt not found"
        )

    if not attempt.is_completed:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This quiz attempt has not been completed"
        )

    answers = db.query(StudentAnswer).filter(
        StudentAnswer.attempt_id == attempt_id
    ).all()

    answer_reviews = []

    for answer in answers:
        question = db.query(Question).filter(
            Question.id == answer.question_id
        ).first()

        selected_option = db.query(AnswerOption).filter(
            AnswerOption.id == answer.selected_option_id
        ).first()

        correct_option = db.query(AnswerOption).filter(
            AnswerOption.question_id == answer.question_id,
            AnswerOption.is_correct == True
        ).first()

        if not question or not selected_option or not correct_option:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Could not retrieve complete answer information"
            )

        answer_reviews.append({
            "question_id": question.id,
            "question_text": question.question_text,
            "selected_option_id": selected_option.id,
            "selected_option_text": selected_option.option_text,
            "correct_option_id": correct_option.id,
            "correct_option_text": correct_option.option_text,
            "is_correct": selected_option.is_correct
        })

    return {
        "id": attempt.id,
        "quiz_id": attempt.quiz_id,
        "quiz_title": attempt.quiz.title,
        "user_id": attempt.user_id,
        "score": attempt.score,
        "total_questions": attempt.total_questions,
        "started_at": attempt.started_at,
        "expires_at": attempt.expires_at,
        "submitted_at": attempt.submitted_at,
        "is_completed": attempt.is_completed,
        "answers": answer_reviews
    }
