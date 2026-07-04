const API_BASE_URL = '/api';

// Shared date/time display — appointments are scheduled in whole minutes,
// so seconds are never meaningful here; drop them everywhere a timestamp
// is shown (timeline, dashboard, notifications, case detail).
function formatDateTime(value) {
  if (!value) return '';
  return new Date(value).toLocaleString(undefined, {
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  });
}

async function apiLogin(username, password) {
  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password })
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const message = data?.message || 'Invalid username or password.';
    throw new Error(message);
  }

  return data;
}

function saveSession(session) {
  localStorage.setItem('crms.token', session.token);
  localStorage.setItem('crms.username', session.username);
  localStorage.setItem('crms.role', session.role);
  localStorage.setItem('crms.expiresAt', session.expiresAt);
}

function getSession() {
  const token = localStorage.getItem('crms.token');
  if (!token) return null;

  return {
    token,
    username: localStorage.getItem('crms.username'),
    role: localStorage.getItem('crms.role'),
    expiresAt: localStorage.getItem('crms.expiresAt')
  };
}

function clearSession() {
  localStorage.removeItem('crms.token');
  localStorage.removeItem('crms.username');
  localStorage.removeItem('crms.role');
  localStorage.removeItem('crms.expiresAt');
}

function extractErrorMessage(data, fallback) {
  if (!data) return fallback;
  if (data.message) return data.message;
  if (data.errors) {
    const messages = Object.values(data.errors).flat();
    if (messages.length) return messages.join(' ');
  }
  return fallback;
}

async function apiRequest(path, options = {}) {
  const session = getSession();

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(session ? { Authorization: `Bearer ${session.token}` } : {}),
      ...(options.headers || {})
    }
  });

  if (response.status === 401) {
    clearSession();
    window.location.href = 'index.html';
    throw new Error('Your session has expired. Please sign in again.');
  }

  if (response.status === 204) {
    return null;
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(extractErrorMessage(data, 'Something went wrong. Please try again.'));
  }

  return data;
}

function apiGetUsers() {
  return apiRequest('/users');
}

function apiCreateUser(payload) {
  return apiRequest('/users', { method: 'POST', body: JSON.stringify(payload) });
}

function apiUpdateUser(id, payload) {
  return apiRequest(`/users/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
}

function apiResetPassword(id, newPassword) {
  return apiRequest(`/users/${id}/password`, {
    method: 'PUT',
    body: JSON.stringify({ newPassword })
  });
}

function apiSetUserStatus(id, isActive) {
  return apiRequest(`/users/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ isActive })
  });
}

// ---------- Departments ----------

function apiGetDepartments() {
  return apiRequest('/departments');
}

function apiGetDepartmentsManage() {
  return apiRequest('/departments/manage');
}

function apiCreateDepartment(payload) {
  return apiRequest('/departments', { method: 'POST', body: JSON.stringify(payload) });
}

function apiUpdateDepartment(id, payload) {
  return apiRequest(`/departments/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
}

function apiSetDepartmentStatus(id, isActive) {
  return apiRequest(`/departments/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ isActive })
  });
}

// ---------- Doctors ----------

function apiGetDoctors() {
  return apiRequest('/doctors');
}

function apiGetDoctorsManage() {
  return apiRequest('/doctors/manage');
}

function apiCreateDoctor(payload) {
  return apiRequest('/doctors', { method: 'POST', body: JSON.stringify(payload) });
}

function apiUpdateDoctor(id, payload) {
  return apiRequest(`/doctors/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
}

function apiSetDoctorStatus(id, isActive) {
  return apiRequest(`/doctors/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ isActive })
  });
}

// ---------- Procedures ----------

function apiGetProcedures() {
  return apiRequest('/procedures');
}

function apiGetProceduresManage() {
  return apiRequest('/procedures/manage');
}

function apiCreateProcedure(payload) {
  return apiRequest('/procedures', { method: 'POST', body: JSON.stringify(payload) });
}

function apiUpdateProcedure(id, payload) {
  return apiRequest(`/procedures/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
}

function apiSetProcedureStatus(id, isActive) {
  return apiRequest(`/procedures/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ isActive })
  });
}

// ---------- Session durations ("time of session") ----------

function apiGetSessionDurations() {
  return apiRequest('/session-durations');
}

function apiGetSessionDurationsManage() {
  return apiRequest('/session-durations/manage');
}

function apiCreateSessionDuration(payload) {
  return apiRequest('/session-durations', { method: 'POST', body: JSON.stringify(payload) });
}

function apiUpdateSessionDuration(id, payload) {
  return apiRequest(`/session-durations/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
}

function apiSetSessionDurationStatus(id, isActive) {
  return apiRequest(`/session-durations/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ isActive })
  });
}

// ---------- Cases ----------

function apiCreateCase(payload) {
  return apiRequest('/cases', { method: 'POST', body: JSON.stringify(payload) });
}

function apiGetMyCases() {
  return apiRequest('/cases/mine');
}

function apiGetForwardedToMe() {
  return apiRequest('/cases/forwarded-to-me');
}

function apiGetForwardedByMe() {
  return apiRequest('/cases/forwarded-by-me');
}

function apiGetCaseDetail(id) {
  return apiRequest(`/cases/${id}`);
}

function apiGetAssignableUsers() {
  return apiRequest('/cases/assignable-users');
}

function apiForwardCase(id, toUserId) {
  return apiRequest(`/cases/${id}/forward`, { method: 'POST', body: JSON.stringify({ toUserId }) });
}

function apiFollowUpCase(id, payload) {
  return apiRequest(`/cases/${id}/follow-up`, { method: 'POST', body: JSON.stringify(payload) });
}

function apiAssignCase(id) {
  return apiRequest(`/cases/${id}/assign`, { method: 'POST' });
}

function apiSetWaitingIn(id) {
  return apiRequest(`/cases/${id}/waiting-in`, { method: 'POST' });
}

// ---------- CertaCure integration ----------

const CERTACURE_BASE = 'http://192.168.1.30/pages/administrative/patient/patientRegistration';

function openCertaCure(phoneRaw) {
  let phone = String(phoneRaw ?? '').trim();
  if (!phone) return;
  phone = phone.replace(/\D/g, '');
  if (phone.startsWith('0')) phone = phone.slice(1);
  if (!phone.startsWith('962')) phone = '962' + phone;
  window.open(CERTACURE_BASE + '#phone=' + encodeURIComponent(phone), 'certacure');
}

function apiGetCalendarDay(dateIso) {
  return apiRequest(`/cases/calendar?date=${dateIso}`);
}

function apiGetCaseStats() {
  return apiRequest('/cases/stats');
}

function apiGetCaseStatsForMonth(monthIso) {
  return apiRequest(`/cases/stats?month=${monthIso}`);
}

function apiGetCasesExport(monthIso) {
  return apiRequest(`/cases/export?month=${monthIso}`);
}

function apiGetCasesExportRange(from, to) {
  return apiRequest(`/cases/export?from=${from}&to=${to}`);
}

// Shared Excel export builder — used by dashboard (month) and report (range).
// cases: CaseExportDto[], fromLabel/toLabel: display strings for the title.
function buildAndDownloadExcel(cases, fromLabel, toLabel, filename) {
  const lang = getLang();
  const arLocale = 'ar-EG';

  function esc(v) {
    if (!v && v !== 0) return '';
    return String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function fmtDate(val) {
    if (!val) return '';
    const d = new Date(val);
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }
  function fmtDateTime(val) {
    if (!val) return '';
    const d = new Date(val);
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function followUpLabel(n) {
    return lang === 'ar' ? `متابعة ${n}` : `Follow Up ${n}`;
  }

  function visibleFollowUps(c) {
    const fus = c.followUps || [];
    if (!fus.length) return [];
    const last = fus[fus.length - 1];
    if (last.resultingStatus === 'Success') return fus.slice(0, -1);
    return fus;
  }

  cases = cases.filter((c) => c.status !== 'WaitingIn');
  const allVisible = cases.map(visibleFollowUps);
  const maxFollowUps = allVisible.reduce((m, fus) => Math.max(m, fus.length), 0);

  const fixedHeaders = lang === 'ar'
    ? ['#', 'رقم الحالة', 'الاسم', 'الهاتف', 'الحالة', 'الإجراء الطبي', 'تاريخ الموعد', 'تاريخ الإنشاء', 'الوصف']
    : ['#', 'Case #', 'Name', 'Phone', 'Status', 'Procedure', 'Appointment Date', 'Create Date', 'Description'];

  const followUpHeaders = [];
  for (let i = 1; i <= maxFollowUps; i++) {
    const label = followUpLabel(i);
    followUpHeaders.push(label);
    followUpHeaders.push(lang === 'ar' ? 'الملاحظات' : 'Notes');
    followUpHeaders.push(lang === 'ar' ? 'التاريخ' : 'Date');
  }
  const allHeaders = [...fixedHeaders, ...followUpHeaders];

  const bodyRows = cases.map((c, i) => {
    const fus = allVisible[i];
    const fixedCells = [
      i + 1, c.id,
      esc(c.patientName), esc(c.phone), esc(c.status),
      esc(c.procedure || ''),
      fmtDateTime(c.appointmentDate),
      fmtDate(c.createdAt),
      esc(c.description)
    ];
    const fuCells = [];
    for (let j = 0; j < maxFollowUps; j++) {
      const fu = fus[j];
      // Localize the outcome so Waiting reads "Follow Up" / "متابعة", not the raw enum name.
      fuCells.push(fu && fu.resultingStatus ? esc(t(`status.${fu.resultingStatus}`)) : '');
      fuCells.push(fu ? esc(fu.note || '') : '');
      fuCells.push(fu ? fmtDateTime(fu.date) : '');
    }
    return `<tr>${[...fixedCells, ...fuCells].map((v) => `<td>${v}</td>`).join('')}</tr>`;
  }).join('');

  const title = toLabel
    ? `${lang === 'ar' ? 'من' : 'From'} ${fromLabel} ${lang === 'ar' ? 'إلى' : 'to'} ${toLabel}`
    : fromLabel;
  const dir = lang === 'ar' ? 'rtl' : 'ltr';

  const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
<head><meta charset="UTF-8"/><title>${title}</title>
<style>
  td,th{border:1px solid #ccc;padding:4px 8px;font-size:12px;}
  th{background:#1e3a5c;color:#fff;font-weight:700;white-space:nowrap;}
  tr:nth-child(even) td{background:#f4f7fb;}
  table{border-collapse:collapse;}
</style>
</head>
<body dir="${dir}">
<h2 style="font-family:sans-serif;color:#1e3a5c;">${lang === 'ar' ? 'مستشفى الأمل' : 'Al Amal Hospital'} — ${title}</h2>
<table>
  <thead><tr>${allHeaders.map((h) => `<th>${h}</th>`).join('')}</tr></thead>
  <tbody>${bodyRows}</tbody>
</table>
</body></html>`;

  const blob = new Blob(['﻿', html], { type: 'application/vnd.ms-excel;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ---------- Notifications ----------

function apiGetNotifications() {
  return apiRequest('/notifications');
}

function apiGetUnreadCount() {
  return apiRequest('/notifications/unread-count');
}

function apiMarkNotificationRead(id) {
  return apiRequest(`/notifications/${id}/read`, { method: 'POST' });
}

function apiMarkAllNotificationsRead() {
  return apiRequest('/notifications/read-all', { method: 'POST' });
}

function apiDeleteNotification(id) {
  return apiRequest(`/notifications/${id}`, { method: 'DELETE' });
}
