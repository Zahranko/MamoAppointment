if (session && session.role !== 'Admin') {
  window.location.href = 'dashboard.html';
}

// ---------- Users table ----------

let usersCache = [];
let editingUserId = null;

const usersTable = document.getElementById('users-table');
const usersTableBody = document.getElementById('users-table-body');
const usersLoading = document.getElementById('users-loading');
const usersEmpty = document.getElementById('users-empty');
const usersError = document.getElementById('users-error');

async function loadUsers() {
  usersLoading.hidden = false;
  usersTable.hidden = true;
  usersEmpty.hidden = true;
  setUsersError(null);

  try {
    usersCache = await apiGetUsers();
    renderUsersTable(usersCache);
  } catch (err) {
    setUsersError(err.message);
  } finally {
    usersLoading.hidden = true;
  }
}

function setUsersError(message) {
  if (!message) {
    usersError.hidden = true;
    usersError.textContent = '';
    return;
  }
  usersError.hidden = false;
  usersError.textContent = message;
}

function renderUsersTable(users) {
  if (!users.length) {
    usersTable.hidden = true;
    usersEmpty.hidden = false;
    return;
  }

  usersTable.hidden = false;
  usersEmpty.hidden = true;
  usersTableBody.innerHTML = users.map(rowTemplate).join('');

  usersTableBody.querySelectorAll('[data-action="edit"]').forEach((btn) =>
    btn.addEventListener('click', () => openUserModal(findUser(btn.dataset.id)))
  );
  usersTableBody.querySelectorAll('[data-action="reset-password"]').forEach((btn) =>
    btn.addEventListener('click', () => openPasswordModal(findUser(btn.dataset.id)))
  );
  usersTableBody.querySelectorAll('[data-action="toggle-status"]').forEach((btn) =>
    btn.addEventListener('click', () => handleToggleStatus(findUser(btn.dataset.id)))
  );
}

function findUser(id) {
  return usersCache.find((u) => String(u.id) === String(id));
}

function rowTemplate(user) {
  const createdAt = new Date(user.createdAt).toLocaleDateString();
  const statusClass = user.isActive ? 'status-pill--active' : 'status-pill--inactive';
  const statusLabel = user.isActive ? 'Active' : 'Disabled';
  const isSelf = session.username === user.username;
  const toggleLabel = user.isActive ? 'Disable' : 'Enable';
  const toggleClass = user.isActive ? 'btn-action btn-action--danger' : 'btn-action';

  return `
    <tr>
      <td data-label="Username">${escapeHtml(user.username)}</td>
      <td data-label="Role">${escapeHtml(user.role)}</td>
      <td data-label="Status"><span class="status-pill ${statusClass}">${statusLabel}</span></td>
      <td data-label="Created">${createdAt}</td>
      <td data-label="Actions">
        <div class="row-actions">
          <button type="button" class="btn-action" data-action="edit" data-id="${user.id}">Edit</button>
          <button type="button" class="btn-action" data-action="reset-password" data-id="${user.id}">Reset password</button>
          <button type="button" class="${toggleClass}" data-action="toggle-status" data-id="${user.id}" ${isSelf && user.isActive ? 'disabled title="You cannot disable your own account"' : ''}>${toggleLabel}</button>
        </div>
      </td>
    </tr>
  `;
}

function escapeHtml(value) {
  const div = document.createElement('div');
  div.textContent = value;
  return div.innerHTML;
}

// ---------- User create/edit modal ----------

const userModal = document.getElementById('user-modal');
const userForm = document.getElementById('user-form');
const userModalTitle = document.getElementById('user-modal-title');
const userUsernameInput = document.getElementById('user-username');
const userPasswordField = document.getElementById('user-password-field');
const userPasswordInput = document.getElementById('user-password');
const userRoleInput = document.getElementById('user-role');
const userFormError = document.getElementById('user-form-error');
const userFormSubmit = document.getElementById('user-form-submit');

document.getElementById('add-user-btn').addEventListener('click', () => openUserModal(null));
document.getElementById('user-modal-close').addEventListener('click', closeUserModal);
document.getElementById('user-modal-cancel').addEventListener('click', closeUserModal);
userModal.addEventListener('click', (e) => {
  if (e.target === userModal) closeUserModal();
});

function openUserModal(user) {
  editingUserId = user ? user.id : null;
  userForm.reset();
  setFormError(userFormError, null);

  if (user) {
    userModalTitle.textContent = 'Edit User';
    userUsernameInput.value = user.username;
    userRoleInput.value = user.role;
    userPasswordField.hidden = true;
    userPasswordInput.required = false;
  } else {
    userModalTitle.textContent = 'Add User';
    userRoleInput.value = 'Employee';
    userPasswordField.hidden = false;
    userPasswordInput.required = true;
  }

  userModal.hidden = false;
  userUsernameInput.focus();
}

function closeUserModal() {
  userModal.hidden = true;
}

userForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  setFormError(userFormError, null);

  const username = userUsernameInput.value.trim();
  const role = userRoleInput.value;
  const password = userPasswordInput.value;

  setSubmitLoading(userFormSubmit, true, 'Save');
  try {
    if (editingUserId) {
      const updated = await apiUpdateUser(editingUserId, { username, role });
      replaceUserInCache(updated);
    } else {
      const created = await apiCreateUser({ username, password, role });
      usersCache.push(created);
    }
    renderUsersTable(usersCache);
    closeUserModal();
  } catch (err) {
    setFormError(userFormError, err.message);
  } finally {
    setSubmitLoading(userFormSubmit, false, 'Save');
  }
});

function replaceUserInCache(updated) {
  const index = usersCache.findIndex((u) => u.id === updated.id);
  if (index !== -1) usersCache[index] = updated;
}

// ---------- Reset password modal ----------

const passwordModal = document.getElementById('password-modal');
const passwordForm = document.getElementById('password-form');
const passwordModalUsername = document.getElementById('password-modal-username');
const newPasswordInput = document.getElementById('new-password');
const passwordFormError = document.getElementById('password-form-error');
const passwordFormSubmit = document.getElementById('password-form-submit');
let resettingUserId = null;

document.getElementById('password-modal-close').addEventListener('click', closePasswordModal);
document.getElementById('password-modal-cancel').addEventListener('click', closePasswordModal);
passwordModal.addEventListener('click', (e) => {
  if (e.target === passwordModal) closePasswordModal();
});

function openPasswordModal(user) {
  resettingUserId = user.id;
  passwordForm.reset();
  setFormError(passwordFormError, null);
  passwordModalUsername.textContent = user.username;
  passwordModal.hidden = false;
  newPasswordInput.focus();
}

function closePasswordModal() {
  passwordModal.hidden = true;
}

passwordForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  setFormError(passwordFormError, null);

  setSubmitLoading(passwordFormSubmit, true, 'Reset Password');
  try {
    await apiResetPassword(resettingUserId, newPasswordInput.value);
    closePasswordModal();
  } catch (err) {
    setFormError(passwordFormError, err.message);
  } finally {
    setSubmitLoading(passwordFormSubmit, false, 'Reset Password');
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

function handleToggleStatus(user) {
  const nextIsActive = !user.isActive;
  pendingStatusChange = { id: user.id, isActive: nextIsActive };

  confirmModalMessage.textContent = nextIsActive
    ? `Re-enable ${user.username}'s account? They will be able to sign in again.`
    : `Disable ${user.username}'s account? They will no longer be able to sign in.`;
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

  try {
    await apiSetUserStatus(pendingStatusChange.id, pendingStatusChange.isActive);
    const user = findUser(pendingStatusChange.id);
    if (user) user.isActive = pendingStatusChange.isActive;
    renderUsersTable(usersCache);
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
  element.textContent = message;
}

function setSubmitLoading(button, isLoading, label) {
  const labelEl = button.querySelector('.btn-submit__label');
  const spinnerEl = button.querySelector('.btn-submit__spinner');
  button.disabled = isLoading;
  labelEl.textContent = isLoading ? 'Saving...' : label;
  spinnerEl.hidden = !isLoading;
}

// ---------- Init ----------

if (session && session.role === 'Admin') {
  loadUsers();
}
