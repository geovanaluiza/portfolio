// Shared behaviour for every page: nav, mobile menu, reveal on scroll, contact form, visit counter.
(function () {
  var nav = document.getElementById('nav');
  var toggle = document.getElementById('toggle');
  var menu = document.getElementById('menu');

  // Nav turns solid once the page scrolls.
  function onScroll() { nav.classList.toggle('solid', window.scrollY > 24); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Mobile menu.
  function setOpen(open) {
    nav.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  if (toggle) {
    toggle.addEventListener('click', function () { setOpen(!nav.classList.contains('open')); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) setOpen(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('open')) { setOpen(false); toggle.focus(); }
    });
  }

  var year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  // Reveal on scroll, staggered among siblings.
  var items = document.querySelectorAll('.rise');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('seen'); io.unobserve(e.target); }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });
    items.forEach(function (el) {
      var sibs = Array.prototype.filter.call(el.parentElement.children, function (c) { return c.classList.contains('rise'); });
      el.style.transitionDelay = Math.min(sibs.indexOf(el), 5) * 90 + 'ms';
      io.observe(el);
    });
  } else {
    items.forEach(function (el) { el.classList.add('seen'); });
  }

  // Highlight the section being read in the nav (home page).
  var links = menu ? menu.querySelectorAll('a[href^="#"]') : [];
  var sections = document.querySelectorAll('main section[id]');
  if (links.length && sections.length && 'IntersectionObserver' in window) {
    var so = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        links.forEach(function (a) { a.classList.toggle('active', a.getAttribute('href') === '#' + e.target.id); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach(function (s) { so.observe(s); });
  }

  // Visit counter (home page footer only).
  var views = document.getElementById('views');
  if (views) {
    fetch('/api/views', { method: 'POST' })
      .then(function (r) { return r.ok ? r.json() : {}; })
      .then(function (d) { if (d.views) views.textContent = ' · ' + d.views.toLocaleString('en-US') + ' visits'; })
      .catch(function () {});
  }

  // Contact form.
  var form = document.getElementById('contactForm');
  if (!form) return;
  var status = document.getElementById('formStatus');
  var btn = form.querySelector('button[type=submit]');
  var label = btn.innerHTML;
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function setStatus(kind, text) {
    status.className = 'form-status full' + (kind ? ' ' + kind : '');
    status.textContent = text;
  }
  function clearErrors() {
    form.querySelectorAll('[aria-invalid]').forEach(function (el) {
      el.removeAttribute('aria-invalid');
      el.removeAttribute('aria-describedby');
    });
    form.querySelectorAll('.msg').forEach(function (m) { m.textContent = ''; });
  }
  function showErrors(fields) {
    var first = null;
    Object.keys(fields).forEach(function (k) {
      var el = form.elements[k];
      var msg = document.getElementById('e-' + k);
      if (!el) return;
      el.setAttribute('aria-invalid', 'true');
      if (msg) { msg.textContent = fields[k]; el.setAttribute('aria-describedby', 'e-' + k); }
      first = first || el;
    });
    if (first) first.focus();
  }
  // Mirrors the server's checks in api/contact.js so mistakes show before sending.
  function check(d) {
    var f = {};
    if (!d.name.trim()) f.name = 'Please enter your name.';
    if (!EMAIL_RE.test(d.email.trim())) f.email = 'Please enter a valid email address.';
    if (d.message.trim().length < 5) f.message = 'Please write a message of at least 5 characters.';
    return f;
  }

  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    setStatus('', '');
    clearErrors();
    var data = Object.fromEntries(new FormData(form));
    var local = check(data);
    if (Object.keys(local).length) {
      showErrors(local);
      setStatus('err', 'Please check the highlighted fields.');
      return;
    }
    btn.disabled = true;
    btn.textContent = 'Sending…';
    try {
      var res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      var json = await res.json().catch(function () { return {}; });
      if (res.ok) {
        setStatus('ok', "Thank you, your message was sent. I'll get back to you soon.");
        form.reset();
      } else if (res.status === 422 && json.fields) {
        showErrors(json.fields);
        setStatus('err', json.error || 'Please check the highlighted fields.');
      } else {
        setStatus('err', json.error || 'Something went wrong. Please try again.');
      }
    } catch (_) {
      setStatus('err', 'Network error. Please check your connection and try again.');
    } finally {
      btn.disabled = false;
      btn.innerHTML = label;
    }
  });
})();
