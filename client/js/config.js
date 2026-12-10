
// Change this if your FastAPI server uses a different host or port.
const API_BASE_URL = "http://127.0.0.1:8000";
const APP_HOME = "quizzes.html";
const APP_USER_KEY = "quiz_platform_user";

const API = {
    register: "/auth/register",
    login: "/auth/login",
    changePassword: "/auth/change-password",
    subjects: "/subjects/",
    quizzes: "/quizzes/",
    leaderboard: "/leaderboard/",
    quizLeaderboard: (quizId) => `/leaderboard/${quizId}`,
    analyticsOverview: "/analytics/overview",
    studentAnalytics: (userId) => `/analytics/students/${userId}`,
    quizAnalytics: (quizId) => `/analytics/quizzes/${quizId}`,
    quizQuestions: (quizId) => `/quizzes/${quizId}/questions`,
    startAttempt: (quizId) => `/quizzes/${quizId}/attempts`,
    takeAttempt: (quizId) => `/quizzes/${quizId}/take`,
    attemptAnswers: (attemptId) => `/quizzes/attempts/${attemptId}/answers`,
    submitAttempt: (attemptId) => `/quizzes/attempts/${attemptId}/submit`,
    userAttempts: (userId) => `/quizzes/users/${userId}/attempts`,
    attemptDetail: (attemptId) => `/quizzes/attempts/${attemptId}`,
    opentdbCategories: "/opentdb/categories",
    opentdbQuestions: "/opentdb/questions",
    uploadQuiz: "/admin/upload-quiz"
};
