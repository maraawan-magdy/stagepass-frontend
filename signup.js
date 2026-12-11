const form = document.getElementById('signupForm');

form.addEventListener('submit', async (e) => {
  e.preventDefault();

  const full_name = document.getElementById('signupName').value.trim();
  const email = document.getElementById('signupEmail').value.trim();
  const password = document.getElementById('signupPassword').value;
  const nameErr = document.getElementById('signupNameErr');
  const emailErr = document.getElementById('signupEmailErr');
  const passErr = document.getElementById('signupPassErr');
  nameErr.textContent = '';
  emailErr.textContent = '';
  passErr.textContent = '';

  // same rules as the server (the server still checks them again)
  if (full_name.length < 2 || full_name.length > 100) {
    nameErr.textContent = 'Name must be 2 to 100 characters.';
    return;
  }
  if (!email.includes('@') || email.length > 150) {
    emailErr.textContent = 'Enter a valid email address.';
    return;
  }
  const strong = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,72}$/;
  if (!strong.test(password)) {
    passErr.textContent = 'Use 8-72 characters with upper case, lower case, a number and a symbol.';
    return;
  }

  try {
    const res = await fetch(API + '/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ full_name, email, password })
    });
    const data = await res.json().catch(() => ({}));

    if (res.ok) {
      window.location.href = 'events.html'; // register already set the login cookie
      return;
    }
    passErr.textContent = data.message || 'Sign up failed.';
  } catch (err) {
    passErr.textContent = 'Could not connect to server. Is the backend running?';
  }
});
