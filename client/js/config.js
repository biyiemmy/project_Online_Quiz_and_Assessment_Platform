// Backend address
const API_BASE_URL = "http://127.0.0.1:8000";

// Backend endpoint paths
const ENDPOINTS = {
  login: "/auth/login",
  register: "/auth/register",
  changePassword: "/auth/change-password",
  quizzes: "/quizzes",
};

// Page to open after successful login
const HOME_AFTER_LOGIN = "quizzes.html";