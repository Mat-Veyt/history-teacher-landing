/* ==========================================================================
   Дмитрий Гусаров — landing interactions
   ========================================================================== */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Header, progress, active nav, mobile CTA ---------- */
  var header = doc.getElementById('header');
  var progress = doc.getElementById('scrollProgress');
  var mobileCta = doc.getElementById('mobileCta');
  var applySection = doc.getElementById('apply');
  var navLinks = Array.prototype.slice.call(doc.querySelectorAll('.nav a[data-section]'));
  var navSections = navLinks.map(function (link) {
    return doc.getElementById(link.getAttribute('data-section'));
  });
  var parallaxLayer = doc.querySelector('[data-parallax]');
  var ticking = false;

  function updateOnScroll() {
    var y = window.pageYOffset || root.scrollTop;

    if (header) header.classList.toggle('is-scrolled', y > 16);

    if (progress) {
      var max = doc.documentElement.scrollHeight - window.innerHeight;
      var pct = max > 0 ? Math.min(100, (y / max) * 100) : 0;
      progress.style.width = pct + '%';
    }

    if (mobileCta) {
      var applyTop = applySection ? applySection.getBoundingClientRect().top : Infinity;
      var show = y > 620 && applyTop > window.innerHeight * 0.72 && !doc.body.classList.contains('menu-open');
      mobileCta.classList.toggle('is-visible', show);
    }

    if (navLinks.length) {
      var marker = window.innerHeight * 0.42;
      var current = null;
      navSections.forEach(function (section) {
        if (!section) return;
        var rect = section.getBoundingClientRect();
        if (rect.top <= marker && rect.bottom > marker) current = section.id;
      });
      navLinks.forEach(function (link) {
        link.classList.toggle('is-active', link.getAttribute('data-section') === current);
      });
    }

    if (parallaxLayer && !reduceMotion && window.innerWidth > 980) {
      var shift = Math.min(y * 0.05, 42);
      parallaxLayer.style.transform = 'translate3d(0, ' + shift.toFixed(2) + 'px, 0)';
    } else if (parallaxLayer) {
      parallaxLayer.style.transform = '';
    }
  }

  function requestScrollUpdate() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () {
      updateOnScroll();
      ticking = false;
    });
  }

  window.addEventListener('scroll', requestScrollUpdate, { passive: true });
  window.addEventListener('resize', function () {
    requestScrollUpdate();
    if (window.innerWidth > 980) closeMenu(false);
  });
  updateOnScroll();

  /* ---------- Mobile menu ---------- */
  var burger = doc.getElementById('burger');
  var mobileMenu = doc.getElementById('mobileMenu');
  var closeButton = mobileMenu ? mobileMenu.querySelector('.menu-close') : null;
  var lastFocused = null;

  function openMenu() {
    if (!mobileMenu) return;
    lastFocused = doc.activeElement;
    doc.body.classList.add('menu-open');
    mobileMenu.setAttribute('aria-hidden', 'false');
    if (burger) burger.setAttribute('aria-expanded', 'true');
    window.setTimeout(function () {
      if (closeButton) closeButton.focus();
    }, 120);
  }

  function closeMenu(restoreFocus) {
    if (!mobileMenu || !doc.body.classList.contains('menu-open')) return;
    doc.body.classList.remove('menu-open');
    mobileMenu.setAttribute('aria-hidden', 'true');
    if (burger) burger.setAttribute('aria-expanded', 'false');
    if (restoreFocus !== false && lastFocused && lastFocused.focus) lastFocused.focus();
  }

  if (burger) {
    burger.addEventListener('click', function () {
      if (doc.body.classList.contains('menu-open')) closeMenu();
      else openMenu();
    });
  }

  if (mobileMenu) {
    mobileMenu.querySelectorAll('[data-menu-close]').forEach(function (el) {
      el.addEventListener('click', function () { closeMenu(); });
    });
    mobileMenu.querySelectorAll('.mobile-nav a, .mobile-menu__foot a').forEach(function (link) {
      link.addEventListener('click', function () { closeMenu(false); });
    });
  }

  doc.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') closeMenu();
  });

  /* ---------- Reveal on scroll ---------- */
  var revealItems = Array.prototype.slice.call(doc.querySelectorAll('[data-reveal]'));

  function showAllReveals() {
    revealItems.forEach(function (item) { item.classList.add('is-visible'); });
  }

  if ('IntersectionObserver' in window && !reduceMotion) {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });

    revealItems.forEach(function (item) { revealObserver.observe(item); });

    /* Safety net: never leave content hidden if something goes wrong. */
    window.setTimeout(function () {
      revealItems.forEach(function (item) {
        if (!item.classList.contains('is-visible')) item.classList.add('is-visible');
      });
    }, 6000);
  } else {
    showAllReveals();
  }

  /* ---------- Counters ---------- */
  var counters = Array.prototype.slice.call(doc.querySelectorAll('[data-count]'));

  function animateCounter(el) {
    var target = parseInt(el.getAttribute('data-count'), 10);
    if (isNaN(target)) return;

    if (reduceMotion) {
      el.textContent = String(target);
      return;
    }

    var duration = 1500;
    var start = null;
    el.textContent = '0';

    function step(timestamp) {
      if (start === null) start = timestamp;
      var progressValue = Math.min((timestamp - start) / duration, 1);
      var eased = 1 - Math.pow(1 - progressValue, 3);
      el.textContent = String(Math.round(target * eased));
      if (progressValue < 1) window.requestAnimationFrame(step);
      else el.textContent = String(target);
    }

    window.requestAnimationFrame(step);
  }

  if ('IntersectionObserver' in window) {
    var counterObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          animateCounter(entry.target);
          counterObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.65 });

    counters.forEach(function (counter) { counterObserver.observe(counter); });
  } else {
    counters.forEach(function (counter) {
      counter.textContent = counter.getAttribute('data-count');
    });
  }

  /* ---------- Subtle card tilt (desktop, fine pointer) ---------- */
  var heroVisual = doc.querySelector('.hero__visual');
  var systemCard = doc.querySelector('.system-card');
  var canTilt = window.matchMedia('(hover: hover) and (pointer: fine)').matches && !reduceMotion;

  if (canTilt && heroVisual && systemCard) {
    heroVisual.addEventListener('pointermove', function (event) {
      if (window.innerWidth <= 1024) return;
      var rect = systemCard.getBoundingClientRect();
      var x = (event.clientX - rect.left) / rect.width - 0.5;
      var y = (event.clientY - rect.top) / rect.height - 0.5;
      systemCard.style.transition = 'transform .18s ease-out';
      systemCard.style.transform = 'rotateX(' + (-y * 3.2).toFixed(2) + 'deg) rotateY(' + (x * 4).toFixed(2) + 'deg)';
    });

    heroVisual.addEventListener('pointerleave', function () {
      systemCard.style.transition = 'transform .6s cubic-bezier(.22,.8,.24,1)';
      systemCard.style.transform = '';
    });
  }

  /* ---------- Toast ---------- */
  var toast = doc.getElementById('toast');
  var toastText = doc.getElementById('toastText');
  var toastTimer = null;

  function showToast(message) {
    if (!toast || !toastText) return;
    toastText.textContent = message;
    toast.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toast.classList.remove('is-visible');
    }, 3800);
  }

  /* ---------- Messengers (placeholder behaviour) ---------- */
  var messengerStatus = doc.getElementById('messengerStatus');

  doc.querySelectorAll('[data-messenger]').forEach(function (button) {
    button.addEventListener('click', function () {
      var name = button.getAttribute('data-messenger');
      var message = 'Отправлено в ' + name;
      showToast(message);

      var group = button.closest('.messengers');
      if (group && messengerStatus) {
        messengerStatus.textContent = message;
        messengerStatus.classList.add('is-visible');
      }

      var label = button.querySelector('.messenger-btn__label');
      if (label) {
        var original = label.textContent;
        label.textContent = 'Отправлено';
        window.setTimeout(function () { label.textContent = original; }, 2600);
      }
    });
  });

  /* ---------- Lead form (placeholder) ---------- */
  var leadForm = doc.getElementById('leadForm');
  var formSuccess = doc.getElementById('formSuccess');
  var resetFormButton = doc.getElementById('resetForm');
  var formCard = leadForm ? leadForm.closest('.form-card') : null;

  if (leadForm) {
    leadForm.addEventListener('submit', function (event) {
      event.preventDefault();
      if (!leadForm.checkValidity()) {
        leadForm.reportValidity();
        return;
      }

      leadForm.hidden = true;
      if (formSuccess) {
        formSuccess.hidden = false;
        var heading = formSuccess.querySelector('h3');
        if (heading) {
          heading.setAttribute('tabindex', '-1');
          heading.focus({ preventScroll: true });
        }
      }
      if (formCard) formCard.classList.add('is-sent');
      showToast('Заявка отправлена — я свяжусь с вами в течение дня');
      leadForm.reset();
    });
  }

  if (resetFormButton) {
    resetFormButton.addEventListener('click', function () {
      if (formSuccess) formSuccess.hidden = true;
      if (leadForm) {
        leadForm.hidden = false;
        if (formCard) formCard.classList.remove('is-sent');
        var firstField = leadForm.querySelector('input');
        if (firstField) firstField.focus({ preventScroll: true });
      }
    });
  }

})();
