(function () {
  'use strict';

  var D = window.DOCTOR_DATA;
  if (!D) return;

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === 'class') node.className = attrs[k];
      else if (k === 'text') node.textContent = attrs[k];
      else node.setAttribute(k, attrs[k]);
    });
    (children || []).forEach(function (c) { if (c) node.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return node;
  }
  function svg(path, extra) {
    var wrap = document.createElement('span');
    wrap.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24"' + (extra || '') + '>' + path + '</svg>';
    return wrap.firstChild;
  }
  var ARROW = '<path d="M5 12h14M13 6l6 6-6 6"/>';

  function price(n) { return n.toLocaleString('ru-RU').replace(/\s/g, ' ') + ' ₽'; }
  function get(path) { return path.split('.').reduce(function (o, k) { return o == null ? o : o[k]; }, D); }

  /* ---------- Привязка простых значений из файла данных ---------- */
  $$('[data-bind]').forEach(function (n) { var v = get(n.getAttribute('data-bind')); if (v != null) n.textContent = v; });
  $$('[data-bind-href]').forEach(function (n) { var v = get(n.getAttribute('data-bind-href')); if (v) n.setAttribute('href', v); });
  $$('[data-price]').forEach(function (n) { var v = get(n.getAttribute('data-price')); if (typeof v === 'number') n.textContent = price(v); });

  /* ---------- Шапка ---------- */
  var header = $('#header');
  var burger = $('.burger');
  var menu = $('#mobile-menu');

  function onScroll() { header.classList.toggle('is-scrolled', window.scrollY > 12); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  function setMenu(open) {
    menu.hidden = !open;
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  }
  burger.addEventListener('click', function () { setMenu(menu.hidden); });
  menu.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !menu.hidden) { setMenu(false); burger.focus(); }
  });
  window.matchMedia('(min-width: 1024px)').addEventListener('change', function (e) { if (e.matches) setMenu(false); });

  /* Подсветка активного раздела в меню */
  var navLinks = $$('[data-nav]');
  // «Пациентам» объединяет шаги, материалы и вопросы
  var sectionToNav = { top: '', about: 'about', directions: 'directions', prices: 'prices', patients: 'patients', materials: 'patients', faq: 'patients', contacts: 'contacts' };
  if ('IntersectionObserver' in window) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var id = sectionToNav[en.target.id];
        navLinks.forEach(function (a) { a.classList.toggle('is-active', a.getAttribute('href') === '#' + id); });
      });
    }, { rootMargin: '-20% 0px -75% 0px' });
    Object.keys(sectionToNav).forEach(function (id) { var s = document.getElementById(id); if (s) spy.observe(s); });
  }

  /* ---------- Направления ---------- */
  var dirList = $('#directions-list');
  D.directions.forEach(function (d, i) {
    var btn = el('button', { class: 'direction__btn', type: 'button', 'data-filter': d.id }, [
      el('span', { class: 'direction__num', text: '0' + (i + 1) }),
      el('span', { class: 'direction__title', text: d.title }),
      el('span', { class: 'direction__text', text: d.text }),
      el('span', { class: 'direction__more' }, ['Посмотреть услуги', svg(ARROW)])
    ]);
    dirList.appendChild(el('li', { class: 'direction reveal' + (d.id === 'surgery' ? ' direction--accent' : '') }, [btn]));
  });
  dirList.addEventListener('click', function (e) {
    var b = e.target.closest('[data-filter]');
    if (!b) return;
    state.filter = b.getAttribute('data-filter');
    state.query = '';
    searchInput.value = '';
    state.expanded = true;
    renderPrices();
    $('#price-filters').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    var chip = $('#price-filters [data-filter="' + state.filter + '"]');
    if (chip) chip.focus({ preventScroll: true });
  });

  /* ---------- О враче ---------- */
  var TIMELINE_VISIBLE = 3;
  function timelineItem(t) {
    return el('li', { class: 'timeline__item' }, [
      el('span', { class: 'timeline__period', text: t.period }),
      el('div', {}, [
        el('p', { class: 'timeline__title', text: t.title }),
        t.text ? el('p', { class: 'timeline__text', text: t.text }) : null
      ])
    ]);
  }
  D.timeline.forEach(function (t, i) {
    (i < TIMELINE_VISIBLE ? $('#timeline') : $('#timeline-more')).appendChild(timelineItem(t));
  });
  D.more.forEach(function (m) { $('#about-more-list').appendChild(el('li', { text: m })); });
  var aboutToggle = $('#about-toggle');
  aboutToggle.addEventListener('click', function () {
    var open = aboutToggle.getAttribute('aria-expanded') !== 'true';
    aboutToggle.setAttribute('aria-expanded', String(open));
    $('#about-more').hidden = !open;
    $('#timeline').classList.toggle('timeline--open', open);
    $('span', aboutToggle).textContent = open ? 'Свернуть' : 'Образование и опыт';
  });

  /* ---------- Консультации ---------- */
  var consults = $('#consults');
  D.consultations.forEach(function (c, i) {
    consults.appendChild(el('div', { class: 'consult' + (i === 0 ? ' consult--main' : '') }, [
      el('div', {}, [
        el('p', { class: 'consult__label', text: i === 0 ? 'Приём врача' : 'Повторный приём' }),
        el('p', { class: 'consult__name', text: c.name })
      ]),
      el('div', { class: 'consult__side' }, [
        el('span', { class: 'consult__price', text: price(c.price) }),
        el('a', { class: 'btn ' + (i === 0 ? 'btn--white' : 'btn--outline'), href: '#contacts', text: 'Записаться' })
      ])
    ]));
  });

  /* ---------- Прайс: фильтры, поиск, раскрытие ---------- */
  var state = { filter: 'all', query: '', expanded: false };
  var catTitle = {};
  D.categories.forEach(function (c) { catTitle[c.id] = c.title; });

  var filtersBox = $('#price-filters');
  var listBox = $('#price-list');
  var emptyBox = $('#price-empty');
  var statusBox = $('#price-status');
  var toggleBtn = $('#price-toggle');
  var searchInput = $('#price-search');

  function inFilter(s, f) {
    if (f === 'all') return true;
    if (f === 'surgery') return !!s.op;
    return s.cat === f;
  }
  function norm(str) { return str.toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ').trim(); }

  D.categories.forEach(function (c) {
    var count = D.services.filter(function (s) { return inFilter(s, c.id); }).length;
    filtersBox.appendChild(el('button', { class: 'chip', type: 'button', 'data-filter': c.id, 'aria-pressed': 'false' }, [
      c.title, el('span', { class: 'chip__count', text: String(count) })
    ]));
  });
  filtersBox.addEventListener('click', function (e) {
    var b = e.target.closest('[data-filter]');
    if (!b) return;
    state.filter = b.getAttribute('data-filter');
    renderPrices();
  });

  function row(s, showCat) {
    return el('li', { class: 'price-row' }, [
      el('span', { class: 'price-row__name' }, [
        s.name,
        showCat ? el('span', { class: 'price-row__cat', text: catTitle[s.cat] }) : null
      ]),
      el('span', { class: 'price-row__price', text: price(s.price) }),
      el('a', { class: 'price-row__cta', href: '#contacts', 'aria-label': 'Записаться: ' + s.name, text: 'Записаться' })
    ]);
  }
  function rows(items, showCat) {
    var ul = el('ul', { class: 'price-rows' });
    items.forEach(function (s) { ul.appendChild(row(s, showCat)); });
    return ul;
  }
  function plural(n, f) {
    var a = n % 10, b = n % 100;
    return f[(a === 1 && b !== 11) ? 0 : (a >= 2 && a <= 4 && (b < 12 || b > 14)) ? 1 : 2];
  }

  function renderPrices() {
    var q = norm(state.query);
    var collapsible = state.filter === 'all' && !q;
    var pool = D.services.filter(function (s) { return inFilter(s, state.filter); });
    var matched = q ? pool.filter(function (s) { return norm(s.name).indexOf(q) !== -1; }) : pool;
    var collapsed = collapsible && !state.expanded;

    $$('.chip', filtersBox).forEach(function (c) {
      c.setAttribute('aria-pressed', String(c.getAttribute('data-filter') === state.filter));
    });

    listBox.textContent = '';
    if (collapsed) {
      listBox.appendChild(rows(matched.filter(function (s) { return s.featured; }), true));
    } else if (state.filter === 'all' && !q) {
      D.categories.forEach(function (c) {
        if (c.id === 'all' || c.virtual) return;
        var items = matched.filter(function (s) { return s.cat === c.id; });
        if (!items.length) return;
        listBox.appendChild(el('h3', { class: 'price-group__title', text: c.title }));
        listBox.appendChild(rows(items, false));
      });
    } else if (matched.length) {
      listBox.appendChild(rows(matched, state.filter === 'all' || state.filter === 'surgery'));
    }

    var shown = collapsed ? matched.filter(function (s) { return s.featured; }).length : matched.length;
    emptyBox.hidden = matched.length > 0;
    listBox.hidden = matched.length === 0;

    toggleBtn.parentNode.hidden = !collapsible;
    toggleBtn.setAttribute('aria-expanded', String(state.expanded));
    $('span', toggleBtn).textContent = state.expanded ? 'Свернуть список' : 'Показать все услуги (' + D.services.length + ')';

    if (!matched.length) statusBox.textContent = '';
    else if (collapsed) statusBox.textContent = 'Основные услуги: показано ' + shown + ' из ' + D.services.length + '.';
    else if (q) statusBox.textContent = 'Найдено: ' + shown + ' ' + plural(shown, ['услуга', 'услуги', 'услуг']) + (state.filter !== 'all' ? ' в категории «' + catTitle[state.filter] + '»' : '') + '.';
    else statusBox.textContent = catTitle[state.filter] + ': ' + shown + ' ' + plural(shown, ['услуга', 'услуги', 'услуг']) + '.';
  }

  searchInput.addEventListener('input', function () { state.query = searchInput.value; renderPrices(); });
  toggleBtn.addEventListener('click', function () {
    state.expanded = !state.expanded;
    renderPrices();
    if (!state.expanded) $('#price-filters').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
  });
  $('#price-reset').addEventListener('click', function () {
    state.query = ''; state.filter = 'all'; searchInput.value = '';
    renderPrices(); searchInput.focus();
  });
  renderPrices();

  /* ---------- Видео: загрузка только по нажатию ---------- */
  var videosBox = $('#videos');
  D.videos.forEach(function (v) {
    var frame = el('div', { class: 'video__frame' });
    var poster = el('button', { class: 'video__poster', type: 'button', 'aria-label': 'Смотреть видео: ' + v.title + (v.duration ? ', ' + v.duration : '') }, [
      el('span', {}, [
        el('span', { class: 'video__kicker', text: 'Видео · клиника «Целитель»' }),
        el('span', { class: 'video__poster-title', text: v.title })
      ]),
      el('span', { class: 'video__play' }, [
        el('span', { class: 'video__play-icon' }, [svg('<path d="M7 4.500v15l12-7.500z"/>')]),
        'Смотреть видео'
      ]),
      v.duration ? el('span', { class: 'video__duration', text: v.duration }) : null
    ]);
    poster.addEventListener('click', function () {
      var iframe = el('iframe', {
        src: v.embed + '&autoplay=1',
        title: v.title,
        allow: 'autoplay; encrypted-media; fullscreen; picture-in-picture',
        allowfullscreen: ''
      });
      frame.textContent = '';
      frame.appendChild(iframe);
      iframe.focus();
    });
    frame.appendChild(poster);
    videosBox.appendChild(el('div', { class: 'video reveal' }, [
      frame,
      el('p', { class: 'video__meta', text: 'Плеер VK Видео загрузится после нажатия.' })
    ]));
  });

  /* ---------- Статьи ---------- */
  D.articles.forEach(function (a) {
    $('#articles').appendChild(el('li', { class: 'article' }, [
      el('button', { class: 'article__link', type: 'button', 'data-stub': 'article', 'data-stub-title': a.title }, [
        el('span', { class: 'article__topic', text: 'Статья · ' + a.topic }),
        el('span', { class: 'article__title', text: a.title }),
        el('span', { class: 'article__go' }, ['Читать статью', svg(ARROW)])
      ])
    ]));
  });

  /* ---------- Вопросы ---------- */
  D.faq.forEach(function (f, i) {
    var d = el('details', { class: 'faq-item', name: 'faq' }, [
      el('summary', {}, [el('span', { text: f.q }), el('span', { class: 'faq-item__icon', 'aria-hidden': 'true' })]),
      el('div', { class: 'faq-item__body' }, [el('p', { text: f.a })])
    ]);
    if (i === 0) d.open = true;
    $('#faq-list').appendChild(d);
  });

  /* ---------- Форма (демо) ---------- */
  var form = $('#lead-form');
  var phone = $('#f-phone');
  var consent = $('#f-consent');
  var result = $('#form-result');
  var dialog = $('#demo-info');

  function digits(v) {
    var d = v.replace(/\D/g, '');
    if (d.charAt(0) === '8' || d.charAt(0) === '7') d = d.slice(1);
    return d.slice(0, 10);
  }
  function formatPhone(v) {
    var d = digits(v);
    if (!d) return '';
    var out = '+7 (' + d.slice(0, 3);
    if (d.length >= 3) out += ') ' + d.slice(3, 6);
    if (d.length >= 6) out += '-' + d.slice(6, 8);
    if (d.length >= 8) out += '-' + d.slice(8, 10);
    return out;
  }
  phone.addEventListener('input', function (e) {
    // при удалении не переформатируем, чтобы не мешать стирать символы маски
    if (e.inputType && e.inputType.indexOf('delete') === 0) return;
    phone.value = formatPhone(phone.value);
    if (phone.getAttribute('aria-invalid') === 'true' && digits(phone.value).length === 10) setError(phone, '#f-phone-err', false);
  });
  phone.addEventListener('blur', function () { phone.value = formatPhone(phone.value); });
  consent.addEventListener('change', function () { if (consent.checked) setError(consent, '#f-consent-err', false); });

  function setError(input, errSel, on) {
    input.setAttribute('aria-invalid', String(on));
    $(errSel).hidden = !on;
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var badPhone = digits(phone.value).length !== 10;
    var badConsent = !consent.checked;
    setError(phone, '#f-phone-err', badPhone);
    setError(consent, '#f-consent-err', badConsent);
    if (badPhone) { phone.focus(); return; }
    if (badConsent) { consent.focus(); return; }
    // Демо: данные никуда не отправляются.
    form.hidden = true;
    result.hidden = false;
    result.focus();
  });
  $('#form-again').addEventListener('click', function () {
    result.hidden = true;
    form.hidden = false;
    form.reset();
    $('#f-name').focus();
  });
  $('#demo-info-open').addEventListener('click', function () {
    if (dialog.showModal) dialog.showModal(); else dialog.setAttribute('open', '');
  });
  dialog.addEventListener('click', function (e) { if (e.target === dialog) dialog.close(); });

  /* ---------- Заглушки вместо переходов на сторонние сайты ---------- */
  var STUBS = {
    booking: { title: 'Онлайн-запись', text: 'В демо-версии онлайн-запись не подключена и переход на другие сайты отключён. Чтобы записаться, позвоните в колл-центр клиники «Целитель»: ' + D.clinic.phoneLabel + '.' },
    route: { title: 'Маршрут до клиники', text: 'В демо-версии карта не подключена. Адрес приёма: ' + D.clinic.address + '.' },
    article: { title: 'Статья', text: 'В демо-версии статья не открывается. На рабочем сайте здесь будет страница статьи.' }
  };
  var stubDialog = $('#stub-info');
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-stub]');
    if (!t) return;
    var stub = STUBS[t.getAttribute('data-stub')];
    $('#stub-info-title').textContent = t.getAttribute('data-stub-title') || stub.title;
    $('#stub-info-text').textContent = stub.text;
    if (stubDialog.showModal) stubDialog.showModal(); else stubDialog.setAttribute('open', '');
  });
  stubDialog.addEventListener('click', function (e) { if (e.target === stubDialog) stubDialog.close(); });

  /* ---------- Нижняя панель: прячем у формы и подвала ---------- */
  var bar = $('#bottom-bar');
  if ('IntersectionObserver' in window) {
    var visible = new Set();
    var barObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) visible.add(en.target); else visible.delete(en.target); });
      bar.classList.toggle('is-hidden', visible.size > 0);
    }, { rootMargin: '0px 0px -80px 0px' });
    barObs.observe($('.contacts'));
    barObs.observe($('.footer'));
  }

  /* ---------- Появление при прокрутке ---------- */
  if ('IntersectionObserver' in window && !reduceMotion) {
    $$('.section__head, .about__text, .about__timeline, .consults, .steps, .faq__list, .contact-card, .form-card').forEach(function (n) { n.classList.add('reveal'); });
    document.documentElement.classList.add('js');
    var revObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); revObs.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    $$('.reveal').forEach(function (n, i) {
      if (n.classList.contains('direction') || n.classList.contains('video')) n.style.transitionDelay = (i % 3) * 60 + 'ms';
      revObs.observe(n);
    });
  }
})();
