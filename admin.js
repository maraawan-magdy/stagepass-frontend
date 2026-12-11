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

// Builds a table. Each cell is already-escaped HTML.
function tableHtml(headers, rows) {
  let html = '<table><tr>' + headers.map((h) => '<th>' + esc(h) + '</th>').join('') + '</tr>';
  rows.forEach((cells) => { html += '<tr>' + cells.map((c) => '<td>' + c + '</td>').join('') + '</tr>'; });
  return html + '</table>';
}

function fillSelect(select, events) {
  select.innerHTML = events.map((ev) => '<option value="' + esc(ev.id) + '">' + esc(ev.title) + '</option>').join('');
}

async function loadEvents() {
  const { res, data } = await send('/events', 'GET');
  if (!res.ok) {
    return;
  }
  document.getElementById('eventsTable').innerHTML = tableHtml(
    ['Title', 'Date', 'Status', 'Actions'],
    data.map((ev) => [
      esc(ev.title), esc(formatDate(ev.event_date)), esc(ev.status),
      '<button class="btn-small" data-id="' + esc(ev.id) + '" data-action="COMPLETED">Complete</button> ' +
      '<button class="btn-small" data-id="' + esc(ev.id) + '" data-action="CANCELLED">Cancel</button> ' +
      '<button class="btn-small" data-id="' + esc(ev.id) + '" data-action="DELETE">Delete</button>'
    ])
  );
  fillSelect(document.getElementById('bookingsEvent'), data);
}

async function loadVenues() {
  const { res, data } = await send('/admin/venues', 'GET');
  if (res.ok) {
    document.getElementById('eventVenue').innerHTML = data.venues
      .map((v) => '<option value="' + esc(v.id) + '">' + esc(v.name) + ' (' + esc(v.seats) + ' seats)</option>').join('');
  }
}

document.getElementById('eventsTable').addEventListener('click', async (e) => {
  const button = e.target.closest('button[data-id]');
  if (!button) {
    return;
  }
  const id = button.dataset.id;
  const action = button.dataset.action;
  const result = action === 'DELETE'
    ? await send('/admin/events/' + id, 'DELETE')
    : await send('/admin/events/' + id, 'PUT', { status: action });
  showMessage(result.data.message || 'Done', result.res.ok ? 'good' : 'bad');
  loadEvents();
});

async function loadBookings() {
  const id = document.getElementById('bookingsEvent').value;
  const { res, data } = await send('/admin/events/' + id + '/bookings', 'GET');
  const wrap = document.getElementById('bookingsTable');
  if (!res.ok) {
    showMessage(data.message || 'Could not load bookings.', 'bad');
    return;
  }
  wrap.innerHTML = data.count === 0 ? '<p class="muted">No bookings for this event.</p>' : tableHtml(
    ['Attendee', 'Seats', 'Total', 'Booking', 'Attendance', 'Action'],
    data.bookings.map((b) => [
      esc(b.full_name) + '<br><span class="muted small">' + esc(b.email) + '</span>',
      esc(b.seats.join(', ')), esc(formatMoney(b.total_amount)), esc(b.booking_status), esc(b.attendance_status),
      b.booking_status === 'CONFIRMED'
        ? '<button class="btn-small" data-booking="' + esc(b.booking_id) + '" data-status="CONFIRMED">Confirm attendance</button> ' +
          '<button class="btn-small" data-booking="' + esc(b.booking_id) + '" data-status="ABSENT">Absent</button>'
        : ''
    ])
  );
}

document.getElementById('bookingsTable').addEventListener('click', async (e) => {
  const button = e.target.closest('button[data-booking]');
  if (!button) {
    return;
  }
  const { res, data } = await send('/admin/bookings/' + button.dataset.booking + '/attendance', 'PATCH',
    { attendance_status: button.dataset.status });
  showMessage(data.message || 'Done', res.ok ? 'good' : 'bad');
  loadBookings();
});

document.getElementById('loadBookings').addEventListener('click', loadBookings);

document.getElementById('loadCapacity').addEventListener('click', async () => {
  const id = document.getElementById('bookingsEvent').value;
  const { res, data } = await send('/admin/events/' + id + '/capacity', 'GET');
  if (!res.ok) {
    showMessage(data.message || 'Could not load capacity.', 'bad');
    return;
  }
  document.getElementById('capacityTable').innerHTML = tableHtml(
    ['Total seats', 'Available', 'Active holds', 'Expired holds', 'Booked'],
    [[esc(data.total), esc(data.available), esc(data.active_holds), esc(data.expired_holds), esc(data.booked)]]
  );
});

document.getElementById('eventForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const title = document.getElementById('eventTitleInput').value.trim();
  const event_date = document.getElementById('eventDateInput').value;
  const base_price = Number(document.getElementById('eventPriceInput').value);
  const venue_id = Number(document.getElementById('eventVenue').value);
  if (!title || !event_date || !(base_price >= 0)) {
    showMessage('Enter a title, a date and a price.', 'bad');
    return;
  }
  const { res, data } = await send('/admin/events', 'POST', { venue_id, title, event_date, base_price });
  showMessage(data.message || 'Could not create event.', res.ok ? 'good' : 'bad');
  loadEvents();
});

document.getElementById('venueForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = document.getElementById('venueName').value.trim();
  const location = document.getElementById('venueLocation').value.trim();
  // each line "A,VIP,8" becomes { label: 'A', tier: 'VIP', seats: 8 }
  const rows = document.getElementById('venueRows').value.split('\n')
    .map((line) => line.trim()).filter((line) => line !== '')
    .map((line) => {
      const parts = line.split(',');
      return { label: (parts[0] || '').trim(), tier: (parts[1] || '').trim(), seats: Number(parts[2]) };
    });
  if (!name || !location || rows.length === 0) {
    showMessage('Enter a name, a location and at least one row.', 'bad');
    return;
  }
  const { res, data } = await send('/admin/venues', 'POST', { name, location, rows });
  showMessage(data.message || 'Could not create venue.', res.ok ? 'good' : 'bad');
  loadVenues();
});

async function start() {
  const user = await buildNavbar('admin');
  if (!user) {
    window.location.href = 'login.html';
    return;
  }
  if (user.role !== 'ADMIN') {
    document.querySelector('.navbar').insertAdjacentHTML('afterend', '<p class="page error">Admins only.</p>');
    return;
  }
  document.getElementById('adminMain').hidden = false;
  loadEvents();
  loadVenues();
}
start();
