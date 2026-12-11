const eventId = new URLSearchParams(window.location.search).get('id');
const seatMap = document.getElementById('seatMap');
const box = document.getElementById('messageBox');
const holdButton = document.getElementById('holdButton');
const confirmButton = document.getElementById('confirmButton');
const holdInfo = document.getElementById('holdInfo');

let seats = [];        // every seat the server sent
let selected = [];     // seat ids the user clicked
let held = false;      // true after the server accepted the hold
let timerId = null;
let user = null;
let open = true;       // false when the event is not UPCOMING

function showMessage(text, kind) {
  box.textContent = text;           // textContent, never innerHTML, for server text
  box.className = 'message show ' + kind;
}

async function readJson(res) {
  return res.json().catch(() => ({}));
}

async function loadEvent() {
  const res = await fetch(API + '/events/' + encodeURIComponent(eventId), { credentials: 'include' });
  const ev = await readJson(res);
  if (!res.ok) {
    throw new Error(ev.message || 'Event not found.');
  }
  document.getElementById('eventTitle').textContent = ev.title;
  document.getElementById('eventMeta').textContent =
    ev.venue_name + ' - ' + formatDate(ev.event_date) + ' - ' + ev.status;
  open = ev.status === 'UPCOMING';
  if (!open) {
    showMessage('This event is not open for booking.', 'bad');
  }
}

async function loadSeats() {
  const res = await fetch(API + '/events/' + encodeURIComponent(eventId) + '/seats', { credentials: 'include' });
  const data = await readJson(res);
  if (!res.ok) {
    throw new Error(data.message || 'Could not load seats.');
  }
  seats = data;
  drawSeatMap();
  updateSummary();
}

// Groups the flat seat list into zones (tier) and rows, then draws buttons.
function drawSeatMap() {
  seatMap.innerHTML = '';
  let index = 0;

  ['VIP', 'STANDARD', 'BALCONY'].forEach((tier) => {
    const tierSeats = seats.filter((seat) => seat.tier_name === tier);
    if (tierSeats.length === 0) {
      return;
    }

    const zone = document.createElement('div');
    zone.className = 'zone zone-' + tier;
    const title = document.createElement('p');
    title.className = 'zone-title';
    title.textContent = tier + ' - ' + formatMoney(tierSeats[0].price);
    zone.appendChild(title);

    const rowLabels = [];
    tierSeats.forEach((seat) => {
      if (!rowLabels.includes(seat.row_label)) {
        rowLabels.push(seat.row_label);
      }
    });

    rowLabels.forEach((label) => {
      const row = document.createElement('div');
      row.className = 'row';
      const name = document.createElement('span');
      name.className = 'row-label';
      name.textContent = label;
      row.appendChild(name);

      tierSeats.filter((seat) => seat.row_label === label).forEach((seat) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'seat seat-' + tier;
        button.textContent = seat.seat_number;
        button.title = label + seat.seat_number + ' - ' + formatMoney(seat.price);
        button.style.animationDelay = (index * 10) + 'ms';
        index += 1;

        if (seat.status === 'HELD') {
          button.classList.add('held');
        }
        if (seat.status === 'BOOKED') {
          button.classList.add('booked');
        }
        if (selected.includes(seat.seat_id)) {
          button.classList.add('selected');
        }
        button.disabled = seat.status !== 'AVAILABLE' || held || !open;
        button.addEventListener('click', () => toggleSeat(seat.seat_id, button));
        row.appendChild(button);
      });
      zone.appendChild(row);
    });
    seatMap.appendChild(zone);
  });
}

function toggleSeat(seatId, button) {
  if (selected.includes(seatId)) {
    selected = selected.filter((id) => id !== seatId);
    button.classList.remove('selected');
  } else if (selected.length >= 6) {
    showMessage('You can select at most 6 seats.', 'bad');
  } else {
    selected.push(seatId);
    button.classList.add('selected');
  }
  updateSummary();
}

// The total shown here is only a preview. The server recomputes every price.
function updateSummary() {
  let total = 0;
  seats.forEach((seat) => {
    if (selected.includes(seat.seat_id)) {
      total += Number(seat.price);
    }
  });
  document.getElementById('selectionInfo').textContent =
    selected.length === 0 ? 'No seats selected' : selected.length + ' seat(s) selected';
  document.getElementById('totalAmount').textContent = 'Total: ' + formatMoney(total);
  holdButton.disabled = held || selected.length === 0 || !open;
  confirmButton.disabled = !held;
}

holdButton.addEventListener('click', async () => {
  if (!user) {
    window.location.href = 'login.html';
    return;
  }
  try {
    const res = await fetch(API + '/events/' + encodeURIComponent(eventId) + '/holds', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ seat_ids: selected })
    });
    const data = await readJson(res);

    if (!res.ok) {
      showMessage(data.message || 'Could not hold seats.', 'bad');
      selected = [];
      await loadSeats();
      return;
    }
    held = true;
    drawSeatMap();
    updateSummary();
    document.getElementById('totalAmount').textContent = 'Total: ' + formatMoney(data.total_amount);
    showMessage('Seats held. Confirm before the timer ends.', 'good');
    startTimer(data.seconds_left);
  } catch (err) {
    showMessage('Could not connect to server. Is the backend running?', 'bad');
  }
});

confirmButton.addEventListener('click', async () => {
  try {
    const res = await fetch(API + '/bookings/confirm', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ event_id: Number(eventId), seat_ids: selected })
    });
    const data = await readJson(res);

    if (res.ok) {
      clearInterval(timerId);
      showMessage('Booking confirmed! Total ' + formatMoney(data.total_amount), 'good');
      setTimeout(() => { window.location.href = 'bookings.html'; }, 1500);
      return;
    }
    showMessage(data.message || 'Could not confirm booking.', 'bad');
    if (res.status === 410 || res.status === 409) {
      resetSelection();
    }
  } catch (err) {
    showMessage('Could not connect to server. Is the backend running?', 'bad');
  }
});

function resetSelection() {
  clearInterval(timerId);
  held = false;
  selected = [];
  holdInfo.textContent = '';
  loadSeats();
}

function startTimer(seconds) {
  let left = seconds;
  clearInterval(timerId);
  function tick() {
    const minutes = Math.floor(left / 60);
    const secs = String(left % 60).padStart(2, '0');
    holdInfo.textContent = 'Hold expires in ' + minutes + ':' + secs;
    holdInfo.className = left <= 60 ? 'timer low' : 'timer';
    if (left <= 0) {
      showMessage('Your hold expired. Please choose your seats again.', 'bad');
      resetSelection();
      return;
    }
    left -= 1;
  }
  tick();
  timerId = setInterval(tick, 1000);
}

async function loadReviews() {
  const list = document.getElementById('reviewList');
  try {
    const res = await fetch(API + '/reviews/event/' + encodeURIComponent(eventId), { credentials: 'include' });
    const data = await readJson(res);
    if (!res.ok || data.count === 0) {
      list.innerHTML = '<p class="muted">No reviews yet.</p>';
      return;
    }
    list.innerHTML = '<p>Average rating: <strong>' + esc(data.average_rating) + ' / 5</strong> (' + esc(data.count) + ')</p>';
    data.reviews.forEach((review) => {
      const item = document.createElement('div');
      item.className = 'review';
      item.innerHTML = '<strong>' + esc(review.user_name) + '</strong> ' +
        '<span class="badge badge-UPCOMING">Verified attendee</span> ' + '&#9733;'.repeat(review.rating) +
        '<p>' + esc(review.comment) + '</p>';
      list.appendChild(item);
    });
  } catch (err) {
    list.innerHTML = '<p class="muted">Reviews could not be loaded.</p>';
  }
}

async function start() {
  user = await buildNavbar('events');
  if (!user) {
    showMessage('Log in to hold and book seats.', 'bad');
  }
  try {
    await loadEvent();
    await loadSeats();
  } catch (err) {
    showMessage(err instanceof TypeError ? 'Cannot connect to server. Is the backend running?' : err.message, 'bad');
  }
  loadReviews();
}

start();
