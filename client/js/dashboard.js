
document.addEventListener("DOMContentLoaded", async () => {
    const user = initProtectedPage();

    if (!user) return;

    const quizList = document.getElementById("quiz-list");
    const quizCount = document.getElementById("quiz-count");
    const quizLoading = document.getElementById("quiz-loading");
    const quizEmpty = document.getElementById("quiz-empty");
    const searchInput = document.getElementById("quiz-search");
    const subjectFilter = document.getElementById("subject-filter");
    const alertBox = document.getElementById("dashboard-alert");
    const userInitial = document.querySelector("[data-user-initial]");

    if (userInitial) {
        userInitial.textContent = userName(user).charAt(0).toUpperCase();
    }

    let quizzes = [];

    function showDashboardMessage(message) {
        alertBox.textContent = message;
        alertBox.hidden = false;
    }

    function renderQuizzes() {
        const searchTerm = searchInput.value.trim().toLowerCase();
        const selectedSubject = subjectFilter.value;

        const filteredQuizzes = quizzes.filter((quiz) => {
            const title = (quiz.title || "").toLowerCase();
            const description = (quiz.description || "").toLowerCase();
            const subjectName = (quiz.subject?.name || "").toLowerCase();

            const matchesSearch =
                title.includes(searchTerm) ||
                description.includes(searchTerm) ||
                subjectName.includes(searchTerm);

            const matchesSubject =
                !selectedSubject ||
                String(quiz.subject_id) === selectedSubject;

            return matchesSearch && matchesSubject;
        });

        quizCount.textContent = filteredQuizzes.length;
        quizList.innerHTML = "";

        if (filteredQuizzes.length === 0) {
            quizEmpty.hidden = false;
            return;
        }

        quizEmpty.hidden = true;

        filteredQuizzes.forEach((quiz) => {
            const card = document.createElement("article");
            card.className = "quiz-card";

            const subjectName = quiz.subject?.name || "General";
            const description =
                quiz.description || "No description provided for this quiz.";

            card.innerHTML = `
                <span class="quiz-subject">
                    ${escapeHTML(subjectName)}
                </span>

                <h3>${escapeHTML(quiz.title)}</h3>

                <p class="quiz-description">
                    ${escapeHTML(description)}
                </p>

                <div class="quiz-meta">
                    <span>
                        Duration: ${escapeHTML(formatDuration(quiz.duration_minutes))}
                    </span>
                    <span>
                        ${quiz.is_public ? "Public quiz" : "Private quiz"}
                    </span>
                </div>

                <div class="quiz-card-actions">
                    <a
                        class="quiz-card-action"
                        href="quiz-details.html?id=${encodeURIComponent(quiz.id)}"
                    >
                        View quiz
                    </a>

                    <button
                        type="button"
                        class="quiz-card-delete"
                        data-quiz-id="${encodeURIComponent(quiz.id)}"
                    >
                        Delete
                    </button>
                </div>
            `;

            quizList.appendChild(card);
        });
    }

    async function deleteQuiz(quizId, button) {
        const quiz = quizzes.find(
            (item) => String(item.id) === String(quizId)
        );

        if (!quiz) return;

        const confirmed = window.confirm(
            `Are you sure you want to delete "${quiz.title}"? This action cannot be undone.`
        );

        if (!confirmed) return;

        button.disabled = true;
        button.textContent = "Deleting...";

        try {
            await apiRequest(
                `${API.quizzes}${quizId}${queryString({ user_id: user.id })}`,
                {
                    method: "DELETE"
                }
            );

            quizzes = quizzes.filter(
                (item) => String(item.id) !== String(quizId)
            );

            renderQuizzes();
            showDashboardMessage("Quiz deleted successfully.");

        } catch (error) {
            showDashboardMessage(
                error.message || "Unable to delete this quiz."
            );

            button.disabled = false;
            button.textContent = "Delete";
        }
    }

    function renderSubjects(subjects) {
        subjects.forEach((subject) => {
            const option = document.createElement("option");
            option.value = subject.id;
            option.textContent = subject.name;
            subjectFilter.appendChild(option);
        });
    }

    quizList.addEventListener("click", async (event) => {
        const deleteButton = event.target.closest(".quiz-card-delete");

        if (!deleteButton) return;

        const quizId = deleteButton.dataset.quizId;

        await deleteQuiz(quizId, deleteButton);
    });

    searchInput.addEventListener("input", renderQuizzes);
    subjectFilter.addEventListener("change", renderQuizzes);

    try {
        const results = await Promise.allSettled([
            apiRequest(`${API.quizzes}${queryString({ user_id: user.id })}`),
            apiRequest(API.subjects)
        ]);

        const quizResult = results[0];
        const subjectResult = results[1];

        if (quizResult.status === "rejected") {
            throw quizResult.reason;
        }

        quizzes = normalizeArray(quizResult.value);

        if (subjectResult.status === "fulfilled") {
            const subjects = normalizeArray(subjectResult.value);
            renderSubjects(subjects);
        }

        renderQuizzes();

    } catch (error) {
        showDashboardMessage(
            error.message || "Unable to load quizzes."
        );

        quizList.innerHTML = "";
        quizEmpty.hidden = true;
        quizCount.textContent = "0";

    } finally {
        quizLoading.hidden = true;
    }
});
