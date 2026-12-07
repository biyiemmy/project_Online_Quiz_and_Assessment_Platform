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
    AutoSaveAnswer,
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

        if len(options) < 2:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Quiz is not ready: every question must have at least two options"
            )

        if question.question_type == "single_choice" and len(correct_options) != 1:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Single-choice questions must have exactly one correct answer"
            )

        if question.question_type == "multiple_choice" and len(correct_options) < 2:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Multiple-choice questions must have at least two correct answers"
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
    invitation_token: str = None,
    db: Session = Depends(get_db)
):
    quiz = db.query(Quiz).filter(
        Quiz.id == quiz_id
    ).first()

    if not quiz or (
        not quiz.is_public
        and quiz.user_id != user_id
        and quiz.invitation_token != invitation_token
    ):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Quiz not found or invitation link is invalid"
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
    invitation_token: str = None,
    db: Session = Depends(get_db)
):
    quiz = db.query(Quiz).filter(
        Quiz.id == quiz_id
    ).first()

    if not quiz or (
        not quiz.is_public
        and quiz.user_id != user_id
        and quiz.invitation_token != invitation_token
    ):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Quiz not found or invitation link is invalid"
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

    # Retrieve the saved randomised question order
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
            "question_type": question.question_type,
            "options": options
        })

    return quiz_questions



# Retrieve auto-saved answers for a quiz attempt
@router.get("/attempts/{attempt_id}/answers")
def get_autosaved_answers(
    attempt_id: int,
    user_id: int,
    db: Session = Depends(get_db)
):
    attempt = db.query(QuizAttempt).filter(
        QuizAttempt.id == attempt_id,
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

    # Include every assigned question, even unanswered ones
    attempt_questions = db.query(AttemptQuestion).filter(
        AttemptQuestion.attempt_id == attempt_id
    ).order_by(
        AttemptQuestion.position
    ).all()

    saved_answers = {
        item.question_id: []
        for item in attempt_questions
    }

    # Retrieve saved selections
    student_answers = db.query(StudentAnswer).filter(
        StudentAnswer.attempt_id == attempt_id
    ).order_by(
        StudentAnswer.id
    ).all()

    for answer in student_answers:
        if answer.question_id in saved_answers:
            saved_answers[answer.question_id].append(
                answer.selected_option_id
            )

    return {
        "attempt_id": attempt_id,
        "answers": [
            {
                "question_id": question_id,
                "selected_option_ids": option_ids
            }
            for question_id, option_ids in saved_answers.items()
        ]
    }


# Auto-save a student's answer
@router.put("/attempts/{attempt_id}/answers")
def autosave_quiz_answer(
    attempt_id: int,
    answer: AutoSaveAnswer,
    user_id: int,
    db: Session = Depends(get_db)
):
    attempt = db.query(QuizAttempt).filter(
        QuizAttempt.id == attempt_id,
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

    # Ensure the question belongs to this attempt
    assigned_question = db.query(AttemptQuestion).filter(
        AttemptQuestion.attempt_id == attempt_id,
        AttemptQuestion.question_id == answer.question_id
    ).first()

    if not assigned_question:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Question does not belong to this attempt"
        )

    question = db.query(Question).filter(
        Question.id == answer.question_id,
        Question.quiz_id == attempt.quiz_id
    ).first()

    if not question:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Question not found"
        )

    # Validate selected options
    if answer.selected_option_ids:
        selected_options = db.query(AnswerOption).filter(
            AnswerOption.id.in_(answer.selected_option_ids),
            AnswerOption.question_id == answer.question_id
        ).all()

        if len(selected_options) != len(answer.selected_option_ids):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="One or more selected options are invalid"
            )

    # Remove previously saved answers for this question
    db.query(StudentAnswer).filter(
        StudentAnswer.attempt_id == attempt_id,
        StudentAnswer.question_id == answer.question_id
    ).delete(synchronize_session=False)

    # Save the current selections
    for option_id in answer.selected_option_ids:
        db.add(
            StudentAnswer(
                attempt_id=attempt_id,
                question_id=answer.question_id,
                selected_option_id=option_id
            )
        )

    db.commit()

    return {
        "message": "Answer saved successfully",
        "attempt_id": attempt_id,
        "question_id": answer.question_id,
        "selected_option_ids": answer.selected_option_ids,
        "saved": True
    }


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
    
    # Remove auto-saved answers before saving final submission
    db.query(StudentAnswer).filter(
        StudentAnswer.attempt_id == attempt_id
    ).delete(synchronize_session=False)

    score = 0

    for answer in submission.answers:
        if answer.question_id not in question_ids:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Question does not belong to this attempt"
            )

        question = db.query(Question).filter(
            Question.id == answer.question_id,
            Question.quiz_id == attempt.quiz_id
        ).first()

        if not question:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Question not found"
            )

        selected_option_ids = answer.selected_option_ids

        # Validate the number of selected answers
        if (
            question.question_type == "single_choice"
            and selected_option_ids
            and len(selected_option_ids) != 1
        ):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Single-choice questions require exactly one answer"
            )

        if (
            question.question_type == "multiple_choice"
            and selected_option_ids
            and len(selected_option_ids) < 2
        ):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Multiple-choice questions require at least two answers"
            )

        # Retrieve selected options belonging to this question
        selected_options = db.query(AnswerOption).filter(
            AnswerOption.id.in_(selected_option_ids),
            AnswerOption.question_id == answer.question_id
        ).all()

        if len(selected_options) != len(selected_option_ids):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="One or more selected options are invalid"
            )

        # Retrieve all correct options
        correct_option_ids = {
            option.id
            for option in db.query(AnswerOption).filter(
                AnswerOption.question_id == answer.question_id,
                AnswerOption.is_correct == True
            ).all()
        }

        selected_ids = set(selected_option_ids)

        # Award one point only when all correct options are selected
        if selected_ids == correct_option_ids:
            score += 1

        # Save every selected option
        for option_id in selected_option_ids:
            student_answer = StudentAnswer(
                attempt_id=attempt_id,
                question_id=answer.question_id,
                selected_option_id=option_id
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

    # Retrieve questions assigned to this attempt
    attempt_questions = db.query(AttemptQuestion).filter(
        AttemptQuestion.attempt_id == attempt_id
    ).order_by(
        AttemptQuestion.position
    ).all()

    answer_reviews = []

    for attempt_question in attempt_questions:
        question = db.query(Question).filter(
            Question.id == attempt_question.question_id
        ).first()

        if not question:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Could not retrieve question information"
            )

        # Retrieve all selected answers for this question
        student_answers = db.query(StudentAnswer).filter(
            StudentAnswer.attempt_id == attempt_id,
            StudentAnswer.question_id == question.id
        ).all()

        selected_option_ids = [
            answer.selected_option_id
            for answer in student_answers
        ]

        selected_options = db.query(AnswerOption).filter(
            AnswerOption.id.in_(selected_option_ids),
            AnswerOption.question_id == question.id
        ).all() if selected_option_ids else []

        # Retrieve all correct options
        correct_options = db.query(AnswerOption).filter(
            AnswerOption.question_id == question.id,
            AnswerOption.is_correct == True
        ).all()

        correct_option_ids = [
            option.id for option in correct_options
        ]

        # Compare the complete selected and correct answer sets
        is_correct = (
            set(selected_option_ids) == set(correct_option_ids)
        )

        answer_reviews.append({
            "question_id": question.id,
            "question_text": question.question_text,
            "selected_option_ids": selected_option_ids,
            "selected_option_texts": [
                option.option_text for option in selected_options
            ],
            "correct_option_ids": correct_option_ids,
            "correct_option_texts": [
                option.option_text for option in correct_options
            ],
            "is_correct": is_correct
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
