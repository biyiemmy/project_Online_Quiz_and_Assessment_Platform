
/* PUBLICA AI: ADD QUESTIONS */

const currentUser = initProtectedPage();

const params = new URLSearchParams(window.location.search);
const quizId = Number(params.get("quiz_id"));

const quizTitle = document.getElementById("quiz-title");
const quizDescription = document.getElementById("quiz-description");
const questionForm = document.getElementById("question-form");
const questionText = document.getElementById("question-text");
const questionType = document.getElementById("question-type");
const questionTypeHelp = document.getElementById("question-type-help");
const answerInstruction = document.getElementById("answer-instruction");
const optionsContainer = document.getElementById("options-container");
const addOptionButton = document.getElementById("add-option-button");
const saveQuestionButton = document.getElementById("save-question-button");
const questionCount = document.getElementById("question-count");
const savedQuestions = document.getElementById("saved-questions");
const pageAlert = document.getElementById("page-alert");

let optionCounter = 0;
let savedQuestionCount = 0;

function showPageError(message) {
    showMessage(pageAlert, message, "error");
}

function createOption(value = "") {
    optionCounter += 1;

    const option = document.createElement("div");
    option.className = "answer-option";

    const answerInput = document.createElement("input");
    answerInput.type =
        questionType.value === "single_choice" ? "radio" : "checkbox";
    answerInput.name = "correct-answer";
    answerInput.value = optionCounter;
    answerInput.setAttribute("aria-label", "Mark as correct answer");

    const textInput = document.createElement("input");
    textInput.type = "text";
    textInput.className = "option-text";
    textInput.maxLength = 1000;
    textInput.placeholder = `Answer option ${optionCounter}`;
    textInput.value = value;
    textInput.required = true;

    const answerLabel = document.createElement("label");
    answerLabel.textContent = "Correct answer";

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "remove-option-button";
    removeButton.textContent = "Remove";
    removeButton.addEventListener("click", () => {
        if (optionsContainer.children.length <= 2) {
            showPageError("A question must have at least two answer options.");
            return;
        }

        option.remove();
        clearMessage(pageAlert);
    });

    option.append(
        answerInput,
        textInput,
        answerLabel,
        removeButton
    );

    optionsContainer.appendChild(option);
}

function resetOptions() {
    optionsContainer.innerHTML = "";
    optionCounter = 0;

    for (let i = 0; i < 4; i += 1) {
        createOption();
    }
}

function updateQuestionTypeHelp() {
    const isSingleChoice = questionType.value === "single_choice";

    questionTypeHelp.textContent = isSingleChoice
        ? "Learners can select only one correct answer."
        : "Learners can select more than one correct answer.";

    answerInstruction.textContent = isSingleChoice
        ? "Select the radio button beside the correct answer."
        : "Select all checkboxes that represent correct answers.";

    optionsContainer
        .querySelectorAll('input[name="correct-answer"]')
        .forEach((input) => {
            input.type = isSingleChoice ? "radio" : "checkbox";
            input.checked = false;
        });
}

async function loadQuiz() {
    try {
        const endpoint =
            `${API.quizzes}${quizId}?user_id=${encodeURIComponent(currentUser.id)}`;

        const quiz = await apiRequest(endpoint);

        quizTitle.textContent = quiz.title;
        quizDescription.textContent =
            quiz.description || "Add questions to complete your assessment.";

        await loadSavedQuestions();

    } catch (error) {
        showPageError(error.message);
        questionForm.hidden = true;
    }
}

async function loadSavedQuestions() {
    try {
        const questions = await apiRequest(API.quizQuestions(quizId));

        if (!Array.isArray(questions)) {
            throw new Error("The questions response has an invalid format.");
        }

        savedQuestions.innerHTML = "";
        savedQuestionCount = questions.length;
        questionCount.textContent = savedQuestionCount;

        if (questions.length === 0) {
            savedQuestions.innerHTML =
                '<p class="empty-questions">No questions have been added yet.</p>';
            return;
        }

        questions.forEach((question, index) => {
            const card = document.createElement("article");
            card.className = "saved-question-card";

            const heading = document.createElement("h3");
            heading.textContent =
                `${index + 1}. ${question.question_text}`;

            const details = document.createElement("p");
            details.textContent =
                question.question_type === "multiple_choice"
                    ? "Multiple-choice question"
                    : "Single-choice question";

            card.append(heading, details);
            savedQuestions.appendChild(card);
        });

    } catch (error) {
        showPageError(error.message);
    }
}

if (currentUser && questionForm) {
    if (!Number.isInteger(quizId) || quizId < 1) {
        showPageError("A valid quiz ID was not provided. Please create a quiz first.");
        questionForm.hidden = true;
    } else {
        resetOptions();
        loadQuiz();
    }

    addOptionButton.addEventListener("click", () => {
        createOption();
        clearMessage(pageAlert);
    });

    questionType.addEventListener("change", () => {
        updateQuestionTypeHelp();
    });

    questionForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        clearMessage(pageAlert);

        const text = questionText.value.trim();

        if (!text) {
            showPageError("Please enter a question.");
            return;
        }

        const optionElements = [
            ...optionsContainer.querySelectorAll(".answer-option")
        ];

        if (optionElements.length < 2) {
            showPageError("Add at least two answer options.");
            return;
        }

        const options = optionElements.map((element) => {
            const optionText =
                element.querySelector(".option-text").value.trim();

            const isCorrect =
                element.querySelector('input[name="correct-answer"]').checked;

            return {
                option_text: optionText,
                is_correct: isCorrect
            };
        });

        if (options.some((option) => !option.option_text)) {
            showPageError("Please fill in every answer option.");
            return;
        }

        const correctCount =
            options.filter((option) => option.is_correct).length;

        if (
            questionType.value === "single_choice" &&
            correctCount !== 1
        ) {
            showPageError(
                "Select exactly one correct answer for a single-choice question."
            );
            return;
        }

        if (
            questionType.value === "multiple_choice" &&
            correctCount < 2
        ) {
            showPageError(
                "Select at least two correct answers for a multiple-choice question."
            );
            return;
        }

        const questionData = {
            question_text: text,
            question_type: questionType.value,
            options
        };

        setButtonBusy(saveQuestionButton, true, "Saving Question...");

        try {
            await apiRequest(API.quizQuestions(quizId), {
                method: "POST",
                body: questionData
            });

            showMessage(
                pageAlert,
                "Question saved successfully!",
                "success"
            );

            questionForm.reset();
            questionType.value = "single_choice";
            updateQuestionTypeHelp();
            resetOptions();

            await loadSavedQuestions();

        } catch (error) {
            showPageError(error.message);

        } finally {
            setButtonBusy(saveQuestionButton, false);
        }
    });
}
