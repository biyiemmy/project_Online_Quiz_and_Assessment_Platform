from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routers.auth import router as auth_router
from routers.quizzes import router as quizzes_router   
from routers.questions import router as questions_router 
from routers.attempts import router as attempts_router
from routers import subjects
from routers.opentdb import router as opentdb_router
from routers import leaderboard
from routers import uploads
from routers import analytics


app = FastAPI(
    title="Online Quiz and Assessment Platform API",
    description="Backend API for creating quizzes, taking assessments, and viewing results.",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://127.0.0.1:5500",
        "http://localhost:5500",
        "http://127.0.0.1:5501",
        "http://localhost:5501",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


app.include_router(auth_router)
app.include_router(quizzes_router)
app.include_router(questions_router)
app.include_router(attempts_router)
app.include_router(subjects.router)
app.include_router(opentdb_router)
app.include_router(leaderboard.router)
app.include_router(uploads.router)
app.include_router(analytics.router)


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
