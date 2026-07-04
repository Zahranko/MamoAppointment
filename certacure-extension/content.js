'use strict';

const log = (...a) => console.log('%c[CertaCure]', 'color:#1a73a7;font-weight:bold', ...a);

function grabPhone() {
  const fromHash = new URLSearchParams(location.hash.slice(1)).get('phone');
  const fromQuery = new URLSearchParams(location.search).get('phone');
  return fromHash || fromQuery;
}

function setAngularValue(input, value) {
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
  setter.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

function openPanel() {
  const el = document.querySelector('#search-item');
  if (el) { log('clicking #search-item'); el.click(); }
}

let activeRun = null;

function run() {
  let phone = grabPhone();
  if (phone) {
    sessionStorage.setItem('cc_autosearch_phone', phone);
  } else {
    phone = sessionStorage.getItem('cc_autosearch_phone');
  }
  if (!phone) { log('no phone — skipping run'); return; }

  if (activeRun) {
    clearInterval(activeRun.timer);
    clearTimeout(activeRun.timeout);
  }

  log('starting run with phone =', phone);
  let done = false;
  let lastOpenAttempt = 0;

  const timer = setInterval(() => {
    if (done) return;
    const input = document.querySelector('#phoneNumber');
    const btn = document.querySelector('button.btn-outline-primary.btn-block');
    if (input && btn && input.offsetParent !== null) {
      done = true;
      sessionStorage.removeItem('cc_autosearch_phone');
      log('phone field visible — filling with', phone);
      setAngularValue(input, phone);
      let tries = 0;
      const clickTimer = setInterval(() => {
        if (input.value !== phone) {
          setAngularValue(input, phone);
        } else {
          clearInterval(clickTimer);
          btn.click();
        }
        if (++tries > 10) { clearInterval(clickTimer); btn.click(); }
      }, 300);
    } else {
      const now = Date.now();
      if (now - lastOpenAttempt > 1500) {
        lastOpenAttempt = now;
        openPanel();
      }
    }
  }, 300);

  const timeout = setTimeout(() => {
    clearInterval(timer);
    if (!done) log('timed out after 60s.');
  }, 60000);

  activeRun = { timer, timeout };
}

// ---- SPA URL-change detection ----
let lastUrl = location.href;
function onUrlMaybeChanged() {
  if (location.href !== lastUrl) {
    lastUrl = location.href;
    log('URL changed →', location.href);
    run();
  }
}

['pushState', 'replaceState'].forEach((fn) => {
  const orig = history[fn];
  history[fn] = function (...args) {
    const ret = orig.apply(this, args);
    onUrlMaybeChanged();
    return ret;
  };
});
window.addEventListener('popstate', onUrlMaybeChanged);
window.addEventListener('hashchange', onUrlMaybeChanged);

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', run);
} else {
  run();
}
