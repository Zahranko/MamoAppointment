// "My Cases" was removed as a standalone page — the dashboard's Mine tab
// covers it now, so only the two forwarded views remain here.
const VIEW = window.CASE_VIEW || 'in';

const VIEW_CONFIG = {
  in: { fetch: apiGetForwardedToMe, emptyKey: 'cases.forwardedIn.empty' },
  out: { fetch: apiGetForwardedByMe, emptyKey: 'cases.forwardedOut.empty' }
};

const STATUS_META = {
  Pending: { cls: 'pending' },
  Success: { cls: 'success' },
  Failed: { cls: 'failed' },
  Waiting: { cls: 'waiting' },
  WaitingIn: { cls: 'waiting-in' }
};

const listEl = document.getElementById('cases-list');
const loading = document.getElementById('cases-loading');
const emptyState = document.getElementById('cases-empty');
const errorBox = document.getElementById('cases-error');

let currentCases = [];
let searchTerm = '';
let activeFilter = 'all';

function escapeHtml(value) {
  const div = document.createElement('div');
  div.textContent = value ?? '';
  return div.innerHTML;
}

function setError(message) {
  if (!message) {
    errorBox.hidden = true;
    errorBox.textContent = '';
    return;
  }
  errorBox.hidden = false;
  errorBox.textContent = message;
}

function statusMeta(status) {
  const meta = STATUS_META[status] || { cls: 'pending' };
  return { cls: meta.cls, label: t(`status.${status}`) };
}

function applyStatusFilter(cases) {
  const today = new Date().toDateString();
  switch (activeFilter) {
    case 'today':
      return cases.filter((c) => new Date(c.createdAt).toDateString() === today);
    case 'unsolved':
      return cases.filter((c) => c.status === 'Pending' || c.status === 'Waiting');
    case 'today-appointment':
      return cases.filter((c) => c.appointmentDate && new Date(c.appointmentDate).toDateString() === today);
    default:
      return cases;
  }
}

function filterCases(cases) {
  const filtered = applyStatusFilter(cases);
  const term = searchTerm.trim().toLowerCase();
  if (!term) return filtered;
  return filtered.filter((c) => {
    const name = c.name.toLowerCase();
    const phoneSpaced = `${c.phoneCountryCode} ${c.phoneNumber}`.toLowerCase();
    const phoneJoined = `${c.phoneCountryCode}${c.phoneNumber}`.toLowerCase();
    return name.includes(term) || phoneSpaced.includes(term) || phoneJoined.includes(term);
  });
}

async function loadCases() {
  loading.hidden = false;
  emptyState.hidden = true;
  listEl.innerHTML = '';
  setError(null);

  try {
    currentCases = await VIEW_CONFIG[VIEW].fetch();
    renderList();
  } catch (err) {
    setError(err.message);
  } finally {
    loading.hidden = true;
  }
}

function renderList() {
  const filtered = filterCases(currentCases);

  if (!filtered.length) {
    listEl.innerHTML = '';
    emptyState.hidden = false;
    emptyState.textContent = currentCases.length ? t('cases.noMatches') : t(VIEW_CONFIG[VIEW].emptyKey);
    return;
  }

  emptyState.hidden = true;
  listEl.innerHTML = `
    <div class="users-table-wrap">
      <table class="users-table">
        <thead>
          <tr>
            <th>${t('dashboard.col.name')}</th>
            <th>${t('dashboard.col.department')}</th>
            <th>${t('dashboard.col.phone')}</th>
            <th>${t('dashboard.col.status')}</th>
            <th></th>
          </tr>
        </thead>
        <tbody>${filtered.map(rowTemplate).join('')}</tbody>
      </table>
    </div>`;
}

// Due = the appointment day has arrived (today or overdue), not the exact
// minute — a case booked yesterday for later today must still be assignable
// the moment the patient walks in.
function isAppointmentDue(c) {
  if (!c.appointmentDate || (c.status !== 'Pending' && c.status !== 'Waiting')) return false;
  const endOfToday = new Date();
  endOfToday.setHours(23, 59, 59, 999);
  return new Date(c.appointmentDate) <= endOfToday;
}

function assignBtnHtml(caseId) {
  return `<button type="button" class="btn-action--assign" data-assign="expand" data-case-id="${caseId}">${t('cases.assign')}</button>`;
}

function assignOptionsHtml(caseId, phone) {
  return `<div class="assign-options">
    <button type="button" class="assign-opt assign-opt--neutral" data-assign="certacure" data-case-id="${caseId}" data-phone="${phone}">Certacure</button>
    <button type="button" class="assign-opt assign-opt--success" data-assign="to-success" data-case-id="${caseId}">${t('status.Success')}</button>
    <button type="button" class="assign-opt assign-opt--failed" data-assign="to-failed" data-case-id="${caseId}">${t('status.Failed')}</button>
    <button type="button" class="assign-opt assign-opt--cancel" data-assign="cancel" data-case-id="${caseId}">✕</button>
  </div>`;
}

function assignFormHtml(caseId, status) {
  const required = status === 'Failed';
  return `<div class="assign-form">
    <textarea class="assign-form__textarea" placeholder="${required ? t('followup.reason') : t('followup.reasonOptional')}" rows="2"></textarea>
    <div class="assign-form__btns">
      <button type="button" class="assign-opt assign-opt--success" data-assign="confirm" data-status="${status}" data-case-id="${caseId}">${t('common.save')}</button>
      <button type="button" class="assign-opt assign-opt--cancel" data-assign="back" data-case-id="${caseId}">↩</button>
    </div>
    <p class="assign-form__error" hidden></p>
  </div>`;
}

function rowTemplate(c) {
  const meta = statusMeta(c.status);
  const due = isAppointmentDue(c);
  const phone = `${c.phoneCountryCode}${c.phoneNumber}`;
  const actionHtml = c.status === 'WaitingIn'
    ? `<div class="assign-wrap" data-case-id="${c.id}" data-phone="${phone}">${assignOptionsHtml(c.id, phone)}</div>`
    : due
      ? `<div class="assign-wrap" data-case-id="${c.id}" data-phone="${phone}">${assignBtnHtml(c.id)}</div>`
      : '';
  const star = c.description
    ? `<span class="case-star" title="${escapeHtml(c.description).replace(/"/g, '&quot;')}">★</span>`
    : '';
  return `
    <tr data-id="${c.id}">
      <td data-label="${t('dashboard.col.name')}">${star}${escapeHtml(c.name)}</td>
      <td data-label="${t('dashboard.col.department')}">${escapeHtml(c.department || '—')}</td>
      <td data-label="${t('dashboard.col.phone')}"><bdi dir="ltr">${escapeHtml(c.phoneCountryCode)} ${escapeHtml(c.phoneNumber)}</bdi></td>
      <td data-label="${t('dashboard.col.status')}"><span class="status-pill status-pill--${meta.cls}">${meta.label}</span></td>
      <td>
        <div class="row-actions">
          <a class="btn-action" href="case.html?id=${c.id}">${t('common.view')}</a>
          ${actionHtml}
        </div>
      </td>
    </tr>`;
}

// ---------- Assign inline actions ----------

listEl.addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-assign]');
  if (!btn) return;
  e.stopPropagation();

  const action = btn.dataset.assign;
  const caseId = btn.dataset.caseId;
  const wrap = listEl.querySelector(`.assign-wrap[data-case-id="${caseId}"]`);
  if (!wrap) return;

  if (action === 'expand') {
    btn.disabled = true;
    try {
      await apiAssignCase(Number(caseId));
      wrap.innerHTML = assignOptionsHtml(caseId, wrap.dataset.phone);
    } catch (err) {
      btn.disabled = false;
    }
  } else if (action === 'cancel') {
    wrap.innerHTML = assignBtnHtml(caseId);
  } else if (action === 'certacure') {
    openCertaCure(btn.dataset.phone);
  } else if (action === 'to-success') {
    wrap.innerHTML = assignFormHtml(caseId, 'Success');
    wrap.querySelector('textarea').focus();
  } else if (action === 'to-failed') {
    wrap.innerHTML = assignFormHtml(caseId, 'Failed');
    wrap.querySelector('textarea').focus();
  } else if (action === 'back') {
    wrap.innerHTML = assignOptionsHtml(caseId);
  } else if (action === 'confirm') {
    const status = btn.dataset.status;
    const notes = wrap.querySelector('textarea').value.trim();
    const errEl = wrap.querySelector('.assign-form__error');
    if (status === 'Failed' && !notes) {
      errEl.textContent = tError('FOLLOWUP_REASON_REQUIRED');
      errEl.hidden = false;
      return;
    }
    btn.disabled = true;
    try {
      await apiFollowUpCase(Number(caseId), { status, notes: notes || null });
      await loadCases();
    } catch (err) {
      errEl.textContent = tError(err.message);
      errEl.hidden = false;
      btn.disabled = false;
    }
  }
});

// ---------- Search toolbar ----------

function setupToolbar() {
  const toolbar = document.createElement('div');
  toolbar.className = 'cases-toolbar';
  toolbar.innerHTML = `
    <div class="cases-filters">
      <button class="cases-filter-btn${activeFilter === 'all' ? ' cases-filter-btn--active' : ''}" data-filter="all">${t('cases.filter.all')}</button>
      <button class="cases-filter-btn${activeFilter === 'today' ? ' cases-filter-btn--active' : ''}" data-filter="today">${t('cases.filter.today')}</button>
      <button class="cases-filter-btn${activeFilter === 'unsolved' ? ' cases-filter-btn--active' : ''}" data-filter="unsolved">${t('cases.filter.unsolved')}</button>
      <button class="cases-filter-btn${activeFilter === 'today-appointment' ? ' cases-filter-btn--active' : ''}" data-filter="today-appointment">${t('cases.filter.todayAppointment')}</button>
    </div>
    <div class="cases-search field">
      <div class="field__control">
        <input type="search" id="cases-search-input" placeholder="${t('cases.searchPlaceholder')}" autocomplete="off" />
      </div>
    </div>`;
  listEl.parentNode.insertBefore(toolbar, listEl);

  toolbar.querySelectorAll('.cases-filter-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeFilter = btn.dataset.filter;
      toolbar.querySelectorAll('.cases-filter-btn').forEach((b) => b.classList.remove('cases-filter-btn--active'));
      btn.classList.add('cases-filter-btn--active');
      renderList();
    });
  });

  toolbar.querySelector('#cases-search-input').addEventListener('input', (e) => {
    searchTerm = e.target.value;
    renderList();
  });
}

setupToolbar();
loadCases();
