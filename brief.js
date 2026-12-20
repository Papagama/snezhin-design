import { cleanAnswers, validateStep, formatBrief } from './brief-model.mjs?v=20261220-local';

const form = document.getElementById('project-brief');
const steps = JSON.parse(document.getElementById('brief-schema').textContent);
const fields = steps.flatMap(s => s.fields);
const byId = id => document.getElementById(id);
const controls = name => [...form.elements].filter(el => el.name === name);
let current = 0;
// Never restore or read old form answers. Offer explicit removal on this device.
const oldKey = 'snezhin-brief-v1';
try {
  byId('old-draft').hidden = !Object.keys(localStorage).includes(oldKey);
} catch {}
byId('forget-draft').addEventListener('click', () => {
  try {
    localStorage.removeItem(oldKey);
    byId('old-draft').textContent = 'Старый черновик удалён из этого браузера.';
  } catch { byId('old-draft').textContent = 'Очистите данные сайта через настройки браузера.'; }
});
const answers = () => cleanAnswers(steps, Object.fromEntries(fields.flatMap(f => [
  [f.id, f.type === 'checkbox' ? controls(f.id).filter(el => el.checked).map(el => el.value) : f.type === 'radio' ? controls(f.id).find(el => el.checked)?.value || '' : byId(f.id).value],
  ...(f.options?.includes('Другое') ? [[`${f.id}Other`, byId(`${f.id}Other`).value]] : [])
])));

function syncOther() {
  for (const f of fields.filter(f => f.options?.includes('Другое'))) {
    const visible = controls(f.id).some(el => el.checked && el.value === 'Другое');
    form.querySelector(`[data-other="${f.id}"]`).hidden = !visible;
    byId(`${f.id}Other`).disabled = !visible;
    byId(`${f.id}Other`).required = visible;
  }
}
function focusElement(el) {
  el.focus({ preventScroll: true });
  el.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
}
function showStep(index, focus = true) {
  current = index;
  form.querySelectorAll('[data-step]').forEach((section,i) => { section.hidden = i !== index; });
  byId('brief-progress-label').textContent = `Шаг ${index + 1} из 7`;
  byId('brief-progress').value = index + 1;
  byId('brief-progress').textContent = `${index + 1} из 7`;
  byId('brief-back').hidden = index === 0;
  byId('brief-next').hidden = index === 6;
  byId('brief-submit').hidden = index !== 6;
  if (focus) focusElement(byId(`brief-step-${index}`));
}
function clearErrors() {
  form.querySelectorAll('.brief-error').forEach(el => { el.hidden = true; el.textContent = ''; });
  form.querySelectorAll('[aria-invalid]').forEach(el => el.removeAttribute('aria-invalid'));
}
function displayErrors(errors) {
  for (const [id,message] of Object.entries(errors)) {
    byId(`${id}-error`).textContent = message;
    byId(`${id}-error`).hidden = false;
    const targets = id === 'contacts' ? ['phone','telegram','email'].map(byId) : controls(id);
    targets.forEach(el => el.setAttribute('aria-invalid','true'));
  }
  const first = form.querySelector('[data-step]:not([hidden]) [aria-invalid="true"]');
  if (first) focusElement(first);
}
function check(index, values = answers()) {
  clearErrors();
  const errors = validateStep(steps[index], values, byId('consent').checked, index === 6);
  displayErrors(errors);
  return !Object.keys(errors).length;
}
for (const id of ['phone','telegram','email']) byId(id).setAttribute('aria-describedby', `${id}-error contacts-error brief-contact-note`);
byId('consent').checked = false;
syncOther();
form.hidden = false;
form.addEventListener('input', event => {
  if (event.target !== byId('consent')) byId('consent').checked = false;
});
form.addEventListener('change', event => {
  const f = fields.find(f => f.id === event.target.name);
  if (f?.exclusive && event.target.checked) controls(f.id).forEach(el => {
    if (el !== event.target && (event.target.value === f.exclusive || el.value === f.exclusive)) el.checked = false;
  });
  syncOther();
});
byId('brief-next').addEventListener('click', () => { if (check(current)) showStep(current + 1); });
byId('brief-back').addEventListener('click', () => { clearErrors(); showStep(current - 1); });
form.addEventListener('keydown', event => {
  if (event.key === 'Enter' && event.target.matches('input:not([type=checkbox]):not([type=radio])')) event.preventDefault();
});
form.addEventListener('submit', event => {
  event.preventDefault();
  if (current !== 6) return;
  const values = answers();
  for (let i = 0; i < steps.length; i++) {
    const errors = validateStep(steps[i], values, byId('consent').checked, i === 6);
    if (Object.keys(errors).length) { clearErrors(); showStep(i, false); displayErrors(errors); return; }
  }
  byId('brief-preview').value = formatBrief(steps, values);
  form.hidden = true;
  byId('brief-success').hidden = false;
  focusElement(byId('brief-success-title'));
});

byId('brief-copy').addEventListener('click', async () => {
  const preview = byId('brief-preview');
  try {
    await navigator.clipboard.writeText(preview.value);
    byId('copy-result').textContent = 'Текст скопирован. Вставьте его в письмо и отправьте. На общем устройстве затем очистите буфер обмена.';
  } catch {
    preview.focus();
    preview.select();
    byId('copy-result').textContent = 'Текст выделен. Выберите «Копировать» на устройстве.';
  }
});

function returnToForm(clear) {
  if (clear) form.reset();
  byId('consent').checked = false;
  byId('brief-preview').value = '';
  byId('copy-result').textContent = '';
  byId('brief-success').hidden = true;
  form.hidden = false;
  syncOther();
  clearErrors();
  showStep(clear ? 0 : steps.length - 1);
}
byId('brief-edit').addEventListener('click', () => returnToForm(false));
byId('brief-clear').addEventListener('click', () => returnToForm(true));
