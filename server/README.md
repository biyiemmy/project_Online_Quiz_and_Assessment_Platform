# Online Quiz and Assessment Platform — Backend

The backend for the Online Quiz and Assessment Platform is built with **Python, FastAPI, and MySQL**. It provides RESTful API endpoints for user management, quiz creation, question management, quiz attempts, automatic scoring, and performance tracking.

The platform supports both single-choice and multiple-choice questions, randomized quiz attempts, automatic answer saving, countdown timers, leaderboards, and performance analytics.

It also integrates with the **Open Trivia Database (OpenTDB)** and supports importing complete quizzes from PDF, Word, and Excel files.

## Features

### User Management
- User registration and login.
- Password hashing.
- Change password functionality.

### Subject and Quiz Management
- Create, retrieve, update, and delete subjects.
- Create, retrieve, update, and delete quizzes.
- Associate quizzes with subjects.
- Public and private quiz visibility.
- Generate invitation tokens for private quizzes.

### Question Management
- Create questions with answer options in a single request.
- Support for single-choice and multiple-choice questions.
- Add, retrieve, update, and delete questions and answer options.
- Validate correct answers and question configurations.
- Keep correct answers hidden from students before submission.

### Quiz Attempts and Assessment
- Start and take quizzes.
- Randomize question order for each attempt.
- Persist randomized question order.
- Enforce quiz countdown timers on the backend.
- Automatically save student answers.
- Support unanswered questions.
- Automatically calculate scores upon submission.
- Retrieve attempt history and detailed result reviews.

### Leaderboards
- Platform-wide leaderboard.
- Quiz-specific leaderboard.

### Performance Analytics
- Overall platform statistics.
- Individual quiz performance.
- Individual student performance history.
- Question accuracy and difficulty statistics.

### Quiz File Uploads
Quiz creators can upload complete quiz files in:
- PDF (`.pdf`)
- Microsoft Word (`.docx`)
- Microsoft Excel (`.xlsx`)

The backend extracts questions, options, and correct answers, validates the content, and saves the quiz and its questions to the database.

### OpenTDB Integration
- Retrieve available trivia categories.
- Fetch questions by category, difficulty, and question type.
- Import retrieved questions into existing quizzes.

## Technologies

- **Python** — Backend programming language.
- **FastAPI** — Web framework for building REST APIs.
- **MySQL** — Relational database.
- **SQLAlchemy** — Object-relational mapper (ORM).
- **Pydantic** — Request validation and data serialization.
- **Passlib / bcrypt** — Password hashing.
- **HTTPX** — HTTP requests to external APIs.
- **python-multipart** — File upload handling.
- **pypdf** — PDF text extraction.
- **python-docx** — Word document processing.
- **openpyxl** — Excel workbook processing.
- **OpenTDB** — External trivia question source.

## Project Structure

```text
server/
│
├── routers/
│   ├── __init__.py
│   ├── analytics.py
│   ├── attempts.py
│   ├── auth.py
│   ├── leaderboard.py
│   ├── opentdb.py
│   ├── questions.py
│   ├── quizzes.py
│   ├── subjects.py
│   └── uploads.py
│
├── .env
├── .gitignore
├── create_tables.py
├── database.py
├── main.py
├── models.py
├── requirements.txt
├── schemas.py
├── security.py
└── README.md
```

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/biyiemmy/project_Online_Quiz_and_Assessment_Platform.git
```

Navigate into the backend directory:

```bash
cd project_Online_Quiz_and_Assessment_Platform/server
```

### 2. Create and activate a virtual environment

Create a virtual environment:

```bash
python -m venv .venv
```

Activate it based on your operating system.

**macOS / Linux (Bash or Zsh):**

```bash
source .venv/bin/activate
```

**Windows (Command Prompt):**

```cmd
.venv\Scripts\activate.bat
```

**Windows (PowerShell):**

```powershell
.venv\Scripts\Activate.ps1
```

If PowerShell blocks script execution, adjust the execution policy for your user:

```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

Then activate the environment again.

### 3. Install dependencies

```bash
pip install -r requirements.txt
```

### 4. Configure environment variables

Create a `.env` file inside the `server` directory.

Add your MySQL connection string:

```env
DATABASE_URL=mysql+pymysql://USERNAME:PASSWORD@localhost:3306/quiz_platform_db
```

Replace `USERNAME` and `PASSWORD` with your MySQL credentials.

For a local MySQL installation without a password, the connection URL can be configured accordingly.

**Important:** Keep your `.env` file private. Never commit database credentials or other secrets to GitHub.

### 5. Create the database

Create the MySQL database:

```sql
CREATE DATABASE quiz_platform_db;
```

Run the table creation script:

```bash
python create_tables.py
```

This creates the tables defined by the SQLAlchemy models.

### 6. Start the development server

```bash
uvicorn main:app --reload
```

The backend will be available at:

```text
http://127.0.0.1:8000
```

## API Documentation

FastAPI automatically generates interactive API documentation.

Once the server is running, visit:

- **Swagger UI:** http://127.0.0.1:8000/docs
- **ReDoc:** http://127.0.0.1:8000/redoc
- **OpenAPI JSON:** http://127.0.0.1:8000/openapi.json

Use Swagger UI to explore endpoints, submit requests, and inspect API responses.

## API Endpoints

The API is organized into the following endpoint groups.

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/register` | Register a user |
| POST | `/auth/login` | Log in a user |
| PUT | `/auth/change-password` | Change a user's password |

### Subjects

| Method | Endpoint | Description |
|---|---|---|
| GET | `/subjects/` | Retrieve subjects |
| POST | `/subjects/` | Create a subject |
| GET | `/subjects/{subject_id}` | Retrieve a subject |
| PUT | `/subjects/{subject_id}` | Update a subject |
| DELETE | `/subjects/{subject_id}` | Delete a subject |

### Quizzes

| Method | Endpoint | Description |
|---|---|---|
| POST | `/quizzes/` | Create a quiz |
| GET | `/quizzes/` | Retrieve quizzes |
| GET | `/quizzes/{quiz_id}` | Retrieve a quiz |
| PUT | `/quizzes/{quiz_id}` | Update a quiz |
| DELETE | `/quizzes/{quiz_id}` | Delete a quiz |
| POST | `/quizzes/{quiz_id}/invitation-link` | Generate a private quiz invitation token |

### Questions and Answer Options

| Method | Endpoint | Description |
|---|---|---|
| POST | `/quizzes/{quiz_id}/questions` | Create a question with its options |
| GET | `/quizzes/{quiz_id}/questions` | Retrieve quiz questions |
| PUT | `/quizzes/questions/{question_id}` | Update a question |
| DELETE | `/quizzes/questions/{question_id}` | Delete a question |
| POST | `/quizzes/questions/{question_id}/options` | Add answer options |
| GET | `/quizzes/questions/{question_id}/options` | Retrieve answer options |
| PUT | `/quizzes/options/{option_id}` | Update an answer option |
| DELETE | `/quizzes/options/{option_id}` | Delete an answer option |

### Quiz Attempts and Results

| Method | Endpoint | Description |
|---|---|---|
| POST | `/quizzes/{quiz_id}/attempts` | Start a quiz attempt |
| GET | `/quizzes/{quiz_id}/take` | Retrieve questions for an attempt |
| GET | `/quizzes/attempts/{attempt_id}/answers` | Retrieve saved answers |
| PUT | `/quizzes/attempts/{attempt_id}/answers` | Save or update answers |
| POST | `/quizzes/attempts/{attempt_id}/submit` | Submit answers and calculate the score |
| GET | `/quizzes/users/{user_id}/attempts` | Retrieve a user's attempt history |
| GET | `/quizzes/attempts/{attempt_id}` | Retrieve detailed attempt results |

### Leaderboards

| Method | Endpoint | Description |
|---|---|---|
| GET | `/leaderboard/` | Retrieve the overall leaderboard |
| GET | `/leaderboard/{quiz_id}` | Retrieve a quiz-specific leaderboard |

### Quiz File Uploads

| Method | Endpoint | Description |
|---|---|---|
| POST | `/admin/upload-quiz` | Upload and import a quiz file |

Supported formats: PDF, DOCX, and XLSX. The maximum upload size is 10 MB.

### OpenTDB Integration

| Method | Endpoint | Description |
|---|---|---|
| GET | `/opentdb/categories` | Retrieve trivia categories |
| GET | `/opentdb/questions` | Fetch trivia questions |
| POST | `/opentdb/import/{quiz_id}` | Import questions into an existing quiz |

### Performance Analytics

| Method | Endpoint | Description |
|---|---|---|
| GET | `/analytics/overview` | Retrieve overall platform statistics |
| GET | `/analytics/quizzes/{quiz_id}` | Retrieve quiz performance statistics |
| GET | `/analytics/students/{user_id}` | Retrieve individual student analytics |
| GET | `/analytics/questions/{question_id}` | Retrieve question accuracy and difficulty statistics |

### General Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | API welcome message |
| GET | `/health` | Check API health |

## Database Models

The backend uses SQLAlchemy models to represent the main database entities.

| Model | Description |
|---|---|
| `User` | Stores registered user information |
| `Subject` | Stores quiz subjects |
| `Quiz` | Stores quiz details, visibility, and invitation tokens |
| `Question` | Stores quiz questions and their types |
| `AnswerOption` | Stores answer options and correctness |
| `QuizAttempt` | Tracks student attempts, scores, and timing |
| `AttemptQuestion` | Stores the questions assigned to each attempt and their order |
| `StudentAnswer` | Stores the options selected by students |

The models define the relationships between users, quizzes, questions, options, and attempts.

A student answering a multiple-choice question can have multiple `StudentAnswer` records for that question and attempt.

## OpenTDB Integration

The backend integrates with the [Open Trivia Database](https://opentdb.com/) to provide an additional source of quiz questions.

Questions can be retrieved using filters such as:

- Number of questions.
- Category.
- Difficulty: easy, medium, or hard.
- Question type: multiple choice or true/false for retrieval.

The current importer supports multiple-choice questions containing exactly one correct answer and three incorrect answers. True/false questions can be retrieved, but are not currently supported by the importer.

Imported questions and answer options are stored in the platform's MySQL database. Students take quizzes using the stored questions rather than making live requests to OpenTDB.

### OpenTDB Attribution

Question content retrieved from OpenTDB is subject to its licensing terms.

OpenTDB content is licensed under the **Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)** license.

Source: https://opentdb.com/

## Important Implementation Notes

- Passwords are hashed before being stored in the database.
- The login endpoint does not currently implement JWT-based authentication or persistent sessions.
- The quiz countdown is enforced by the backend, not just by the frontend timer.
- Randomized question order is stored for each attempt.
- Auto-saved answers are stored in the existing `student_answers` table.
- Correct answers are not exposed in the questions returned to students before submission.
- Private quiz invitation tokens allow access through the relevant quiz attempt endpoints.
- The `/admin/upload-quiz` route is implemented, but role-based admin authorization has not yet been added.

## Testing

The API can be tested using the interactive Swagger documentation:

```text
http://127.0.0.1:8000/docs
```

The backend also supports health and database connection checks.

Check the API health:

```bash
curl http://127.0.0.1:8000/health
```

Expected response:

```json
{
  "status": "healthy"
}
```


