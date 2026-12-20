import { briefSteps } from './brief-data.mjs';
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function renderField(f) {
  const label = `${esc(f.label)}${f.required ? ' <span class="brief-required">*</span>' : ''}`;
  const described = `${f.id}-error${f.hint ? ` ${f.id}-hint` : ''}${f.required ? ' brief-required-note' : ''}`;
  const attrs = `id="${f.id}" name="${f.id}" aria-describedby="${described}"${f.required && !f.options ? ' required' : ''}${f.autocomplete ? ` autocomplete="${f.autocomplete}"` : ''}`;
  const hint = f.hint ? `<p class="brief-hint" id="${f.id}-hint">${esc(f.hint)}</p>` : '';
  const error = `<p class="brief-error" id="${f.id}-error" hidden></p>`;
  const other = f.options?.includes('Другое') ? `<div class="brief-other" data-other="${f.id}" hidden><label for="${f.id}Other">Расскажите подробнее <span class="brief-required">*</span></label><textarea id="${f.id}Other" name="${f.id}Other" maxlength="2000" rows="3" aria-describedby="${f.id}Other-error" disabled></textarea><p class="brief-error" id="${f.id}Other-error" hidden></p></div>` : '';
  let control;
  if (f.type === 'checkbox' || f.type === 'radio') {
    control = `<fieldset class="brief-field" data-field="${f.id}"><legend>${label}</legend>${hint}<div class="brief-options">${f.options.map((v,i) => `<label class="brief-option" for="${f.id}-${i}"><input id="${f.id}-${i}" type="${f.type}" name="${f.id}" value="${esc(v)}" aria-describedby="${described}"><span>${esc(v)}</span></label>`).join('')}</div>${error}${other}</fieldset>`;
  } else {
    const placeholder = esc(f.placeholder || '');
    const input = f.type === 'textarea' ? `<textarea ${attrs} maxlength="4000" rows="3" placeholder="${placeholder}"></textarea>` : f.type === 'select' ? `<select ${attrs}><option value="">Выберите вариант, если уже знаете</option>${f.options.map(v => `<option>${esc(v)}</option>`).join('')}</select>` : `<input ${attrs} type="${f.type}" maxlength="200" placeholder="${placeholder}">`;
    control = `<div class="brief-field" data-field="${f.id}"><label for="${f.id}">${label}</label>${hint}${input}${error}</div>`;
  }
  return `${f.contact ? '<div class="brief-contact-heading"><h3>Как с вами связаться?</h3><p id="brief-contact-note">Укажите имя и хотя бы один контакт: телефон, Telegram или email.</p><p id="contacts-error" class="brief-error" hidden></p></div>' : ''}${control}`;
}
export function briefBody(email) {
  return `<link rel="stylesheet" href="/brief.css?v=20261220-local"><div class="shell brief-page">
    <nav class="breadcrumbs" aria-label="Хлебные крошки"><a href="/">Главная</a><span>/</span><span>Бриф</span></nav>
    <header class="brief-intro"><h1>Расскажите о вашем проекте</h1><p>Здесь вы подготовите текст письма. Ответы остаются на устройстве, пока вы сами не отправите письмо из своей почты. После перезагрузки страницы ответы могут пропасть.</p><p class="brief-time">Обычно заполнение занимает 3–5 минут.</p><p class="brief-hint">Указывайте только свои контакты. Не добавляйте чужие данные, пароли, реквизиты карт, документы и сведения о здоровье. <a href="/privacy.html" target="_blank" rel="noopener">Как обрабатываются данные</a></p></header>
    <p id="old-draft" hidden>На устройстве остался черновик прежней версии. Он не загружается в форму. <button type="button" id="forget-draft">Удалить старый черновик</button></p>
    <form id="project-brief" novalidate autocomplete="off" hidden>
      <div class="brief-progress"><span id="brief-progress-label" aria-live="polite">Шаг 1 из 7</span><progress id="brief-progress" value="1" max="7" aria-labelledby="brief-progress-label">1 из 7</progress></div>
      <p class="brief-hint" id="brief-required-note">* Обязательные поля. Остальные можно пропустить.</p>
      ${briefSteps.map((step,i) => `<section class="brief-step" data-step="${i}" aria-labelledby="brief-step-${i}"${i ? ' hidden' : ''}><h2 id="brief-step-${i}" tabindex="-1">${esc(step.title)}</h2>${step.fields.map(renderField).join('')}${i === 6 ? `<div class="brief-field"><p class="brief-hint">Прочитайте <a href="/privacy.html" target="_blank" rel="noopener">политику обработки данных</a>. Текст согласия будет отдельным блоком в письме. Для вопроса без брифа можно <a href="/contact.html" target="_blank" rel="noopener">написать напрямую</a>.</p><div class="brief-consent"><input type="checkbox" id="consent" name="consent" required aria-describedby="consent-error"><label for="consent">Даю <a href="/consent.html" target="_blank" rel="noopener">согласие на обработку моих персональных данных</a> для ответа и оценки проекта.</label></div><p id="consent-error" class="brief-error" hidden></p></div>` : ''}</section>`).join('')}
      <div class="brief-actions"><button type="button" class="button" id="brief-back" hidden>Назад</button><button type="button" class="button button--ink" id="brief-next">Далее <span aria-hidden="true">→</span></button><button type="submit" class="button button--ink" id="brief-submit" hidden>Подготовить письмо</button></div>
    </form>
    <section id="brief-success" class="brief-success" hidden aria-labelledby="brief-success-title">
      <h2 id="brief-success-title" tabindex="-1">Письмо готово к отправке</h2>
      <p>Бриф ещё не отправлен. Скопируйте текст, вставьте его в письмо и отправьте на <strong>${esc(email)}</strong>. Можно использовать любую почту.</p>
      <label for="brief-preview">Текст письма и отдельное согласие</label>
      <textarea id="brief-preview" rows="12" readonly spellcheck="false"></textarea>
      <div class="brief-actions">
        <button type="button" id="brief-copy" class="button button--ink">Скопировать текст</button>
        <a class="button" href="mailto:${esc(email)}?subject=Бриф" target="_blank" rel="noreferrer">Открыть почту ↗</a>
      </div>
      <p role="status" id="copy-result"></p>
      <div class="brief-actions">
        <button type="button" class="button" id="brief-edit">Изменить ответы</button>
        <button type="button" class="button" id="brief-clear">Очистить форму</button>
      </div>
    </section>
    <noscript><p>Для брифа включите JavaScript или напишите на ${esc(email)}. <a href="/privacy.html">Политика обработки данных</a></p></noscript>
  </div><script id="brief-schema" type="application/json">${JSON.stringify(briefSteps).replace(/</g,'\\u003c')}</script><script type="module" src="/brief.js?v=20261220-local"></script>`;
}
