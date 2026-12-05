const passwordForm = document.getElementById("password-form");
const emailInput = document.getElementById("email");
const currentInput = document.getElementById("current-password");
const newInput = document.getElementById("new-password");
const confirmInput = document.getElementById("confirm-password");
const formAlert = document.getElementById("form-alert");
const submitButton = document.getElementById("submit-button");

// Fill in the email if the person is already signed in.
const savedUser = JSON.parse(sessionStorage.getItem("user") || "null");
if (savedUser && savedUser.email) {
  emailInput.value = savedUser.email;
}

passwordForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearFormErrors(passwordForm, formAlert);

  const email = emailInput.value.trim();
  const currentPassword = currentInput.value;
  const newPassword = newInput.value;
  let valid = true;

  if (!isValidEmail(email)) {
    setFieldError(emailInput, "Enter a valid email address, like name@example.com.");
    valid = false;
  }
  if (!currentPassword) {
    setFieldError(currentInput, "Enter your current password.");
    valid = false;
  }
  if (newPassword.length < 8) {
    setFieldError(newInput, "Use at least 8 characters.");
    valid = false;
  } else if (newPassword === currentPassword) {
    setFieldError(newInput, "Choose a password different from your current one.");
    valid = false;
  }
  if (confirmInput.value !== newPassword) {
    setFieldError(confirmInput, "The passwords do not match.");
    valid = false;
  }
  if (!valid) return;

  submitButton.disabled = true;
  submitButton.textContent = "Saving...";

  try {
    await apiRequest(ENDPOINTS.changePassword, {
      method: "POST",
      body: {
        email: email,
        current_password: currentPassword,
        new_password: newPassword,
      },
    });
    passwordForm.reset();
    showFormAlert(formAlert, "Password changed. Use the new one next time you sign in.", "success");
  } catch (error) {
    showFormAlert(formAlert, error.message, "error");
  }
  submitButton.disabled = false;
  submitButton.textContent = "Change password";
});
