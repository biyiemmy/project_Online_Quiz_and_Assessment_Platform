const registerForm = document.getElementById("register-form");
const nameInput = document.getElementById("name");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const confirmInput = document.getElementById("confirm-password");
const formAlert = document.getElementById("form-alert");
const submitButton = document.getElementById("submit-button");

registerForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearFormErrors(registerForm, formAlert);

  const name = nameInput.value.trim();
  const email = emailInput.value.trim();
  const password = passwordInput.value;
  let valid = true;

  if (!name) {
    setFieldError(nameInput, "Enter your full name.");
    valid = false;
  }
  if (!isValidEmail(email)) {
    setFieldError(emailInput, "Enter a valid email address, like name@example.com.");
    valid = false;
  }
  if (password.length < 8) {
    setFieldError(passwordInput, "Use at least 8 characters.");
    valid = false;
  }
  if (confirmInput.value !== password) {
    setFieldError(confirmInput, "The passwords do not match.");
    valid = false;
  }
  if (!valid) return;

  submitButton.disabled = true;
  submitButton.textContent = "Creating account...";

  try {
    await apiRequest(ENDPOINTS.register, {
      method: "POST",
      body: { name: name, email: email, password: password },
    });
    showFormAlert(formAlert, "Account created. Taking you to sign in...", "success");
    setTimeout(() => { window.location.href = "index.html"; }, 1500);
  } catch (error) {
    showFormAlert(formAlert, error.message, "error");
    submitButton.disabled = false;
    submitButton.textContent = "Create account";
  }
});
