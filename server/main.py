
from fastapi import FastAPI

app = FastAPI(
    title="Online Quiz and Assessment Platform API",
    description="Backend API for creating quizzes, taking assessments, and viewing results.",
    version="1.0.0"
)


@app.get("/")
def home():
    return {
        "message": "Welcome to the Online Quiz and Assessment Platform API"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy"
    }
