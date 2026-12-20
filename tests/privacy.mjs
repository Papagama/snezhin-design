import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { briefSteps } from '../src/brief-data.mjs';
import { cleanAnswers, formatBrief, validateStep } from '../brief-model.mjs';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const brief = read('brief/index.html');
const consent = brief.match(/<input[^>]+id="consent"[^>]*>/g);
assert.equal(consent?.length, 1);
assert.match(consent[0], /type="checkbox".*required/);
assert.doesNotMatch(consent[0], /checked/);
assert.match(brief, /<label for="consent">[^<]*<a href="\/consent.html"/);
assert.doesNotMatch(brief, /config\.js|Бриф отправлен|formspree/i);
assert.doesNotMatch(read('brief.js') + read('brief-model.mjs'), /fetch\s*\(|XMLHttpRequest|sendBeacon|\.setItem\(|formspree/i);
assert.doesNotMatch(read('legacy-admin.html'), /formspree\.io|id="brief-form"/);
const answers = cleanAnswers(briefSteps, { name: 'Тест', email: 'test@example.com' });
assert(validateStep(briefSteps.at(-1), answers, false, true).consent);
assert.deepEqual(validateStep(briefSteps.at(-1), answers, true, true), {});
assert.match(formatBrief(briefSteps, answers), /ОТДЕЛЬНОЕ СОГЛАСИЕ[\s\S]+consent\.html/);
const paths = [...read('sitemap.xml').matchAll(/<loc>https:\/\/design\.kirill-verstak\.ru\/(.*?)<\/loc>/g)].map(m => m[1]);
assert(paths.length);
for (const path of [...paths, '404.html']) {
  const html = read(!path || path.endsWith('/') ? path + 'index.html' : path);
  for (const name of ['privacy', 'consent', 'cookies', 'terms']) {
    assert(html.split('<footer')[1].includes('href="/' + name + '.html"'), path + ' missing ' + name);
  }
  assert.match(html, /form-action 'none'/);
  assert.doesNotMatch(html, /<(?:script|iframe|img|source)\b[^>]*\s(?:src|srcset)="(?:https?:)?\/\//i);
}
console.log('Privacy checks passed for the brief, legacy contact route and public pages.');
