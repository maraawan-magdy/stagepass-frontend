const list = document.getElementById('eventList');

buildNavbar('events');

// Draw the small seat graphic in the banner (6 VIP, 8 STANDARD, 10 BALCONY seats).
document.querySelectorAll('.hero-row').forEach((row) => {
  const count = Number(row.dataset.count);
  for (let i = 0; i < count; i++) {
    const seat = document.createElement('i');
    seat.style.animationDelay = (i * 60) + 'ms';
    row.appendChild(seat);
  }
});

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
      card.innerHTML =
        '<div class="photo-wrap"></div>' +
        '<div class="card-body">' +
        '<span class="badge badge-' + esc(ev.status) + '">' + esc(ev.status) + '</span>' +
        '<h3>' + esc(ev.title) + '</h3>' +
        '<p class="muted small">' + esc(ev.venue_name) + ' - ' + esc(ev.location) + '</p>' +
        '<p>' + esc(formatDate(ev.event_date)) + '</p>' +
        '<p>Standard seat: <strong>' + esc(formatMoney(ev.base_price)) + '</strong></p>' +
        '<p class="muted small">' + esc(ev.available_seats) + ' seats free</p>' +
        '<a class="button-link" href="event.html?id=' + encodeURIComponent(ev.id) + '">View seat map</a>' +
        '</div>';

      // Event photo: images/event-<id>.jpg. If the file is missing, show the gradient placeholder.
      const wrap = card.querySelector('.photo-wrap');
      const img = document.createElement('img');
      img.className = 'card-img';
      img.alt = ev.title + ' photo';
      img.addEventListener('error', () => {
        img.remove();
        wrap.classList.add('photo', 'photo-' + (Number(ev.id) % 4));
        wrap.textContent = 'Event photo';
      });
      img.src = 'images/event-' + Number(ev.id) + '.jpg';
      wrap.appendChild(img);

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