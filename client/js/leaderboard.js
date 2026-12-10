
const currentUser = initProtectedPage();

const leaderboardLoading = document.getElementById("leaderboard-loading");
const leaderboardAlert = document.getElementById("leaderboard-alert");
const leaderboardEmpty = document.getElementById("leaderboard-empty");

const podium = document.getElementById("podium");
const rankingsTableWrapper = document.getElementById("rankings-table-wrapper");
const rankingsList = document.getElementById("rankings-list");

const totalStudentsElement = document.getElementById("total-students");
const totalCompletedElement = document.getElementById("total-completed");
const topAverageElement = document.getElementById("top-average");
const myRankElement = document.getElementById("my-rank");
const rankingCountElement = document.getElementById("ranking-count");

const leaderboardScope = document.getElementById("leaderboard-scope");
const quizSelectorWrapper = document.getElementById("quiz-selector-wrapper");
const quizSelector = document.getElementById("quiz-selector");

const leaderboardTitle = document.getElementById("leaderboard-title");
const leaderboardDescription = document.getElementById("leaderboard-description");
const completedLabel = document.getElementById("completed-label");
const completedColumn = document.getElementById("completed-column");
const podiumDescription = document.getElementById("podium-description");
const rankingsDescription = document.getElementById("rankings-description");

const emptyTitle = document.getElementById("empty-title");
const emptyDescription = document.getElementById("empty-description");

const menuToggle = document.getElementById("menu-toggle");
const sidebar = document.getElementById("sidebar");
const sidebarBackdrop = document.getElementById("sidebar-backdrop");

let leaderboard = [];
let currentScope = "global";
let selectedQuizId = null;
let selectedQuizTitle = "";
let requestNumber = 0;

function showLeaderboardError(message) {
    leaderboardAlert.textContent = message;
    leaderboardAlert.hidden = false;
}

function formatScore(score) {
    const value = Number(score);

    if (!Number.isFinite(value)) {
        return "—";
    }

    return `${Number(value.toFixed(1))}%`;
}

function getInitials(name) {
    if (!name || typeof name !== "string") {
        return "U";
    }

    return name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part.charAt(0).toUpperCase())
        .join("");
}

function updatePageContent() {
    const isQuizLeaderboard = currentScope === "quiz";

    if (isQuizLeaderboard) {
        leaderboardTitle.textContent = selectedQuizTitle
            ? `${selectedQuizTitle} Leaderboard`
            : "Quiz Leaderboard";

        leaderboardDescription.textContent =
            "See how students performed in this quiz.";

        completedLabel.textContent = "Completed Attempts";
        completedColumn.textContent = "Attempts";

        podiumDescription.textContent =
            "Top performers in this quiz.";

        rankingsDescription.textContent =
            "Student performance in the selected quiz.";
    } else {
        leaderboardTitle.textContent = "Global Leaderboard";

        leaderboardDescription.textContent =
            "Discover the top-performing students and see how you rank against other learners.";

        completedLabel.textContent = "Completed Attempts";
        completedColumn.textContent = "Quizzes Completed";

        podiumDescription.textContent =
            "Meet the highest-ranked students.";

        rankingsDescription.textContent =
            "Overall performance across completed assessments.";
    }
}

function updateSummary() {
    const totalCompleted = leaderboard.reduce(
        (total, student) =>
            total + Number(student.quizzes_completed || 0),
        0
    );

    const currentStudent = leaderboard.find(
        (student) =>
            Number(student.user_id) === Number(currentUser.id)
    );

    totalStudentsElement.textContent = leaderboard.length;
    totalCompletedElement.textContent = totalCompleted;

    topAverageElement.textContent = leaderboard.length
        ? formatScore(leaderboard[0].average_score)
        : "—";

    myRankElement.textContent = currentStudent
        ? `#${currentStudent.rank}`
        : "—";

    rankingCountElement.textContent =
        `${leaderboard.length} student${leaderboard.length === 1 ? "" : "s"}`;
}

function updatePodiumStudent(position, student) {
    const nameElement = document.getElementById(`${position}-name`);
    const avatarElement = document.getElementById(`${position}-avatar`);
    const scoreElement = document.getElementById(`${position}-score`);

    if (!student) {
        nameElement.textContent = "—";
        avatarElement.textContent = "—";
        scoreElement.textContent = "—";
        return;
    }

    nameElement.textContent =
        student.student_name || "Unknown Student";

    avatarElement.textContent = getInitials(student.student_name);
    scoreElement.textContent = formatScore(student.average_score);
}

function renderPodium() {
    updatePodiumStudent("first", leaderboard[0]);
    updatePodiumStudent("second", leaderboard[1]);
    updatePodiumStudent("third", leaderboard[2]);

    podium.hidden = false;
}

function createRankingRow(student) {
    const isCurrentUser =
        Number(student.user_id) === Number(currentUser.id);

    const row = document.createElement("tr");

    if (isCurrentUser) {
        row.classList.add("current-user-row");
    }

    // Rank
    const rankCell = document.createElement("td");
    rankCell.className = "rank-cell";
    rankCell.textContent = `#${student.rank}`;

    // Student information
    const studentCell = document.createElement("td");
    studentCell.className = "student-cell";

    const studentInfo = document.createElement("div");
    studentInfo.className = "student-info";

    const avatar = document.createElement("span");
    avatar.className = "student-avatar";
    avatar.textContent = getInitials(student.student_name);

    const studentDetails = document.createElement("div");
    studentDetails.className = "student-details";

    const name = document.createElement("span");
    name.className = "student-name";
    name.textContent =
        student.student_name || "Unknown Student";

    const accountId = document.createElement("span");
    accountId.className = "student-account";
    accountId.textContent = `Account #${student.user_id}`;

    studentDetails.append(name, accountId);
    studentInfo.append(avatar, studentDetails);

    if (isCurrentUser) {
        const youLabel = document.createElement("span");
        youLabel.className = "you-label";
        youLabel.textContent = "YOU";

        studentInfo.appendChild(youLabel);
    }

    studentCell.appendChild(studentInfo);

    // Completed quizzes or attempts
    const quizzesCell = document.createElement("td");
    quizzesCell.className = "completed-cell";
    quizzesCell.textContent = student.quizzes_completed ?? 0;

    // Average score
    const averageCell = document.createElement("td");
    averageCell.className = "average-score";
    averageCell.textContent = formatScore(student.average_score);

    // Highest score
    const highestCell = document.createElement("td");
    highestCell.className = "highest-score";
    highestCell.textContent = formatScore(student.highest_score);

    row.append(
        rankCell,
        studentCell,
        quizzesCell,
        averageCell,
        highestCell
    );

    return row;
}

function renderRankings() {
    rankingsList.innerHTML = "";

    leaderboard.forEach((student) => {
        rankingsList.appendChild(createRankingRow(student));
    });

    rankingsTableWrapper.hidden = false;
}

function renderLeaderboard() {
    updatePageContent();
    updateSummary();

    if (leaderboard.length === 0) {
        podium.hidden = true;
        rankingsTableWrapper.hidden = true;
        leaderboardEmpty.hidden = false;

        emptyTitle.textContent = currentScope === "quiz"
            ? "No rankings for this quiz yet"
            : "No rankings available yet";

        emptyDescription.textContent = currentScope === "quiz"
            ? "Students will appear here after completing this quiz."
            : "Students will appear here after completing their first quiz.";

        return;
    }

    leaderboardEmpty.hidden = true;

    renderPodium();
    renderRankings();
}

async function loadLeaderboard() {
    if (!currentUser || !currentUser.id) {
        throw new Error(
            "Your session has expired. Please log in again."
        );
    }

    const thisRequest = ++requestNumber;

    leaderboardLoading.hidden = false;
    leaderboardAlert.hidden = true;
    leaderboardEmpty.hidden = true;
    podium.hidden = true;
    rankingsTableWrapper.hidden = true;

    try {
        let endpoint;

        if (currentScope === "quiz") {
            if (!selectedQuizId) {
                throw new Error("Please select a quiz.");
            }

            endpoint = API.quizLeaderboard(selectedQuizId);
        } else {
            endpoint = API.leaderboard;
        }

        const response = await apiRequest(endpoint);

        // Ignore an older request if another request has started.
        if (thisRequest !== requestNumber) {
            return;
        }

        if (!Array.isArray(response)) {
            throw new Error(
                "The leaderboard response has an invalid format."
            );
        }

        leaderboard = response;

        renderLeaderboard();

    } finally {
        // Only the latest request should control the loading indicator.
        if (thisRequest === requestNumber) {
            leaderboardLoading.hidden = true;
        }
    }
}

async function loadQuizzes() {
    const endpoint =
        `${API.quizzes}?user_id=${encodeURIComponent(currentUser.id)}`;

    const response = await apiRequest(endpoint);

    if (!Array.isArray(response)) {
        throw new Error("The quizzes response has an invalid format.");
    }

    quizSelector.innerHTML = "";

    if (response.length === 0) {
        const option = document.createElement("option");
        option.value = "";
        option.textContent = "No quizzes available";

        quizSelector.appendChild(option);
        quizSelector.disabled = true;
        return;
    }

    response.forEach((quiz) => {
        const option = document.createElement("option");

        option.value = quiz.id;
        option.textContent = quiz.title || `Quiz #${quiz.id}`;

        quizSelector.appendChild(option);
    });

    quizSelector.disabled = false;
}

async function handleScopeChange() {
    currentScope = leaderboardScope.value;

    quizSelectorWrapper.hidden = currentScope !== "quiz";

    if (currentScope === "quiz") {
        if (!quizSelector.value) {
            leaderboard = [];

            updatePageContent();
            updateSummary();

            podium.hidden = true;
            rankingsTableWrapper.hidden = true;
            leaderboardEmpty.hidden = true;
            leaderboardLoading.hidden = true;

            showLeaderboardError("Please select a quiz.");
            return;
        }

        selectedQuizId = quizSelector.value;
        selectedQuizTitle =
            quizSelector.options[quizSelector.selectedIndex].textContent;
    }

    try {
        await loadLeaderboard();
    } catch (error) {
        showLeaderboardError(
            error.message || "The leaderboard could not be loaded."
        );
    }
}

async function handleQuizChange() {
    selectedQuizId = quizSelector.value;

    selectedQuizTitle = quizSelector.options[
        quizSelector.selectedIndex
    ].textContent;

    try {
        await loadLeaderboard();
    } catch (error) {
        showLeaderboardError(
            error.message || "The leaderboard could not be loaded."
        );
    }
}

// SIDEBAR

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
            String(
                !document.body.classList.contains("sidebar-collapsed")
            )
        );
    }
}

// EVENT LISTENERS

leaderboardScope.addEventListener("change", handleScopeChange);
quizSelector.addEventListener("change", handleQuizChange);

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

// INITIALIZE

async function initializeLeaderboard() {
    if (!currentUser || !currentUser.id) {
        leaderboardLoading.hidden = true;

        showLeaderboardError(
            "Your session has expired. Please log in again."
        );

        return;
    }

    try {
        await loadLeaderboard();
    } catch (error) {
        showLeaderboardError(
            error.message || "The leaderboard could not be loaded."
        );
    }

    try {
        await loadQuizzes();
    } catch (error) {
        quizSelector.innerHTML = "";

        const option = document.createElement("option");
        option.value = "";
        option.textContent = "Could not load quizzes";

        quizSelector.appendChild(option);
        quizSelector.disabled = true;

        showLeaderboardError(
            error.message || "Could not load the available quizzes."
        );
    }
}

initializeLeaderboard();
