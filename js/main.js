/* =========================================================
   Writing Portfolio — interactivity
   1. Active section highlighting in the nav
   2. Gallery lightbox (prev/next, keyboard, close)
   ========================================================= */

(function () {
  'use strict';

  /* ---------- 1. Active nav section highlighting ---------- */
  var sections = document.querySelectorAll('section[id]');
  var navLinks = document.querySelectorAll('.nav__links a');

  function setActive(id) {
    navLinks.forEach(function (link) {
      if (link.getAttribute('href') === '#' + id) {
        link.setAttribute('aria-current', 'true');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }

  if ('IntersectionObserver' in window && sections.length) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          setActive(entry.target.id);
        }
      });
    }, { rootMargin: '-40% 0px -55% 0px' });

    sections.forEach(function (section) {
      observer.observe(section);
    });
  } else {
    // Fallback: simple scroll handler
    window.addEventListener('scroll', function () {
      var current = 'top';
      sections.forEach(function (section) {
        if (window.scrollY >= section.offsetTop - 120) {
          current = section.id;
        }
      });
      setActive(current);
    }, { passive: true });
  }

  /* ---------- 2. See more / Hide toggles ---------- */
  document.querySelectorAll('.piece__toggle').forEach(function (button) {
    button.addEventListener('click', function () {
      var details = document.getElementById(button.getAttribute('aria-controls'));
      var isHidden = details.hasAttribute('hidden');
      if (isHidden) {
        details.removeAttribute('hidden');
        button.setAttribute('aria-expanded', 'true');
        button.textContent = '收起 ↑';
      } else {
        details.setAttribute('hidden', '');
        button.setAttribute('aria-expanded', 'false');
        button.textContent = '展开更多 ↓';
      }
    });
  });

  /* ---------- 3. Lightbox ---------- */
  var lightbox = document.getElementById('lightbox');
  var imageEl = lightbox.querySelector('.lightbox__image');
  var captionEl = lightbox.querySelector('.lightbox__caption');
  var prevBtn = lightbox.querySelector('.lightbox__prev');
  var nextBtn = lightbox.querySelector('.lightbox__next');
  var closeBtn = lightbox.querySelector('.lightbox__close');

  var items = [];      // currently-open gallery's items
  var currentIndex = 0;
  var lastFocused = null; // remember focus so we can restore it on close

  function openGallery(anchor) {
    // Gather sibling items within the same .gallery container
    var gallery = anchor.closest('.gallery');
    items = Array.prototype.slice.call(gallery.querySelectorAll('.gallery__item'));
    currentIndex = items.indexOf(anchor);

    lastFocused = document.activeElement;
    show(currentIndex);
    lightbox.classList.add('is-open');
    lightbox.setAttribute('aria-hidden', 'false');
    closeBtn.focus();
    document.body.style.overflow = 'hidden';
  }

  function show(index) {
    currentIndex = (index + items.length) % items.length; // wrap around
    var anchor = items[currentIndex];
    imageEl.src = anchor.getAttribute('href');
    imageEl.alt = anchor.querySelector('img').getAttribute('alt') || '';
    captionEl.textContent = anchor.getAttribute('data-caption') || '';
  }

  function close() {
    lightbox.classList.remove('is-open');
    lightbox.setAttribute('aria-hidden', 'true');
    imageEl.removeAttribute('src');
    document.body.style.overflow = '';
    if (lastFocused) lastFocused.focus();
  }

  document.addEventListener('click', function (event) {
    var anchor = event.target.closest('.gallery__item');
    if (anchor) {
      event.preventDefault();
      openGallery(anchor);
    }
  });

  prevBtn.addEventListener('click', function () { show(currentIndex - 1); });
  nextBtn.addEventListener('click', function () { show(currentIndex + 1); });
  closeBtn.addEventListener('click', close);

  // Click the backdrop (but not the image/controls) to close
  lightbox.addEventListener('click', function (event) {
    if (event.target === lightbox) close();
  });

  // Keyboard support
  document.addEventListener('keydown', function (event) {
    if (!lightbox.classList.contains('is-open')) return;
    if (event.key === 'Escape') {
      close();
    } else if (event.key === 'ArrowLeft') {
      show(currentIndex - 1);
    } else if (event.key === 'ArrowRight') {
      show(currentIndex + 1);
    }
  });

  /* ---------- 4. Comic reader (prev / next flip + zoom) ---------- */
  document.querySelectorAll('.piece__comic').forEach(function (comic) {
    var wrap = comic.parentElement;
    var piece = comic.closest('.piece');
    var label = piece.querySelector('.piece__comic-zoom-label');
    var prevBtn = wrap.querySelector('.piece__comic-flip--prev');
    var nextBtn = wrap.querySelector('.piece__comic-flip--next');
    var levels = [1, 1.5, 2, 3];
    var idx = 0;
    var step = function () { return comic.clientWidth; };

    function apply() {
      comic.style.setProperty('--zoom', levels[idx]);
      if (label) label.textContent = Math.round(levels[idx] * 100) + '%';
    }

    if (prevBtn) {
      prevBtn.addEventListener('click', function () {
        comic.scrollBy({ left: -step(), behavior: 'smooth' });
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener('click', function () {
        comic.scrollBy({ left: step(), behavior: 'smooth' });
      });
    }

    piece.querySelectorAll('.piece__comic-zoom').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var action = btn.getAttribute('data-zoom');
        if (action === 'in') {
          idx = Math.min(idx + 1, levels.length - 1);
        } else if (action === 'out') {
          idx = Math.max(idx - 1, 0);
        } else {
          idx = 0; // reset / fit
        }
        apply();
      });
    });
  });

  /* ---------- 5. Custom short scrollbar (draggable) for the full-script area ---------- */
  document.querySelectorAll('.piece__script-wrap').forEach(function (wrap) {
    var scroll = wrap.querySelector('.piece__script-scroll');
    var bar = wrap.querySelector('.piece__script-scrollbar');
    var thumb = wrap.querySelector('.piece__script-scrollbar-thumb');
    if (!scroll || !bar || !thumb) return;

    var dragging = false;
    var startY = 0;
    var startTop = 0;

    function thumbMaxTop() {
      var track = bar.clientHeight;
      var thumbH = parseFloat(thumb.style.height) || track;
      return track - thumbH;
    }

    function update() {
      var client = scroll.clientHeight;
      var total = scroll.scrollHeight;
      if (total <= client) {
        bar.classList.remove('is-visible');
        thumb.removeAttribute('style');
        return;
      }
      bar.classList.add('is-visible');
      var track = bar.clientHeight;
      var thumbH = Math.max(28, track * (client / total));
      var maxTop = track - thumbH;
      var ratio = scroll.scrollTop / (total - client);
      thumb.style.height = thumbH + 'px';
      thumb.style.top = (ratio * maxTop) + 'px';
    }

    function scrollToThumb(top) {
      var maxTop = thumbMaxTop();
      var client = scroll.clientHeight;
      var total = scroll.scrollHeight;
      var ratio = maxTop > 0 ? top / maxTop : 0;
      scroll.scrollTop = ratio * (total - client);
    }

    thumb.addEventListener('pointerdown', function (event) {
      if (event.button === 2) return; // ignore right click
      event.preventDefault();
      dragging = true;
      startY = event.clientY;
      startTop = parseFloat(thumb.style.top) || 0;
      thumb.setPointerCapture(event.pointerId);
      thumb.classList.add('is-dragging');
    });

    thumb.addEventListener('pointermove', function (event) {
      if (!dragging) return;
      var maxTop = thumbMaxTop();
      var top = startTop + (event.clientY - startY);
      if (top < 0) top = 0;
      if (top > maxTop) top = maxTop;
      scrollToThumb(top);
    });

    function endDrag() {
      if (!dragging) return;
      dragging = false;
      thumb.classList.remove('is-dragging');
    }

    thumb.addEventListener('pointerup', endDrag);
    thumb.addEventListener('pointercancel', endDrag);

    scroll.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  });
})();
