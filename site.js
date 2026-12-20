document.documentElement.classList.add('js');

const legacyRoutes = {
  '#/': '/',
  '#/works': '/portfolio.html',
  '#/about': '/about.html',
  '#/services': '/services.html',
  '#/contact': '/contact.html'
};

function handleLegacyHash() {
  const hash = window.location.hash;
  if (!hash) return;
  if (hash.startsWith('#/admin')) {
    window.location.replace(`/legacy-admin.html${hash}`);
    return;
  }
  const caseMatch = hash.match(/^#\/works\/([a-z0-9-]+)$/);
  if (caseMatch) {
    window.location.replace(`/portfolio/${caseMatch[1]}/`);
    return;
  }
  if (legacyRoutes[hash]) window.location.replace(legacyRoutes[hash]);
}

handleLegacyHash();
window.addEventListener('hashchange', handleLegacyHash);

const menuToggle = document.querySelector('[data-menu-toggle]');
const menuPanel = document.querySelector('[data-menu-panel]');

function closeMenu() {
  if (!menuToggle || !menuPanel) return;
  menuToggle.setAttribute('aria-expanded', 'false');
  menuToggle.setAttribute('aria-label', 'Открыть меню');
  menuPanel.classList.remove('is-open');
  document.body.classList.remove('menu-open');
}

if (menuToggle && menuPanel) {
  menuToggle.addEventListener('click', () => {
    const open = menuToggle.getAttribute('aria-expanded') !== 'true';
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    menuPanel.classList.toggle('is-open', open);
    document.body.classList.toggle('menu-open', open);
  });
  menuPanel.addEventListener('click', event => {
    if (event.target.closest('a')) closeMenu();
  });
  document.addEventListener('keydown', event => {
    if (menuToggle.getAttribute('aria-expanded') !== 'true') return;
    if (event.key === 'Escape') {
      closeMenu();
      menuToggle.focus();
    }
    if (event.key === 'Tab') {
      const items = [menuToggle, ...menuPanel.querySelectorAll('a[href]')];
      const first = items[0], last = items.at(-1);
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });
  window.addEventListener('resize', () => {
    if (window.innerWidth > 850) closeMenu();
  });
}

const revealItems = [...document.querySelectorAll('[data-reveal]')];
const stackItems = [...document.querySelectorAll('[data-stack-reveal]')];
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if ('IntersectionObserver' in window && !reduceMotion) {
  const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
      }
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: .08 });
  revealItems.forEach(item => revealObserver.observe(item));

  const stackObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-stacked');
      stackObserver.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px -10% 0px', threshold: .12 });
  stackItems.forEach(item => stackObserver.observe(item));
} else {
  revealItems.forEach(item => item.classList.add('is-visible'));
  stackItems.forEach(item => item.classList.add('is-stacked'));
}

const routeNav = document.querySelector('[data-case-route]');
if (routeNav && 'IntersectionObserver' in window) {
  const links = [...routeNav.querySelectorAll('a[href^="#"]')];
  const sections = links.map(link => document.querySelector(link.getAttribute('href'))).filter(Boolean);
  const sectionObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      links.forEach(link => link.classList.toggle('is-active', link.getAttribute('href') === `#${entry.target.id}`));
    });
  }, { rootMargin: '-24% 0px -66% 0px', threshold: 0 });
  sections.forEach(section => sectionObserver.observe(section));
}

// Finish the opening sequence immediately on interaction.
if (document.body.classList.contains('introducing')) {
  const finish = () => {
    document.body.classList.remove('introducing');
    for (const event of ['keydown', 'pointerdown', 'wheel', 'pagehide']) {
      window.removeEventListener(event, finish);
    }
  };
  for (const event of ['keydown', 'pointerdown', 'wheel', 'pagehide']) {
    window.addEventListener(event, finish, { passive: true });
  }
  window.setTimeout(finish, 1300);
}

const contactForm = document.querySelector('[data-contact-form]');
if (contactForm) {
  const status = contactForm.querySelector('[data-form-status]');
  contactForm.addEventListener('invalid', event => {
    event.target.setAttribute('aria-invalid', 'true');
    if (status) status.textContent = 'Проверьте обязательные поля и согласие перед отправкой.';
  }, true);
  contactForm.addEventListener('input', event => {
    event.target.removeAttribute('aria-invalid');
  });
}

// Keep the case link usable by keyboard and touch without a moving pointer.
if (!reduceMotion && matchMedia('(hover: hover) and (pointer: fine)').matches) {
  document.querySelectorAll('.project-image').forEach(link => {
    const arrow = link.querySelector('.project-view');
    if (!arrow) return;
    link.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse') return;
      const rect = link.getBoundingClientRect();
      const x = Math.max(0, Math.min(rect.width - arrow.offsetWidth, event.clientX - rect.left - arrow.offsetWidth / 2));
      const y = Math.max(0, Math.min(rect.height - arrow.offsetHeight, event.clientY - rect.top - arrow.offsetHeight / 2));
      arrow.style.transform = `translate(${x - arrow.offsetLeft}px, ${y - arrow.offsetTop}px)`;
    });
    link.addEventListener('pointerleave', () => { arrow.style.transform = ''; });
  });
}
