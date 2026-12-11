const list = document.getElementById('bookingList');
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
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await res.json().catch(() => ({}));
  return { res, data };
}

function drawBooking(b) {
  const card = document.createElement('article');
  card.className = 'booking';
  const upcoming = new Date(b.event_date) > new Date(); // only hides the button; the server enforces it

  let html = '<h3>' + esc(b.event_title) + '</h3>' +
    '<p class="muted small">' + esc(b.venue_name) + ' - ' + esc(formatDate(b.event_date)) + '</p>' +
    '<p>Seats: <strong>' + esc(b.seats.join(', ')) + '</strong> - ' + esc(formatMoney(b.total_amount)) + '</p>' +
    '<span class="badge badge-' + esc(b.booking_status) + '">' + esc(b.booking_status) + '</span> ' +
    '<span class="badge badge-' + esc(b.attendance_status) + '">Attendance: ' + esc(b.attendance_status) + '</span>';

  if (b.booking_status === 'CONFIRMED' && upcoming) {
    html += '<p><button type="button" class="cancel-button">Cancel booking</button></p>';
  }
  if (b.can_review) {
    html += '<form class="review-form"><div class="input-group"><label>Rating</label>' +
      '<select class="rating"><option>5</option><option>4</option><option>3</option><option>2</option><option>1</option></select></div>' +
      '<div class="input-group"><label>Your review</label><textarea class="comment" rows="3" maxlength="500"></textarea>' +
      '<span class="error"></span></div><button type="submit">Send review</button></form>';
  } else if (b.booking_status === 'CONFIRMED' && b.attendance_status === 'PENDING') {
    html += '<p class="muted small">Staff confirm your attendance at the venue. Then you can review.</p>';
  }
  card.innerHTML = html;

  const cancel = card.querySelector('.cancel-button');
  if (cancel) {
    cancel.addEventListener('click', async () => {
      if (!window.confirm('Cancel this booking?')) {
        return;
      }
      const { res, data } = await send('/bookings/' + b.booking_id + '/cancel', 'PATCH');
      showMessage(data.message || 'Done', res.ok ? 'good' : 'bad');
      loadBookings();
    });
  }

  const form = card.querySelector('.review-form');
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const comment = form.querySelector('.comment').value.trim();
      const error = form.querySelector('.error');
      error.textContent = '';
      if (!comment) {
        error.textContent = 'Write a short review.';
        return;
      }
      const rating = Number(form.querySelector('.rating').value);
      const { res, data } = await send('/reviews', 'POST', { booking_id: b.booking_id, rating, comment });
      showMessage(data.message || 'Done', res.ok ? 'good' : 'bad');
      loadBookings();
    });
  }
  return card;
}

async function loadBookings() {
  list.innerHTML = '<p class="muted">Loading...</p>';
  try {
    const { res, data } = await send('/bookings/my', 'GET');
    if (!res.ok) {
      throw new Error(data.message || 'Could not load bookings.');
    }
    list.innerHTML = data.count === 0 ? '<p class="muted">No bookings yet. <a href="events.html">Find an event</a>.</p>' : '';
    data.bookings.forEach((b) => list.appendChild(drawBooking(b)));
  } catch (err) {
    list.innerHTML = '<p class="error">' + esc(err instanceof TypeError ? 'Cannot connect to server. Is the backend running?' : err.message) + '</p>';
  }
}

async function start() {
  const user = await buildNavbar('bookings');
  if (!user) {
    window.location.href = 'login.html';
    return;
  }
  loadBookings();
}
start();
