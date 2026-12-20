// Polaris Maritime Consulting - navigazione e lingua automatica IT/EN
(function () {
  const nav = document.querySelector('.nav');
  const toggle = document.querySelector('.menu-toggle');
  if (toggle && nav) {
    toggle.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open);
    });
  }
  document.querySelectorAll('.nav a').forEach(a => {
    a.addEventListener('click', () => nav && nav.classList.remove('open'));
  });
  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  const KEY = 'polaris-language-choice';
  let manualChoice = false;
  try { manualChoice = !!localStorage.getItem(KEY); } catch (e) {}

  const style = document.createElement('style');
  style.textContent = `
    #polaris-language-switch{position:fixed;z-index:10000;top:14px;right:18px;display:flex;gap:6px;padding:5px;background:rgba(7,26,50,.92);border:1px solid rgba(255,255,255,.25);border-radius:24px;box-shadow:0 3px 14px rgba(0,0,0,.18)}
    #polaris-language-switch button{border:0;background:transparent;color:#fff;padding:6px 9px;border-radius:18px;cursor:pointer;font:600 12px Arial,sans-serif;opacity:.78}
    #polaris-language-switch button[aria-pressed="true"]{background:#fff;color:#10253f;opacity:1}
    #google_translate_element{position:absolute!important;width:1px!important;height:1px!important;overflow:hidden!important;clip-path:inset(50%)!important}
    .goog-te-banner-frame,.skiptranslate iframe{display:none!important}
    body{top:0!important}
    @media(max-width:700px){#polaris-language-switch{top:8px;right:9px}#polaris-language-switch button{padding:5px 7px}}
  `;
  document.head.appendChild(style);

  const switcher = document.createElement('div');
  switcher.id = 'polaris-language-switch';
  switcher.setAttribute('aria-label', 'Seleziona la lingua');
  switcher.innerHTML = '<button type="button" data-lang="it" aria-pressed="true" title="Italiano">🇮🇹 IT</button><button type="button" data-lang="en" aria-pressed="false" title="English">🇬🇧 EN</button>';
  document.body.appendChild(switcher);
  const widget = document.createElement('div');
  widget.id = 'google_translate_element';
  document.body.appendChild(widget);

  let activeLanguage = 'it';
  let translateReady = false;
  let desiredLanguage = null;

  function setCookie(name, value) {
    const domain = location.hostname.replace(/^www\\./, '');
    document.cookie = name + '=' + value + ';path=/;max-age=31536000;SameSite=Lax';
    if (domain && domain.indexOf('.') !== -1) document.cookie = name + '=' + value + ';path=/;domain=.' + domain + ';max-age=31536000;SameSite=Lax';
  }

  function paintButtons(lang) {
    switcher.querySelectorAll('button').forEach(button => {
      button.setAttribute('aria-pressed', button.dataset.lang === lang ? 'true' : 'false');
    });
  }

  function applyLanguage(lang) {
    activeLanguage = lang === 'en' ? 'en' : 'it';
    paintButtons(activeLanguage);
    document.documentElement.lang = activeLanguage;
    if (activeLanguage === 'it') {
      setCookie('googtrans', '/it/it');
      setCookie('googtrans', '/it/it');
    } else {
      setCookie('googtrans', '/it/en');
    }
    const combo = document.querySelector('.goog-te-combo');
    if (combo) {
      combo.value = activeLanguage === 'en' ? 'en' : '';
      combo.dispatchEvent(new Event('change'));
    } else if (activeLanguage === 'it') {
      // La pagina originale è italiana: ricarica senza la traduzione inglese.
      location.reload();
    }
  }

  switcher.addEventListener('click', function (event) {
    const button = event.target.closest('button[data-lang]');
    if (!button) return;
    try { localStorage.setItem(KEY, button.dataset.lang); } catch (e) {}
    applyLanguage(button.dataset.lang);
  });

  window.googleTranslateElementInit = function () {
    new google.translate.TranslateElement({
      pageLanguage: 'it',
      includedLanguages: 'en',
      autoDisplay: false,
      layout: google.translate.TranslateElement.InlineLayout.SIMPLE
    }, 'google_translate_element');
    translateReady = true;
    if (desiredLanguage === 'en') {
      const waitForCombo = setInterval(function () {
        const combo = document.querySelector('.goog-te-combo');
        if (combo) {
          clearInterval(waitForCombo);
          combo.value = 'en';
          combo.dispatchEvent(new Event('change'));
        }
      }, 250);
      setTimeout(() => clearInterval(waitForCombo), 10000);
    }
  };

  function loadTranslator() {
    if (document.getElementById('polaris-google-translate')) return;
    const script = document.createElement('script');
    script.id = 'polaris-google-translate';
    script.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
    script.async = true;
    document.head.appendChild(script);
  }

  function chooseAutomaticLanguage(country) {
    const lang = country === 'IT' ? 'it' : 'en';
    desiredLanguage = lang;
    activeLanguage = lang;
    paintButtons(lang);
    document.documentElement.lang = lang;
    if (lang === 'en') {
      setCookie('googtrans', '/it/en');
      loadTranslator();
    } else {
      setCookie('googtrans', '/it/it');
    }
  }

  const saved = (function(){ try { return localStorage.getItem(KEY); } catch(e) { return null; } })();
  if (saved === 'en') {
    chooseAutomaticLanguage('US');
  } else if (saved === 'it') {
    chooseAutomaticLanguage('IT');
  } else {
    fetch('https://ipapi.co/json/', { cache: 'no-store' })
      .then(response => { if (!response.ok) throw new Error('IP lookup non disponibile'); return response.json(); })
      .then(data => chooseAutomaticLanguage((data && data.country_code) || ''));
      .catch(() => chooseAutomaticLanguage((navigator.language || 'it').toLowerCase().startsWith('it') ? 'IT' : 'US'));
  }
  // Il selettore manuale resta sempre disponibile anche se il servizio IP o Google Translate non risponde.
  switcher.querySelector('[data-lang="it"]').addEventListener('click', function(){ loadTranslator(); });
})();
