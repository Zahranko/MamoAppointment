// Day calendar: business hours (08:00–17:00) split into two boxed columns,
// shown side by side so the whole day fits without a long scroll. Inside
// each column every half hour is a real bordered box; booked appointments
// are absolutely positioned cards laid on top of that box grid at their real
// pixel offset and height (proportional to duration) — clicking an empty
// half-hour books a new patient into it, clicking a booked card opens the case.
const CALENDAR_START_HOUR = 8;
const CALENDAR_END_HOUR = 17; // exclusive — last bookable hour starts at 16:00
// Rounded to a whole hour so both columns line up on hour boundaries even
// when the business-hours span is odd (e.g. 9 hours splits 5/4, not 4.5/4.5).
const CALENDAR_MID_HOUR = CALENDAR_START_HOUR + Math.round((CALENDAR_END_HOUR - CALENDAR_START_HOUR) / 2);
const CALENDAR_COLUMNS = [
  [CALENDAR_START_HOUR, CALENDAR_MID_HOUR],
  [CALENDAR_MID_HOUR, CALENDAR_END_HOUR]
];
const CALENDAR_SLOT_MINUTES = 30; // one grid row = half an hour
const CALENDAR_ROW_HEIGHT = 46; // px per half-hour row (keeps the old 92px/hour density)
const CALENDAR_PX_PER_MIN = CALENDAR_ROW_HEIGHT / CALENDAR_SLOT_MINUTES;

const dateInput = document.getElementById('calendar-date');
const gridEl = document.getElementById('calendar-grid');
const loadingEl = document.getElementById('calendar-loading');
const errorEl = document.getElementById('calendar-error');
const weekdayEl = document.getElementById('calendar-weekday');

const ICON_CLOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 7v5l3.5 2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const ICON_BUILDING = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="3" width="16" height="18" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M9 21v-4h6v4M8 7h.01M12 7h.01M16 7h.01M8 11h.01M12 11h.01M16 11h.01" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
const ICON_PLUS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

let slots = [];
let sessionDurations = [];
let procedures = [];
let departments = [];
let doctors = [];
let pendingSlotHour = null;
let pendingSlotMinute = '00';
let pendingSlotRoom = 1;

function escapeHtml(value) {
  const div = document.createElement('div');
  div.textContent = value ?? '';
  return div.innerHTML;
}

function setError(message) {
  if (!message) {
    errorEl.hidden = true;
    errorEl.textContent = '';
    return;
  }
  errorEl.hidden = false;
  errorEl.textContent = tError(message);
}

function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function selectedDate() {
  return dateInput.value || todayIso();
}

function formatHour(hour) {
  return `${String(hour).padStart(2, '0')}:00`;
}

function formatTime(hour, minute) {
  return `${String(hour).padStart(2, '0')}:${minute}`;
}

// Returns the set of room numbers (1 and/or 2) already booked at a given minute.
function takenRoomsAtMs(ms) {
  return new Set(slots.filter((s) => {
    const start = new Date(s.appointmentDate).getTime();
    const end = start + s.durationMinutes * 60000;
    return ms >= start && ms < end;
  }).map((s) => s.roomNumber));
}

// Quarter-hour starts inside one half-hour row (:00/:15 or :30/:45) where at
// least one room is still free (< 2 rooms taken).
function freeMinutesInSlot(hour, slotStartMin, dateIso) {
  return [slotStartMin, slotStartMin + 15].filter((min) => {
    const ms = new Date(`${dateIso}T${String(hour).padStart(2, '0')}:${String(min).padStart(2, '0')}:00`).getTime();
    return takenRoomsAtMs(ms).size < 2;
  });
}

// Update room buttons to reflect which rooms are taken at the current minute.
function updateRoomBtns() {
  const ms = new Date(`${selectedDate()}T${formatTime(pendingSlotHour, pendingSlotMinute)}:00`).getTime();
  const taken = takenRoomsAtMs(ms);
  const roomBtns = document.getElementById('booking-room-btns');
  if (!roomBtns) return;

  let firstFree = null;
  roomBtns.querySelectorAll('[data-room]').forEach((btn) => {
    const r = Number(btn.dataset.room);
    btn.disabled = taken.has(r);
    if (!btn.disabled && !firstFree) firstFree = btn;
  });

  // If currently selected room is now taken, switch to first free.
  if (taken.has(pendingSlotRoom) && firstFree) {
    roomBtns.querySelectorAll('[data-room]').forEach((b) => b.classList.remove('booking-min-btn--active'));
    firstFree.classList.add('booking-min-btn--active');
    pendingSlotRoom = Number(firstFree.dataset.room);
  }
}

function renderWeekday(dateIso) {
  const d = new Date(`${dateIso}T00:00:00`);
  weekdayEl.textContent = d.toLocaleDateString(getLang() === 'ar' ? 'ar' : 'en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric'
  });
}

// Below this width the day renders as a single continuous column instead
// of the two side-by-side AM/PM halves — splitting an already-narrow phone
// screen in half made every card too cramped to read, and the boundary
// between the two stacked halves (duplicate "13:00" header) just looked
// like a glitch rather than a deliberate break.
const CALENDAR_MOBILE_BREAKPOINT = 720;
function isMobileLayout() {
  return window.matchMedia(`(max-width: ${CALENDAR_MOBILE_BREAKPOINT}px)`).matches;
}

// Build the inner HTML for one boxed hour-column (its header + the hour
// boxes, open-slot zones and booked cards inside it). bodyMinHeightPx pads
// a shorter column (e.g. a 4-hour half against a 5-hour half) out to match
// the tallest column, so its border/divider runs the full height instead
// of stopping short and leaving a stray gap outside any box. showHeader is
// turned off for the single mobile column — the time range it would show
// is redundant with the page's own weekday/date heading.
function buildColumn(colStart, colEnd, dateIso, bodyMinHeightPx, showHeader = true) {
  const boxes = [];
  const overlays = [];
  const colMinutes = (colEnd - colStart) * 60;

  for (let hour = colStart; hour < colEnd; hour++) {
    for (const slotStartMin of [0, 30]) {
      // The mid-hour line (bottom border of the :00 box) renders dashed so
      // full-hour boundaries stay visually dominant.
      boxes.push(`
        <div class="calendar-hour-box${slotStartMin === 0 ? ' calendar-hour-box--half' : ''}">
          <span class="calendar-hour-box__label">${formatTime(hour, String(slotStartMin).padStart(2, '0'))}</span>
        </div>`);

      if (freeMinutesInSlot(hour, slotStartMin, dateIso).length > 0) {
        const top = ((hour - colStart) * 60 + slotStartMin) * CALENDAR_PX_PER_MIN;
        overlays.push(`
          <button type="button" class="calendar-zone--open" data-hour="${hour}" data-slot-min="${slotStartMin}" style="top:${top}px;height:${CALENDAR_ROW_HEIGHT}px">
            <span class="calendar-zone--open__icon">${ICON_PLUS}</span>
            <span>${t('calendar.openSlot')}</span>
          </button>`);
      }
    }
  }

  slots.forEach((slot) => {
    const start = new Date(slot.appointmentDate);
    const startHour = start.getHours();
    if (startHour < colStart || startHour >= colEnd) return;

    const startMinutes = startHour * 60 + start.getMinutes() - colStart * 60;
    const top = startMinutes * CALENDAR_PX_PER_MIN;
    // Clip to the column's own height — a booking that straddles the
    // midpoint (e.g. starts at 13:00 for 120 min, crossing 14:00) only
    // ever renders in its starting column, so cap it there instead of
    // spilling into/under the next column.
    const maxHeight = colMinutes * CALENDAR_PX_PER_MIN - top - 4;
    const height = Math.max(Math.min(slot.durationMinutes * CALENDAR_PX_PER_MIN - 4, maxHeight), 24);
    const compact = height <= 40 ? ' calendar-slot--compact' : '';
    // Side-by-side layout: room 1 left half, room 2 right half.
    const roomLeft = slot.roomNumber === 2 ? '50%' : '0';
    const roomWidth = 'calc(50% - 2px)';

    const star = slot.description
      ? `<span class="calendar-slot__star" title="${escapeHtml(slot.description).replace(/"/g, '&quot;')}">★</span>`
      : '';

    overlays.push(`
      <div class="calendar-slot--booked${compact}" data-case-id="${slot.id}" data-status="${slot.status}" style="top:${top}px;height:${height}px;left:${roomLeft};width:${roomWidth}">
        <span class="calendar-slot__name">${star}${escapeHtml(slot.name)}</span>
        <span class="calendar-slot__meta">
          <span class="calendar-slot__meta-item">${ICON_CLOCK}${slot.durationMinutes} ${t('manageLists.field.minutes')}</span>
          ${slot.department ? `<span class="calendar-slot__meta-item calendar-slot__meta-item--department">${ICON_BUILDING}${escapeHtml(slot.department)}</span>` : ''}
          <span class="calendar-slot__meta-item">${t(`calendar.room${slot.roomNumber}`)}</span>
        </span>
      </div>`);
  });

  // The grid's last row only marks where each *bookable* hour starts, so the
  // closing boundary (e.g. 17:00) needs its own trailing label — otherwise
  // the column just stops at the last hour without showing where it ends.
  const closingLabel = `<span class="calendar-col__close-label" style="top:${colMinutes * CALENDAR_PX_PER_MIN}px">${formatHour(colEnd)}</span>`;

  const header = showHeader
    ? `<div class="calendar-col__header"><span dir="ltr">${formatHour(colStart)} – ${formatHour(colEnd)}</span></div>`
    : '';

  return `
    <div class="calendar-col" style="--row-h:${CALENDAR_ROW_HEIGHT}px">
      ${header}
      <div class="calendar-col__body" style="min-height:${bodyMinHeightPx}px">${boxes.join('')}${overlays.join('')}${closingLabel}</div>
    </div>`;
}

function renderNowLine(dateIso, columns) {
  gridEl.querySelectorAll('.calendar-now-line').forEach((el) => el.remove());

  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  if (dateIso !== todayStr) return;

  const nowHour = now.getHours();
  const colIndex = columns.findIndex(([colStart, colEnd]) => nowHour >= colStart && nowHour < colEnd);
  if (colIndex === -1) return;

  const [colStart] = columns[colIndex];
  const minutesFromStart = now.getHours() * 60 + now.getMinutes() - colStart * 60;

  const body = gridEl.querySelectorAll('.calendar-col__body')[colIndex];
  const line = document.createElement('div');
  line.className = 'calendar-now-line';
  line.style.top = `${minutesFromStart * CALENDAR_PX_PER_MIN}px`;
  body.appendChild(line);
}

function renderGrid() {
  const dateIso = selectedDate();
  const mobile = isMobileLayout();
  const columns = mobile ? [[CALENDAR_START_HOUR, CALENDAR_END_HOUR]] : CALENDAR_COLUMNS;
  const maxColMinutes = Math.max(...columns.map(([s, e]) => (e - s) * 60));
  const bodyMinHeightPx = maxColMinutes * CALENDAR_PX_PER_MIN;

  gridEl.innerHTML = columns.map(([colStart, colEnd]) => buildColumn(colStart, colEnd, dateIso, bodyMinHeightPx, !mobile)).join('');
  renderNowLine(dateIso, columns);
  renderWeekday(dateIso);

  gridEl.querySelectorAll('[data-hour]').forEach((btn) =>
    btn.addEventListener('click', () => openBookingModal(Number(btn.dataset.hour), Number(btn.dataset.slotMin)))
  );
  gridEl.querySelectorAll('[data-case-id]').forEach((el) =>
    el.addEventListener('click', () => {
      window.location.href = `case.html?id=${el.dataset.caseId}`;
    })
  );
}

async function loadDay() {
  loadingEl.hidden = false;
  gridEl.hidden = true;
  setError(null);

  try {
    slots = await apiGetCalendarDay(selectedDate());
    renderGrid();
    gridEl.hidden = false;
  } catch (err) {
    setError(err.message);
  } finally {
    loadingEl.hidden = true;
  }
}

// ---------- Date navigation ----------

function shiftDate(days) {
  const d = new Date(`${selectedDate()}T00:00:00`);
  d.setDate(d.getDate() + days);
  dateInput.value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  loadDay();
}

dateInput.value = todayIso();
document.getElementById('calendar-prev').addEventListener('click', () => shiftDate(-1));
document.getElementById('calendar-next').addEventListener('click', () => shiftDate(1));
document.getElementById('calendar-today').addEventListener('click', () => {
  dateInput.value = todayIso();
  loadDay();
});
dateInput.addEventListener('change', loadDay);

// ---------- Booking modal ----------

const bookingModal = document.getElementById('booking-modal');
const bookingForm = document.getElementById('booking-form');
const bookingFormError = document.getElementById('booking-form-error');
const bookingSubmit = document.getElementById('booking-form-submit');
const dialSelect = document.getElementById('booking-dial-code');
const durationSelect = document.getElementById('booking-duration');
const procedureSelect = document.getElementById('booking-procedure');
const departmentSelect = document.getElementById('booking-department');
const forwardingDoctorSelect = document.getElementById('booking-forwarding-doctor');
const receivingDoctorSelect = document.getElementById('booking-receiving-doctor');

function renderDialCodes() {
  dialSelect.innerHTML = COUNTRIES.map(
    (country) => `<option value="${country.dialCode}">${country.dialCode} ${country.name}</option>`
  ).join('');
  dialSelect.value = (COUNTRIES.find((c) => c.iso === 'JO') || COUNTRIES[0]).dialCode;
}

async function ensureLookups() {
  if (!sessionDurations.length) sessionDurations = await apiGetSessionDurations();
  if (!procedures.length) procedures = await apiGetProcedures();
  if (!departments.length) departments = await apiGetDepartments();
  if (!doctors.length) doctors = await apiGetDoctors();

  durationSelect.innerHTML = sessionDurations
    .map((d) => `<option value="${d.id}">${d.minutes} ${t('manageLists.field.minutes')}</option>`)
    .join('');

  procedureSelect.innerHTML =
    `<option value="">${t('common.selectOption')}</option>` +
    procedures.map((p) => `<option value="${p.id}">${escapeHtml(p.name)}</option>`).join('');

  departmentSelect.innerHTML =
    `<option value="">${t('common.selectOption')}</option>` +
    departments.map((d) => `<option value="${d.id}">${escapeHtml(d.name)}</option>`).join('');

  const doctorOptions =
    `<option value="">${t('common.selectOption')}</option>` +
    doctors.map((d) => `<option value="${escapeHtml(d.name)}">${escapeHtml(d.name)}</option>`).join('');
  forwardingDoctorSelect.innerHTML = doctorOptions;
  receivingDoctorSelect.innerHTML = doctorOptions;
  if (doctors.length) {
    forwardingDoctorSelect.value = doctors[0].name;
    receivingDoctorSelect.value = doctors[0].name;
  }
}

function setBookingError(message) {
  if (!message) {
    bookingFormError.hidden = true;
    bookingFormError.textContent = '';
    return;
  }
  bookingFormError.hidden = false;
  bookingFormError.textContent = tError(message);
}

function setBookingLoading(isLoading) {
  bookingSubmit.disabled = isLoading;
  bookingSubmit.querySelector('.btn-submit__label').textContent = isLoading ? t('calendar.booking') : t('calendar.book');
  bookingSubmit.querySelector('.btn-submit__spinner').hidden = !isLoading;
}

const bookingTimeHour = document.getElementById('booking-time-hour');
const bookingMinuteBtns = document.getElementById('booking-minute-btns');

bookingMinuteBtns.addEventListener('click', (e) => {
  const btn = e.target.closest('.booking-min-btn');
  if (!btn || btn.disabled) return;
  pendingSlotMinute = btn.dataset.min;
  bookingMinuteBtns.querySelectorAll('.booking-min-btn').forEach((b) =>
    b.classList.toggle('booking-min-btn--active', b === btn)
  );
  bookingTimeHour.textContent = formatTime(pendingSlotHour, pendingSlotMinute);
  updateRoomBtns();
});

const bookingRoomBtns = document.getElementById('booking-room-btns');
bookingRoomBtns.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-room]');
  if (!btn || btn.disabled) return;
  pendingSlotRoom = Number(btn.dataset.room);
  bookingRoomBtns.querySelectorAll('[data-room]').forEach((b) =>
    b.classList.toggle('booking-min-btn--active', b === btn)
  );
});

async function openBookingModal(hour, slotStartMin = 0) {
  pendingSlotHour = hour;
  bookingForm.reset();
  setBookingError(null);
  renderDialCodes();

  // Only the two quarter-hour starts inside the clicked half-hour row are
  // offered; the other hour-half's minute buttons stay disabled.
  const freeMinutes = freeMinutesInSlot(hour, slotStartMin, selectedDate());
  const defaultMin = String(freeMinutes.length > 0 ? freeMinutes[0] : slotStartMin).padStart(2, '0');
  pendingSlotMinute = defaultMin;

  bookingMinuteBtns.querySelectorAll('.booking-min-btn').forEach((b) => {
    const isFree = freeMinutes.includes(Number(b.dataset.min));
    b.disabled = !isFree;
    b.classList.toggle('booking-min-btn--active', b.dataset.min === defaultMin);
  });
  bookingTimeHour.textContent = formatTime(hour, defaultMin);

  // Reset room selection and show available rooms.
  pendingSlotRoom = 1;
  bookingRoomBtns.querySelectorAll('[data-room]').forEach((b) => {
    b.classList.toggle('booking-min-btn--active', Number(b.dataset.room) === 1);
  });
  updateRoomBtns();

  try {
    await ensureLookups();
  } catch (err) {
    setBookingError(err.message);
  }

  bookingModal.hidden = false;
  document.getElementById('booking-name').focus();
}

function closeBookingModal() {
  bookingModal.hidden = true;
  pendingSlotHour = null;
}

document.getElementById('booking-modal-close').addEventListener('click', closeBookingModal);
document.getElementById('booking-modal-cancel').addEventListener('click', closeBookingModal);
bookingModal.addEventListener('click', (e) => {
  if (e.target === bookingModal) closeBookingModal();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !bookingModal.hidden) closeBookingModal();
});

bookingForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  setBookingError(null);

  const appointmentDate = `${selectedDate()}T${formatTime(pendingSlotHour, pendingSlotMinute)}:00`;

  const payload = {
    name: document.getElementById('booking-name').value.trim(),
    phoneCountryCode: dialSelect.value,
    phoneNumber: document.getElementById('booking-phone').value.trim().replace(/^0+/, ''),
    description: document.getElementById('booking-description').value.trim(),
    appointmentDate,
    roomNumber: pendingSlotRoom,
    sessionDurationId: Number(durationSelect.value),
    procedureId: procedureSelect.value ? Number(procedureSelect.value) : null,
    departmentId: departmentSelect.value ? Number(departmentSelect.value) : null,
    forwardingDoctorName: forwardingDoctorSelect.value || null,
    receivingDoctorName: receivingDoctorSelect.value || null
  };

  setBookingLoading(true);
  try {
    const created = await apiCreateCase(payload);
    window.location.href = `case.html?id=${created.id}`;
  } catch (err) {
    setBookingError(err.message);
    setBookingLoading(false);
  }
});

// Re-render (not re-fetch) if the viewport crosses the mobile/desktop
// breakpoint — e.g. rotating a phone or resizing a devtools panel.
let lastIsMobileLayout = isMobileLayout();
let resizeDebounce = null;
window.addEventListener('resize', () => {
  clearTimeout(resizeDebounce);
  resizeDebounce = setTimeout(() => {
    const nowMobile = isMobileLayout();
    if (nowMobile !== lastIsMobileLayout) {
      lastIsMobileLayout = nowMobile;
      if (!gridEl.hidden) renderGrid();
    }
  }, 150);
});

loadDay();
