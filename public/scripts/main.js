/* HIGH PRES & MACH — main site scripts: mobile nav, galleries, lightbox, contact form */
(function () {
  'use strict';

  // Mobile menu toggle
  var toggle = document.querySelector('.menu-toggle');
  var navLinks = document.querySelector('.nav-links');
  if (toggle && navLinks) {
    toggle.addEventListener('click', function () {
      var open = navLinks.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Zamknij menu' : 'Otwórz menu');
    });
    navLinks.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') {
        navLinks.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.setAttribute('aria-label', 'Otwórz menu');
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && navLinks.classList.contains('open')) {
        navLinks.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.setAttribute('aria-label', 'Otwórz menu');
        toggle.focus();
      }
    });
  }

  // Highlight active nav link
  var path = location.pathname.replace(/\/$/, '');
  document.querySelectorAll('.nav-links a').forEach(function (a) {
    var href = a.getAttribute('href').replace(/\/$/, '');
    if (href === path || (path !== '' && href !== '' && path.indexOf(href) === 0)) {
      a.classList.add('active');
    }
  });

  // Gallery Lightbox — works with multiple gallery groups
  function initGalleries() {
    var galleries = document.querySelectorAll('[data-gallery]');
    if (!galleries.length) return;

    // Create shared lightbox once
    var lb = document.getElementById('lightbox');
    var lbImg = document.getElementById('lb-img');
    if (!lb || !lbImg) return;

    // Collect all images across all galleries
    var allLinks = [];
    galleries.forEach(function (g) {
      var links = g.querySelectorAll('a');
      links.forEach(function (a) {
        allLinks.push({
          el: a,
          href: a.getAttribute('href')
        });
      });
    });

    if (!allLinks.length) return;

    var current = 0;
    var lastTrigger = null;

    function show(i) {
      current = (i + allLinks.length) % allLinks.length;
      lbImg.src = allLinks[current].href;
      lbImg.alt = allLinks[current].el.querySelector('img')?.getAttribute('alt') || 'Podgląd realizacji';
    }

    allLinks.forEach(function (item, i) {
      item.el.addEventListener('click', function (e) {
        e.preventDefault();
        current = i;
        lastTrigger = item.el;
        show(current);
        lb.classList.add('open');
        lb.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
        document.getElementById('lb-close')?.focus();
      });
    });

    const closeLightbox = function () {
          lb.classList.remove('open');
          lb.setAttribute('aria-hidden', 'true');
          document.body.style.overflow = '';
          lastTrigger?.focus();
    };
    lb.addEventListener('click', function (e) {
      if (e.target === lb || e.target.classList.contains('lb-close')) closeLightbox();
    });

    var prev = document.getElementById('lb-prev');
    var next = document.getElementById('lb-next');
    if (prev) prev.addEventListener('click', function (e) { e.stopPropagation(); show(current - 1); });
    if (next) next.addEventListener('click', function (e) { e.stopPropagation(); show(current + 1); });

    document.addEventListener('keydown', function (e) {
      if (!lb.classList.contains('open')) return;
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowLeft') show(current - 1);
      if (e.key === 'ArrowRight') show(current + 1);
    });
  }

  initGalleries();

  // Contact form — Web3Forms (+hCaptcha). Gdy brak klucza: fallback na klienta poczty.
  var form = document.getElementById('contact-form');
  if (form) {
    var captchaOn = form.getAttribute('data-captcha') === 'on';
    var hasKey = form.getAttribute('data-has-key') === 'yes';
    var recipient = form.getAttribute('data-recipient') || 'biuro@high-pres.pl';

    var setStatus = function (el, text, cls) {
      el.textContent = text;
      el.className = 'form-status' + (cls ? ' ' + cls : '');
    };

    // hCaptcha: token jest jednorazowy i wygasa (~2 min). Po błędzie trzeba wyczyścić pole
    // i zresetować widget, inaczej kolejna wysyłka leci z tym samym, odrzuconym tokenem.
    var clearCaptcha = function () {
      var fields = form.querySelectorAll('textarea[name="h-captcha-response"], textarea[name="g-recaptcha-response"]');
      for (var i = 0; i < fields.length; i++) fields[i].value = '';
      if (window.hcaptcha && typeof window.hcaptcha.reset === 'function') {
        try { window.hcaptcha.reset(); } catch (err) {}
      }
    };

    var mailtoFallback = function (data, status) {
      var lines = [
        'Imie: ' + (data.get('Imie') || ''),
        'Nazwisko: ' + (data.get('Nazwisko') || ''),
        'E-mail: ' + (data.get('E-mail') || ''),
        '',
        String(data.get('Wiadomosc') || '')
      ];
      window.location.href = 'mailto:' + recipient +
        '?subject=' + encodeURIComponent('Zapytanie ze strony high-pres.pl') +
        '&body=' + encodeURIComponent(lines.join('\n'));
      setStatus(status, 'Otwieram Twój program pocztowy — wystarczy kliknąć „Wyślij”. Możesz też napisać bezpośrednio na ' + recipient + '.', 'is-success');
    };

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var status = form.querySelector('.form-status');
      var btn = form.querySelector('[type="submit"]');
      var original = btn.textContent;

      var honeypot = form.querySelector('input[name="botcheck"]');
      if (honeypot && honeypot.checked) return;

      var data = new FormData(form);

      if (!hasKey) {
        mailtoFallback(data, status);
        return;
      }

      if (captchaOn) {
        var token = form.querySelector('textarea[name="h-captcha-response"]');
        if (!token || !token.value) {
          setStatus(status, 'Najpierw potwierdź, że nie jesteś robotem (checkbox powyżej).', 'is-error');
          return;
        }
      }

      setStatus(status, '', '');
      btn.disabled = true;
      btn.textContent = 'Wysyłanie…';

      fetch(form.action, { method: 'POST', body: data, headers: { Accept: 'application/json' } })
        .then(function (r) { return r.text(); })
        .then(function (text) {
          var res;
          try { res = JSON.parse(text); } catch (err) { res = { success: false, message: text }; }
          if (res.success) {
            setStatus(status, 'Dziękujemy! Zapytanie zostało wysłane — odpowiemy w ciągu 48 godzin.', 'is-success');
            form.reset();
            clearCaptcha();
          } else {
            var msg = String(res.message || 'nieznany błąd');
            clearCaptcha();
            if (/hcaptcha/i.test(msg)) {
              setStatus(status, 'Captcha wygasła lub została już użyta — zaznacz ponownie „Nie jestem robotem” i wyślij jeszcze raz.', 'is-error');
            } else {
              setStatus(status, 'Nie udało się wysłać: ' + msg + '. Spróbuj ponownie lub napisz na ' + recipient + '.', 'is-error');
            }
          }
          btn.disabled = false;
          btn.textContent = original;
        })
        .catch(function () {
          setStatus(status, 'Błąd połączenia. Napisz proszę bezpośrednio na ' + recipient + '.', 'is-error');
          clearCaptcha();
          btn.disabled = false;
          btn.textContent = original;
        });
    });
  }
})();
