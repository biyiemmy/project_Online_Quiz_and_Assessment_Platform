# Online Quiz and Assessment Platform — Frontend

A vanilla HTML/CSS/JavaScript frontend designed to work with the supplied FastAPI backend.

## Requirements
- Backend running at `http://127.0.0.1:8000` (change `js/config.js` if needed).
- Backend CORS allows `http://127.0.0.1:5500` and `http://localhost:5500`.
- Serve this folder with VS Code Live Server on port 5500. Do not open the HTML files directly with `file://`.

## Pages
- `index.html` — login
- `register.html` — registration
- `change-password.html` — change password
- `quizzes.html` — dashboard and available quizzes
- `my-quizzes.html` — quizzes created by the current user
- `create-quiz.html` — create quiz, add questions, import OpenTDB questions or upload PDF/DOCX/XLSX
- `take-quiz.html` — take a quiz, autosave answers, countdown and submit
- `results.html` — personal attempt history and detailed result review
- `leaderboard.html` — overall and quiz-specific leaderboard
- `analytics.html` — overall and student analytics

## Important integration notes
1. The frontend uses the documented routes in the supplied backend README and schemas. Some route implementation files were not included in the supplied router extract, so verify route details in `http://127.0.0.1:8000/docs` if a request returns 404 or 422.
2. This backend does not issue JWTs. The frontend stores the returned user object in `sessionStorage` and passes the user ID where the API expects it. This is convenient for the project but is not secure authentication or access control.
3. The API documentation describes quiz question creation as a single request containing options. Correct-answer flags are sent only while creating/editing questions. The taking page uses the student-facing question response and never expects correctness flags.
4. The frontend assumes quiz list responses are arrays, attempt history is an array, and quiz-taking data contains a quiz plus a `questions` array. If your backend returns a different envelope, adjust the small normalizer functions in `js/app.js` after checking Swagger.
5. The README documents `PUT /auth/change-password`, `/quizzes/?user_id=...`, and the attempt query parameters used here.

## Run
1. Start the backend: `uvicorn main:app --reload` from the backend folder.
2. Open this frontend folder in VS Code.
3. Start Live Server on `index.html`.
4. Register, log in, then use the navigation.

## No mock data
The dashboard and feature pages request live backend data. Empty states are shown when the database has no records.
