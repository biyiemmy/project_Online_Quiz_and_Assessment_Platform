
const currentUser = initProtectedPage();

const quizId = getParam("quiz_id");
const attemptId = getParam("attempt_id");

const questionsContainer = document.getElementById("questions-container");
const questionCount = document.getElementById("question-count");
const saveStatus = document.getElementById("save-status");
const takeAlert = document.getElementById("take-alert");
const submitSection = document.getElementById("submit-section");
const submitButton = document.getElementById("submit-button");
const resultPanel = document.getElementById("result-panel");
const resultMessage = document.getElementById("result-message");

const timerDisplay = document.getElementById("timer-display");
const timerCountdown = document.getElementById("timer-countdown");

const menuToggle = document.getElementById("menu-toggle");
const sidebar = document.getElementById("sidebar");
const sidebarBackdrop = document.getElementById("sidebar-backdrop");

let questions = [];
let selectedAnswers = new Map();
let saveQueues = new Map();

let attemptSubmitted = false;
let attemptExpired = false;
let expiresAt = null;
let timerInterval = null;
let expiryHandling = false;

function showAlert(message) {
    takeAlert.textContent = message;
    takeAlert.hidden = false;
}

function clearAlert() {
    takeAlert.textContent = "";
    takeAlert.hidden = true;
}

function updateSaveStatus(message, isError = false) {
    saveStatus.textContent = message;
    saveStatus.classList.toggle("error", isError);
}

function getSelectedOptionIds(questionId) {
    return selectedAnswers.get(Number(questionId)) || [];
}

function updateSelectedAnswer(questionId, optionIds) {
    selectedAnswers.set(Number(questionId), optionIds);
}

function parseServerDate(dateValue) {
    if (!dateValue) return null;

    let normalizedDate = String(dateValue);

    // Backend timestamps created with datetime.utcnow() have no timezone.
    // Interpret those timestamps as UTC.
    if (
        !normalizedDate.endsWith("Z") &&
        !/[+-]\d{2}:\d{2}$/.test(normalizedDate)
    ) {
        normalizedDate += "Z";
    }

    const parsedDate = new Date(normalizedDate);

    return Number.isNaN(parsedDate.getTime()) ? null : parsedDate;
}

function formatTime(seconds) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainingSeconds = seconds % 60;

    const formattedMinutes = String(minutes).padStart(2, "0");
    const formattedSeconds = String(remainingSeconds).padStart(2, "0");

    if (hours > 0) {
        return (
            `${String(hours).padStart(2, "0")}:` +
            `${formattedMinutes}:${formattedSeconds}`
        );
    }

    return `${formattedMinutes}:${formattedSeconds}`;
}

function displayNoTimeLimit() {
    timerDisplay.classList.remove("warning", "expired");
    timerCountdown.textContent = "No time limit";
}

function startCountdown(expiryValue) {
    expiresAt = parseServerDate(expiryValue);

    if (!expiresAt) {
        displayNoTimeLimit();
        return;
    }

    updateCountdown();

    if (timerInterval) {
        clearInterval(timerInterval);
    }

    timerInterval = setInterval(updateCountdown, 1000);
}

function updateCountdown() {
    if (!expiresAt || attemptSubmitted || attemptExpired) return;

    const remainingMilliseconds = expiresAt.getTime() - Date.now();
    const remainingSeconds = Math.max(
        0,
        Math.ceil(remainingMilliseconds / 1000)
    );

    timerCountdown.textContent = formatTime(remainingSeconds);

    timerDisplay.classList.toggle(
        "warning",
        remainingSeconds > 0 && remainingSeconds <= 300
    );

    timerDisplay.classList.remove("expired");

    if (remainingSeconds <= 0) {
        clearInterval(timerInterval);
        timerInterval = null;

        handleExpiredAttempt();
    }
}

function stopCountdown() {
    if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
    }
}

function disableQuestionInputs() {
    questionsContainer
        .querySelectorAll("input")
        .forEach((input) => {
            input.disabled = true;
        });

    if (submitButton) {
        submitButton.disabled = true;
    }
}

function getSelectedAnswersPayload() {
    return questions.map((question) => ({
        question_id: Number(question.id),
        selected_option_ids: getSelectedOptionIds(question.id)
    }));
}

function redirectToResults() {
    window.location.href =
        `results.html?attempt_id=${encodeURIComponent(attemptId)}`;
}

async function handleExpiredAttempt() {
    if (expiryHandling || attemptSubmitted) return;

    expiryHandling = true;
    attemptExpired = true;

    stopCountdown();

    timerDisplay.classList.remove("warning");
    timerDisplay.classList.add("expired");
    timerCountdown.textContent = "00:00";

    disableQuestionInputs();

    updateSaveStatus("Time expired", true);
    showAlert(
        "Your quiz time has expired. Your attempt is being finalized."
    );

    try {
        // Requesting the answers endpoint triggers the backend's expiry check.
        // The backend marks the attempt completed when its deadline has passed.
        try {
            await apiRequest(
                `${API.attemptAnswers(attemptId)}` +
                `${queryString({ user_id: currentUser.id })}`
            );
        } catch (error) {
            // The backend may return HTTP 400 after marking the attempt complete.
        }

        // Verify that the backend has finalized the attempt.
        await apiRequest(
            `${API.attemptDetail(attemptId)}` +
            `${queryString({ user_id: currentUser.id })}`
        );

        attemptSubmitted = true;
        redirectToResults();
    } catch (error) {
        expiryHandling = false;

        showAlert(
            "Your time has expired. We could not confirm your attempt's " +
            "completion. Please refresh the page or check My Attempts."
        );

        updateSaveStatus("Could not confirm completion", true);
    }
}

function renderQuestions() {
    questionsContainer.innerHTML = "";

    questions.forEach((question, index) => {
        const questionId = Number(question.id);
        const isMultiple = question.question_type === "multiple_choice";
        const selectedIds = getSelectedOptionIds(questionId);

        const card = document.createElement("article");
        card.className = "question-card";

        const heading = document.createElement("div");
        heading.className = "question-heading";

        const headingContent = document.createElement("div");

        const number = document.createElement("p");
        number.className = "question-number";
        number.textContent = `QUESTION ${index + 1}`;

        const questionText = document.createElement("h2");
        questionText.className = "question-text";
        questionText.textContent = question.question_text;

        headingContent.append(number, questionText);

        const typeLabel = document.createElement("span");
        typeLabel.className = "question-type";
        typeLabel.textContent = isMultiple
            ? "Select all that apply"
            : "Select one";

        heading.append(headingContent, typeLabel);

        const optionsList = document.createElement("div");
        optionsList.className = "options-list";

        (question.options || []).forEach((option) => {
            const label = document.createElement("label");
            label.className = "option-item";

            const input = document.createElement("input");
            input.type = isMultiple ? "checkbox" : "radio";
            input.name = `question-${questionId}`;
            input.value = option.id;
            input.checked = selectedIds.includes(Number(option.id));
            input.disabled = attemptExpired;

            const optionText = document.createElement("span");
            optionText.className = "option-text";
            optionText.textContent = option.option_text;

            input.addEventListener("change", () => {
                if (attemptSubmitted || attemptExpired) return;

                if (expiresAt && Date.now() >= expiresAt.getTime()) {
                    handleExpiredAttempt();
                    return;
                }

                let updatedIds;

                if (isMultiple) {
                    updatedIds = Array.from(
                        optionsList.querySelectorAll("input:checked")
                    ).map((element) => Number(element.value));
                } else {
                    updatedIds = input.checked
                        ? [Number(input.value)]
                        : [];
                }

                updateSelectedAnswer(questionId, updatedIds);
                saveAnswer(questionId, updatedIds);
            });

            label.append(input, optionText);
            optionsList.appendChild(label);
        });

        card.append(heading, optionsList);
        questionsContainer.appendChild(card);
    });

    questionCount.textContent =
        `${questions.length} question${questions.length === 1 ? "" : "s"}`;
}

async function saveAnswer(questionId, selectedOptionIds) {
    if (attemptSubmitted || attemptExpired) return;

    if (expiresAt && Date.now() >= expiresAt.getTime()) {
        handleExpiredAttempt();
        return;
    }

    const path =
        `${API.attemptAnswers(attemptId)}` +
        `${queryString({ user_id: currentUser.id })}`;

    const previousSave = saveQueues.get(questionId) || Promise.resolve();

    const nextSave = previousSave
        .catch(() => { })
        .then(async () => {
            if (attemptSubmitted || attemptExpired) return;

            updateSaveStatus("Saving your answer...");

            await apiRequest(path, {
                method: "PUT",
                body: {
                    question_id: questionId,
                    selected_option_ids: selectedOptionIds
                }
            });

            updateSaveStatus("All changes saved");
        });

    saveQueues.set(questionId, nextSave);

    try {
        await nextSave;
    } catch (error) {
        if (
            expiresAt &&
            Date.now() >= expiresAt.getTime()
        ) {
            handleExpiredAttempt();
            return;
        }

        updateSaveStatus(
            "Could not save an answer. Please try again.",
            true
        );

        showAlert(error.message || "An answer could not be saved.");
    }
}

async function loadAttempt() {
    if (!currentUser || !currentUser.id) {
        throw new Error(
            "Your account session could not be found. Please log in again."
        );
    }

    if (!quizId || !attemptId) {
        throw new Error(
            "The quiz or attempt ID is missing from the page URL."
        );
    }

    // Retrieve the attempt's original expiry time from the user's attempts.
    const attemptsData = await apiRequest(
        API.userAttempts(currentUser.id)
    );

    const attempts = Array.isArray(attemptsData)
        ? attemptsData
        : attemptsData.attempts || [];

    const currentAttempt = attempts.find(
        (attempt) => Number(attempt.id) === Number(attemptId)
    );

    if (!currentAttempt) {
        throw new Error(
            "This quiz attempt could not be found in your account."
        );
    }

    if (currentAttempt.is_completed) {
        redirectToResults();
        return;
    }

    // Start from the backend expiry timestamp, not a new duration.
    startCountdown(currentAttempt.expires_at);

    if (expiresAt && Date.now() >= expiresAt.getTime()) {
        await handleExpiredAttempt();
        return;
    }

    const questionsPath =
        `${API.takeAttempt(quizId)}` +
        `${queryString({
            user_id: currentUser.id,
            attempt_id: attemptId
        })}`;

    const answersPath =
        `${API.attemptAnswers(attemptId)}` +
        `${queryString({ user_id: currentUser.id })}`;

    const [questionsData, answersData] = await Promise.all([
        apiRequest(questionsPath),
        apiRequest(answersPath)
    ]);

    questions = Array.isArray(questionsData)
        ? questionsData
        : questionsData.questions || [];

    if (!questions.length) {
        throw new Error(
            "This quiz does not contain any available questions."
        );
    }

    const savedAnswers = answersData.answers || [];

    savedAnswers.forEach((answer) => {
        selectedAnswers.set(
            Number(answer.question_id),
            (answer.selected_option_ids || []).map(Number)
        );
    });

    questions.forEach((question) => {
        if (!selectedAnswers.has(Number(question.id))) {
            selectedAnswers.set(Number(question.id), []);
        }
    });

    renderQuestions();

    submitSection.hidden = false;

    updateSaveStatus("Your attempt is ready");

    // Check again in case the deadline passed while questions were loading.
    if (expiresAt && Date.now() >= expiresAt.getTime()) {
        handleExpiredAttempt();
    }
}

async function submitQuiz() {
    if (attemptSubmitted || attemptExpired) return;

    if (expiresAt && Date.now() >= expiresAt.getTime()) {
        handleExpiredAttempt();
        return;
    }

    const unansweredCount = questions.filter((question) => {
        return getSelectedOptionIds(question.id).length === 0;
    }).length;

    const confirmation = unansweredCount
        ? `You have ${unansweredCount} unanswered question(s). Submit anyway?`
        : "Are you sure you want to submit this quiz?";

    if (!window.confirm(confirmation)) return;

    submitButton.disabled = true;
    submitButton.textContent = "Submitting...";

    clearAlert();
    updateSaveStatus("Submitting your attempt...");

    try {
        await Promise.all(saveQueues.values());

        if (expiresAt && Date.now() >= expiresAt.getTime()) {
            handleExpiredAttempt();
            return;
        }

        const result = await apiRequest(API.submitAttempt(attemptId), {
            method: "POST",
            body: {
                answers: getSelectedAnswersPayload()
            }
        });

        attemptSubmitted = true;
        stopCountdown();

        questionsContainer.hidden = true;
        submitSection.hidden = true;
        resultPanel.hidden = false;

        if (typeof result.score === "number") {
            resultMessage.textContent =
                `Your score is ${result.score}%. You answered ` +
                `${result.total_questions} question(s) in this attempt.`;
        } else {
            resultMessage.textContent =
                "Your answers have been received successfully.";
        }

        updateSaveStatus("Attempt submitted successfully");
    } catch (error) {
        if (
            expiresAt &&
            Date.now() >= expiresAt.getTime()
        ) {
            handleExpiredAttempt();
            return;
        }

        showAlert(
            error.message || "Your attempt could not be submitted."
        );

        submitButton.disabled = false;
        submitButton.textContent = "Submit Quiz";

        updateSaveStatus("Submission failed", true);
    }
}

function closeSidebar() {
    sidebar.classList.remove("open");
    sidebarBackdrop.classList.remove("active");
    menuToggle.setAttribute("aria-expanded", "false");
}

menuToggle.addEventListener("click", () => {
    const isOpen = sidebar.classList.toggle("open");

    sidebarBackdrop.classList.toggle("active", isOpen);

    menuToggle.setAttribute("aria-expanded", String(isOpen));
});

sidebarBackdrop.addEventListener("click", closeSidebar);

if (submitButton) {
    submitButton.addEventListener("click", submitQuiz);
}

if (!currentUser || !currentUser.id) {
    showAlert("Your session has expired. Please log in again.");
} else {
    loadAttempt().catch((error) => {
        questionsContainer.innerHTML = "";
        questionCount.textContent = "Unable to load questions";

        showAlert(error.message || "The quiz could not be loaded.");

        updateSaveStatus("Unable to load attempt", true);
    });
}
