
/* PUBLICA AI: QUIZ RESULTS */

const currentUser = initProtectedPage();

const attemptId = getParam("attempt_id");

const resultsLoading = document.getElementById("results-loading");
const resultsData = document.getElementById("results-data");
const resultsAlert = document.getElementById("results-alert");
const reviewList = document.getElementById("review-list");

const menuToggle = document.getElementById("menu-toggle");
const sidebar = document.getElementById("sidebar");
const sidebarBackdrop = document.getElementById("sidebar-backdrop");

function showResultsError(message) {
    resultsAlert.textContent = message;
    resultsAlert.hidden = false;
}

function closeSidebar() {
    sidebar.classList.remove("open");
    sidebarBackdrop.classList.remove("active");
    menuToggle.setAttribute("aria-expanded", "false");
}

function createAnswerLine(label, value, extraClass = "") {
    const line = document.createElement("div");
    line.className = `answer-line ${extraClass}`.trim();

    const heading = document.createElement("span");
    heading.textContent = label;

    const answer = document.createElement("strong");
    answer.textContent = value || "Not answered";

    line.append(heading, answer);

    return line;
}

function formatAnswerOptions(options) {
    if (!Array.isArray(options) || options.length === 0) {
        return "";
    }

    return options.join(", ");
}

function renderAnswerReviews(answers) {
    reviewList.innerHTML = "";

    answers.forEach((answer, index) => {
        const selectedOptionIds = Array.isArray(
            answer.selected_option_ids
        )
            ? answer.selected_option_ids
            : [];

        const selectedAnswers = formatAnswerOptions(
            answer.selected_option_texts
        );

        const correctAnswers = formatAnswerOptions(
            answer.correct_option_texts
        );

        const hasSelectedAnswer = selectedOptionIds.length > 0;
        const isCorrect = answer.is_correct === true;

        let status;
        let statusClass;

        if (isCorrect) {
            status = "Correct";
            statusClass = "correct";
        } else if (hasSelectedAnswer) {
            status = "Incorrect";
            statusClass = "incorrect";
        } else {
            status = "Unanswered";
            statusClass = "unanswered";
        }

        const card = document.createElement("article");
        card.className = `review-card ${statusClass}`;

        const header = document.createElement("div");
        header.className = "review-card-header";

        const number = document.createElement("span");
        number.className = "review-question-number";
        number.textContent = `QUESTION ${index + 1}`;

        const badge = document.createElement("span");
        badge.className = `review-status ${statusClass}`;
        badge.textContent = status;

        header.append(number, badge);

        const question = document.createElement("h3");
        question.className = "review-question";
        question.textContent = answer.question_text || "Question";

        const answerReview = document.createElement("div");
        answerReview.className = "answer-review";

        answerReview.appendChild(
            createAnswerLine(
                "Your answer",
                selectedAnswers || "Not answered"
            )
        );

        answerReview.appendChild(
            createAnswerLine(
                "Correct answer",
                correctAnswers || "Not available",
                "correct-answer"
            )
        );

        card.append(header, question, answerReview);

        reviewList.appendChild(card);
    });
}

function renderResults(result) {
    const answers = Array.isArray(result.answers)
        ? result.answers
        : [];

    const totalQuestions = Number(
        result.total_questions ?? answers.length
    );

    const correctAnswers = answers.filter(
        (answer) => answer.is_correct === true
    ).length;

    const incorrectAnswers = answers.filter((answer) => {
        const selectedIds = Array.isArray(answer.selected_option_ids)
            ? answer.selected_option_ids
            : [];

        return selectedIds.length > 0 && answer.is_correct !== true;
    }).length;

    const unansweredAnswers = answers.filter((answer) => {
        const selectedIds = Array.isArray(answer.selected_option_ids)
            ? answer.selected_option_ids
            : [];

        return selectedIds.length === 0;
    }).length;

    const score = Number(result.score ?? 0);

    document.getElementById("quiz-title").textContent =
        result.quiz_title || "Quiz Results";

    document.getElementById("score-value").textContent =
        `${score}%`;

    document.getElementById("total-questions").textContent =
        totalQuestions;

    document.getElementById("correct-count").textContent =
        correctAnswers;

    document.getElementById("incorrect-count").textContent =
        incorrectAnswers;

    document.getElementById("submitted-date").textContent =
        result.submitted_at
            ? `Submitted on ${formatDate(result.submitted_at)}`
            : "Submission completed";

    document.getElementById("review-count").textContent =
        `${answers.length} question${answers.length === 1 ? "" : "s"} reviewed`;

    renderAnswerReviews(answers);

    resultsLoading.hidden = true;
    resultsData.hidden = false;

    console.log("Quiz Results:", {
        totalQuestions,
        correctAnswers,
        incorrectAnswers,
        unansweredAnswers,
        score
    });
}

async function loadResults() {
    if (!currentUser || !currentUser.id) {
        throw new Error(
            "Your session has expired. Please log in again."
        );
    }

    if (!attemptId || !/^\d+$/.test(attemptId)) {
        throw new Error(
            "A valid attempt ID is missing from the page URL."
        );
    }

    const result = await apiRequest(
        API.attemptDetail(attemptId)
    );

    if (!result || !Array.isArray(result.answers)) {
        throw new Error(
            "The server returned an unexpected results response."
        );
    }

    if (Number(result.user_id) !== Number(currentUser.id)) {
        throw new Error(
            "You are not authorized to view these quiz results."
        );
    }

    if (!result.is_completed) {
        throw new Error(
            "This quiz attempt has not been completed."
        );
    }

    renderResults(result);
}

// Sidebar controls
menuToggle.addEventListener("click", () => {
    const isOpen = sidebar.classList.toggle("open");

    sidebarBackdrop.classList.toggle("active", isOpen);
    menuToggle.setAttribute("aria-expanded", String(isOpen));
});

sidebarBackdrop.addEventListener("click", closeSidebar);

document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
        closeSidebar();
    }
});

// Load results
if (!currentUser || !currentUser.id) {
    resultsLoading.hidden = true;

    showResultsError(
        "Your session has expired. Please log in again."
    );
} else {
    loadResults().catch((error) => {
        resultsLoading.hidden = true;

        showResultsError(
            error.message || "Your quiz results could not be loaded."
        );
    });
}
