// Change API_BASE_URL if the backend runs on a different address or port.
const API_BASE_URL = "http://127.0.0.1:8000";

// Endpoint paths. Update these to match the backend once it is ready.
const ENDPOINTS = {
  login: "/login",
  register: "/register",
  changePassword: "/change-password",
  quizzes: "/quizzes",
};

// Page to open after a successful login.
const HOME_AFTER_LOGIN = "quizzes.html";
