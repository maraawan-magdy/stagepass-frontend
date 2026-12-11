const box = document.getElementById('messageBox');

function showMessage(text, kind) {
  box.textContent = text;
  box.className = 'message show ' + kind;
}

async function send(path, method, body) {
  const res = await fetch(API + path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(body)
  });
  const data = await res.json().catch(() => ({}));
  return { res, data };
}

document.getElementById('profileForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const full_name = document.getElementById('profileName').value.trim();
  const email = document.getElementById('profileEmail').value.trim();
  const err = document.getElementById('profileErr');
  err.textContent = '';
  if (full_name.length < 2 || !email.includes('@')) {
    err.textContent = 'Enter a name (2+ characters) and a valid email.';
    return;
  }
  const { res, data } = await send('/users/me', 'PUT', { full_name, email });
  showMessage(data.message || 'Could not save.', res.ok ? 'good' : 'bad');
});

document.getElementById('passwordForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const current_password = document.getElementById('currentPassword').value;
  const new_password = document.getElementById('newPassword').value;
  const err = document.getElementById('passwordErr');
  err.textContent = '';
  const strong = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,72}$/;
  if (!current_password || !strong.test(new_password)) {
    err.textContent = 'Enter your current password and a strong new one (8-72 characters, upper, lower, number, symbol).';
    return;
  }
  const { res, data } = await send('/auth/change-password', 'PUT', { current_password, new_password });
  showMessage(data.message || 'Could not change password.', res.ok ? 'good' : 'bad');
  if (res.ok) {
    e.target.reset();
  }
});

async function start() {
  const user = await buildNavbar('profile');
  if (!user) {
    window.location.href = 'login.html';
    return;
  }
  document.getElementById('profileName').value = user.full_name;
  document.getElementById('profileEmail').value = user.email;
}
start();
