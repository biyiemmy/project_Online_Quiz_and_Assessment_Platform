
/* PUBLICA AI: CREATE QUIZ */

const currentUser = initProtectedPage();

const createQuizForm = document.getElementById("create-quiz-form");
const subjectSelect = document.getElementById("subject-id");
const submitButton = document.getElementById("submit-button");
const alertBox = document.getElementById("form-alert");

async function loadSubjects() {
    try {
        const subjects = await apiRequest(API.subjects);

        if (!Array.isArray(subjects)) {
            throw new Error("The subjects response has an invalid format.");
        }

        subjectSelect.innerHTML = "";

        if (subjects.length === 0) {
            subjectSelect.innerHTML =
                '<option value="">No subjects available</option>';

            submitButton.disabled = true;

            showMessage(
                alertBox,
                "There are no subjects available. Please add a subject before creating a quiz.",
                "error"
            );

            return;
        }

        const defaultOption = document.createElement("option");
        defaultOption.value = "";
        defaultOption.textContent = "Select a subject";
        subjectSelect.appendChild(defaultOption);

        subjects.forEach((subject) => {
            const option = document.createElement("option");
            option.value = subject.id;
            option.textContent = subject.name;
            subjectSelect.appendChild(option);
        });

        submitButton.disabled = false;

    } catch (error) {
        subjectSelect.innerHTML =
            '<option value="">Unable to load subjects</option>';

        submitButton.disabled = true;

        showMessage(alertBox, error.message, "error");
    }
}

if (currentUser && createQuizForm) {
    loadSubjects();

    createQuizForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        clearMessage(alertBox);

        const title = document.getElementById("title").value.trim();
        const description =
            document.getElementById("description").value.trim();

        const subjectId = Number(subjectSelect.value);

        const durationValue =
            document.getElementById("duration").value.trim();

        const isPublic =
            document.getElementById("is-public").checked;

        if (title.length < 3 || title.length > 200) {
            showMessage(
                alertBox,
                "Quiz title must contain between 3 and 200 characters.",
                "error"
            );
            return;
        }

        if (!subjectId || !Number.isInteger(subjectId) || subjectId < 1) {
            showMessage(
                alertBox,
                "Please select a valid subject.",
                "error"
            );
            return;
        }

        let durationMinutes = null;

        if (durationValue !== "") {
            durationMinutes = Number(durationValue);

            if (
                !Number.isInteger(durationMinutes) ||
                durationMinutes < 1
            ) {
                showMessage(
                    alertBox,
                    "Duration must be a positive whole number of minutes.",
                    "error"
                );
                return;
            }
        }

        const quizData = {
            title,
            description: description || null,
            subject_id: subjectId,
            is_public: isPublic,
            duration_minutes: durationMinutes
        };

        const endpoint =
            `${API.quizzes}?user_id=${encodeURIComponent(currentUser.id)}`;

        setButtonBusy(submitButton, true, "Creating Quiz...");

        try {
            const response = await apiRequest(endpoint, {
                method: "POST",
                body: quizData
            });

            if (!response || !response.id) {
                throw new Error(
                    "The quiz was created, but the server did not return its ID."
                );
            }

            showMessage(
                alertBox,
                `Quiz "${response.title}" created successfully! Opening the question editor...`,
                "success"
            );

            window.location.href =
                `add-questions.html?quiz_id=${encodeURIComponent(response.id)}`;

        } catch (error) {
            showMessage(alertBox, error.message, "error");
            setButtonBusy(submitButton, false);
        }
    });
}
