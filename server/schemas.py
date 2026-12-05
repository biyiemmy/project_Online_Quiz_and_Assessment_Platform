from pydantic import BaseModel, ConfigDict, EmailStr, Field
from typing import Optional, List
from datetime import datetime


# User schemas
class UserCreate(BaseModel):
    name: str
    email: EmailStr
    password: str = Field(min_length=8)


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserResponse(BaseModel):
    id: int
    name: str
    email: EmailStr

    model_config = ConfigDict(from_attributes=True)


# Quiz schemas
class QuizCreate(BaseModel):
    title: str
    description: Optional[str] = None


class QuizUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None


class QuizResponse(BaseModel):
    id: int
    user_id: int
    title: str
    description: Optional[str]
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


# Question schemas
class QuestionCreate(BaseModel):
    question_text: str


class QuestionUpdate(BaseModel):
    question_text: Optional[str] = None


class QuestionResponse(BaseModel):
    id: int
    quiz_id: int
    question_text: str

    model_config = ConfigDict(from_attributes=True)


# Answer option schemas
class AnswerOptionCreate(BaseModel):
    option_text: str
    is_correct: bool = False


class AnswerOptionUpdate(BaseModel):
    option_text: Optional[str] = None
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
    submitted_at: datetime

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
    submitted_at: datetime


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
    submitted_at: datetime
    answers: List[AttemptAnswerReview]