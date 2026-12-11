// Loaded by every page BEFORE its own script (same convention as the base repo).
// A page on 127.0.0.1:5500 talks to 127.0.0.1:5000, a page on localhost:5500 to localhost:5000,
// so the SameSite=Strict login cookie is always sent.
const API = 'http://' + (window.location.hostname || '127.0.0.1') + ':5000/api';

// Escape text before it goes into innerHTML (prevents XSS).
function esc(value) {
  const div = document.createElement('div');
  div.textContent = value;
  return div.innerHTML;
}

function formatDate(value) {
  return new Date(value).toLocaleString();
}

function formatMoney(value) {
  return Number(value).toFixed(2) + ' EGP';
}

// Fills <header id="navbar"> and returns the logged-in user, or null.
// The Admin link is only a convenience: the server checks the role on every admin request.
async function buildNavbar(active) {
  let user = null;
  try {
    const res = await fetch(API + '/users/me', { credentials: 'include' });
    if (res.ok) {
      user = await res.json();
    }
  } catch (err) {
    // backend offline: show the logged-out menu
  }

  let html = '<a class="brand" href="events.html">&#127917; StagePass</a><nav>';
  html += '<a href="events.html"' + (active === 'events' ? ' class="active"' : '') + '>Events</a>';
  if (user) {
    html += '<a href="bookings.html"' + (active === 'bookings' ? ' class="active"' : '') + '>My bookings</a>';
    html += '<a href="profile.html"' + (active === 'profile' ? ' class="active"' : '') + '>Profile</a>';
    if (user.role === 'ADMIN') {
      html += '<a href="admin.html"' + (active === 'admin' ? ' class="active"' : '') + '>Admin</a>';
    }
    html += '<span class="nav-user">' + esc(user.full_name) + '</span>';
    html += '<button type="button" id="logoutButton" class="btn-small">Log out</button>';
  } else {
    html += '<a href="login.html">Log in</a><a href="signup.html">Sign up</a>';
  }
  html += '</nav>';
  document.getElementById('navbar').innerHTML = html;

  const logoutButton = document.getElementById('logoutButton');
  if (logoutButton) {
    logoutButton.addEventListener('click', async () => {
      await fetch(API + '/auth/logout', { method: 'POST', credentials: 'include' });
      window.location.href = 'login.html';
    });
  }
  return user;
}
