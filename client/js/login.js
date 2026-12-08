const loginForm = document.getElementById("login-form");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const formAlert = document.getElementById("form-alert");
const submitButton = document.getElementById("submit-button");

// Already signed in? Skip the login page.
if (sessionStorage.getItem("user")) {
  window.location.replace(HOME_AFTER_LOGIN);
}

function showError(message) {
  formAlert.textContent = message;
  formAlert.hidden = false;
}

function clearFieldErrors() {
  formAlert.hidden = true;
  [emailInput, passwordInput].forEach((input) => {
    input.removeAttribute("aria-invalid");
    document.getElementById(input.id + "-error").textContent = "";
  });
}

function setFieldError(input, message) {
  input.setAttribute("aria-invalid", "true");
  document.getElementById(input.id + "-error").textContent = message;
}

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearFieldErrors();

  const email = emailInput.value.trim();
  const password = passwordInput.value;
  let valid = true;

  if (!email) {
    setFieldError(emailInput, "Enter your email address.");
    valid = false;
  } else if (!/^\S+@\S+\.\S+$/.test(email)) {
    setFieldError(emailInput, "Enter a valid email address, like name@example.com.");
    valid = false;
  }
  if (!password) {
    setFieldError(passwordInput, "Enter your password.");
    valid = false;
  }
  if (!valid) return;

  submitButton.disabled = true;
  submitButton.textContent = "Signing in...";

  try {
    const user = await apiRequest(ENDPOINTS.login, {
      method: "POST",
      body: { email: email, password: password },
    });
    sessionStorage.setItem("user", JSON.stringify(user));
    window.location.href = HOME_AFTER_LOGIN;
  } catch (error) {
    showError(error.message);
    submitButton.disabled = false;
    submitButton.textContent = "Sign in";
  }
});
