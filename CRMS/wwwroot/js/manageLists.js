if (session && session.role !== 'Admin' && session.role !== 'Manager') {
  window.location.href = 'dashboard.html';
}

const isManagerOnly = session && session.role === 'Manager';

const RESOURCES = {
  department: {
    labelKey: 'manageLists.tab.department',
    subtitleKey: null,
    getAll: apiGetDepartmentsManage,
    create: apiCreateDepartment,
    update: apiUpdateDepartment,
    setStatus: apiSetDepartmentStatus,
    cache: [],
    loaded: false
  },
  doctor: {
    labelKey: 'manageLists.tab.doctor',
    subtitleKey: null,
    hasDepartment: true,
    getAll: apiGetDoctorsManage,
    create: apiCreateDoctor,
    update: apiUpdateDoctor,
    setStatus: apiSetDoctorStatus,
    cache: [],
    loaded: false
  },
  procedure: {
    labelKey: 'manageLists.tab.procedure',
    subtitleKey: 'manageLists.subtitle.procedure',
    getAll: apiGetProceduresManage,
    create: apiCreateProcedure,
    update: apiUpdateProcedure,
    setStatus: apiSetProcedureStatus,
    cache: [],
    loaded: false
  },
  duration: {
    labelKey: 'manageLists.tab.duration',
    subtitleKey: 'manageLists.subtitle.duration',
    fieldType: 'minutes',
    getAll: apiGetSessionDurationsManage,
    create: apiCreateSessionDuration,
    update: apiUpdateSessionDuration,
    setStatus: apiSetSessionDurationStatus,
    cache: [],
    loaded: false
  }
};

let activeTab = 'department';
let searchTerm = '';
let departmentOptions = [];

const tabsEl = document.getElementById('lists-tabs');
const subtitleEl = document.getElementById('lists-subtitle');
const searchInput = document.getElementById('lists-search');
const tableEl = document.getElementById('lists-table');
const theadEl = document.getElementById('lists-thead');
const tbodyEl = document.getElementById('lists-table-body');
const loadingEl = document.getElementById('lists-loading');
const emptyEl = document.getElementById('lists-empty');
const errorEl = document.getElementById('lists-error');
const countEl = document.getElementById('lists-count');
const addBtn = document.getElementById('add-btn');

function activeResource() {
  return RESOURCES[activeTab];
}

// Items don't all share a "name" field (durations only have minutes) — this
// is the single place that knows how to render an item as a string.
function displayName(item, r) {
  return r.fieldType === 'minutes' ? `${item.minutes} ${t('manageLists.field.minutes')}` : item.name;
}

async function ensureDepartmentOptions() {
  if (!departmentOptions.length) {
    departmentOptions = await apiGetDepartments();
  }
  return departmentOptions;
}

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

async function loadActive() {
  const r = activeResource();
  subtitleEl.textContent = r.subtitleKey ? t(r.subtitleKey) : '';
  setError(null);

  if (r.loaded) {
    render();
    return;
  }

  loadingEl.hidden = false;
  tableEl.hidden = true;
  emptyEl.hidden = true;
  countEl.textContent = '';

  try {
    r.cache = await r.getAll();
    r.loaded = true;
    render();
  } catch (err) {
    setError(err.message);
  } finally {
    loadingEl.hidden = true;
  }
}

function filterItems(items, r) {
  const term = searchTerm.trim().toLowerCase();
  if (!term) return items;
  return items.filter((i) => {
    const name = displayName(i, r).toLowerCase();
    const dept = (i.departmentName || '').toLowerCase();
    return name.includes(term) || dept.includes(term);
  });
}

function render() {
  const r = activeResource();
  loadingEl.hidden = true;

  theadEl.innerHTML = `
    <tr>
      <th>${r.fieldType === 'minutes' ? t('manageLists.col.minutes') : 'Name'}</th>
      ${r.hasDepartment ? '<th>Department</th>' : ''}
      <th>${t('common.active')}</th>
      <th></th>
    </tr>`;

  const filtered = filterItems(r.cache, r);

  if (!filtered.length) {
    tableEl.hidden = true;
    emptyEl.hidden = false;
    emptyEl.textContent = r.cache.length ? t('manageLists.noMatches') : t('manageLists.noItems');
    countEl.textContent = '';
    return;
  }

  emptyEl.hidden = true;
  tableEl.hidden = false;
  tbodyEl.innerHTML = filtered.map((item) => itemRowTemplate(item, r)).join('');
  countEl.textContent = `${filtered.length} / ${r.cache.length}`;

  tbodyEl.querySelectorAll('[data-action="edit"]').forEach((btn) =>
    btn.addEventListener('click', () => openItemModal(activeTab, findItem(btn.dataset.id)))
  );
  tbodyEl.querySelectorAll('[data-action="toggle-status"]').forEach((btn) =>
    btn.addEventListener('click', () => handleToggleStatus(findItem(btn.dataset.id)))
  );
}

function findItem(id) {
  return activeResource().cache.find((i) => String(i.id) === String(id));
}

function itemRowTemplate(item, r) {
  const statusClass = item.isActive ? 'status-pill--active' : 'status-pill--inactive';
  const statusLabel = item.isActive ? t('common.active') : t('common.disabled');
  const toggleLabel = item.isActive ? t('common.disable') : t('common.enable');
  const toggleClass = item.isActive ? 'btn-action btn-action--danger' : 'btn-action';
  const departmentCell = r.hasDepartment
    ? `<td data-label="Department">${escapeHtml(item.departmentName)}</td>`
    : '';

  return `
    <tr>
      <td data-label="Name">${escapeHtml(displayName(item, r))}</td>
      ${departmentCell}
      <td data-label="Status"><span class="status-pill ${statusClass}">${statusLabel}</span></td>
      <td data-label="Actions">
        <div class="row-actions">
          <button type="button" class="btn-action" data-action="edit" data-id="${item.id}">${t('common.edit')}</button>
          <button type="button" class="${toggleClass}" data-action="toggle-status" data-id="${item.id}">${toggleLabel}</button>
        </div>
      </td>
    </tr>
  `;
}

// ---------- Tabs + search ----------

tabsEl.addEventListener('click', (e) => {
  const button = e.target.closest('.seg');
  if (!button) return;
  activeTab = button.dataset.tab;
  tabsEl.querySelectorAll('.seg').forEach((b) => b.classList.toggle('seg--active', b === button));
  searchTerm = '';
  searchInput.value = '';
  loadActive();
});

searchInput.addEventListener('input', () => {
  searchTerm = searchInput.value;
  render();
});

addBtn.addEventListener('click', () => openItemModal(activeTab, null));

// ---------- Add/edit modal ----------

const listItemModal = document.getElementById('list-item-modal');
const listItemForm = document.getElementById('list-item-form');
const listItemModalTitle = document.getElementById('list-item-modal-title');
const listItemNameLabel = document.querySelector('label[for="list-item-name"]');
const listItemNameInput = document.getElementById('list-item-name');
const listItemDepartmentField = document.getElementById('list-item-department-field');
const listItemDepartmentSelect = document.getElementById('list-item-department');
const listItemFormError = document.getElementById('list-item-form-error');
const listItemFormSubmit = document.getElementById('list-item-form-submit');

let editingItemId = null;

document.getElementById('list-item-modal-close').addEventListener('click', closeItemModal);
document.getElementById('list-item-modal-cancel').addEventListener('click', closeItemModal);
listItemModal.addEventListener('click', (e) => {
  if (e.target === listItemModal) closeItemModal();
});

async function openItemModal(key, item) {
  activeTab = key;
  editingItemId = item ? item.id : null;
  listItemForm.reset();
  setFormError(listItemFormError, null);

  const resource = RESOURCES[key];
  const label = t(resource.labelKey);
  listItemModalTitle.textContent = `${item ? t('common.edit') : t('common.add')} — ${label}`;

  if (resource.fieldType === 'minutes') {
    listItemNameLabel.textContent = t('manageLists.field.minutes');
    listItemNameInput.type = 'number';
    listItemNameInput.min = '1';
    listItemNameInput.max = '1440';
    listItemNameInput.removeAttribute('minlength');
    listItemNameInput.value = item ? item.minutes : '';
  } else {
    listItemNameLabel.textContent = 'Name';
    listItemNameInput.type = 'text';
    listItemNameInput.removeAttribute('min');
    listItemNameInput.removeAttribute('max');
    listItemNameInput.minLength = 2;
    listItemNameInput.value = item ? item.name : '';
  }

  listItemDepartmentField.hidden = !resource.hasDepartment;
  if (resource.hasDepartment) {
    try {
      const departments = await ensureDepartmentOptions();
      listItemDepartmentSelect.innerHTML =
        `<option value="">${t('common.selectOption')}</option>` +
        departments.map((d) => `<option value="${d.id}">${escapeHtml(d.name)}</option>`).join('');
      listItemDepartmentSelect.value = item ? String(item.departmentId) : '';
    } catch (err) {
      setFormError(listItemFormError, err.message);
    }
  }

  listItemModal.hidden = false;
  listItemNameInput.focus();
}

function closeItemModal() {
  listItemModal.hidden = true;
}

listItemForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  setFormError(listItemFormError, null);

  const r = RESOURCES[activeTab];
  const payload = r.fieldType === 'minutes'
    ? { minutes: Number(listItemNameInput.value) }
    : { name: listItemNameInput.value.trim() };

  if (r.hasDepartment) {
    const departmentId = Number(listItemDepartmentSelect.value);
    if (!departmentId) {
      setFormError(listItemFormError, 'INVALID_DEPARTMENT');
      return;
    }
    payload.departmentId = departmentId;
  }

  setSubmitLoading(listItemFormSubmit, true);
  try {
    if (editingItemId) {
      const updated = await r.update(editingItemId, payload);
      const index = r.cache.findIndex((i) => i.id === updated.id);
      if (index !== -1) r.cache[index] = updated;
    } else {
      const created = await r.create(payload);
      r.cache.push(created);
    }
    render();
    closeItemModal();
  } catch (err) {
    setFormError(listItemFormError, err.message);
  } finally {
    setSubmitLoading(listItemFormSubmit, false);
  }
});

// ---------- Status confirm modal ----------

const confirmModal = document.getElementById('confirm-modal');
const confirmModalMessage = document.getElementById('confirm-modal-message');
const confirmModalError = document.getElementById('confirm-modal-error');
const confirmModalAccept = document.getElementById('confirm-modal-accept');
let pendingStatusChange = null;

document.getElementById('confirm-modal-close').addEventListener('click', closeConfirmModal);
document.getElementById('confirm-modal-cancel').addEventListener('click', closeConfirmModal);
confirmModal.addEventListener('click', (e) => {
  if (e.target === confirmModal) closeConfirmModal();
});

function handleToggleStatus(item) {
  const r = activeResource();
  const nextIsActive = !item.isActive;
  pendingStatusChange = { id: item.id, isActive: nextIsActive };

  const name = displayName(item, r);
  confirmModalMessage.textContent = nextIsActive
    ? `${t('common.enable')} "${name}"?`
    : `${t('common.disable')} "${name}"?`;
  setFormError(confirmModalError, null);
  confirmModal.hidden = false;
}

function closeConfirmModal() {
  confirmModal.hidden = true;
  pendingStatusChange = null;
}

confirmModalAccept.addEventListener('click', async () => {
  if (!pendingStatusChange) return;
  setFormError(confirmModalError, null);

  const { id, isActive } = pendingStatusChange;
  const r = activeResource();

  try {
    await r.setStatus(id, isActive);
    const item = findItem(id);
    if (item) item.isActive = isActive;
    render();
    closeConfirmModal();
  } catch (err) {
    setFormError(confirmModalError, err.message);
  }
});

// ---------- Shared helpers ----------

function setFormError(element, message) {
  if (!message) {
    element.hidden = true;
    element.textContent = '';
    return;
  }
  element.hidden = false;
  element.textContent = tError(message);
}

function setSubmitLoading(button, isLoading) {
  const labelEl = button.querySelector('.btn-submit__label');
  const spinnerEl = button.querySelector('.btn-submit__spinner');
  button.disabled = isLoading;
  labelEl.textContent = isLoading ? t('common.saving') : t('common.save');
  spinnerEl.hidden = !isLoading;
}

// ---------- Init ----------

if (isManagerOnly) {
  // Manager can only manage procedures — hide every other tab and activate procedure.
  tabsEl.querySelectorAll('.seg[data-tab]').forEach((btn) => {
    if (btn.dataset.tab !== 'procedure') {
      btn.hidden = true;
      btn.classList.remove('seg--active');
    } else {
      btn.classList.add('seg--active');
    }
  });
  activeTab = 'procedure';
}

if (session && (session.role === 'Admin' || session.role === 'Manager')) {
  searchInput.placeholder = t('common.search');
  loadActive();
}
