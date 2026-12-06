# Online Quiz and Assessment Platform — Backend

The backend for the Online Quiz and Assessment Platform is built with **FastAPI** and **MySQL**. It provides RESTful API endpoints for user management, quiz creation, question management, quiz attempts, automatic scoring, and result reviews.

It also integrates with the **Open Trivia Database (OpenTDB)**, allowing quiz creators to retrieve and import multiple-choice questions into their quizzes.

## Features

- **User management:** Register users, log in, and change passwords.
- **Subject management:** Create, retrieve, update, and delete quiz subjects.
- **Quiz management:** Create, retrieve, update, and delete quizzes.
- **Question management:** Add, retrieve, update, and delete questions and answer options.
- **Quiz attempts:** Allow users to take quizzes and submit their answers.
- **Automatic scoring:** Calculate scores based on submitted answers.
- **Result reviews:** View previous attempts, selected answers, correct answers, and scores.
- **Quiz history:** Retrieve a user's previous quiz attempts.
- **OpenTDB integration:** Fetch trivia questions by category and difficulty, preview them, and import selected questions into existing quizzes.

## Technologies

- **Python** — Backend programming language
- **FastAPI** — Web framework for building REST APIs
- **MySQL** — Relational database
- **SQLAlchemy** — Object-relational mapper (ORM)
- **Pydantic** — Request validation and data serialization
- **Passlib / bcrypt** — Password hashing
- **HTTPX** — HTTP requests to the OpenTDB API
- **OpenTDB** — External trivia question source

## Project Structure

```text
server/
│
├── routers/
│   ├── __init__.py
│   ├── attempts.py
│   ├── auth.py
│   ├── opentdb.py
│   ├── questions.py
│   ├── quizzes.py
│   └── subjects.py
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

Activate it based on your operating system and terminal.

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

If PowerShell blocks script execution, you may need to adjust the execution policy for your user:

```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

Then try activating the environment again.

### 3. Install dependencies

```bash
pip install -r requirements.txt
```

### 4. Configure environment variables

Create a `.env` file in the `server` directory.

Configure your database connection using the following format:

```env
DATABASE_URL=mysql+pymysql://USERNAME:PASSWORD@localhost:3306/quiz_platform_db
```

Replace `USERNAME` and `PASSWORD` with your MySQL credentials.

**Important:** Keep your `.env` file private. Do not commit database credentials or other secrets to GitHub.

### 5. Create the database

Create the MySQL database:

```sql
CREATE DATABASE quiz_platform_db;
```

Run the table creation script:

```bash
python create_tables.py
```

This creates the database tables defined by the SQLAlchemy models.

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

- **Swagger UI:** [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)
- **ReDoc:** [http://127.0.0.1:8000/redoc](http://127.0.0.1:8000/redoc)

Use Swagger UI to explore endpoints, submit requests, and inspect API responses.

## API Features and Routes

The API is organized into the following endpoint groups:

| Feature | Endpoint prefix | Description |
|---|---|---|
| Authentication | `/auth` | User registration, login, and password changes |
| Subjects | `/subjects` | Subject management |
| Quizzes | `/quizzes` | Quiz creation and management |
| Questions | `/quizzes` | Question and answer option management |
| Attempts | `/quizzes` | Quiz attempts, submissions, scoring, and result reviews |
| OpenTDB | `/opentdb` | External trivia question retrieval and import |

### Authentication

The authentication endpoints support:

- User registration
- User login
- Password changes

### Subject Management

Users can manage subjects used to categorize quizzes.

### Quiz Management

Users can create quizzes, associate them with subjects, retrieve quizzes, update quiz details, and delete quizzes subject to data integrity restrictions.

### Question and Answer Management

Quiz creators can add questions and answer options, specify the correct answer, and manage existing questions and options.

### Quiz Attempts and Results

Users can take available quizzes and submit their answers.

The backend automatically calculates the score and stores the attempt. Users can also retrieve their quiz history and review individual results.

Correct answers are not included in the student-facing quiz questions before submission.

## OpenTDB Integration

The backend integrates with the [Open Trivia Database](https://opentdb.com/) to provide an additional source of quiz questions.

Available endpoints:

| Method | Endpoint | Description |
|---|---|---|
| GET | `/opentdb/categories` | Retrieve available trivia categories |
| GET | `/opentdb/questions` | Fetch questions using selected filters |
| POST | `/opentdb/import/{quiz_id}` | Import selected questions into an existing quiz |

Questions can be retrieved using filters such as:

- Number of questions
- Category
- Difficulty: easy, medium, or hard
- Question type: multiple choice or true/false for retrieval

**Note:** The current import functionality supports multiple-choice questions containing exactly one correct answer and three incorrect answers. True/false questions can be retrieved, but are not currently supported by the importer.

Imported questions and answer options are stored in the platform's MySQL database. Students take quizzes using the stored questions rather than making live requests to OpenTDB.

### OpenTDB Attribution

Question content retrieved from OpenTDB is subject to its licensing terms.

OpenTDB content is licensed under the **Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)** license.

Source: [https://opentdb.com/](https://opentdb.com/)

## Database Models

The backend uses SQLAlchemy models to represent the main database entities:

- `User`
- `Subject`
- `Quiz`
- `Question`
- `AnswerOption`
- `QuizAttempt`
- `StudentAnswer`

These models define the relationships between users, quizzes, questions, answer options, and submitted attempts.

## Testing

The API can be tested through the interactive Swagger documentation:

```text
http://127.0.0.1:8000/docs
```

You can use it to test registration, authentication, quiz creation, question management, quiz submissions, result reviews, and OpenTDB question imports.

## Future Development

- Frontend application integration
- Additional assessment and quiz features
- Improved authentication and authorization
- Expanded question import capabilities