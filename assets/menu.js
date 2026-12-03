const menu = document.querySelector('.rf-menu');
const menuButton = menu?.querySelector('summary');

function plainClick(event) {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

if (menu) {
  menu.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link || !plainClick(event) || link.matches('[data-search-link]')) return;

    menu.open = false;
    if (link.origin !== location.origin || link.pathname !== location.pathname || !link.hash) return;
    const section = document.getElementById(link.hash.slice(1));
    if (section) {
      section.tabIndex = -1;
      section.focus({ preventScroll: true });
    }
  });

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.open) {
      menu.open = false;
      menuButton.focus();
    }
  });

  document.addEventListener('click', event => {
    if (menu.open && !menu.contains(event.target)) menu.open = false;
  });

  menu.addEventListener('focusout', event => {
    if (event.relatedTarget && !menu.contains(event.relatedTarget)) menu.open = false;
  });
}

document.addEventListener('click', event => {
  const link = event.target.closest('a[data-language], a.rf-lang[hreflang], .language-switch a[hreflang]');
  if (!link || link.origin !== location.origin) return;
  const language = link.dataset.language || link.hreflang;
  if (language === 'fr' || language === 'en') {
    try { localStorage.setItem('rf-language', language); } catch {}
  }
});

const englishRecovery = document.querySelector('[data-recovery-en]');
if (englishRecovery) {
  let language;
  try { language = localStorage.getItem('rf-language'); } catch {}
  if (location.pathname.startsWith('/en/') || language === 'en') {
    document.documentElement.lang = 'en';
    document.title = 'Page not found | Raphaël Flipo';
    document.querySelector('[data-recovery-fr]').hidden = true;
    englishRecovery.hidden = false;
  }
}

const searchLinks = [...document.querySelectorAll('[data-search-link]')];
const canOpenSearch = typeof HTMLDialogElement !== 'undefined' && typeof HTMLDialogElement.prototype.showModal === 'function';
async function openQuickSearch(opener) {
  try {
    const { openSearch } = await import('/assets/recherche-rapide.js?v=7');
    openSearch(opener);
  } catch {
    location.assign(document.documentElement.lang === 'en' ? '/en/projets/#projet-recherche' : '/projets/#projet-recherche');
  }
}

if (canOpenSearch && searchLinks.length) {
  for (const link of searchLinks) {
    link.addEventListener('click', event => {
      if (!plainClick(event)) return;
      event.preventDefault();
      if (menu?.contains(link)) {
        menu.open = false;
        menuButton.focus();
        openQuickSearch(menuButton);
      } else {
        openQuickSearch(link);
      }
    });
  }
  for (const button of document.querySelectorAll('[data-search-open]')) {
    button.hidden = false;
    button.addEventListener('click', () => openQuickSearch(button));
  }
  document.addEventListener('keydown', event => {
    if ((!event.metaKey && !event.ctrlKey) || event.altKey || event.shiftKey || event.key.toLowerCase() !== 'k' || event.repeat) return;
    event.preventDefault();
    const active = document.activeElement;
    const visibleLink = searchLinks.find(link => link.getClientRects().length > 0);
    const opener = active === document.body ? visibleLink || menuButton : active;
    openQuickSearch(opener);
  });
}
