// LOGIN
const loginForm = document.getElementById("login-form");

if (loginForm) {
    loginForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;
        const alertBox = document.getElementById("form-alert");
        const submitButton = document.getElementById("submit-button");

        clearMessage(alertBox);

        if (!email || !password) {
            showMessage(alertBox, "Please enter your email and password.", "error");
            return;
        }

        setButtonBusy(submitButton, true, "Signing in...");

        try {
            const response = await apiRequest(API.login, {
                method: "POST",
                body: { email, password }
            });

            if (!response.user) {
                throw new Error("Login response did not contain user information.");
            }

            saveUser(response.user);
            window.location.href = APP_HOME;

        } catch (error) {
            showMessage(alertBox, error.message, "error");
        } finally {
            setButtonBusy(submitButton, false);
        }
    });
}


// REGISTRATION
const registerForm = document.getElementById("register-form");

if (registerForm) {
    registerForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const name = document.getElementById("name").value.trim();
        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;
        const confirmPassword = document.getElementById("confirm-password").value;

        const alertBox = document.getElementById("form-alert");
        const submitButton = document.getElementById("submit-button");

        clearMessage(alertBox);

        if (!name || !email || !password || !confirmPassword) {
            showMessage(alertBox, "Please complete all fields.", "error");
            return;
        }

        if (password.length < 8) {
            showMessage(alertBox, "Password must contain at least 8 characters.", "error");
            return;
        }

        if (password !== confirmPassword) {
            showMessage(alertBox, "Your passwords do not match.", "error");
            return;
        }

        setButtonBusy(submitButton, true, "Creating account...");

        try {
            await apiRequest(API.register, {
                method: "POST",
                body: { name, email, password }
            });

            showMessage(alertBox, "Account created successfully. Please sign in.", "success");

            registerForm.reset();

            setTimeout(() => {
                window.location.href = "login.html";
            }, 1500);

        } catch (error) {
            showMessage(alertBox, error.message, "error");
        } finally {
            setButtonBusy(submitButton, false);
        }
    });
}


// CHANGE PASSWORD
const changePasswordForm = document.getElementById("change-password-form");

if (changePasswordForm) {
    changePasswordForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const currentPassword = document.getElementById("current-password").value;
        const newPassword = document.getElementById("new-password").value;
        const confirmPassword = document.getElementById("confirm-password").value;

        const alertBox = document.getElementById("form-alert");
        const submitButton = document.getElementById("submit-button");

        clearMessage(alertBox);

        // The email comes from the logged-in user's stored information.
        const user = getStoredUser();
        const email = user?.email;

        if (!email) {
            showMessage(
                alertBox,
                "Please sign in before changing your password.",
                "error"
            );
            return;
        }

        if (!currentPassword || !newPassword || !confirmPassword) {
            showMessage(alertBox, "Please complete all fields.", "error");
            return;
        }

        if (newPassword.length < 8) {
            showMessage(
                alertBox,
                "Your new password must contain at least 8 characters.",
                "error"
            );
            return;
        }

        if (newPassword !== confirmPassword) {
            showMessage(alertBox, "Your new passwords do not match.", "error");
            return;
        }

        if (currentPassword === newPassword) {
            showMessage(
                alertBox,
                "Your new password must be different from your current password.",
                "error"
            );
            return;
        }

        setButtonBusy(submitButton, true, "Updating password...");

        try {
            const response = await apiRequest(API.changePassword, {
                method: "PUT",
                body: {
                    email,
                    current_password: currentPassword,
                    new_password: newPassword
                }
            });

            showMessage(
                alertBox,
                response.message || "Password changed successfully.",
                "success"
            );

            changePasswordForm.reset();

        } catch (error) {
            showMessage(alertBox, error.message, "error");
        } finally {
            setButtonBusy(submitButton, false);
        }
    });
}
