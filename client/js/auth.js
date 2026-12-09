const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const passwordForm = document.getElementById('password-form');
if (loginForm) {
  if (getStoredUser()) window.location.replace(APP_HOME);
  loginForm.addEventListener('submit', async (event) => {
    event.preventDefault(); const alert = document.getElementById('form-alert'); clearMessage(alert);
    const email = document.getElementById('email').value.trim(); const password = document.getElementById('password').value;
    if (!email || !password) return showMessage(alert, 'Enter both your email and password.', 'error');
    const button = document.getElementById('submit-button'); setButtonBusy(button, true, 'Signing in…');
    try {
      const data = await apiRequest(API.login, {method:'POST', body:{email,password}});
      const user = data?.user || data;
      if (!user?.id) throw new Error('The login response did not contain a user ID. Check the login response in Swagger.');
      saveUser(user); window.location.replace(APP_HOME);
    } catch (error) { showMessage(alert,error.message,'error'); setButtonBusy(button,false); }
  });
}
if (registerForm) registerForm.addEventListener('submit', async (event) => {
  event.preventDefault(); const alert=document.getElementById('form-alert'); clearMessage(alert);
  const name=document.getElementById('name').value.trim(), email=document.getElementById('email').value.trim(), password=document.getElementById('password').value, confirm=document.getElementById('confirm-password').value;
  if(name.length<2) return showMessage(alert,'Name must contain at least 2 characters.','error');
  if(password.length<8) return showMessage(alert,'Password must contain at least 8 characters.','error');
  if(new TextEncoder().encode(password).length>72) return showMessage(alert,'Password cannot exceed 72 bytes.','error');
  if(password!==confirm) return showMessage(alert,'The passwords do not match.','error');
  const button=document.getElementById('submit-button'); setButtonBusy(button,true,'Creating account…');
  try { await apiRequest(API.register,{method:'POST',body:{name,email,password}}); showMessage(alert,'Account created successfully. Redirecting to sign in…','success'); setTimeout(()=>window.location.href='index.html',1100); }
  catch(error){showMessage(alert,error.message,'error');setButtonBusy(button,false);}
});
if (passwordForm) {
  const user=getStoredUser(); if(user?.email) document.getElementById('email').value=user.email;
  passwordForm.addEventListener('submit',async(event)=>{
    event.preventDefault();const alert=document.getElementById('form-alert');clearMessage(alert);
    const email=document.getElementById('email').value.trim(),current_password=document.getElementById('current-password').value,new_password=document.getElementById('new-password').value,confirm=document.getElementById('confirm-password').value;
    if(new_password.length<8)return showMessage(alert,'New password must contain at least 8 characters.','error');
    if(new TextEncoder().encode(new_password).length>72)return showMessage(alert,'New password cannot exceed 72 bytes.','error');
    if(new_password!==confirm)return showMessage(alert,'The new passwords do not match.','error');
    const button=document.getElementById('submit-button');setButtonBusy(button,true,'Updating…');
    try{await apiRequest(API.changePassword,{method:'PUT',body:{email,current_password,new_password}});passwordForm.reset();showMessage(alert,'Password changed. You can now sign in with the new password.','success');}
    catch(error){showMessage(alert,error.message,'error');}finally{setButtonBusy(button,false);}
  });
}
