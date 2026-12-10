
document.addEventListener("DOMContentLoaded", async () => {
    const user = initProtectedPage();

    if (!user) return;

    const quizId = getParam("id");

    const menuToggle = document.getElementById("menu-toggle");
    const sidebarBackdrop = document.getElementById("sidebar-backdrop");

    const loading = document.getElementById("details-loading");
    const alertBox = document.getElementById("details-alert");
    const detailsCard = document.getElementById("quiz-details-card");

    const startButton = document.getElementById("start-quiz-button");
    const editButton = document.getElementById("edit-quiz-button");

    const editSection = document.getElementById("edit-quiz-section");
    const editForm = document.getElementById("edit-quiz-form");
    const saveButton = document.getElementById("save-quiz-button");
    const cancelButton = document.getElementById("cancel-edit-button");

    const userInitial = document.querySelector("[data-user-initial]");

    const titleInput = document.getElementById("edit-title");
    const descriptionInput = document.getElementById("edit-description");
    const subjectInput = document.getElementById("edit-subject");
    const durationInput = document.getElementById("edit-duration");
    const visibilityInput = document.getElementById("edit-visibility");

    let currentQuiz = null;
    let subjectsLoaded = false;

    if (userInitial) {
        const name = user.name || "Student";
        userInitial.textContent = name.charAt(0).toUpperCase();
    }

    // Sidebar controls
    function setSidebarOpen(open) {
        document.body.classList.toggle("sidebar-collapsed", !open);
        menuToggle.setAttribute("aria-expanded", String(open));
    }

    if (window.innerWidth <= 720) {
        setSidebarOpen(false);
    }

    menuToggle.addEventListener("click", () => {
        const isOpen = !document.body.classList.contains("sidebar-collapsed");
        setSidebarOpen(!isOpen);
    });

    sidebarBackdrop.addEventListener("click", () => {
        setSidebarOpen(false);
    });

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
            setSidebarOpen(false);
        }
    });

    // Validate quiz ID
    if (!quizId || !/^\d+$/.test(quizId)) {
        loading.hidden = true;

        showMessage(
            alertBox,
            "Invalid quiz ID. Return to the dashboard and select a quiz.",
            "error"
        );

        return;
    }

    // Display quiz details
    function displayQuiz(quiz) {
        document.getElementById("quiz-title").textContent = quiz.title;

        document.getElementById("quiz-subject").textContent =
            quiz.subject?.name || "General";

        document.getElementById("quiz-subject-name").textContent =
            quiz.subject?.name || "General";

        document.getElementById("quiz-description").textContent =
            quiz.description || "No description has been provided for this quiz.";

        document.getElementById("quiz-duration").textContent =
            formatDuration(quiz.duration_minutes);

        document.getElementById("quiz-created").textContent =
            formatDate(quiz.created_at);

        const visibility = document.getElementById("quiz-visibility");

        visibility.textContent = quiz.is_public ? "Public quiz" : "Private quiz";
        visibility.classList.toggle("private", !quiz.is_public);

        // Only the quiz owner can see the edit button.
        const isOwner = Number(quiz.user_id) === Number(user.id);

        editButton.hidden = !isOwner;

        detailsCard.hidden = false;
    }

    // Load subjects for the edit form
    async function loadSubjects() {
        if (subjectsLoaded) return;

        subjectInput.innerHTML = "<option value=''>Loading subjects...</option>";

        try {
            const response = await apiRequest("/subjects/");

            const subjects = Array.isArray(response)
                ? response
                : response.items || response.subjects || [];

            if (!subjects.length) {
                subjectInput.innerHTML =
                    "<option value=''>No subjects available</option>";

                throw new Error("No subjects are available.");
            }

            subjectInput.innerHTML = "";

            subjects.forEach((subject) => {
                const option = document.createElement("option");

                option.value = subject.id;
                option.textContent = subject.name;

                subjectInput.appendChild(option);
            });

            subjectsLoaded = true;

        } catch (error) {
            subjectInput.innerHTML =
                "<option value=''>Unable to load subjects</option>";

            throw error;
        }
    }

    // Populate the edit form
    async function openEditForm() {
        if (!currentQuiz) return;

        clearMessage(alertBox);

        try {
            await loadSubjects();

            titleInput.value = currentQuiz.title || "";
            descriptionInput.value = currentQuiz.description || "";
            subjectInput.value = String(currentQuiz.subject_id);
            durationInput.value = currentQuiz.duration_minutes ?? "";
            visibilityInput.value = String(currentQuiz.is_public);

            editSection.hidden = false;

            editSection.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });

        } catch (error) {
            showMessage(
                alertBox,
                error.message || "Unable to load the edit form.",
                "error"
            );
        }
    }

    // Close edit form
    function closeEditForm() {
        editSection.hidden = true;
        editForm.reset();
        clearMessage(alertBox);
    }

    editButton.addEventListener("click", openEditForm);
    cancelButton.addEventListener("click", closeEditForm);

    // Load quiz details
    try {
        const quiz = await apiRequest(
            `/quizzes/${encodeURIComponent(quizId)}${queryString({
                user_id: user.id
            })}`
        );

        currentQuiz = quiz;

        displayQuiz(quiz);

    } catch (error) {
        showMessage(
            alertBox,
            error.message || "Unable to load quiz details.",
            "error"
        );

    } finally {
        loading.hidden = true;
    }

    // Save quiz changes
    editForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        if (!currentQuiz) return;

        clearMessage(alertBox);

        const durationValue = durationInput.value.trim();

        const updatedQuiz = {
            title: titleInput.value.trim(),
            description: descriptionInput.value.trim() || null,
            subject_id: Number(subjectInput.value),
            duration_minutes: durationValue ? Number(durationValue) : null,
            is_public: visibilityInput.value === "true"
        };

        if (!updatedQuiz.subject_id) {
            showMessage(alertBox, "Please select a subject.", "error");
            return;
        }

        if (
            updatedQuiz.duration_minutes !== null &&
            (
                !Number.isInteger(updatedQuiz.duration_minutes) ||
                updatedQuiz.duration_minutes <= 0
            )
        ) {
            showMessage(
                alertBox,
                "Duration must be a positive whole number.",
                "error"
            );

            return;
        }

        setButtonBusy(saveButton, true, "Saving changes...");

        try {
            const updated = await apiRequest(
                `/quizzes/${encodeURIComponent(currentQuiz.id)}${queryString({
                    user_id: user.id
                })}`,
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(updatedQuiz)
                }
            );

            currentQuiz = updated;

            displayQuiz(updated);

            editSection.hidden = true;

            showMessage(
                alertBox,
                "Quiz updated successfully.",
                "success"
            );

        } catch (error) {
            showMessage(
                alertBox,
                error.message || "Unable to update quiz.",
                "error"
            );

        } finally {
            setButtonBusy(saveButton, false);
        }
    });

    // Start quiz attempt
    startButton.addEventListener("click", async () => {
        if (!currentQuiz) return;

        clearMessage(alertBox);

        setButtonBusy(startButton, true, "Starting quiz...");

        try {
            const attempt = await apiRequest(
                `${API.startAttempt(currentQuiz.id)}${queryString({
                    user_id: user.id
                })}`,
                {
                    method: "POST"
                }
            );

            if (!attempt || !attempt.id) {
                throw new Error(
                    "The server did not return a valid quiz attempt."
                );
            }

            window.location.href =
                `take-quiz.html?quiz_id=${encodeURIComponent(currentQuiz.id)}` +
                `&attempt_id=${encodeURIComponent(attempt.id)}`;

        } catch (error) {
            showMessage(
                alertBox,
                error.message || "Unable to start this quiz.",
                "error"
            );

            setButtonBusy(startButton, false);
        }
    });
});
