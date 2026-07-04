const caseSession = getSession();
const caseId = Number(new URLSearchParams(window.location.search).get('id'));

const loadingEl = document.getElementById('case-loading');
const errorEl = document.getElementById('case-error');
const detailEl = document.getElementById('case-detail');
const nameEl = document.getElementById('case-name');
const statusEl = document.getElementById('case-status');
const fieldsEl = document.getElementById('case-fields');
const actionsEl = document.getElementById('case-actions');
const timelineEl = document.getElementById('case-timeline');

let currentCase = null;
let assignableUsers = [];
let selectedForwardUserId = null;

function escapeHtml(value) {
  const div = document.createElement('div');
  div.textContent = value ?? '';
  return div.innerHTML;
}

function statusPillClass(status) {
  return { Pending: 'pending', Success: 'success', Failed: 'failed', Waiting: 'waiting' }[status] || 'pending';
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

// Back link: return to wherever the user came from when it was one of our
// lists. Defaults to the dashboard (the My Cases page was removed).
(function wireBackLink() {
  const link = document.getElementById('back-link');
  const ref = document.referrer;
  if (ref && /cases-(forwarded-in|forwarded-out)\.html/.test(ref)) {
    link.setAttribute('href', ref);
  }
})();

async function loadCase() {
  if (!caseId) {
    loadingEl.hidden = true;
    setError('CASE_NOT_FOUND');
    return;
  }

  loadingEl.hidden = false;
  detailEl.hidden = true;
  setError(null);

  try {
    currentCase = await apiGetCaseDetail(caseId);
    renderCase();
    detailEl.hidden = false;
  } catch (err) {
    setError(err.message);
  } finally {
    loadingEl.hidden = true;
  }
}

function detailRow(label, value, full = false, ltr = false) {
  // <bdi> isolates this run's bidi direction without making the surrounding
  // .detail-item__value a block with its own (flippable) text-align — the
  // value still aligns like every other row, the digits just stay LTR.
  const display = escapeHtml(value || '—');
  return `
    <div class="detail-item ${full ? 'detail-item--full' : ''}">
      <span class="detail-item__label">${label}</span>
      <span class="detail-item__value">${ltr ? `<bdi dir="ltr">${display}</bdi>` : display}</span>
    </div>`;
}

function renderCase() {
  const c = currentCase;

  nameEl.textContent = c.name;
  statusEl.className = `status-pill status-pill--${statusPillClass(c.status)}`;
  statusEl.textContent = t(`status.${c.status}`);

  const sessionLabel = c.sessionDurationMinutes ? `${c.sessionDurationMinutes} ${t('manageLists.field.minutes')}` : null;

  const rows = [
    detailRow(t('case.field.phone'), `${c.phoneCountryCode} ${c.phoneNumber}`, false, true),
    detailRow(t('case.field.department'), c.department),
    detailRow(t('case.field.procedure'), c.procedure),
    detailRow(t('case.field.duration'), sessionLabel),
    detailRow(t('case.field.appointment'), c.appointmentDate ? formatDateTime(c.appointmentDate) : null),
    detailRow(t('case.field.forwardingDoctor'), c.forwardingDoctorName),
    detailRow(t('case.field.receivingDoctor'), c.receivingDoctorName),
    detailRow(t('case.field.createdBy'), c.createdByUsername),
    detailRow(t('case.field.owner'), c.assignedToUsername),
    detailRow(t('case.field.forwardedBy'), c.forwardedByUsername),
    detailRow(t('case.field.created'), formatDateTime(c.createdAt)),
    detailRow(t('case.field.description'), c.description, true)
  ];
  fieldsEl.innerHTML = rows.join('');

  renderActions();
  renderTimeline();
}

function renderActions() {
  const ownedByMe = caseSession && currentCase.assignedToUsername === caseSession.username;
  if (!ownedByMe) {
    actionsEl.innerHTML = '';
    return;
  }
  actionsEl.innerHTML =
    `<button type="button" class="btn-action" data-action="forward">${t('case.action.forward')}</button>` +
    `<button type="button" class="btn-action btn-action--primary" data-action="follow-up">${t('case.action.followUp')}</button>`;
}

function renderTimeline() {
  const history = currentCase.history || [];
  if (!history.length) {
    timelineEl.innerHTML = `<li class="timeline__empty">${t('dashboard.empty')}</li>`;
    return;
  }
  timelineEl.innerHTML = history.filter((a) => a.type !== 'Assigned').map(timelineItem).join('');
}

function timelineItem(a) {
  let title;
  if (a.type === 'Created') {
    title = `<strong>${escapeHtml(a.actorUsername)}</strong> ${t('case.timeline.created')}`;
  } else if (a.type === 'Forwarded') {
    title = `<strong>${escapeHtml(a.actorUsername)}</strong> ${t('case.timeline.forwardedTo')} <strong>${escapeHtml(a.targetUsername)}</strong>`;
  } else {
    title = `<strong>${escapeHtml(a.actorUsername)}</strong> → <span class="status-pill status-pill--${statusPillClass(a.resultingStatus)}">${t(`status.${a.resultingStatus}`)}</span>`;
  }

  const meta = [];
  if (a.departmentName) meta.push(`${t('case.field.department')}: ${escapeHtml(a.departmentName)}`);
  if (a.procedureName) meta.push(`${t('case.field.procedure')}: ${escapeHtml(a.procedureName)}`);
  if (a.sessionDurationMinutes) meta.push(`${t('case.field.duration')}: ${a.sessionDurationMinutes} ${t('manageLists.field.minutes')}`);
  // actionDate is only a real appointment time for a booked creation or a
  // Pending reschedule. For Forwarded and Success/Failed follow-ups the
  // backend just stamps it with "now" (same as createdAt below), so showing
  // it here would repeat the same timestamp twice in one timeline entry.
  const isAppointmentDate = a.type === 'Created' || a.resultingStatus === 'Pending' || a.resultingStatus === 'Waiting';
  if (a.actionDate && isAppointmentDate) meta.push(`${t('case.field.appointment')}: ${escapeHtml(formatDateTime(a.actionDate))}`);

  return `
    <li class="timeline-item">
      <div class="timeline-item__dot"></div>
      <div class="timeline-item__body">
        <div class="timeline-item__title">${title}</div>
        ${meta.length ? `<div class="timeline-item__meta">${meta.join(' · ')}</div>` : ''}
        ${a.note ? `<p class="timeline-item__note">${escapeHtml(a.note)}</p>` : ''}
        <div class="timeline-item__time">${formatDateTime(a.createdAt)}</div>
      </div>
    </li>`;
}

actionsEl.addEventListener('click', (e) => {
  const button = e.target.closest('button[data-action]');
  if (!button) return;
  if (button.dataset.action === 'forward') openForwardModal();
  else openFollowUpModal();
});

// ---------- Modals ----------

const modalHost = document.createElement('div');
modalHost.innerHTML = `
  <div id="forward-modal" class="modal-overlay" hidden>
    <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="forward-modal-title">
      <div class="modal-card__header">
        <h2 id="forward-modal-title">${t('case.action.forward')}</h2>
        <button type="button" class="modal-close" data-close="forward-modal" aria-label="Close">&times;</button>
      </div>
      <p class="modal-subtitle">${t('case.forward.subtitle')}</p>
      <div class="field">
        <div class="field__control">
          <input type="text" id="forward-search" placeholder="${t('case.forward.searchPlaceholder')}" autocomplete="off" />
        </div>
      </div>
      <ul id="forward-user-list" class="user-picker"></ul>
      <div id="forward-error" class="form-error" role="alert" hidden></div>
      <div class="modal-actions">
        <button type="button" class="btn-secondary" data-close="forward-modal">${t('common.cancel')}</button>
        <button type="button" class="btn-primary" id="forward-confirm" disabled>${t('case.action.forward')}</button>
      </div>
    </div>
  </div>

  <div id="followup-modal" class="modal-overlay" hidden>
    <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="followup-modal-title">
      <div class="modal-card__header">
        <h2 id="followup-modal-title">${t('followup.title')}</h2>
        <button type="button" class="modal-close" data-close="followup-modal" aria-label="Close">&times;</button>
      </div>

      <div class="field">
        <label for="followup-status">${t('followup.outcome')}</label>
        <div class="field__control field__control--select">
          <select id="followup-status">
            <option value="Waiting">${t('status.Waiting')}</option>
            <option value="Success">${t('status.Success')}</option>
            <option value="Failed">${t('status.Failed')}</option>
          </select>
        </div>
      </div>

      <div class="field" id="followup-slot-field" hidden>
        <label>${t('followup.waitingTime')}</label>
        <div class="followup-time-picker">
          <input type="date" id="followup-date" />
          <select id="followup-hour" class="followup-hour-select">
            ${Array.from({length: 9}, (_, i) => i + 8).map((h) =>
              `<option value="${h}">${String(h).padStart(2,'0')}:00</option>`
            ).join('')}
          </select>
          <div class="booking-minute-btns" id="followup-minute-btns">
            <button type="button" class="booking-min-btn booking-min-btn--active" data-min="00">:00</button>
            <button type="button" class="booking-min-btn" data-min="15">:15</button>
            <button type="button" class="booking-min-btn" data-min="30">:30</button>
            <button type="button" class="booking-min-btn" data-min="45">:45</button>
          </div>
        </div>
      </div>

      <div class="field">
        <label for="followup-notes" id="followup-notes-label">${t('followup.reasonOptional')}</label>
        <div class="field__control">
          <textarea id="followup-notes" rows="3" placeholder="${t('followup.reasonPlaceholder')}"></textarea>
        </div>
      </div>

      <div id="followup-error" class="form-error" role="alert" hidden></div>
      <div class="modal-actions">
        <button type="button" class="btn-secondary" data-close="followup-modal">${t('common.cancel')}</button>
        <button type="button" class="btn-primary" id="followup-confirm">${t('common.save')}</button>
      </div>
    </div>
  </div>
`;
document.body.appendChild(modalHost);

const forwardModal = document.getElementById('forward-modal');
const forwardSearch = document.getElementById('forward-search');
const forwardUserList = document.getElementById('forward-user-list');
const forwardConfirm = document.getElementById('forward-confirm');
const forwardError = document.getElementById('forward-error');

const followupModal = document.getElementById('followup-modal');
const followupStatus = document.getElementById('followup-status');
const followupSlotField = document.getElementById('followup-slot-field');
const followupDate = document.getElementById('followup-date');
const followupHour = document.getElementById('followup-hour');
const followupMinuteBtns = document.getElementById('followup-minute-btns');
const followupNotes = document.getElementById('followup-notes');
const followupNotesLabel = document.getElementById('followup-notes-label');
const followupConfirm = document.getElementById('followup-confirm');
const followupError = document.getElementById('followup-error');

let followupSelectedMinute = '00';

followupMinuteBtns.addEventListener('click', (e) => {
  const btn = e.target.closest('.booking-min-btn');
  if (!btn) return;
  followupSelectedMinute = btn.dataset.min;
  followupMinuteBtns.querySelectorAll('.booking-min-btn').forEach((b) =>
    b.classList.toggle('booking-min-btn--active', b === btn)
  );
});

function openModal(m) { m.hidden = false; }
function closeModal(m) { m.hidden = true; }
function setModalError(box, message) {
  if (!message) { box.hidden = true; box.textContent = ''; return; }
  box.hidden = false;
  box.textContent = tError(message);
}

modalHost.addEventListener('click', (e) => {
  const closeId = e.target.dataset.close;
  if (closeId) { closeModal(document.getElementById(closeId)); return; }
  if (e.target.classList.contains('modal-overlay')) closeModal(e.target);
});

document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  [forwardModal, followupModal].forEach((m) => { if (!m.hidden) closeModal(m); });
});

// ---------- Forward ----------

async function openForwardModal() {
  selectedForwardUserId = null;
  forwardConfirm.disabled = true;
  forwardSearch.value = '';
  setModalError(forwardError, null);
  openModal(forwardModal);

  try {
    if (!assignableUsers.length) assignableUsers = await apiGetAssignableUsers();
    renderForwardUsers('');
  } catch (err) {
    setModalError(forwardError, err.message);
  }
}

function renderForwardUsers(filter) {
  const term = filter.trim().toLowerCase();
  const matches = assignableUsers.filter((u) => u.username.toLowerCase().includes(term));
  if (!matches.length) {
    forwardUserList.innerHTML = `<li class="user-picker__empty">${t('case.forward.noMatches')}</li>`;
    return;
  }
  forwardUserList.innerHTML = matches
    .map(
      (u) => `
      <li>
        <button type="button" class="user-picker__item ${u.id === selectedForwardUserId ? 'user-picker__item--selected' : ''}" data-user-id="${u.id}">
          <span>${escapeHtml(u.username)}</span>
          <span class="badge">${escapeHtml(u.role)}</span>
        </button>
      </li>`
    )
    .join('');
}

forwardSearch.addEventListener('input', () => renderForwardUsers(forwardSearch.value));

forwardUserList.addEventListener('click', (e) => {
  const item = e.target.closest('[data-user-id]');
  if (!item) return;
  selectedForwardUserId = Number(item.dataset.userId);
  forwardConfirm.disabled = false;
  renderForwardUsers(forwardSearch.value);
});

forwardConfirm.addEventListener('click', async () => {
  if (!selectedForwardUserId) return;
  setModalError(forwardError, null);
  forwardConfirm.disabled = true;
  try {
    await apiForwardCase(caseId, selectedForwardUserId);
    closeModal(forwardModal);
    await loadCase();
  } catch (err) {
    setModalError(forwardError, err.message);
    forwardConfirm.disabled = false;
  }
});

// ---------- Follow-up ----------

function openFollowUpModal() {
  followupStatus.value = 'Waiting';
  followupNotes.value = '';
  followupSelectedMinute = '00';
  followupMinuteBtns.querySelectorAll('.booking-min-btn').forEach((b) =>
    b.classList.toggle('booking-min-btn--active', b.dataset.min === '00')
  );
  // Pre-fill date/time from the current appointment if one exists.
  const apptDate = currentCase?.appointmentDate ? new Date(currentCase.appointmentDate) : null;
  if (apptDate) {
    const pad = (n) => String(n).padStart(2, '0');
    followupDate.value = `${apptDate.getFullYear()}-${pad(apptDate.getMonth() + 1)}-${pad(apptDate.getDate())}`;
    const h = apptDate.getHours();
    followupHour.value = h >= 8 && h <= 16 ? h : 8;
    const mins = ['00', '15', '30', '45'];
    const nearestMin = mins.reduce((prev, cur) =>
      Math.abs(Number(cur) - apptDate.getMinutes()) < Math.abs(Number(prev) - apptDate.getMinutes()) ? cur : prev
    );
    followupSelectedMinute = nearestMin;
    followupMinuteBtns.querySelectorAll('.booking-min-btn').forEach((b) =>
      b.classList.toggle('booking-min-btn--active', b.dataset.min === nearestMin)
    );
  } else {
    followupDate.value = '';
    followupHour.value = 8;
  }
  setModalError(followupError, null);
  applyFollowUpStatus();
  openModal(followupModal);
}

function applyFollowUpStatus() {
  const status = followupStatus.value;
  followupSlotField.hidden = status !== 'Waiting';
  followupNotesLabel.textContent = status === 'Failed' ? t('followup.reason') : t('followup.reasonOptional');
}

followupStatus.addEventListener('change', applyFollowUpStatus);

followupConfirm.addEventListener('click', async () => {
  setModalError(followupError, null);
  const status = followupStatus.value;
  const notes = followupNotes.value.trim();

  const payload = { status, notes: notes || null };

  if (status === 'Waiting') {
    if (followupDate.value) {
      const h = String(followupHour.value).padStart(2, '0');
      payload.appointmentDate = `${followupDate.value}T${h}:${followupSelectedMinute}:00`;
    }
  } else if (status === 'Failed' && !notes) {
    setModalError(followupError, 'FOLLOWUP_REASON_REQUIRED');
    return;
  }

  followupConfirm.disabled = true;
  try {
    await apiFollowUpCase(caseId, payload);
    closeModal(followupModal);
    await loadCase();
  } catch (err) {
    setModalError(followupError, err.message);
  } finally {
    followupConfirm.disabled = false;
  }
});

loadCase();
