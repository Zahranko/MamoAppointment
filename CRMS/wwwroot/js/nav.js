const session = getSession();

if (!session) {
  window.location.href = 'index.html';
}

// Single source of truth for the drawer. Add new sections here as they're built —
// set `roles` to restrict an item to specific roles, omit it to show to everyone.
const NAV_ITEMS = [
  { href: 'dashboard.html', labelKey: 'nav.dashboard' },
  { href: 'calendar.html', labelKey: 'nav.calendar' },
  { href: 'cases-forwarded-in.html', labelKey: 'nav.forwardedToMe' },
  { href: 'cases-forwarded-out.html', labelKey: 'nav.forwardedByMe' },
  { href: 'manageLists.html', labelKey: 'nav.manageLists', roles: ['Admin', 'Manager'] },
  { href: 'userManage.html', labelKey: 'nav.userManagement', roles: ['Admin'] },
  { href: 'report.html', labelKey: 'nav.report', roles: ['Admin', 'Manager'] }
];

function currentPage() {
  return window.location.pathname.split('/').pop() || 'dashboard.html';
}

function visibleNavItems() {
  return NAV_ITEMS.filter((item) => !item.roles || item.roles.includes(session.role));
}

function renderDrawerNav() {
  const list = document.getElementById('drawer-nav-list');
  if (!list) return;

  const page = currentPage();
  list.innerHTML = visibleNavItems()
    .map(
      (item) =>
        `<li><a href="${item.href}" class="${item.href === page ? 'active' : ''}">${t(item.labelKey)}</a></li>`
    )
    .join('');
}

function renderTopbarNav() {
  const topbar = document.querySelector('.topbar');
  if (!topbar || document.getElementById('topbar-nav')) return;

  const page = currentPage();
  const nav = document.createElement('nav');
  nav.id = 'topbar-nav';
  nav.className = 'topbar__nav';
  nav.setAttribute('aria-label', 'Main navigation');
  nav.innerHTML = visibleNavItems()
    .map((item) => `<a href="${item.href}" class="${item.href === page ? 'active' : ''}">${t(item.labelKey)}</a>`)
    .join('');

  // Insert between logo-left and user-right.
  const userDiv = topbar.querySelector('.topbar__user');
  topbar.insertBefore(nav, userDiv);

  // Lang toggle for desktop — globe icon next to logout.
  if (userDiv && !document.getElementById('topbar-lang-btn')) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'topbar-lang-btn';
    btn.className = 'btn-logout btn-logout--icon topbar__lang-btn';
    btn.setAttribute('aria-label', t('lang.toggle'));
    btn.innerHTML =
      '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M3 12h18M12 3a13 13 0 0 1 0 18M12 3a13 13 0 0 0 0 18" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>' +
      `<span class="sr-only">${t('lang.toggle')}</span>`;
    btn.addEventListener('click', () => setLang(getLang() === 'ar' ? 'en' : 'ar'));
    // Insert before logout button.
    const logoutBtn = userDiv.querySelector('#logout-btn');
    userDiv.insertBefore(btn, logoutBtn);
  }
}

function openDrawer() {
  document.getElementById('drawer').classList.add('drawer--open');
  document.getElementById('drawer-overlay').classList.add('drawer-overlay--visible');
  document.getElementById('menu-toggle').setAttribute('aria-expanded', 'true');
}

function closeDrawer() {
  document.getElementById('drawer').classList.remove('drawer--open');
  document.getElementById('drawer-overlay').classList.remove('drawer-overlay--visible');
  document.getElementById('menu-toggle').setAttribute('aria-expanded', 'false');
}

if (session) {
  document.getElementById('welcome-name').textContent = `Hi, ${session.username}`;
  document.getElementById('welcome-role').textContent = session.role;

  const logoutBtn = document.getElementById('logout-btn');
  logoutBtn.classList.add('btn-logout--icon');
  logoutBtn.setAttribute('aria-label', t('common.logout'));
  logoutBtn.innerHTML =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M16 17l5-5-5-5M21 12H9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
    `<span class="sr-only">${t('common.logout')}</span>`;
  logoutBtn.addEventListener('click', () => {
    clearSession();
    window.location.href = 'index.html';
  });

  document.getElementById('menu-toggle').addEventListener('click', openDrawer);
  document.getElementById('drawer-close').addEventListener('click', closeDrawer);
  document.getElementById('drawer-overlay').addEventListener('click', closeDrawer);
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeDrawer();
  });

  renderDrawerNav();
  renderTopbarNav();
  renderDrawerUser();
}

// Show the signed-in user inside the drawer too — on mobile the topbar greeting
// is hidden to keep the header on one row, so this is where identity lives there.
function renderDrawerUser() {
  const navList = document.getElementById('drawer-nav-list');
  if (!navList || document.getElementById('drawer-user')) return;

  const userEl = document.createElement('div');
  userEl.id = 'drawer-user';
  userEl.className = 'drawer__user';
  userEl.innerHTML = '<span class="drawer__user-name"></span><span class="badge"></span>';
  userEl.querySelector('.drawer__user-name').textContent = `Hi, ${session.username}`;
  userEl.querySelector('.badge').textContent = session.role;
  navList.parentNode.insertBefore(userEl, navList);
}
