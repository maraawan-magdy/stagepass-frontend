const list = document.getElementById('eventList');

buildNavbar('events');

async function loadEvents() {
  list.innerHTML = '<p class="muted">Loading events...</p>';
  try {
    const res = await fetch(API + '/events', { credentials: 'include' });
    const data = await res.json().catch(() => []);
    if (!res.ok) {
      throw new Error(data.message || 'Could not load events.');
    }
    if (data.length === 0) {
      list.innerHTML = '<p class="muted">No events yet.</p>';
      return;
    }

    list.innerHTML = '';
    data.forEach((ev, index) => {
      const card = document.createElement('article');
      card.className = 'card';
      card.style.animationDelay = (index * 80) + 'ms';
      // photo placeholder: see .photo-0 ... .photo-3 in style.css to add real photos
      card.innerHTML =
        '<div class="photo photo-' + (ev.id % 4) + '">Event photo</div>' +
        '<div class="card-body">' +
        '<span class="badge badge-' + esc(ev.status) + '">' + esc(ev.status) + '</span>' +
        '<h3>' + esc(ev.title) + '</h3>' +
        '<p class="muted small">' + esc(ev.venue_name) + ' - ' + esc(ev.location) + '</p>' +
        '<p>' + esc(formatDate(ev.event_date)) + '</p>' +
        '<p>Standard seat: <strong>' + esc(formatMoney(ev.base_price)) + '</strong></p>' +
        '<p class="muted small">' + esc(ev.available_seats) + ' seats free</p>' +
        '<a class="button-link" href="event.html?id=' + encodeURIComponent(ev.id) + '">View seat map</a>' +
        '</div>';
      list.appendChild(card);
    });
  } catch (err) {
    const message = err instanceof TypeError
      ? 'Cannot connect to server. Is the backend running?'
      : err.message;
    list.innerHTML = '<p class="error">' + esc(message) + '</p>';
  }
}

loadEvents();
