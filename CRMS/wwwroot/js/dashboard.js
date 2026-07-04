// Dashboard cases panel: a quick Mine / Forwarded-to-me filter on top of the
// same endpoints the dedicated case-list pages use.
const DASHBOARD_FILTERS = {
  mine: apiGetMyCases,
  'forwarded-to-me': apiGetForwardedToMe
};

const dashboardTabs = document.getElementById('dashboard-cases-tabs');
const dashboardTable = document.getElementById('dashboard-cases-table');
const dashboardBody = document.getElementById('dashboard-cases-body');
const dashboardLoading = document.getElementById('dashboard-cases-loading');
const dashboardEmpty = document.getElementById('dashboard-cases-empty');
const dashboardError = document.getElementById('dashboard-cases-error');
const dashboardStatusFilter = document.getElementById('dashboard-status-filter');

let dashboardFilter = 'mine';
let dashboardAllCases = [];

function escapeHtml(value) {
  const div = document.createElement('div');
  div.textContent = value ?? '';
  return div.innerHTML;
}

function setDashboardError(message) {
  if (!message) {
    dashboardError.hidden = true;
    dashboardError.textContent = '';
    return;
  }
  dashboardError.hidden = false;
  dashboardError.textContent = tError(message);
}

function dashboardStatusPill(status) {
  const cls = { Pending: 'pending', Success: 'success', Failed: 'failed', Waiting: 'waiting', WaitingIn: 'waiting-in' }[status] || 'pending';
  return `<span class="status-pill status-pill--${cls}">${t(`status.${status}`)}</span>`;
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

function dashAssignBtnHtml(caseId) {
  return `<button type="button" class="btn-action--assign" data-assign="expand" data-case-id="${caseId}">${t('cases.assign')}</button>`;
}

function dashAssignOptionsHtml(caseId, phone) {
  return `<div class="assign-options">
    <button type="button" class="assign-opt assign-opt--neutral" data-assign="certacure" data-case-id="${caseId}" data-phone="${phone}">Certacure</button>
    <button type="button" class="assign-opt assign-opt--success" data-assign="to-success" data-case-id="${caseId}">${t('status.Success')}</button>
    <button type="button" class="assign-opt assign-opt--failed" data-assign="to-failed" data-case-id="${caseId}">${t('status.Failed')}</button>
    <button type="button" class="assign-opt assign-opt--cancel" data-assign="cancel" data-case-id="${caseId}">✕</button>
  </div>`;
}

function dashAssignFormHtml(caseId, status) {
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

function dashboardRowTemplate(c) {
  const due = isAppointmentDue(c);
  const phone = `${c.phoneCountryCode}${c.phoneNumber}`;
  const actionHtml = c.status === 'WaitingIn'
    ? `<div class="assign-wrap" data-case-id="${c.id}" data-phone="${phone}">${dashAssignOptionsHtml(c.id, phone)}</div>`
    : due
      ? `<div class="assign-wrap" data-case-id="${c.id}" data-phone="${phone}">${dashAssignBtnHtml(c.id)}</div>`
      : '';
  const star = c.description
    ? `<span class="case-star" title="${escapeHtml(c.description).replace(/"/g, '&quot;')}">★</span>`
    : '';
  return `
    <tr data-id="${c.id}">
      <td data-label="Name">${star}${escapeHtml(c.name)}</td>
      <td data-label="Phone"><bdi dir="ltr">${escapeHtml(c.phoneCountryCode)} ${escapeHtml(c.phoneNumber)}</bdi></td>
      <td data-label="Procedure">${escapeHtml(c.procedure || '—')}</td>
      <td data-label="Status">${dashboardStatusPill(c.status)}</td>
      <td data-label="Appointment">${c.appointmentDate ? formatDateTime(c.appointmentDate) : '—'}</td>
      <td data-label="Owner">${escapeHtml(c.assignedToUsername || '—')}</td>
      <td>
        <div class="row-actions">
          <a class="btn-action" href="case.html?id=${c.id}">${t('common.view')}</a>
          ${actionHtml}
        </div>
      </td>
    </tr>`;
}

function applyDashboardStatusFilter(cases) {
  const today = new Date().toDateString();
  const f = dashboardStatusFilter.value;
  switch (f) {
    case 'today':
      return cases.filter((c) => new Date(c.createdAt).toDateString() === today);
    case 'unsolved':
      return cases.filter((c) => c.status === 'Pending' || c.status === 'Waiting');
    case 'today-appointment':
      return cases.filter((c) => c.appointmentDate && new Date(c.appointmentDate).toDateString() === today && c.status !== 'Success' && c.status !== 'Failed');
    default:
      return cases;
  }
}

function renderDashboardCases() {
  const cases = applyDashboardStatusFilter(dashboardAllCases);
  if (!cases.length) {
    dashboardTable.hidden = true;
    dashboardEmpty.hidden = false;
  } else {
    dashboardEmpty.hidden = true;
    dashboardBody.innerHTML = cases.map(dashboardRowTemplate).join('');
    dashboardTable.hidden = false;
  }
}

async function loadDashboardCases() {
  dashboardLoading.hidden = false;
  dashboardTable.hidden = true;
  dashboardEmpty.hidden = true;
  setDashboardError(null);

  try {
    dashboardAllCases = await DASHBOARD_FILTERS[dashboardFilter]();
    renderDashboardCases();
  } catch (err) {
    setDashboardError(err.message);
  } finally {
    dashboardLoading.hidden = true;
  }
}

// ---------- Assign inline actions (dashboard) ----------

dashboardBody.addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-assign]');
  if (btn) {
    e.stopPropagation();
    const action = btn.dataset.assign;
    const caseId = btn.dataset.caseId;
    const wrap = dashboardBody.querySelector(`.assign-wrap[data-case-id="${caseId}"]`);
    if (!wrap) return;

    if (action === 'expand') {
      btn.disabled = true;
      try {
        await apiAssignCase(Number(caseId));
        wrap.innerHTML = dashAssignOptionsHtml(caseId, wrap.dataset.phone);
        loadStats();
      } catch (err) {
        btn.disabled = false;
      }
    } else if (action === 'cancel') {
      wrap.innerHTML = dashAssignBtnHtml(caseId);
    } else if (action === 'certacure') {
      openCertaCure(btn.dataset.phone);
    } else if (action === 'to-success') {
      wrap.innerHTML = dashAssignFormHtml(caseId, 'Success');
      wrap.querySelector('textarea').focus();
    } else if (action === 'to-failed') {
      wrap.innerHTML = dashAssignFormHtml(caseId, 'Failed');
      wrap.querySelector('textarea').focus();
    } else if (action === 'back') {
      wrap.innerHTML = dashAssignOptionsHtml(caseId);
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
        await loadDashboardCases();
        loadStats();
      } catch (err) {
        errEl.textContent = tError(err.message);
        errEl.hidden = false;
        btn.disabled = false;
      }
    }
    return;
  }
});

dashboardTabs.addEventListener('click', (e) => {
  const button = e.target.closest('.seg');
  if (!button) return;
  dashboardFilter = button.dataset.filter;
  dashboardTabs.querySelectorAll('.seg').forEach((b) => b.classList.toggle('seg--active', b === button));
  loadDashboardCases();
});

dashboardStatusFilter.addEventListener('change', renderDashboardCases);

// Translate option labels at runtime so they respect the active language.
[['all', 'cases.filter.all'], ['today', 'cases.filter.today'],
 ['unsolved', 'cases.filter.unsolved'], ['today-appointment', 'cases.filter.todayAppointment']]
  .forEach(([val, key]) => {
    const opt = dashboardStatusFilter.querySelector(`option[value="${val}"]`);
    if (opt) opt.textContent = t(key);
  });

loadDashboardCases();

// ---------- Stats ----------

const statsLoading = document.getElementById('stats-loading');
const statsError = document.getElementById('stats-error');
const statsBody = document.getElementById('stats-body');
const statsSuccessCount = document.getElementById('stats-success-count');
const statsFailedCount = document.getElementById('stats-failed-count');
const statsWaitingInCount = document.getElementById('stats-waiting-in-count');
const statsProcedureList = document.getElementById('stats-procedure-list');

function setStatsError(message) {
  if (!message) { statsError.hidden = true; statsError.textContent = ''; return; }
  statsError.hidden = false;
  statsError.textContent = tError(message);
}

function renderStats(stats) {
  statsSuccessCount.textContent = stats.successCount;
  statsFailedCount.textContent = stats.failedCount;
  statsWaitingInCount.textContent = stats.waitingInCount ?? 0;

  if (!stats.procedureCounts.length) {
    statsProcedureList.innerHTML = `<p class="users-empty">${t('stats.noProcedures')}</p>`;
    statsBody.hidden = false;
    return;
  }

  const maxCount = stats.procedureCounts[0].count;

  statsProcedureList.innerHTML = stats.procedureCounts.map((p, i) => {
    const pct = Math.round((p.count / maxCount) * 100);
    return `
      <div class="stats-proc-row">
        <span class="stats-proc-row__name">
          ${escapeHtml(p.name)}
          ${i === 0 ? `<span class="stats-proc-badge">${t('stats.mostUsed')}</span>` : ''}
        </span>
        <div class="stats-proc-row__bar-wrap">
          <div class="stats-proc-row__bar" style="width:${pct}%"></div>
        </div>
        <span class="stats-proc-row__count"><bdi dir="ltr">${p.count}</bdi> <span class="stats-proc-row__count-label">${t('stats.cases')}</span></span>
      </div>`;
  }).join('');

  statsBody.hidden = false;
}

async function loadStats() {
  statsLoading.hidden = false;
  statsBody.hidden = true;
  setStatsError(null);
  try {
    const stats = await apiGetCaseStats();
    renderStats(stats);
  } catch (err) {
    setStatsError(err.message);
  } finally {
    statsLoading.hidden = true;
  }
}

loadStats();
setInterval(async () => {
  try {
    const stats = await apiGetCaseStats();
    statsWaitingInCount.textContent = stats.waitingInCount ?? 0;
  } catch (_) {}
}, 10000);

document.getElementById('stats-print-btn').addEventListener('click', printMonthlyReport);
document.getElementById('stats-export-btn').addEventListener('click', exportMonthlyData);

async function exportMonthlyData() {
  const btn = document.getElementById('stats-export-btn');
  btn.disabled = true;

  const now = new Date();
  const lang = getLang();
  const arLocale = 'ar-EG';
  const monthIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

  let cases;
  try {
    cases = await apiGetCasesExport(monthIso);
  } catch (err) {
    document.getElementById('stats-error').textContent = tError(err.message);
    document.getElementById('stats-error').hidden = false;
    btn.disabled = false;
    return;
  }

  const monthLabel = now.toLocaleDateString(lang === 'ar' ? arLocale : 'en-US', { year: 'numeric', month: 'long' });
  buildAndDownloadExcel(cases, monthLabel, null, `cases-${monthIso}.xls`);
  btn.disabled = false;
}

async function printMonthlyReport() {
  const btn = document.getElementById('stats-print-btn');
  btn.disabled = true;

  const now = new Date();
  const monthIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const lang = getLang();
  const dir = lang === 'ar' ? 'rtl' : 'ltr';

  // Use 'ar-EG' (not 'ar-SA') to stay on the Gregorian calendar in Arabic;
  // ar-SA defaults to the Hijri calendar which is wrong for a hospital report.
  const arLocale = 'ar-EG';
  const monthLabel = now.toLocaleDateString(lang === 'ar' ? arLocale : 'en-US', { year: 'numeric', month: 'long' });
  const generatedLabel = now.toLocaleString(lang === 'ar' ? arLocale : 'en-US', {
    year: 'numeric', month: 'long', day: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });

  let stats;
  try {
    stats = await apiGetCaseStatsForMonth(monthIso);
  } catch (err) {
    document.getElementById('stats-error').textContent = tError(err.message);
    document.getElementById('stats-error').hidden = false;
    btn.disabled = false;
    return;
  }

  const total = stats.successCount + stats.failedCount;

  const procedureRows = stats.procedureCounts.length
    ? stats.procedureCounts.map((p, i) => {
        const pct = total > 0 ? ((p.count / total) * 100).toFixed(1) : '—';
        return `
          <tr>
            <td>${i + 1}</td>
            <td>${escapeHtml(p.name)}${i === 0 ? `&nbsp;<span class="badge-most">${t('stats.mostUsed')}</span>` : ''}</td>
            <td class="num">${p.count}</td>
            <td class="num">${pct}%</td>
          </tr>`;
      }).join('')
    : `<tr><td colspan="4" class="empty-row">${t('stats.report.noProcedures')}</td></tr>`;

  const html = `<!DOCTYPE html>
<html lang="${lang}" dir="${dir}">
<head>
  <meta charset="UTF-8"/>
  <title>${t('stats.report.title')} — ${monthLabel}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: ${lang === 'ar' ? "'Segoe UI', 'Traditional Arabic', Tahoma, Arial" : "'Segoe UI', Arial"}, sans-serif;
      font-size: 13px;
      color: #111;
      background: #fff;
      padding: 40px 48px;
      direction: ${dir};
    }
    .report-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 3px solid #1e3a5c;
      padding-bottom: 18px;
      margin-bottom: 28px;
    }
    .report-header__logo {
      font-size: 22px;
      font-weight: 700;
      color: #1e3a5c;
      line-height: 1.2;
    }
    .report-header__sub {
      font-size: 12px;
      color: #555;
      margin-top: 4px;
    }
    .report-header__meta {
      text-align: ${lang === 'ar' ? 'left' : 'right'};
      font-size: 12px;
      color: #555;
      line-height: 1.8;
    }
    h2 {
      font-size: 16px;
      font-weight: 700;
      color: #1e3a5c;
      margin: 28px 0 14px;
      padding-bottom: 6px;
      border-bottom: 1.5px solid #e0e7ef;
    }
    .summary-grid {
      display: flex;
      gap: 16px;
      margin-bottom: 6px;
    }
    .summary-card {
      flex: 1;
      border: 1.5px solid #d1dce8;
      border-radius: 8px;
      padding: 18px 22px;
      text-align: center;
    }
    .summary-card__num {
      font-size: 36px;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
      line-height: 1;
      margin-bottom: 6px;
    }
    .summary-card__label {
      font-size: 12px;
      color: #666;
      font-weight: 600;
    }
    .card--success .summary-card__num { color: #1d7d49; }
    .card--failed  .summary-card__num { color: #c0392b; }
    .card--total   .summary-card__num { color: #1e3a5c; }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 4px;
    }
    thead tr { background: #1e3a5c; color: #fff; }
    thead th {
      padding: 10px 14px;
      font-size: 12px;
      font-weight: 600;
      text-align: inherit;
    }
    tbody tr:nth-child(even) { background: #f4f7fb; }
    tbody td {
      padding: 9px 14px;
      border-bottom: 1px solid #e8edf3;
      font-size: 13px;
    }
    td.num { text-align: center; font-variant-numeric: tabular-nums; }
    .badge-most {
      display: inline-block;
      font-size: 10px;
      font-weight: 700;
      background: #dbeafe;
      color: #1e40af;
      border-radius: 999px;
      padding: 1px 7px;
      vertical-align: middle;
    }
    .empty-row { text-align: center; color: #888; padding: 18px; }
    .report-footer {
      margin-top: 40px;
      padding-top: 14px;
      border-top: 1px solid #e0e7ef;
      font-size: 11px;
      color: #888;
      display: flex;
      justify-content: space-between;
    }
    @page { margin: 15mm 18mm; }
    @media print {
      body { padding: 0; }
      .summary-card { break-inside: avoid; }
    }
  </style>
</head>
<body>
  <div class="report-header">
    <div>
      <div class="report-header__logo">${t('stats.report.hospital')}</div>
      <div class="report-header__sub">${t('stats.report.title')}</div>
    </div>
    <div class="report-header__meta">
      <div><strong>${t('stats.report.period')}:</strong> ${monthLabel}</div>
      <div><strong>${t('stats.report.generatedOn')}:</strong> ${generatedLabel}</div>
    </div>
  </div>

  <h2>${t('stats.report.summary')}</h2>
  <div class="summary-grid">
    <div class="summary-card card--success">
      <div class="summary-card__num">${stats.successCount}</div>
      <div class="summary-card__label">${t('stats.success')}</div>
    </div>
    <div class="summary-card card--failed">
      <div class="summary-card__num">${stats.failedCount}</div>
      <div class="summary-card__label">${t('stats.failed')}</div>
    </div>
    <div class="summary-card card--total">
      <div class="summary-card__num">${total}</div>
      <div class="summary-card__label">${t('stats.total')}</div>
    </div>
  </div>

  <h2>${t('stats.procedures')}</h2>
  <table>
    <thead>
      <tr>
        <th>${lang === 'ar' ? 'م.' : '#'}</th>
        <th>${t('stats.report.procedure')}</th>
        <th>${t('stats.report.count')}</th>
        <th>${t('stats.report.pct')}</th>
      </tr>
    </thead>
    <tbody>${procedureRows}</tbody>
  </table>

  <div class="report-footer">
    <span>${t('stats.report.hospital')}</span>
    <span>${generatedLabel}</span>
  </div>
</body>
</html>`;

  const win = window.open('', '_blank', 'width=900,height=700');
  win.document.write(html);
  win.document.close();
  win.focus();
  setTimeout(() => { win.print(); btn.disabled = false; }, 600);
}
