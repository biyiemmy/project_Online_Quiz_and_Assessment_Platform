
const currentUser = initProtectedPage();

const attemptsLoading = document.getElementById("attempts-loading");
const attemptsAlert = document.getElementById("attempts-alert");
const attemptsEmpty = document.getElementById("attempts-empty");
const attemptsTableWrapper = document.getElementById("attempts-table-wrapper");
const attemptsList = document.getElementById("attempts-list");

const totalAttemptsElement = document.getElementById("total-attempts");
const completedAttemptsElement = document.getElementById("completed-attempts");
const pendingAttemptsElement = document.getElementById("pending-attempts");
const averageScoreElement = document.getElementById("average-score");
const attemptCountElement = document.getElementById("attempt-count");

const menuToggle = document.getElementById("menu-toggle");
const sidebar = document.getElementById("sidebar");
const sidebarBackdrop = document.getElementById("sidebar-backdrop");

let attempts = [];

function showAttemptsError(message) {
    attemptsAlert.textContent = message;
    attemptsAlert.hidden = false;
}

function formatScore(score) {
    if (score === null || score === undefined) {
        return "—";
    }

    const value = Number(score);

    if (!Number.isFinite(value)) {
        return "—";
    }

    return `${Number(value.toFixed(1))}%`;
}

function updateSummary() {
    const completedAttempts = attempts.filter(
        (attempt) => Boolean(attempt.is_completed)
    );

    const pendingAttempts = attempts.filter(
        (attempt) => !Boolean(attempt.is_completed)
    );

    const scores = completedAttempts
        .map((attempt) => Number(attempt.score))
        .filter((score) => Number.isFinite(score));

    const averageScore = scores.length
        ? scores.reduce((total, score) => total + score, 0) / scores.length
        : null;

    totalAttemptsElement.textContent = attempts.length;
    completedAttemptsElement.textContent = completedAttempts.length;
    pendingAttemptsElement.textContent = pendingAttempts.length;

    averageScoreElement.textContent =
        averageScore === null
            ? "—"
            : `${Number(averageScore.toFixed(1))}%`;

    attemptCountElement.textContent =
        `${attempts.length} attempt${attempts.length === 1 ? "" : "s"}`;
}

function createAttemptRow(attempt) {
    const isCompleted = Boolean(attempt.is_completed);

    const row = document.createElement("tr");

    const quizCell = document.createElement("td");
    quizCell.className = "quiz-title-cell";

    const quizTitle = document.createElement("span");
    quizTitle.textContent = attempt.quiz_title || "Untitled Quiz";

    const quizSubtitle = document.createElement("span");
    quizSubtitle.className = "quiz-subtitle";
    quizSubtitle.textContent = `Attempt #${attempt.id}`;

    quizCell.append(quizTitle, quizSubtitle);

    const questionsCell = document.createElement("td");
    questionsCell.textContent = attempt.total_questions ?? "—";

    const scoreCell = document.createElement("td");
    scoreCell.className = "attempt-score";
    scoreCell.textContent = isCompleted
        ? formatScore(attempt.score)
        : "—";

    const dateCell = document.createElement("td");
    dateCell.className = "attempt-date";
    dateCell.textContent = formatDate(
        attempt.submitted_at || attempt.started_at
    );

    const statusCell = document.createElement("td");

    const statusBadge = document.createElement("span");
    statusBadge.className = isCompleted
        ? "attempt-status completed"
        : "attempt-status pending";

    statusBadge.textContent = isCompleted
        ? "Completed"
        : "In Progress";

    statusCell.appendChild(statusBadge);

    const actionCell = document.createElement("td");

    const actionLink = document.createElement("a");
    actionLink.className = "attempt-action";

    if (isCompleted) {
        actionLink.href = `results.html?attempt_id=${encodeURIComponent(attempt.id)}`;
        actionLink.textContent = "View Results →";
    } else {
        actionLink.href =
            `take-quiz.html?quiz_id=${encodeURIComponent(attempt.quiz_id)}` +
            `&attempt_id=${encodeURIComponent(attempt.id)}`;

        actionLink.textContent = "Continue Attempt →";
    }

    actionCell.appendChild(actionLink);

    row.append(
        quizCell,
        questionsCell,
        scoreCell,
        dateCell,
        statusCell,
        actionCell
    );

    return row;
}

function renderAttempts() {
    attemptsList.innerHTML = "";

    updateSummary();

    if (attempts.length === 0) {
        attemptsTableWrapper.hidden = true;
        attemptsEmpty.hidden = false;
        return;
    }

    attempts.forEach((attempt) => {
        attemptsList.appendChild(createAttemptRow(attempt));
    });

    attemptsEmpty.hidden = true;
    attemptsTableWrapper.hidden = false;
}

async function loadAttempts() {
    if (!currentUser || !currentUser.id) {
        throw new Error(
            "Your session has expired. Please log in again."
        );
    }

    const response = await apiRequest(
        API.userAttempts(currentUser.id)
    );

    attempts = Array.isArray(response) ? response : [];

    renderAttempts();

    attemptsLoading.hidden = true;
}

function closeSidebar() {
    sidebar.classList.remove("open");
    sidebarBackdrop.classList.remove("active");
    menuToggle.setAttribute("aria-expanded", "false");
}

function toggleSidebar() {
    if (window.innerWidth <= 720) {
        const isOpen = sidebar.classList.toggle("open");

        sidebarBackdrop.classList.toggle("active", isOpen);
        menuToggle.setAttribute("aria-expanded", String(isOpen));
    } else {
        document.body.classList.toggle("sidebar-collapsed");
        menuToggle.setAttribute(
            "aria-expanded",
            String(!document.body.classList.contains("sidebar-collapsed"))
        );
    }
}

menuToggle.addEventListener("click", toggleSidebar);

sidebarBackdrop.addEventListener("click", closeSidebar);

document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
        closeSidebar();
    }
});

window.addEventListener("resize", () => {
    if (window.innerWidth > 720) {
        closeSidebar();
    }
});

if (!currentUser || !currentUser.id) {
    attemptsLoading.hidden = true;

    showAttemptsError(
        "Your session has expired. Please log in again."
    );
} else {
    loadAttempts().catch((error) => {
        attemptsLoading.hidden = true;

        showAttemptsError(
            error.message || "Your quiz attempts could not be loaded."
        );
    });
}
