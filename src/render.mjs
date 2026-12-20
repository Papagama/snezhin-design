import { site, navigation, expertise, processSteps, services, cases, servicePages, getCase } from './site-data.mjs';
import { articles } from './articles.mjs';
import { notes } from './notes.mjs';
import { localPage } from './local-page.mjs';
import { articleClusters, relatedArticleSlugs, localArticleLinks, noteConnections, articleServiceOverrides } from './content-links.mjs';
import { projectStatusLabels, testimonials } from './project-trust.mjs';
import { briefBody } from './brief-page.mjs';

const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[char]));

const absolute = path => /^https?:\/\//.test(path) ? path : `${site.baseUrl}${path === '/' ? '/' : path}`;
const json = value => JSON.stringify(value).replace(/</g, '\\u003c');
const compactDashes = value => String(value).replaceAll('—', '–');
const emailHref = (subject = 'Новая задача с snezhin.design') => `https://e.mail.ru/compose/?to=${encodeURIComponent(site.email)}&amp;subject=${encodeURIComponent(subject)}`;

const breadcrumbSchema = items => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map((item, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name: item.label,
    item: absolute(item.href)
  }))
});

const websiteSchema = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': `${site.baseUrl}/#website`,
  name: site.name,
  url: `${site.baseUrl}/`,
  inLanguage: 'ru-RU',
  publisher: { '@id': `${site.baseUrl}/#kirill` }
};

const personSchema = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  '@id': `${site.baseUrl}/#kirill`,
  name: site.author,
  url: absolute('/about.html'),
  image: absolute('/assets/profile/kirill-snezhin.png'),
  workLocation: { '@type': 'City', name: 'Калининград' },
  jobTitle: 'Веб-дизайнер и frontend-разработчик',
  email: site.email,
  sameAs: [site.telegram, site.vk]
};

const authorRef = { '@type': 'Person', '@id': personSchema['@id'], name: site.author, url: personSchema.url };

const serviceEntity = item => {
  const url = absolute(item.href);
  const minimum = Number(item.price.replace(/\D/g, ''));
  if (!minimum || !item.price.startsWith('от ')) throw Error('Проверьте цену услуги ' + item.title);
  return {
    '@type': 'Service', '@id': url + '#service', url, name: item.title,
    serviceType: item.title, description: item.text, provider: authorRef,
    areaServed: [{ '@type': 'City', name: 'Калининград' }, { '@type': 'Country', name: 'Россия' }],
    offers: {
      '@type': 'Offer', url, description: item.price + ', итоговая смета зависит от объёма работ',
      priceSpecification: { '@type': 'PriceSpecification', minPrice: minimum, priceCurrency: 'RUB' }
    }
  };
};

const catalog = {
  '@context': 'https://schema.org', '@type': 'ItemList', name: 'Услуги и цены',
  '@id': absolute('/services.html#directions'),
  itemListElement: services.map((item, index) => ({
    '@type': 'ListItem', position: index + 1, item: serviceEntity(item)
  }))
};

const pageHead = ({ title, description, path, type = 'website', image = '/public/og.png', schema = [], robots = 'index, follow, max-image-preview:large' }) => {
  const canonical = absolute(path);
  const schemas = Array.isArray(schema) ? [...schema] : [schema];
  if (!robots.includes('noindex')) {
    const pageType = {
      '/about.html': 'ProfilePage', '/contact.html': 'ContactPage',
      '/services.html': 'CollectionPage', '/portfolio.html': 'CollectionPage', '/blog/': 'CollectionPage'
    }[path] || 'WebPage';
    const main = schemas.find(entry => ['Service', 'Article', 'BlogPosting', 'CreativeWork', 'ItemList'].includes(entry?.['@type']));
    if (main && !main['@id']) main['@id'] = canonical + '#content';
    if (!schemas.some(entry => entry?.['@type'] === 'WebPage')) {
      schemas.push({
        '@context': 'https://schema.org', '@type': pageType, '@id': canonical + '#page',
        url: canonical, name: title, description, inLanguage: 'ru-RU',
        isPartOf: { '@id': websiteSchema['@id'] }, author: authorRef,
        mainEntity: path === '/about.html' ? authorRef : main ? { '@id': main['@id'] } : undefined
      });
    }
  }
  return `
  <meta charset="utf-8">${path === '/' ? '\n  <meta name="google-site-verification" content="OHXdnCuQW6tcKF3T_FyKwuHzHn4lkDO1jxazyLt1jjM" />' : ''}
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <meta name="robots" content="${esc(robots)}">
  <link rel="canonical" href="${esc(canonical)}">
  <meta property="og:type" content="${esc(type)}">
  <meta property="og:locale" content="ru_RU">
  <meta property="og:site_name" content="${site.name}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:url" content="${esc(canonical)}">
  <meta property="og:image" content="${esc(absolute(image))}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(title)}">
  <meta name="twitter:description" content="${esc(description)}">
  <meta name="twitter:image" content="${esc(absolute(image))}">
  <meta name="theme-color" content="#F6F4EF">
  <link rel="icon" href="/public/favicon.svg?v=20260906-jura" type="image/svg+xml">
  <link rel="apple-touch-icon" href="/public/apple-touch-icon.png?v=20260906-jura">
  <link rel="preload" href="/assets/fonts/onest-cyrillic.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="/assets/fonts/onest-latin.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="/assets/fonts/jura-semibold.ttf" as="font" type="font/ttf" crossorigin>
  <link rel="stylesheet" href="/site.css?v=20261220-intro">
  ${schemas.filter(Boolean).map(item => `<script type="application/ld+json">${json(item)}</script>`).join('\n  ')}
  <script src="/site.js?v=20261220-intro" defer></script>`;
};

const header = current => `
  <a class="skip-link" href="#main">К содержанию</a>
  <header class="site-header" data-header>
    <div class="shell header-inner">
      <a class="brand" href="/" aria-label="snezhin.design — главная"><span class="brand-symbol" aria-hidden="true">S</span>snezhin<span class="brand-domain">.design</span></a>
      <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="site-menu" aria-label="Открыть меню" data-menu-toggle>
        <span></span><span></span>
      </button>
      <div class="menu-panel" id="site-menu" data-menu-panel>
        <nav class="main-nav" aria-label="Основная навигация">
          ${navigation.map(item => `<a href="${item.href}"${current === item.key ? ' aria-current="page"' : ''}>${item.label}</a>`).join('')}
        </nav>
        <a class="button button--compact button--ink" href="/contact.html">Связаться <span aria-hidden="true">↗</span></a>
      </div>
    </div>
  </header>`;

const footer = () => `
  <footer class="site-footer">
    <div class="shell">
      <div class="footer-contact-row">
        <span class="footer-label">Есть задача?</span>
        <a class="footer-action" href="${emailHref('Новая задача с snezhin.design')}">Связаться <span aria-hidden="true">↗</span></a>
      </div>
      <div class="footer-grid">
        <div>
          <a class="brand brand--light" href="/">snezhin.design</a>
          <p>Придумываю дизайн и собираю сайты. Если пока непонятно, с чего начать, можно просто написать.</p>
        </div>
        <nav aria-label="Навигация в подвале">
          <span class="footer-label">Страницы</span>
          ${navigation.map(item => `<a href="${item.href}">${item.label}</a>`).join('')}
          <a href="/contact.html">Контакты</a>
          <a href="/brief/">Заполнить бриф</a>
        </nav>
        <div class="footer-contacts">
          <span class="footer-label">Связь</span>
          <a href="${emailHref('Новая задача с snezhin.design')}">${site.email}</a>
          <a href="${site.telegram}" target="_blank" rel="noopener">Telegram</a>
          <a href="${site.vk}" target="_blank" rel="noopener">VK</a>
        </div>
      </div>
      <div class="footer-bottom">
        <span>© ${site.year} ${site.name}</span>
        <a href="/privacy.html">Обработка данных</a>
        <span>Сделано Кириллом. Иногда переделано несколько раз.</span>
      </div>
    </div>
  </footer>`;

const shell = ({ current, title, description, path, body, bodyClass = '', type, image, schema }) => compactDashes(`<!doctype html>
<html lang="ru">
<head>${pageHead({ title, description, path, type, image, schema })}
</head>
<body class="${esc(bodyClass)}">
${header(current)}
<main id="main">${body}</main>
${footer()}
</body>
</html>
`);

const indexLine = (number, label, light = false) => `<p class="index-line${light ? ' index-line--light' : ''}"><span class="section-number">${esc(number)}</span>${esc(label)}</p>`;

const image = (item, { eager = false, className = '', sizes = '100vw' } = {}) => `<img${className ? ` class="${className}"` : ''} src="${item.src}"${item.small ? ` srcset="${item.small} 768w, ${item.src} 1536w" sizes="${sizes}"` : /^\/assets\/(cases|profile)\/.+\.png$/.test(item.src) ? ` srcset="${item.src.replace(/\.png$/, '.webp')}"` : ''} alt="${esc(item.alt)}" width="${item.width}" height="${item.height}" loading="${eager ? 'eager' : 'lazy'}" decoding="async">`;

const portrait = {
  src: '/assets/profile/kirill-snezhin.png',
  alt: 'Портрет веб-дизайнера Кирилла Снежина',
  width: 1024,
  height: 1024
};

const marginNote = (text, className = '') => `<aside class="margin-note ${className}" aria-label="Заметка Кирилла"><span class="margin-note__mark" aria-hidden="true">К.</span><p>${esc(text)}</p></aside>`;

export const renderProjectTestimonial = (item, entries = testimonials) => {
  if (item.status !== 'client') return '';
  const review = entries.find(entry => entry.caseSlug === item.slug && entry.approved === true && entry.permissionGranted === true);
  if (!review) return '';
  return `<section class="section shell project-testimonial" aria-labelledby="testimonial-title"><h2 id="testimonial-title">Отзыв о совместной работе</h2><blockquote><p>${esc(review.text)}</p><footer>${esc(review.author)}${review.role ? `, ${esc(review.role)}` : ''} · ${esc(item.client.name)}</footer></blockquote><a class="text-link" href="${esc(review.sourceUrl)}" target="_blank" rel="noopener">Источник отзыва</a></section>`;
};

const contactCta = ({ title = 'Можно начать с идеи.', text = 'Расскажите, что хотите сделать. Сначала разберёмся, нужен ли здесь сайт и какой формат подойдёт.', subject = 'Идея для сайта' } = {}) => `<section class="final-cta" data-stack-reveal><div class="shell"><p class="eyebrow eyebrow--light">На связи · Кирилл</p><h2>${esc(title)}</h2><p>${esc(text)}</p><a class="button button--paper" href="${emailHref(subject)}">Напишите мне <span aria-hidden="true">↗</span></a></div></section>`;

const noteList = () => `<div class="note-list">${notes.map((note, index) => `<article class="note-row"><span class="note-row__index" aria-hidden="true">${String(index + 1).padStart(2, '0')}</span><div><p class="eyebrow">Заметка · ${note.readTime}</p><h3><a href="/blog/${note.slug}/">${esc(note.title)}<span aria-hidden="true">↗</span></a></h3><p>${esc(note.description)}</p></div></article>`).join('')}</div>`;

const caseCard = (item, index, variant = '') => `
  <article class="project-card${variant ? ` project-card--${variant}` : ''}" data-reveal>
    <a class="project-image" href="/portfolio/${item.slug}/" aria-label="Открыть кейс ${esc(item.title)}">
      ${image(item.cover, { eager: index < 1, sizes: '(max-width: 760px) 100vw, (max-width: 1440px) 60vw, 860px' })}
      <span class="project-view" aria-hidden="true">↗</span>
    </a>
    <div class="project-meta">
      <p class="project-kind"><span>${esc(item.category)} · ${esc(projectStatusLabels[item.status])}</span><span>${item.year}</span></p>
      <h3><a href="/portfolio/${item.slug}/"><span>${esc(item.title)}</span><small>${esc(item.subtitle)}</small></a></h3>
      <p>${esc(item.summary)}</p>
    </div>
  </article>`;

const servicesList = (limit = services.length) => `<div class="service-rows">
${services.slice(0, limit).map(item => `
    <a class="service-row" href="${item.href}" data-reveal>
      <span class="mono service-index">${item.number}</span>
      <span><strong>${esc(item.title)}</strong><small>${esc(item.text)}</small></span>
      <span class="service-cost"><b>${esc(item.price)}</b><small>${esc(item.time)}</small></span>
      <span class="service-arrow" aria-hidden="true">↗</span>
    </a>`).join('')}
</div>`;

const processGrid = (limit = processSteps.length) => `<ol class="process-grid">
  ${processSteps.slice(0, limit).map(item => `<li class="process-step" data-reveal><span class="mono" aria-hidden="true">${item.number}</span><h3>${item.title}</h3><p>${item.text}</p></li>`).join('')}
</ol>`;

const faqBlock = faqs => `<div class="faq-list">
  ${faqs.map(([question, answer], index) => `<details class="faq-item"${index === 0 ? ' open' : ''}><summary><span>${esc(question)}</span><span aria-hidden="true">+</span></summary><p>${esc(answer)}</p></details>`).join('')}
</div>`;

const faqSchema = faqs => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faqs.map(([question, answer]) => ({
    '@type': 'Question',
    name: question,
    acceptedAnswer: { '@type': 'Answer', text: answer }
  }))
});

export const renderHome = () => {
  const featured = cases.slice(0, 4);
  const mark = '<svg class="hero-mark" viewBox="-80 -80 160 160" aria-hidden="true"><path d="M0 -78V78 M-78 0H78 M-55 -55L55 55 M55 -55L-55 55" stroke="currentColor" stroke-width="22"/></svg>';
  const body = `
    <div class="site-intro" aria-hidden="true"><div>${mark}<span>snezhin.design</span></div></div>
    <script>
      try {
        if (!location.hash && !matchMedia('(prefers-reduced-motion: reduce)').matches && !sessionStorage.getItem('snezhin-intro')) {
          sessionStorage.setItem('snezhin-intro', '1');
          document.body.classList.add('introducing');
        }
      } catch {}
    </script>
    <section class="home-hero shell">
      <div class="hero-topline"><p class="eyebrow">Дизайн и разработка сайтов для малого бизнеса</p><span>Калининград · Удалённо по России</span></div>
      <h1><span>Ваши услуги.</span> <em>Глазами клиента.</em>${mark}</h1>
      <div class="hero-introduction">
        <figure class="hero-portrait">${image(portrait, { eager: true })}<figcaption><strong>Кирилл Снежин</strong><span>Дизайн и разработка</span></figcaption></figure>
        <p class="hero-copy">Делаю сайты, где клиент может посмотреть ваши работы, узнать цену и записаться с телефона. Беру на себя структуру, дизайн и разработку.</p>
        <div class="hero-actions"><a class="button button--accent" href="/brief/">Узнать стоимость <span aria-hidden="true">↗</span></a><a class="text-link" href="#projects">Смотреть работы <span aria-hidden="true">↓</span></a></div>
      </div>
      <div class="hero-bottomline"><a class="text-link" href="${services[0].href}">Лендинг · ${services[0].price} · ${services[0].time}</a><a class="text-link" href="#services">Все услуги и цены ↓</a></div>
    </section>

    <section class="section shell selected-work" id="projects">
      ${indexLine('01', 'Работы')}
      <div class="section-heading"><h2>Как клиент<br><em>выбирает.</em></h2><p>Перед первой тренировкой хочется увидеть зал. Перед покупкой украшения хочется рассмотреть камень вблизи. В этих авторских концептах показываю, как отвечать на такие вопросы через дизайн.</p></div>
      <div class="projects-editorial">${featured.map((item, index) => caseCard(item, index, index === 0 ? 'wide' : index === 3 ? 'tall' : '')).join('')}</div>
      <div class="section-action"><a class="text-link text-link--large" href="/portfolio.html">Все проекты <span aria-hidden="true">↗</span></a></div>
    </section>

    <section class="section section--dark" id="services">
      <div class="shell">
        ${indexLine('02', 'Услуги и ориентиры', true)}
        <div class="section-heading section-heading--light"><h2>Какой сайт<br><em>вам подойдёт?</em></h2><p>Для записи на одну услугу часто хватает лендинга. Если у каждого направления свои цены, примеры и условия, лучше дать им отдельные страницы. Ниже указаны стартовые цены. Итоговая смета зависит от состава работ.</p></div>
        ${servicesList()}
        <p class="local-entry-line"><a class="text-link" href="${localPage.path}">Как работаю с бизнесом Калининграда и области</a></p>
      </div>
    </section>

    <section class="section shell personal-thoughts" aria-labelledby="thoughts-title">
      ${indexLine('03', 'Сайт услуг')}
      <div class="thoughts-layout"><div class="thoughts-heading"><h2 id="thoughts-title">Что важно<br>вашему клиенту?</h2>${marginNote('Хорошая подсказка для первого экрана — вопрос, который вам чаще всего задают по телефону.')}<a class="text-link" href="/about.html">Обо мне ↗</a></div><div class="thoughts-list">
        <article><h3>Вы берётесь за такие задачи?</h3><p>Покажем знакомую ситуацию. Например, мастерской по ремонту мебели стоит рядом с фотографией кресла указать, что именно заменили и сколько заняла работа.</p></article>
        <article><h3>Во сколько мне это обойдётся?</h3><p>Если одной цены нет, разберём пример расчёта. Клиент увидит, что входит в базовую стоимость и за что придётся доплатить.</p></article>
        <article><h3>Как договориться о заказе?</h3><p>Рядом с примером ремонта предложим отправить фото для оценки. А для студии с расписанием на этом месте лучше показать свободное время и запись.</p></article>
      </div></div>
    </section>

    <section class="section shell">
      ${indexLine('04', 'Как строится работа')}
      <div class="section-heading"><h2>От задачи<br><em>до запуска.</em></h2><p>Сначала решим, что должен сделать посетитель — позвонить, записаться или запросить расчёт. Под это соберём страницу и проверим весь путь на телефоне.</p></div>
      ${processGrid(6)}
      ${marginNote('На этапе референсов у меня обычно уже открыто слишком много вкладок.', 'margin-note--process')}
    </section>

    <section class="section shell">
      ${indexLine('05', 'Блог')}
      <div class="section-heading"><h2>Записываю<br><em>по ходу дела.</em></h2><p>Здесь несколько мыслей о том, как я работаю. В блоге есть и практические статьи о стоимости, сроках и выборе сайта.</p></div>
      ${noteList()}
      <div class="section-action"><a class="text-link text-link--large" href="/blog/">Заметки и статьи <span aria-hidden="true">↗</span></a></div>
    </section>

    <section class="section shell brief-entry" aria-labelledby="brief-entry-title">
      ${indexLine('06', 'Оценка проекта')}
      <div class="section-heading"><h2 id="brief-entry-title">Сколько будет стоить<br><em>ваш сайт?</em></h2><p>Расскажите, какие услуги вы оказываете и как сейчас принимаете заказы. По ответам я предложу формат сайта и оценю сроки и стоимость.</p></div>
      <a class="button button--accent" href="/brief/">Заполнить бриф <span aria-hidden="true">↗</span></a>
    </section>
    ${contactCta({ title: "Пока без брифа?", text: "Пришлите ссылку на сайт или страницу в соцсетях. Напишите, о чём клиенты спрашивают чаще всего. С этого и начнём.", subject: "Сайт для моих услуг" })}`;

  return shell({
    title: 'Создание сайтов для малого бизнеса | Кирилл Снежин',
    description: 'Кирилл Снежин создаёт сайты для малого бизнеса в Калининграде и удалённо по России. Лендинги от 45 000 ₽, сайты компаний от 90 000 ₽. Примеры работ, цены и сроки.',
    path: '/', current: 'home', body, bodyClass: 'home-page', schema: [websiteSchema, personSchema, catalog]
  });
};

export const renderPortfolio = () => {
  const body = `
    <section class="page-hero shell">
      ${indexLine('01', 'Портфолио / авторские концепты')}
      <h1>Пять сайтов.<br><em>Пять задач.</em></h1>
      <div class="page-hero-copy"><p>Это авторские концепты. В каждом я разбираюсь с отдельной задачей: как показать снаряжение, рассказать об украшениях или познакомить человека с тренировочным залом. Внутри есть экраны и пояснения к ним.</p><a class="button button--ink" href="${emailHref('Вопрос о работе')}">Спросить о работе <span aria-hidden="true">↗</span></a></div>
    </section>
    <section class="section shell">
      ${indexLine('02', 'Все проекты')}
      <div class="projects-stack">${cases.map((item, index) => caseCard(item, index, index % 3 === 0 ? 'wide' : '')).join('')}</div>
    </section>
    <section class="section section--ink"><div class="shell">
      ${indexLine('03', 'Экспертиза', true)}
      <div class="expertise-list">${expertise.map((item, index) => `<span><small class="mono">${String(index + 1).padStart(2, '0')}</small>${item}</span>`).join('')}</div>
    </div></section>
    <section class="section shell">
      ${indexLine('04', 'Процесс')}
      <div class="section-heading"><h2>Как я работаю над сайтом.</h2><p>Сначала выясняю, что важно клиенту перед заказом. Затем выстраиваю страницу и проверяю, удобно ли на ней выбрать услугу и связаться с вами.</p></div>
      ${processGrid()}
    </section>
    ${contactCta({ title: 'Что хотите сделать вы?', text: 'Можно прислать ссылку на понравившуюся работу и рассказать о своей идее. Разберёмся, что из этого подойдёт вашей задаче.' })}`;
  return shell({
    title: 'Портфолио веб-дизайнера Кирилла Снежина — сайты и UX/UI',
    description: 'Портфолио Кирилла Снежина: пять авторских концептов сайтов с задачей, UX-логикой, визуальной системой, адаптивом и технологиями.',
    path: '/portfolio.html', current: 'portfolio', body, schema: breadcrumbSchema([{ label: 'Главная', href: '/' }, { label: 'Портфолио', href: '/portfolio.html' }])
  });
};

export const renderCase = (item, index) => {
  const previous = cases[(index - 1 + cases.length) % cases.length];
  const next = cases[(index + 1) % cases.length];
  const path = `/portfolio/${item.slug}/`;
  const body = `
    <article class="case-page">
      <header class="case-hero shell">
        <nav class="breadcrumbs" aria-label="Хлебные крошки"><a href="/">Главная</a><span>/</span><a href="/portfolio.html">Портфолио</a><span>/</span><span>${item.title}</span></nav>
        ${indexLine(item.number, `${item.category} / ${item.year}`)}
        <h1>${item.title}<small>${item.subtitle}</small></h1>
        <p class="case-summary">${item.summary}</p>
        <div class="case-actions"><a class="button button--accent" href="${item.liveUrl}" target="_blank" rel="noopener">Открыть сайт <span aria-hidden="true">↗</span></a><a class="text-link" href="${item.serviceHref}">Связанная услуга</a></div>
        <dl class="case-facts"><div><dt>Тип</dt><dd>${item.type}</dd></div><div><dt>Год</dt><dd>${item.year}</dd></div><div><dt>Роль</dt><dd>${item.role}</dd></div><div><dt>Статус</dt><dd>${esc(projectStatusLabels[item.status])}</dd></div></dl>
      </header>
      <figure class="case-cover shell shell--wide">${image(item.story, { eager: true })}<figcaption>${esc(item.story.alt)} · ИИ-визуализация для ${item.title}</figcaption></figure>
      <nav class="case-route" aria-label="Разделы кейса" data-case-route><div class="shell"><a href="#overview">Контекст</a><a href="#challenge">Задача</a><a href="#research">Логика</a><a href="#solution">Решение</a><a href="#system">Система</a><a href="#screens">Экраны</a><a href="#result">Результат</a></div></nav>

      <section class="case-section shell" id="overview">${indexLine('01', 'О проекте')}<div class="case-copy"><h2>Что я здесь пробую</h2><p class="lead-copy">${item.overview}</p></div></section>
      <section class="case-section shell" id="challenge">${indexLine('02', 'Задача')}<div class="case-copy"><h2>${esc(item.headings.challenge)}</h2><p>${item.challenge}</p></div></section>
      <section class="case-section case-section--dark" id="research"><div class="shell">${indexLine('03', 'Как устроена страница', true)}<div class="case-copy case-copy--light"><h2>${esc(item.headings.research)}</h2><div class="principle-list">${item.research.map((text, itemIndex) => `<article><span class="mono">0${itemIndex + 1}</span><p>${text}</p></article>`).join('')}</div></div></div></section>
      <section class="case-section shell" id="solution">${indexLine('04', 'Что я пробовал')}<div class="case-copy"><div class="case-author-heading"><h2>${esc(item.headings.solution)}</h2>${marginNote(item.authorNote)}</div><p class="lead-copy">${item.solution}</p><div class="architecture"><h3>Что есть на сайте</h3><ol>${item.architecture.map((label, itemIndex) => `<li><span class="mono">${String(itemIndex + 1).padStart(2, '0')}</span>${label}</li>`).join('')}</ol></div></div></section>
      <section class="case-section case-system" id="system"><div class="shell">${indexLine('05', 'Визуальная система')}<div class="system-grid"><div><h2>Типографика</h2><p>${item.visual.typography}</p></div><div><h2>Компоненты</h2><p>${item.visual.components}</p></div><div><h2>Палитра</h2><div class="swatches">${item.visual.colors.map(color => `<span style="--swatch:${color}"><i></i><small class="mono">${color}</small></span>`).join('')}</div></div></div></div></section>
      <section class="case-section shell shell--wide" id="screens">${indexLine('06', 'Ключевые экраны')}<div class="screen-list">${item.screens.map((screen, itemIndex) => `<figure data-reveal><div class="screen-frame">${image(screen)}</div><figcaption><span class="mono">${String(itemIndex + 1).padStart(2, '0')}</span><div><h3>${screen.title}</h3><p>${screen.caption}</p></div></figcaption></figure>`).join('')}</div></section>
      <section class="case-section shell"><div class="case-copy split-copy"><div><p class="eyebrow">Responsive</p><h2>Один сценарий на разных экранах</h2></div><p>${item.responsive}</p></div><div class="tech-row">${item.technologies.map(tech => `<span>${tech}</span>`).join('')}</div></section>
      <section class="case-section case-result" id="result"><div class="shell">${indexLine('07', 'Результат', true)}<div class="case-copy case-copy--light"><h2>Что создано</h2><ul class="result-list">${item.result.map(text => `<li>${text}</li>`).join('')}</ul><a class="button button--paper" href="${item.liveUrl}" target="_blank" rel="noopener">${item.status === 'concept' ? 'Посмотреть концепт' : 'Открыть проект'} <span aria-hidden="true">↗</span></a></div></div></section>
      ${renderProjectTestimonial(item)}<nav class="case-pagination shell" aria-label="Навигация по кейсам"><a href="/portfolio/${previous.slug}/"><span class="mono">← Предыдущий</span><strong>${previous.title}</strong></a><a href="/portfolio/${next.slug}/"><span class="mono">Следующий →</span><strong>${next.title}</strong></a></nav>
      ${contactCta({ title: 'Хотите спросить об этой работе?', text: `Можно написать о ${item.title} или рассказать о своей идее. Объясню, как устроен этот концепт и что может пригодиться вам.`, subject: `Вопрос о ${item.title}` })}
    </article>`;

  const creativeSchema = {
    '@context': 'https://schema.org', '@type': 'CreativeWork', name: `${item.title} — ${item.subtitle}`,
    description: item.summary, creator: authorRef, dateCreated: item.year,
    image: [absolute(item.story.src), absolute(item.cover.src)], url: absolute(path), isBasedOn: item.liveUrl
  };
  return shell({
    title: `${item.title} — кейс веб-дизайна | Кирилл Снежин`, description: item.summary, path,
    current: 'portfolio', body, bodyClass: 'case-document', image: item.story.src,
    schema: [creativeSchema, breadcrumbSchema([{ label: 'Главная', href: '/' }, { label: 'Портфолио', href: '/portfolio.html' }, { label: item.title, href: path }])]
  });
};

export const renderServices = () => {
  const faqs = [
    ['Можно начать без готового ТЗ?', 'Да. Расскажите, чем занимаетесь и зачем задумались о сайте. Спрошу, кто будет его смотреть и что должен сделать после просмотра. От этого будем выбирать формат.'],
    ['Что означает цена «от»?', 'Это стартовый ориентир для базового объёма. Точная смета зависит от страниц, контента, интеграций, анимации и готовности материалов.'],
    ['Можно заказать только дизайн или разработку?', 'Да. Могу подготовить структуру и макеты для вашего разработчика или собрать уже готовый дизайн. Сначала посмотрю, какие материалы есть.'],
    ['Что происходит после сообщения?', 'Я задам несколько вопросов и предложу вариант. Если он вам подойдёт, договоримся о составе работы, стоимости и сроках.']
  ];
  const body = `
    <section class="page-hero shell">${indexLine('01', 'Услуги / дизайн и разработка')}<h1>Какой сайт<br><em>вам нужен?</em></h1><div class="page-hero-copy"><p>Для рекламы одной услуги подойдёт лендинг. Для нескольких направлений с разными ценами и примерами работ — сайт с отдельными страницами. Здесь указаны стартовые цены и сроки. Точную смету составлю, когда определим объём работ.</p><a class="button button--accent" href="${emailHref('Оценка проекта')}">Рассказать о задаче <span aria-hidden="true">↗</span></a></div></section>
    <section class="section shell" id="directions">${indexLine('02', 'Направления')} ${servicesList()}<p class="local-entry-line"><a class="text-link" href="${localPage.path}">Работаю с бизнесом в Калининграде и удалённо</a></p></section>
    <section class="section section--dark"><div class="shell">${indexLine('03', 'Формат', true)}<div class="section-heading section-heading--light"><h2>Можно сделать<br>только нужную часть.</h2><p>Если у вас уже есть разработчик или готовые макеты, не нужно начинать заново. Посмотрю, что есть, и предложу, где могу помочь.</p></div><div class="format-grid"><article><span class="mono">A</span><h3>Структура и дизайн</h3><p>Придумаю, что и в каком порядке показать, подготовлю макеты для вашего разработчика.</p></article><article><span class="mono">B</span><h3>Дизайн и разработка</h3><p>Пройду с вами от первой идеи до сайта, который можно открыть в браузере.</p></article><article><span class="mono">C</span><h3>Редизайн</h3><p>Разберусь, что стоит сохранить в нынешнем сайте и что мешает. После этого обновлю нужные части.</p></article></div></div></section>
    <section class="section shell">${indexLine('04', 'Как работаю')}<div class="section-heading"><h2>От первого вопроса<br>до готового сайта.</h2><p>Сначала разберём, откуда приходят клиенты и как они делают заказ. Затем согласуем содержание страниц и дизайн, соберём сайт и проверим его на разных экранах.</p></div>${processGrid()}</section>
    <section class="section shell">${indexLine('05', 'Вопросы')}<div class="section-heading"><h2>До начала проекта.</h2></div>${faqBlock(faqs)}</section>
    ${contactCta({ title: 'Не уверены в формате?', text: 'Это нормально. Расскажите, зачем вам сайт, а я предложу, с чего начать.', subject: 'Вопрос о формате сайта' })}`;
  return shell({
    title: 'Стоимость создания сайта — цены и сроки | Кирилл Снежин',
    description: 'Лендинги от 45 000 ₽, корпоративные сайты от 90 000 ₽, интернет-магазины от 150 000 ₽, UX/UI и frontend-разработка.',
    path: '/services.html', current: 'services', body,
    schema: [personSchema, catalog, faqSchema(faqs), breadcrumbSchema([{ label: 'Главная', href: '/' }, { label: 'Услуги', href: '/services.html' }])]
  });
};

export const renderServicePage = item => {
  const related = getCase(item.caseSlug);
  const path = `/${item.slug}/`;
  const service = services.find(entry => entry.href === path);
  if (!service || item.price !== service.price) throw Error('Несогласованные данные услуги ' + path);
  const questions = [
    [`Сколько стоит услуга «${service.title}» и каковы сроки?`,
      `Стоимость — ${item.price}. ${item.time.startsWith('от ') ? 'Срок — ' + item.time : 'Срок определю ' + item.time}. Итоговая смета зависит от объёма работ и готовности материалов.`],
    ...item.faqs
  ];
  const serviceSchema = {
    '@context': 'https://schema.org', ...serviceEntity(service), description: item.lead
  };
  const body = `
    <section class="page-hero service-hero shell"><nav class="breadcrumbs" aria-label="Хлебные крошки"><a href="/">Главная</a><span>/</span><a href="/services.html">Услуги</a><span>/</span><span>${item.eyebrow}</span></nav>${indexLine('01', item.eyebrow)}<h1>${item.title}</h1><div class="page-hero-copy"><p>${item.lead}</p><a class="button button--accent" href="${emailHref('Обсуждение услуги')}">Обсудить задачу <span aria-hidden="true">↗</span></a></div><dl class="offer-strip"><div><dt>Стоимость</dt><dd>${item.price}</dd></div><div><dt>Срок</dt><dd>${item.time}</dd></div><div><dt>Формат</dt><dd>Калининград и удалённо по России</dd></div></dl></section>
    <section class="section shell">${indexLine('02', 'Кому подходит')}<div class="section-heading"><h2>Когда этот формат уместен.</h2></div><div class="audience-list">${item.audience.map((label, index) => `<span><small class="mono">${String(index + 1).padStart(2, '0')}</small>${label}</span>`).join('')}</div></section>
    <section class="section section--dark"><div class="shell">${indexLine('03', 'Что входит', true)}<div class="deliverables"><div><h2>Результат работы</h2><p>${item.outcome}</p></div><ol>${item.deliverables.map((label, index) => `<li><span class="mono">${String(index + 1).padStart(2, '0')}</span>${label}</li>`).join('')}</ol></div></div></section>
    <section class="section shell">${indexLine('04', 'Как работаю')}<div class="section-heading"><h2>Как будем собирать сайт.</h2></div>${processGrid(6)}</section>
    <section class="section shell">${indexLine('05', 'Связанный кейс')}<div class="related-case">${caseCard(related, 0, 'wide')}</div></section>
    <section class="section shell">${indexLine('06', 'FAQ')}<div class="section-heading"><h2>Частые вопросы.</h2></div>${faqBlock(questions)}</section>
    ${contactCta({ title: 'Расскажите о своей идее.', text: 'Можно прислать ссылку, описание или несколько вопросов. Сначала поймём, подходит ли вам этот формат.', subject: `Вопрос: ${item.eyebrow}` })}`;
  return shell({
    title: item.metaTitle, description: item.description, path, current: 'services', body,
    schema: [serviceSchema, faqSchema(questions), breadcrumbSchema([{ label: 'Главная', href: '/' }, { label: 'Услуги', href: '/services.html' }, { label: item.eyebrow, href: path }])]
  });
};

export const renderLocalPage = () => {
  const path = localPage.path;
  const rows = items => `<dl class="local-rows">${items.map(([title, text]) => `<div><dt>${esc(title)}</dt><dd>${esc(text)}</dd></div>`).join('')}</dl>`;
  const body = `
    <section class="page-hero shell local-hero">
      <nav class="breadcrumbs" aria-label="Хлебные крошки"><a href="/">Главная</a><span aria-hidden="true">/</span><span aria-current="page">Калининград и область</span></nav>
      <h1>Создание сайтов <br><em>в Калининграде</em></h1>
      <div class="local-hero-bottom"><p>Я Кирилл Снежин, веб-дизайнер из Калининграда. Помогаю местному бизнесу рассказать о себе так, чтобы человеку было понятно, где вы работаете и как к вам обратиться. В Калининграде можно заранее договориться о встрече. С заказчиками из других городов России работаю удалённо.</p><div><a class="button button--accent" href="${emailHref('Сайт для бизнеса в Калининграде')}">Обсудить проект <span aria-hidden="true">↗</span></a><a class="text-link" href="/contact.html">Все способы связи</a></div></div>
      <nav class="local-jump" aria-label="На этой странице"><a href="#local-context">Местный спрос</a><a href="#local-communication">Как общаемся</a><a href="#local-seo">Подготовка к поиску</a><a href="#local-faq">Вопросы</a></nav>
    </section>
    <section class="section shell local-section" id="local-context" aria-labelledby="local-context-title">
      <div class="local-split"><div><h2 id="local-context-title">Человек ищет рядом.<br>И хочет разобраться быстро.</h2>${marginNote('До первого макета хочу понять, как ваши клиенты выбирают и о чём спрашивают.')}</div><div class="local-prose"><p>Запрос «ремонт квартиры Калининград» и поиск кафе рядом ведут к разным решениям. В одном случае нужно сравнить подход и договориться о выезде. В другом — открыть меню, найти вход и понять, можно ли зайти сейчас.</p><p>Посетитель может прийти с телефона, из карты или обычного поиска. В каждом случае ему нужны конкретные ответы: вы работаете в его районе, какие условия действуют и как связаться. Они должны быть заметны раньше подробной истории компании.</p><p>Если предложения похожи, помогают проверяемые детали: свои фотографии, понятные условия и реальные отзывы. Перед разработкой посмотрим, что показывают конкуренты именно в вашей нише и каких ответов человеку не хватает.</p></div></div>
    </section>
    <section class="section shell local-section" id="local-business" aria-labelledby="local-business-title">
      <div class="section-heading"><h2 id="local-business-title">Узнаёте<br>свою задачу?</h2><p>Это примеры ситуаций, с которыми можно прийти. Для каждой сферы сначала разберём, как человек выбирает и какая информация помогает ему решить.</p></div>${rows(localPage.niches)}
    </section>
    <section class="section local-communication local-section" id="local-communication" aria-labelledby="local-communication-title"><div class="shell local-split"><div><h2 id="local-communication-title">В городе или онлайн.<br>Договорённости — письменно.</h2><p>Можно задать вопрос без готового задания. Важно, чтобы нам обоим было понятно, что уже решено и что нужно посмотреть дальше.</p><p><a class="text-link" href="/services.html">Форматы работы и ориентиры стоимости</a></p></div><ol class="local-dialogue">${localPage.communication.map(([title, text]) => `<li><h3>${esc(title)}</h3><p>${esc(text)}</p></li>`).join('')}</ol></div></section>
    <section class="section section--dark local-section" id="local-seo" aria-labelledby="local-seo-title"><div class="shell"><div class="section-heading section-heading--light"><h2 id="local-seo-title">Чтобы вас<br><em>могли найти.</em></h2><p>Локальное SEO помогает поиску понять, что вы предлагаете и где работаете. Подготовку сайта можно заложить сразу; дальнейшее продвижение требует отдельной работы и наблюдения.</p></div><div class="local-seo-columns">
      <article><h3>Понятная структура</h3><p>Выбираем запросы под реальные задачи: услугу, товар, город или зону выезда. Каждому намерению нужна подходящая страница. Отдельные страницы услуг помогают раскрыть детали, а региональная — условия работы на месте.</p><p>Настраиваю заголовки, title и description, canonical, sitemap и robots. Это названия и описания страниц, основной адрес и правила обхода сайта. Внутренние ссылки помогают человеку и поисковику находить связанные материалы.</p></article>
      <article><h3>Сайт и карты вместе</h3><p>Проверяем, совпадают ли название, контакты и условия на сайте и в Яндекс Бизнесе. Если есть реальное место приёма, можно связать страницу с карточкой в Яндекс Картах и маршрутом. Для выездной работы отдельно описываем географию.</p><p>Google Business Profile рассматриваем, если бизнес подходит под правила сервиса и может пройти подтверждение. Сама страница сайта может появляться в поиске Яндекса и Google независимо от наличия карточки.</p></article>
      <article><h3>Работа после запуска</h3><p>Проверяем мобильную версию, скорость загрузки и доступность страниц. Для оценки поиска нужны Яндекс Вебмастер и Google Search Console: в них видно, какие страницы найдены и по каким запросам появляются.</p><p>Подключение аналитики согласуем отдельно: сначала определим нужные события, например обращение или переход к маршруту. По данным решаем, что улучшить. Фиксированных позиций и числа заявок заранее не обещаю.</p></article>
    </div><p class="local-reading">С чего начать с содержанием: <a href="/blog/chto-dolzhno-byt-na-saite-malogo-biznesa/">что должно быть на сайте малого бизнеса</a>.</p></div></section>
    <section class="section shell local-section" id="local-specialist" aria-labelledby="local-specialist-title"><div class="local-split"><div><h2 id="local-specialist-title">Обсуждаете сайт<br>с тем, кто его делает.</h2></div><div class="local-prose"><p>Я нахожусь в Калининграде и сам отвечаю на сообщения. Можно обсудить местные ориентиры, посмотреть выдачу по городу, а при необходимости договориться о встрече. Вопросы о дизайне и реализации остаются в одном разговоре.</p><p>Ваш рынок всё равно нужно изучить отдельно. Расскажите, откуда приходят люди, что спрашивают по телефону и почему выбирают вас. На этой основе проще подготовить тексты для конкретной аудитории.</p><p>Как я работаю с визуальной подачей, можно посмотреть в <a href="/portfolio.html">портфолио с пояснениями к проектам</a>. Текущие работы обозначены как авторские концепты.</p></div></div></section>
    <section class="section shell local-section" id="local-details" aria-labelledby="local-details-title"><div class="section-heading"><h2 id="local-details-title">Пять вопросов<br>перед обращением.</h2><p>Проверка для сайта бизнеса в городе и области. Прочитайте страницу с телефона и попробуйте найти эти ответы без подсказок.</p></div>${rows(localPage.checklist)}<p class="local-reading">Если вопросов слишком много для одной страницы, пригодится разбор <a href="/blog/landing-ili-mnogostranichnyi-sait/">выбора между лендингом и многостраничным сайтом</a>.</p></section>
    <section class="section shell local-section" id="local-faq" aria-labelledby="local-faq-title"><div class="section-heading"><h2 id="local-faq-title">О городе,<br>встречах и поиске.</h2><p>Вопросы о локальном формате работы.</p></div>${faqBlock(localPage.faqs)}</section>
    ${contactCta({title:'Обсудим сайт для вашего бизнеса?',text:'Если у вас бизнес в Калининграде или области, расскажите, чем вы занимаетесь. Я помогу понять, какой сайт нужен и как лучше построить работу.',subject:'Проект в Калининграде и области'})}`;
  return shell({title:localPage.title,description:localPage.description,path,current:'local',body,bodyClass:'local-page',schema:[
    personSchema, websiteSchema,
    {'@context':'https://schema.org','@type':'WebPage','@id':absolute(path)+'#page',url:absolute(path),name:localPage.title,description:localPage.description,inLanguage:'ru-RU',isPartOf:{'@id':`${site.baseUrl}/#website`},author:{'@id':`${site.baseUrl}/#kirill`},about:[{'@type':'City',name:'Калининград'},{'@type':'AdministrativeArea',name:'Калининградская область'}]},
    breadcrumbSchema([{label:'Главная',href:'/'},{label:'Калининград и область',href:path}])
  ]});
};

export const renderAbout = () => {
  const body = `
    <section class="page-hero about-hero shell">${indexLine('01', 'Обо мне / Кирилл Снежин')}<h1>Люблю порядок.<br><em>И немного фантазии.</em></h1><div class="page-hero-copy"><p>Я Кирилл, веб-дизайнер и разработчик. Больше всего люблю придумывать, как будет выглядеть сайт. Потом собираю его в коде и смотрю, складывается ли всё в одну картинку.</p></div></section>
    <section class="section shell about-story" aria-labelledby="story-title">${indexLine('02', 'Как я к этому пришёл')}<div class="story-layout"><figure class="story-portrait">${image(portrait, { eager: true })}<figcaption>Кирилл Снежин<br>Калининград</figcaption></figure><div class="story-copy"><h2 id="story-title">Сначала были<br>реклама и лендинги.</h2><p>Я всегда любил творчество и возможность что-нибудь придумать. В рекламном колледже начал делать лендинги. Тогда больше думал о рекламе и маркетинге, чем о том, как устроена страница и как она выглядит.</p><p>Позже появилось свободное время, и я начал сам разбираться в HTML, CSS, JavaScript и веб-дизайне. Учился довольно хаотично: пробовал, искал примеры, ошибался и снова переделывал.</p><p>Со временем понял, что больше всего мне нравится придумывать визуальную часть. Представлять настроение будущего сайта и искать, как передать его через шрифт, фотографии и расстояния между ними.</p><p>Способность фантазировать считаю одним из своих сильных качеств. Мне легко увлечься необычной идеей. Но в готовом сайте хочется спокойствия: чтобы всё было аккуратно, понятно и немного не как обычно.</p>${marginNote('Когда смотрю на работу и мне спокойно, понимаю: визуально она наконец сложилась.')}</div></div></section>
    <section class="section section--ink"><div class="shell">${indexLine('03', 'Дизайн и разработка', true)}<div class="section-heading section-heading--light"><h2>От картинки<br>до страницы.</h2><p>Мне интересно и придумывать сайт, и разбираться, как он работает. Так могу сам вернуться к макету, если в браузере что-то ощущается не так.</p></div><div class="skill-columns"><div><h2>Что делаю</h2>${['Веб-дизайн и UX/UI', 'Лендинги и сайты', 'Интерфейсы магазинов', 'Frontend-разработка'].map(item => `<span>${item}</span>`).join('')}</div><div><h2>С чем работаю</h2>${['Figma', 'HTML / CSS / JavaScript', 'React / Next.js', 'GSAP / Three.js / Git'].map(item => `<span>${item}</span>`).join('')}</div></div></div></section>
    <section class="section shell photography-story" aria-labelledby="photo-title">${indexLine('04', 'Вне сайтов')}<div class="photography-layout"><div><p class="eyebrow">Свет / композиция / детали</p><h2 id="photo-title">Ещё я люблю<br><em>фотографировать.</em></h2></div><div class="photography-copy"><p class="lead-copy">Кроме сайтов мне нравится фотография. Наверное, поэтому я часто обращаю внимание на свет, композицию и небольшие детали.</p><p>В веб-дизайне это тоже часть того, что мне интересно: как кадр меняет настроение страницы, где ему нужно больше места и какой текст поставить рядом.</p>${marginNote('Иногда хочется просто рассмотреть кадр. В интерфейсах я тоже люблю оставлять для этого место.')}</div></div><dl class="outside-list"><div><dt>Реклама и маркетинг</dt><dd>Интерес из колледжа остался. Мне всё ещё любопытно, как люди замечают предложение и почему выбирают его.</dd></div><div><dt>Игры</dt><dd>Dota 2, Minecraft и Wormix. Ещё одна часть жизни вне макетов и кода.</dd></div></dl></section>
    <section class="section shell">${indexLine('05', 'Если будем работать вместе')}<div class="story-conversation"><h2>Сначала хочу<br>вас понять.</h2><div><p>Если вы спросите, сколько стоит лендинг, я сначала уточню, зачем он вам. Кто придёт на страницу, что человеку нужно узнать и что он должен сделать дальше. Может оказаться, что лучше подойдёт другой формат.</p><p>Если предложенное решение кажется мне неудачным, объясню, что меня смущает, и покажу другой вариант. Мне важнее спокойно разобраться вместе, чем настоять на своём.</p><p>Сейчас в портфолио в основном авторские концепты. Коммерческого опыта пока немного, зато по работам можно посмотреть, как я думаю и что умею собирать.</p><a class="text-link" href="/portfolio.html">Посмотреть мои работы <span aria-hidden="true">↗</span></a></div></div></section>
    ${contactCta({ title: 'Можно просто написать.', text: 'С готовым заданием или с мыслью «кажется, мне нужен сайт». Начнём с того, что уже понятно.' })}`;
  return shell({
    title: 'Обо мне — веб-дизайнер Кирилл Снежин',
    description: 'Кирилл Снежин, веб-дизайнер и frontend-разработчик: путь от рекламного колледжа к сайтам, самостоятельное обучение, фотография и подход к работе.',
    path: '/about.html', current: 'about', body, schema: [personSchema, breadcrumbSchema([{ label: 'Главная', href: '/' }, { label: 'Обо мне', href: '/about.html' }])]
  });
};

const articleCard = (article, headingTag = 'h3') => `<article class="article-card" data-reveal><div><span class="mono">${new Intl.DateTimeFormat('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(`${article.date}T12:00:00Z`))}</span><span class="mono">${article.readTime}</span></div><${headingTag}><a href="/blog/${article.slug}/">${article.title}</a></${headingTag}><p>${article.description}</p><a class="text-link" href="/blog/${article.slug}/">Читать статью <span aria-hidden="true">↗</span></a></article>`;

const relatedReading = (items, title = 'Продолжить по теме') => `<nav class="related-reading" aria-label="${esc(title)}"><h2>${esc(title)}</h2><ul>${items.map(item => `<li><a href="/blog/${item.slug}/">${esc(item.title)}</a><p>${esc(item.description)}</p></li>`).join('')}</ul></nav>`;

const noteContext = note => {
  const connection = noteConnections[note.slug];
  return `<aside class="note-practice" aria-label="Из заметки в работу"><p>${esc(connection.prefix)} <a href="${connection.service}">${esc(connection.serviceLabel)}</a>. <a href="/portfolio/${connection.caseSlug}/">${esc(connection.caseText)}</a></p></aside>`;
};

export const renderBlog = () => {
  const body = `
    <section class="page-hero shell">${indexLine('01', 'Блог / Кирилл Снежин')}<h1>О сайтах.<br><em>И о том, как я их делаю.</em></h1><div class="page-hero-copy"><p>Здесь соседствуют мои заметки и практические разборы. В одних рассказываю, как смотрю на дизайн. В других разбираюсь с вопросами о стоимости, сроках и подготовке сайта.</p></div><nav class="blog-jump-links" aria-label="Разделы блога"><a class="text-link" href="#notes">Заметки · ${notes.length}</a><a class="text-link" href="#articles">Практические статьи · ${articles.length}</a></nav></section>
    <section class="section shell" id="notes" aria-labelledby="notes-title">${indexLine('02', 'Личное')}<div class="section-heading"><h2 id="notes-title">Заметки</h2><p>Про первые варианты, открытые вкладки и ощущение, что сайт наконец сложился.</p></div>${noteList()}</section>
    <section class="section shell" id="articles" aria-labelledby="articles-title">${indexLine('03', `Практика / ${articles.length} статей`)}<div class="section-heading"><h2 id="articles-title">Перед заказом сайта</h2><p>Что входит в работу, как выбрать формат и какие материалы подготовить. Можно начать с того вопроса, который сейчас важнее.</p></div><nav class="cluster-links" aria-label="Темы статей">${articleClusters.map(cluster => `<a href="#cluster-${cluster.id}">${esc(cluster.title)}</a>`).join('')}</nav>${articleClusters.map(cluster => `<section class="article-cluster" id="cluster-${cluster.id}" aria-labelledby="cluster-title-${cluster.id}"><div class="cluster-heading"><h3 id="cluster-title-${cluster.id}">${esc(cluster.title)}</h3><p>${esc(cluster.description)}</p></div><div class="article-grid article-grid--all">${cluster.slugs.map(slug => articleCard(articles.find(article => article.slug === slug), 'h4')).join('')}</div></section>`).join('')}</section>
    ${contactCta({ title: 'Остался вопрос?', text: 'Напишите, что неясно. Постараюсь объяснить на примере вашей задачи.' })}`;
  return shell({
    title: 'Блог о веб-дизайне, сайтах и разработке | Кирилл Снежин',
    description: 'Заметки Кирилла Снежина о дизайне и референсах. Практические статьи о стоимости и сроках сайта, редизайне, SEO и подготовке к разработке.',
    path: '/blog/', current: 'blog', body, schema: breadcrumbSchema([{ label: 'Главная', href: '/' }, { label: 'Блог', href: '/blog/' }])
  });
};

export const renderArticle = (article, index) => {
  const path = `/blog/${article.slug}/`;
  const related = getCase(article.relatedCase);
  const neighbours = relatedArticleSlugs[article.slug].map(slug => articles.find(item => item.slug === slug));
  const serviceHref = articleServiceOverrides[article.slug] || article.relatedService;
  const service = servicePages.find(item => `/${item.slug}/` === serviceHref);
  const cluster = articleClusters.find(item => item.slugs.includes(article.slug));
  const localLink = localArticleLinks[article.slug];
  const articleSchema = {
    '@context': 'https://schema.org', '@type': 'Article', headline: article.title, description: article.description,
    datePublished: article.date, dateModified: '2026-09-07', articleSection: cluster.title, author: authorRef,
    publisher: { '@type': 'Person', '@id': `${site.baseUrl}/#kirill`, name: site.author },
    mainEntityOfPage: absolute(path), image: `${site.baseUrl}/public/og.png`
  };
  const body = `
    <article class="longread">
      <header class="article-hero shell"><nav class="breadcrumbs" aria-label="Хлебные крошки"><a href="/">Главная</a><span>/</span><a href="/blog/">Блог</a><span>/</span><span>Статья</span></nav>${indexLine(String(index + 1).padStart(2, '0'), 'Практика / веб-сайт')}<h1>${article.title}</h1><div class="article-intro"><p>${article.lead}</p><dl><div><dt>Опубликовано</dt><dd>${new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(`${article.date}T12:00:00Z`))}</dd></div><div><dt>Чтение</dt><dd>${article.readTime}</dd></div><div><dt>Автор</dt><dd>${site.author}</dd></div></dl></div></header>
      <div class="article-layout shell">
        <aside class="article-aside"><span class="mono">Содержание</span><nav>${article.sections.map((section, sectionIndex) => `<a href="#part-${sectionIndex + 1}">${String(sectionIndex + 1).padStart(2, '0')} ${section.heading}</a>`).join('')}<a href="#faq">FAQ</a></nav></aside>
        <div class="article-body">
          ${article.sections.map((section, sectionIndex) => `<section id="part-${sectionIndex + 1}"><span class="mono">${String(sectionIndex + 1).padStart(2, '0')}</span><h2>${section.heading}</h2>${section.paragraphs.map(paragraph => `<p>${paragraph}</p>`).join('')}${localLink?.heading === section.heading ? `<p class="article-local-context">${localLink.html}</p>` : ''}</section>`).join('')}
          ${article.conclusion ? `<section class="article-conclusion"><span class="mono">Вывод</span><h2>Коротко</h2><p>${article.conclusion}</p></section>` : ''}
          <section id="faq"><span class="mono">FAQ</span><h2>Частые вопросы</h2>${faqBlock(article.faq)}</section>
          ${relatedReading(neighbours)}
          <section class="article-cta"><p class="eyebrow">Если остались вопросы</p><h2>Можно спросить меня.</h2><p>Расскажите, над чем сейчас думаете. Помогу разобраться, как это относится к вашему сайту. Состав работ можно посмотреть в разделе <a href="${serviceHref}">${esc(service.eyebrow)}</a>.</p><div class="button-group"><a class="button button--accent" href="${emailHref('Вопрос о сайте')}">Напишите мне <span aria-hidden="true">↗</span></a></div></section>
        </div>
      </div>
      <section class="section shell">${indexLine('Case', 'Связанный проект')}<div class="related-case">${caseCard(related, 0, 'wide')}</div></section>
    </article>`;
  return shell({
    title: article.metaTitle, description: article.description, path, current: 'blog', body, type: 'article',
    schema: [articleSchema, faqSchema(article.faq), breadcrumbSchema([{ label: 'Главная', href: '/' }, { label: 'Блог', href: '/blog/' }, { label: article.title, href: path }])]
  });
};

export const renderNote = (note, index) => {
  const path = `/blog/${note.slug}/`;
  const next = notes[(index + 1) % notes.length];
  const previous = notes[(index + notes.length - 1) % notes.length];
  const date = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(`${note.date}T12:00:00Z`));
  const body = `<article class="personal-note">
    <header class="article-hero shell"><nav class="breadcrumbs" aria-label="Хлебные крошки"><a href="/">Главная</a><span>/</span><a href="/blog/#notes">Заметки</a></nav>${indexLine('К.', 'Личная заметка')}<h1>${esc(note.title)}</h1><p class="note-lead">${esc(note.lead)}</p><p class="note-byline">Кирилл Снежин <span aria-hidden="true">/</span> <time datetime="${note.date}">${date}</time> <span aria-hidden="true">/</span> ${note.readTime}</p></header>
    <div class="note-layout shell">${marginNote(note.aside)}<div class="article-body note-body">${note.sections.map((section, i) => `<section id="part-${i + 1}"><h2>${esc(section.heading)}</h2>${section.paragraphs.map(paragraph => `<p>${esc(paragraph)}</p>`).join('')}</section>`).join('')}<p class="note-signoff"><span class="margin-note__mark" aria-hidden="true">К.</span> Кирилл Снежин</p><p class="note-conversation">А как это ощущается вам? <a class="text-link" href="${emailHref(`О заметке: ${note.title}`)}">Можно написать мне</a>.</p></div></div>
    <div class="shell note-links">${noteContext(note)}${relatedReading([next, previous], 'Ещё две мысли')}<a class="text-link" href="/blog/#notes">Все заметки</a></div>
  </article>`;
  return shell({ title: note.metaTitle, description: note.description, path, current: 'blog', body, type: 'article', schema: [
    { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: note.title, description: note.description, datePublished: note.date, dateModified: '2026-09-07', articleSection: 'Заметки', inLanguage: 'ru-RU', author: authorRef, mainEntityOfPage: absolute(path), image: absolute('/public/og.png') },
    breadcrumbSchema([{ label: 'Главная', href: '/' }, { label: 'Блог', href: '/blog/' }, { label: note.title, href: path }])
  ] });
};

export const renderContact = () => {
  const body = `
    <section class="page-hero contact-hero shell">${indexLine('01', 'Контакты / Кирилл Снежин')}<h1>Что хотите<br><em>сделать?</em></h1><div class="page-hero-copy"><p>Я работаю в <a class="text-link" href="${localPage.path}">Калининграде</a> и удалённо по всей России. Напишите, чем вы занимаетесь и как клиенты делают заказ. Готовое техническое задание не нужно.</p></div></section>
    <section class="section shell contact-layout">
      <section class="contact-brief" aria-labelledby="contact-brief-title">
        <p class="eyebrow">Для первого сообщения</p><h2 id="contact-brief-title">Пары предложений хватит.</h2>
        <p>Например: «У меня небольшая мастерская. Хочу показать работы и дать людям возможность написать. Пока не знаю, какой сайт нужен».</p><p>Если сайт уже есть, пришлите ссылку и расскажите, что в нём не устраивает. Сначала спрошу о задаче, посетителях и сроках. После этого смогу предложить формат и оценить работу.</p>
        <div class="button-group"><a class="button button--accent" href="${emailHref()}">Написать письмо <span aria-hidden="true">↗</span></a><a class="text-link" href="${site.telegram}" target="_blank" rel="noopener">Написать в Telegram <span aria-hidden="true">↗</span></a></div>
        <p class="form-note">Отвечаю сам. <a href="/privacy.html">Как обрабатываются обращения</a>.</p>
      </section>
      <aside class="direct-contact"><p class="eyebrow">Где меня найти</p><h2>Почта или мессенджер.</h2><a href="${emailHref()}">${site.email} <span aria-hidden="true">↗</span></a><a href="${site.telegram}" target="_blank" rel="noopener">Telegram: ${site.telegramLabel} <span aria-hidden="true">↗</span></a><a href="${site.vk}" target="_blank" rel="noopener">VK: papagama <span aria-hidden="true">↗</span></a><p>Выберите, где вам удобнее переписываться. Написать можно и с вопросом о работе из портфолио.</p><dl><div><dt>Где работаю</dt><dd>Калининград / удалённо</dd></div><div><dt>Чем занимаюсь</dt><dd>Веб-дизайн и разработка сайтов</dd></div></dl></aside>
    </section>`;
  return shell({
    title: 'Контакты веб-дизайнера Кирилла Снежина — написать о сайте',
    description: 'Расскажите Кириллу Снежину о задаче: лендинг, корпоративный сайт, интернет-магазин, веб-дизайн или frontend-разработка.',
    path: '/contact.html', current: 'contact', body, schema: breadcrumbSchema([{ label: 'Главная', href: '/' }, { label: 'Контакты', href: '/contact.html' }])
  });
};

export const renderBrief = () => shell({
  title: 'Бриф на создание сайта — Кирилл Снежин',
  description: 'Заполните короткий бриф на создание сайта. Я изучу задачу, предложу подходящий формат, примерные сроки и стоимость проекта.',
  path: '/brief/', current: '', body: briefBody(site.telegram), bodyClass: 'brief-page-body', schema: breadcrumbSchema([{ label: 'Главная', href: '/' }, { label: 'Бриф', href: '/brief/' }])
});

export const renderPrivacy = () => {
  const body = `
    <article class="legal-page shell"><nav class="breadcrumbs" aria-label="Хлебные крошки"><a href="/">Главная</a><span>/</span><span>Обработка данных</span></nav>${indexLine('Legal', 'Информация об обработке данных')}<h1>Обработка персональных данных</h1><p class="lead-copy">Актуально на 9 сентября 2026 года. Сайт не использует аналитику и рекламные cookie. При добровольной отправке брифа данные передаются в сервис Formspree для доставки обращения оператору.</p><section><h2>Оператор и связь</h2><p>Оператор — Кирилл Снежин. По вопросам, связанным с обращениями и персональными данными, можно написать на <a href="${emailHref()}">${site.email}</a>.</p></section><section><h2>Какие данные могут обрабатываться</h2><p>В брифе или добровольном сообщении могут быть указаны имя, контакты и описание проекта. Не отправляйте пароли, платёжные данные, документы, медицинскую информацию и иные чувствительные сведения.</p></section><section><h2>Цель и основание</h2><p>Данные используются только для ответа, обсуждения возможного проекта и дальнейшей переписки по нему. Для рассылок, передачи данных третьим лицам или публикации обращений сайт их не использует.</p></section><section><h2>Сторонние сервисы и технические данные</h2><p>Бриф передаётся в Formspree как техническому обработчику формы; его правила обработки данных действуют отдельно. Черновик брифа хранится только в браузере посетителя до 7 дней и удаляется после успешной отправки. Переход по ссылке на почту, Telegram или VK открывает выбранный вами внешний сервис. Статический хостинг может вести технические журналы запросов, включая IP-адрес и сведения браузера.</p></section><section><h2>Права и срок хранения</h2><p>Вы можете запросить сведения об обращении, уточнение или удаление данных, написав на <a href="${emailHref()}">${site.email}</a>. Обращения хранятся не дольше, чем это необходимо для ответа и дальнейшей рабочей переписки, если более длительный срок не требуется законом.</p></section><section><h2>Что требуется подтвердить владельцу</h2><p>Для окончательной юридической проверки нужно подтвердить статус оператора, почтовый адрес для обращений, место хранения переписки и технических журналов, а также применимость требований конкретной юрисдикции. Эта страница описывает фактическую схему сайта, но не заменяет консультацию юриста.</p></section></article>`;
  return shell({
    title: 'Обработка персональных данных — snezhin.design', description: 'Информация об обработке персональных данных и технических данных посетителей snezhin.design.',
    path: '/privacy.html', current: 'privacy', body, schema: breadcrumbSchema([{ label: 'Главная', href: '/' }, { label: 'Обработка данных', href: '/privacy.html' }])
  });
};

export const render404 = () => compactDashes(`<!doctype html><html lang="ru"><head>${pageHead({ title: 'Страница не найдена — snezhin.design', description: 'Запрошенная страница не найдена.', path: '/404.html', robots: 'noindex, follow' })}</head><body class="not-found-page">${header('')}<main id="main"><section class="not-found shell"><div class="not-found__copy">${indexLine('404', 'Страница не найдена')}<h1>Кажется, эта<br><em>страница ушла.</em></h1><p>Возможно, адрес изменился или в ссылке опечатка. Можно вернуться на главную, посмотреть работы или начать с короткого брифа.</p><div class="not-found__actions"><a class="button button--accent" href="/">На главную <span aria-hidden="true">↗</span></a><a class="text-link" href="/portfolio.html">Посмотреть работы <span aria-hidden="true">→</span></a><a class="text-link" href="/brief/">Заполнить бриф <span aria-hidden="true">→</span></a></div></div><p class="not-found__number" aria-hidden="true">404</p></section></main>${footer()}</body></html>`);
