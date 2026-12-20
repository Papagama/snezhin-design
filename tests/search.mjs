import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { site, services, cases } from '../src/site-data.mjs';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const sitemap = read('sitemap.xml');
const urls = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1]);
assert.equal(new Set(urls).size, 37);
const images = new Set([...sitemap.matchAll(/<image:loc>(.*?)<\/image:loc>/g)].map(m => m[1]));
for (const project of cases) {
  for (const picture of [project.cover, project.story]) {
    assert(images.has(site.baseUrl + picture.src));
    read(picture.src.slice(1));
  }
}
for (const url of urls) {
  const path = new URL(url).pathname;
  const html = read(path.slice(1) + (path.endsWith('/') ? 'index.html' : ''));
  assert(html.includes('<link rel="canonical" href="' + url + '">'), path);
  assert(!html.includes('noindex'), path);
  const nodes = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].map(m => JSON.parse(m[1]));
  const page = nodes.find(n => n['@id'] === url + '#page');
  assert.equal(page?.url, url);
  assert.equal(page.author['@id'], site.baseUrl + '/#kirill');
  const service = services.find(entry => entry.href === path);
  if (service) {
    const entity = nodes.find(n => n['@type'] === 'Service');
    assert.equal(entity['@id'], page.mainEntity['@id']);
    assert.equal(entity.offers.priceSpecification.minPrice, Number(service.price.replace(/\D/g, '')));
    assert.equal(entity.offers.priceSpecification.priceCurrency, 'RUB');
    assert.deepEqual(entity.areaServed.map(place => place.name), ['Калининград', 'Россия']);
    const main = html.split('<main')[1].split('</main>')[0];
    assert(main.includes(service.price), path);
    const faq = nodes.find(n => n['@type'] === 'FAQPage');
    for (const q of faq.mainEntity) {
      assert(main.includes(q.name) && main.includes(q.acceptedAnswer.text), path + ' ' + q.name);
    }
  }
}
console.log('SEO checks passed for ' + urls.length + ' pages, ' + services.length + ' services and ' + images.size + ' images.');
