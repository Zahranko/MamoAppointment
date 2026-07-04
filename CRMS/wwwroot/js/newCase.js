const form = document.getElementById('case-form');
const formError = document.getElementById('case-form-error');
const submitBtn = document.getElementById('case-form-submit');
const dialSelect = document.getElementById('case-dial-code');

function setFormError(message) {
  if (!message) {
    formError.hidden = true;
    formError.textContent = '';
    return;
  }
  formError.hidden = false;
  formError.textContent = message;
}

function renderDialCodes() {
  dialSelect.innerHTML = COUNTRIES.map(
    (country) => `<option value="${country.dialCode}">${country.dialCode} ${country.name}</option>`
  ).join('');
  dialSelect.value = (COUNTRIES.find((c) => c.iso === 'JO') || COUNTRIES[0]).dialCode;
}

function setSubmitLoading(isLoading) {
  submitBtn.disabled = isLoading;
  submitBtn.querySelector('.btn-submit__label').textContent = isLoading ? 'Creating…' : 'Create case';
  submitBtn.querySelector('.btn-submit__spinner').hidden = !isLoading;
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  setFormError(null);

  const payload = {
    name: document.getElementById('case-name').value.trim(),
    phoneCountryCode: dialSelect.value,
    phoneNumber: document.getElementById('case-phone').value.trim().replace(/^0+/, ''),
    description: document.getElementById('case-description').value.trim()
  };

  setSubmitLoading(true);
  try {
    const created = await apiCreateCase(payload);
    window.location.href = `case.html?id=${created.id}`;
  } catch (err) {
    setFormError(tError(err.message));
    setSubmitLoading(false);
  }
});

renderDialCodes();
