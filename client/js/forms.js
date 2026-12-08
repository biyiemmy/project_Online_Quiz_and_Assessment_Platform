// Helpers shared by the register and change-password pages.
function showFormAlert(element, message, type) {
  element.textContent = message;
  element.className = "alert alert-" + type;
  element.hidden = false;
}

function clearFormErrors(form, alertElement) {
  alertElement.hidden = true;
  form.querySelectorAll("input").forEach((input) => {
    input.removeAttribute("aria-invalid");
    const error = document.getElementById(input.id + "-error");
    if (error) error.textContent = "";
  });
}

function setFieldError(input, message) {
  input.setAttribute("aria-invalid", "true");
  document.getElementById(input.id + "-error").textContent = message;
}

function isValidEmail(value) {
  return /^\S+@\S+\.\S+$/.test(value);
}
