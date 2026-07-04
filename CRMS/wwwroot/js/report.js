const fromInput = document.getElementById('report-from');
const toInput = document.getElementById('report-to');
const exportBtn = document.getElementById('report-export-btn');
const feedbackEl = document.getElementById('report-feedback');
const countEl = document.getElementById('report-count');

// Default: first day of current month → today.
(function setDefaults() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  toInput.value = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  fromInput.value = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-01`;
})();

function setError(msg) {
  if (msg) {
    feedbackEl.textContent = msg;
    feedbackEl.hidden = false;
  } else {
    feedbackEl.hidden = true;
    feedbackEl.textContent = '';
  }
  countEl.hidden = true;
}

exportBtn.addEventListener('click', async () => {
  const from = fromInput.value;
  const to = toInput.value;

  if (!from || !to) {
    setError(t('report.from') + ' / ' + t('report.to') + ' required');
    return;
  }
  if (from > to) {
    setError(tError('INVALID_DATE_RANGE'));
    return;
  }

  setError(null);
  exportBtn.disabled = true;
  exportBtn.textContent = t('report.exporting');

  let cases;
  try {
    cases = await apiGetCasesExportRange(from, to);
  } catch (err) {
    setError(tError(err.message));
    exportBtn.disabled = false;
    exportBtn.setAttribute('data-i18n', 'report.export');
    exportBtn.textContent = t('report.export');
    return;
  }

  exportBtn.disabled = false;
  exportBtn.setAttribute('data-i18n', 'report.export');
  exportBtn.textContent = t('report.export');

  if (!cases.length) {
    countEl.textContent = t('report.noData');
    countEl.hidden = false;
    return;
  }

  const lang = getLang();
  countEl.textContent = `${cases.length} ${t('report.caseCount')}`;
  countEl.hidden = false;

  const fromLabel = new Date(from + 'T00:00:00').toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  const toLabel   = new Date(to   + 'T00:00:00').toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US', { year: 'numeric', month: 'long', day: 'numeric' });

  buildAndDownloadExcel(cases, fromLabel, toLabel, `report-${from}-to-${to}.xls`);
});
