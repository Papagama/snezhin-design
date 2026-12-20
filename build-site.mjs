import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { cases, servicePages, site } from './src/site-data.mjs';
import { articles } from './src/articles.mjs';
import { notes } from './src/notes.mjs';
import { localPage } from './src/local-page.mjs';
import { validateProjectTrust } from './src/project-trust.mjs';
import {
  render404,
  renderAbout,
  renderArticle,
  renderBrief,
  renderBlog,
  renderCase,
  renderContact,
  renderHome,
  renderLocalPage,
  renderNote,
  renderPortfolio,
  renderLegal,
  renderServicePage,
  renderServices
} from './src/render.mjs';

const root = process.cwd();
const dist = resolve(root, 'dist');
const client = resolve(dist, 'client');
const server = resolve(dist, 'server');

const generatedDirectories = [
  'portfolio',
  'blog',
  'brief',
  localPage.slug,
  ...servicePages.map(item => item.slug)
];

validateProjectTrust(cases);

for (const directory of generatedDirectories) {
  await rm(resolve(root, directory), { recursive: true, force: true });
}

const pages = [
  { file: 'index.html', path: '/', html: renderHome(), priority: '1.0' },
  { file: 'portfolio.html', path: '/portfolio.html', html: renderPortfolio(), priority: '0.9' },
  { file: 'services.html', path: '/services.html', html: renderServices(), priority: '0.9' },
  { file: 'about.html', path: '/about.html', html: renderAbout(), priority: '0.7' },
  { file: 'contact.html', path: '/contact.html', html: renderContact(), priority: '0.8' },
  { file: 'brief/index.html', path: '/brief/', html: renderBrief(), priority: '0.7' },
  ...['privacy', 'consent', 'cookies', 'terms'].map(key => ({ file: key + '.html', path: '/' + key + '.html', html: renderLegal(key) })),
  { file: '404.html', path: '/404.html', html: render404(), priority: '0.1', sitemap: false },
  { file: 'blog/index.html', path: '/blog/', html: renderBlog(), priority: '0.8' },
  { file: `${localPage.slug}/index.html`, path: localPage.path, html: renderLocalPage(), priority: '0.9' },
  ...cases.map((item, index) => ({
    file: `portfolio/${item.slug}/index.html`, path: `/portfolio/${item.slug}/`, html: renderCase(item, index), priority: '0.8'
  })),
  ...servicePages.map(item => ({
    file: `${item.slug}/index.html`, path: `/${item.slug}/`, html: renderServicePage(item), priority: '0.8'
  })),
  ...articles.map((item, index) => ({
    file: `blog/${item.slug}/index.html`, path: `/blog/${item.slug}/`, html: renderArticle(item, index), priority: '0.7'
  })),
  ...notes.map((item, index) => ({
    file: `blog/${item.slug}/index.html`, path: `/blog/${item.slug}/`, html: renderNote(item, index), priority: '0.6'
  }))
];

if (articles.length !== 12) throw new Error(`Expected 12 articles, received ${articles.length}`);

for (const article of articles) {
  const text = [
    article.title,
    article.lead,
    ...article.sections.flatMap(section => [section.heading, ...section.paragraphs]),
    ...article.faq.flat(),
    article.conclusion || ''
  ].join(' ');
  const wordCount = (text.match(/[A-Za-zА-Яа-яЁё0-9]+(?:[-–][A-Za-zА-Яа-яЁё0-9]+)*/g) || []).length;
  if (wordCount < 1000 || wordCount > 1800) throw new Error(`Article ${article.slug} has ${wordCount} words`);
}

const titles = new Set();
const descriptions = new Set();
for (const page of pages) {
  const title = page.html.match(/<title>(.*?)<\/title>/s)?.[1];
  const description = page.html.match(/<meta name="description" content="(.*?)">/s)?.[1];
  const h1Count = (page.html.match(/<h1\b/g) || []).length;
  if (!title || !description) throw new Error(`Missing metadata in ${page.file}`);
  if (page.file !== '404.html' && titles.has(title)) throw new Error(`Duplicate title: ${title}`);
  if (page.file !== '404.html' && descriptions.has(description)) throw new Error(`Duplicate description: ${description}`);
  if (h1Count !== 1) throw new Error(`${page.file} contains ${h1Count} H1 elements`);
  titles.add(title);
  descriptions.add(description);
  await mkdir(dirname(resolve(root, page.file)), { recursive: true });
  await writeFile(resolve(root, page.file), page.html, 'utf8');
}

// Only list canonical pages. Omit lastmod unless a reliable per-page revision date is available.
const sitemapEntries = pages
  .filter(page => page.sitemap !== false)
  .map(page => {
    const images = [...page.html.matchAll(/<img[^>]* src="(\/assets\/cases\/editorial\/[^"]+)"/g)]
      .map(match => match[1]);
    const gallery = [...new Set(images)].map(src =>
      `<image:image><image:loc>${site.baseUrl}${src}</image:loc></image:image>`
    ).join('');
    return `  <url><loc>${site.baseUrl}${page.path}</loc>${gallery}</url>`;
  }).join('\n');
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${sitemapEntries}\n</urlset>\n`;
await writeFile(resolve(root, 'sitemap.xml'), sitemap, 'utf8');

const robots = `User-agent: *\nAllow: /\nDisallow: /legacy-admin.html\n\nSitemap: ${site.baseUrl}/sitemap.xml\n`;
await writeFile(resolve(root, 'robots.txt'), robots, 'utf8');

await rm(dist, { recursive: true, force: true });
await mkdir(client, { recursive: true });
await mkdir(server, { recursive: true });

const rootFiles = [
  'index.html', 'portfolio.html', 'services.html', 'about.html', 'contact.html', 'privacy.html', 'consent.html', 'cookies.html', 'terms.html', '404.html',
  'site.css', 'site.js', 'brief.css', 'brief.js', 'brief-model.mjs', 'robots.txt', 'sitemap.xml', 'CNAME', 'config.js', 'legacy-admin.html'
];
for (const filename of rootFiles) await cp(resolve(root, filename), resolve(client, filename));
for (const directory of ['assets', 'public', ...generatedDirectories]) {
  await cp(resolve(root, directory), resolve(client, directory), { recursive: true });
}

const worker = `
const assetRequest = (request, pathname) => {
  const target = new URL(request.url);
  target.pathname = pathname;
  target.search = '';
  return new Request(target.toString(), request);
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const pathname = url.pathname === '/' ? '/index.html' : url.pathname;
    let response = await env.ASSETS.fetch(assetRequest(request, pathname));
    if (response.status === 404 && pathname.endsWith('/')) {
      response = await env.ASSETS.fetch(assetRequest(request, pathname + 'index.html'));
    }
    if (response.status !== 404) return response;
    const notFound = await env.ASSETS.fetch(assetRequest(request, '/404.html'));
    return new Response(notFound.body, { status: 404, headers: notFound.headers });
  }
};
`;
await writeFile(resolve(server, 'index.js'), worker.trimStart(), 'utf8');

const builtIndex = await readFile(resolve(client, 'index.html'), 'utf8');
if (!builtIndex.includes('/site.css') || !builtIndex.includes('/site.js')) throw new Error('Shared site assets are missing from index.html');

console.log(`Built ${pages.length} HTML pages, ${articles.length} articles, ${notes.length} author notes and ${cases.length} case studies.`);
