from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator
from typing import Optional, List
from datetime import datetime


# User schemas
class UserCreate(BaseModel):
    name: str = Field(min_length=2, max_length=150)
    email: EmailStr
    password: str = Field(min_length=8)

    @field_validator("password")
    @classmethod
    def validate_password_length(cls, password: str) -> str:
        if len(password.encode("utf-8")) > 72:
            raise ValueError("Password cannot exceed 72 bytes")
        return password


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class ChangePassword(BaseModel):
    email: EmailStr
    current_password: str
    new_password: str = Field(min_length=8)

    @field_validator("new_password")
    @classmethod
    def validate_new_password_length(cls, password: str) -> str:
        if len(password.encode("utf-8")) > 72:
            raise ValueError("Password cannot exceed 72 bytes")
        return password


class UserResponse(BaseModel):
    id: int
    name: str
    email: EmailStr

    model_config = ConfigDict(from_attributes=True)


# Subject schemas
class SubjectCreate(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    description: Optional[str] = None


class SubjectUpdate(BaseModel):
    name: Optional[str] = Field(
        default=None,
        min_length=2,
        max_length=100
    )
    description: Optional[str] = None


class SubjectResponse(BaseModel):
    id: int
    name: str
    description: Optional[str]

    model_config = ConfigDict(from_attributes=True)


# Quiz schemas
class QuizCreate(BaseModel):
    title: str = Field(min_length=3, max_length=200)
    description: Optional[str] = None
    subject_id: int = Field(gt=0)
    is_public: bool = True
    duration_minutes: Optional[int] = Field(default=None, gt=0)


class QuizUpdate(BaseModel):
    title: Optional[str] = Field(
        default=None,
        min_length=3,
        max_length=200
    )
    description: Optional[str] = None
    subject_id: Optional[int] = Field(default=None, gt=0)
    is_public: Optional[bool] = None
    duration_minutes: Optional[int] = Field(default=None, gt=0)


class QuizResponse(BaseModel):
    id: int
    user_id: int
    subject_id: int
    subject: SubjectResponse
    title: str
    description: Optional[str]
    is_public: bool
    created_at: datetime
    duration_minutes: Optional[int] = None

    model_config = ConfigDict(from_attributes=True)


# Question schemas
class QuestionCreate(BaseModel):
    question_text: str = Field(min_length=1, max_length=2000)


class QuestionUpdate(BaseModel):
    question_text: Optional[str] = Field(
        default=None,
        min_length=1,
        max_length=2000
    )


class QuestionResponse(BaseModel):
    id: int
    quiz_id: int
    question_text: str

    model_config = ConfigDict(from_attributes=True)


# Answer option schemas
class AnswerOptionCreate(BaseModel):
    option_text: str = Field(min_length=1, max_length=1000)
    is_correct: bool = False


class AnswerOptionUpdate(BaseModel):
    option_text: Optional[str] = Field(
        default=None,
        min_length=1,
        max_length=1000
    )
    is_correct: Optional[bool] = None


class AnswerOptionResponse(BaseModel):
    id: int
    question_id: int
    option_text: str

    model_config = ConfigDict(from_attributes=True)


# Quiz attempt schemas
class StudentAnswerCreate(BaseModel):
    question_id: int
    selected_option_id: int


class QuizAttemptCreate(BaseModel):
    answers: List[StudentAnswerCreate]


class StudentAnswerResponse(BaseModel):
    id: int
    question_id: int
    selected_option_id: int

    model_config = ConfigDict(from_attributes=True)


class QuizResultResponse(BaseModel):
    id: int
    quiz_id: int
    user_id: int
    score: Optional[float] = None
    total_questions: int
    started_at: datetime
    expires_at: Optional[datetime] = None
    submitted_at: Optional[datetime] = None
    is_completed: bool

    model_config = ConfigDict(from_attributes=True)


# Quiz-taking schemas
class QuizQuestionResponse(BaseModel):
    id: int
    question_text: str
    options: List[AnswerOptionResponse]

    model_config = ConfigDict(from_attributes=True)


class UserAttemptResponse(BaseModel):
    id: int
    quiz_id: int
    quiz_title: str
    score: Optional[float] = None
    total_questions: int
    started_at: datetime
    expires_at: Optional[datetime] = None
    submitted_at: Optional[datetime] = None
    is_completed: bool


class AttemptAnswerReview(BaseModel):
    question_id: int
    question_text: str
    selected_option_id: int
    selected_option_text: str
    correct_option_id: int
    correct_option_text: str
    is_correct: bool


class QuizAttemptDetailResponse(BaseModel):
    id: int
    quiz_id: int
    quiz_title: str
    user_id: int
    score: Optional[float] = None
    total_questions: int
    started_at: datetime
    expires_at: Optional[datetime] = None
    submitted_at: Optional[datetime] = None
    is_completed: bool
    answers: List[AttemptAnswerReview]


class LeaderboardResponse(BaseModel):
    rank: int
    user_id: int
    student_name: str
    quizzes_completed: int
    average_score: float
    highest_score: float