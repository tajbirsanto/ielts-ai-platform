from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime
from enum import Enum


class TestType(str, Enum):
    LISTENING = "listening"
    READING = "reading"
    WRITING = "writing"
    SPEAKING = "speaking"


class User(BaseModel):
    id: Optional[str] = None
    email: EmailStr
    full_name: str
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class UserCreate(BaseModel):
    email: EmailStr
    password: str
    full_name: str


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class TokenData(BaseModel):
    user_id: Optional[str] = None


class TestSession(BaseModel):
    id: Optional[str] = None
    user_id: str
    test_type: TestType
    score: Optional[float] = None
    feedback: Optional[str] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None


class WritingSubmission(BaseModel):
    task_type: str  # task1 or task2
    prompt: str
    response: str


class WritingFeedback(BaseModel):
    score: float
    task_achievement: float
    coherence_cohesion: float
    lexical_resource: float
    grammatical_accuracy: float
    feedback: str
    suggestions: list[str]


class SpeakingSubmission(BaseModel):
    part: int  # 1, 2, or 3
    question: str
    audio_url: Optional[str] = None
    transcript: Optional[str] = None


class SpeakingFeedback(BaseModel):
    score: float
    fluency_coherence: float
    lexical_resource: float
    grammatical_accuracy: float
    pronunciation: float
    feedback: str
    suggestions: list[str]
