const form = document.getElementById('loginForm');

form.addEventListener('submit', async (e) => {
  e.preventDefault();

  const email = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value; // never trim passwords
  const emailErr = document.getElementById('loginEmailErr');
  const passErr = document.getElementById('loginPassErr');
  emailErr.textContent = '';
  passErr.textContent = '';

  // validate in the browser first, then show the server's message if it still fails
  if (!email.includes('@')) {
    emailErr.textContent = 'Enter a valid email address.';
    return;
  }
  if (!password) {
    passErr.textContent = 'Enter your password.';
    return;
  }

  try {
    const res = await fetch(API + '/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ email, password })
    });
    const data = await res.json().catch(() => ({}));

    if (res.ok) {
      window.location.href = 'events.html';
      return;
    }
    passErr.textContent = data.message || 'Login failed.';
  } catch (err) {
    passErr.textContent = 'Could not connect to server. Is the backend running?';
  }
});
