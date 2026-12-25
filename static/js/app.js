/* ==========================================================================
   AnimeTweet — Interactive UI Enhancements
   Zero-dependency vanilla JS with progressive enhancement.
   ========================================================================== */

(() => {
  'use strict';

  const STORAGE_SAVED = 'animetweet:saved_ids';
  const STORAGE_VIEW = 'animetweet:feed_view';

  const AVATAR_GRADIENTS = [
    'linear-gradient(135deg, #ff4d5a, #ff823d)',
    'linear-gradient(135deg, #38bdf8, #6366f1)',
    'linear-gradient(135deg, #34d399, #0ea5e9)',
    'linear-gradient(135deg, #f59e0b, #ef4444)',
    'linear-gradient(135deg, #ec4899, #f97316)',
    'linear-gradient(135deg, #14b8a6, #3b82f6)',
    'linear-gradient(135deg, #fb7185, #c084fc)',
    'linear-gradient(135deg, #eab308, #22c55e)',
  ];

  function hashString(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = (hash << 5) - hash + str.charCodeAt(i);
      hash |= 0;
    }
    return Math.abs(hash);
  }

  function applyAvatarGradients() {
    document.querySelectorAll('[data-avatar-seed]').forEach((el) => {
      const seed = (el.getAttribute('data-avatar-seed') || 'anime').toLowerCase();
      el.style.background = AVATAR_GRADIENTS[hashString(seed) % AVATAR_GRADIENTS.length];
    });
  }

  /* ------------------------------------------------------------------------
     Toast Notifications
     ------------------------------------------------------------------------ */
  function getToastStack() {
    let stack = document.querySelector('.toast-stack');
    if (!stack) {
      stack = document.createElement('div');
      stack.className = 'toast-stack';
      stack.setAttribute('aria-live', 'polite');
      document.body.appendChild(stack);
    }
    return stack;
  }

  function showToast(message, variant = 'info') {
    const stack = getToastStack();
    const toast = document.createElement('div');
    toast.className = `toast is-${variant}`;
    const dot = document.createElement('span');
    dot.className = 'toast-dot';
    const text = document.createElement('span');
    text.textContent = message;
    toast.appendChild(dot);
    toast.appendChild(text);
    stack.appendChild(toast);

    setTimeout(() => {
      toast.classList.add('is-leaving');
      setTimeout(() => toast.remove(), 220);
    }, 3200);
  }

  function initServerToasts() {
    document.querySelectorAll('[data-server-toast]').forEach((node) => {
      const text = node.textContent.trim();
      const level = node.getAttribute('data-level') || 'success';
      if (text) {
        showToast(text, level.includes('error') ? 'error' : 'success');
      }
      node.remove();
    });
  }

  /* ------------------------------------------------------------------------
     Mobile Navigation Drawer
     ------------------------------------------------------------------------ */
  function initMobileNav() {
    const toggle = document.querySelector('[data-nav-toggle]');
    const drawer = document.querySelector('[data-mobile-drawer]');
    if (!toggle || !drawer) return;

    const close = () => {
      drawer.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
    };

    toggle.addEventListener('click', () => {
      const open = drawer.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') close();
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 820) close();
    });
  }

  /* ------------------------------------------------------------------------
     Bookmarks (localStorage)
     ------------------------------------------------------------------------ */
  function loadSavedIds() {
    try {
      const raw = localStorage.getItem(STORAGE_SAVED);
      const parsed = raw ? JSON.parse(raw) : [];
      return new Set(Array.isArray(parsed) ? parsed.map(String) : []);
    } catch {
      return new Set();
    }
  }

  function persistSavedIds(set) {
    try {
      localStorage.setItem(STORAGE_SAVED, JSON.stringify([...set]));
    } catch {
      // Ignore storage quota errors
    }
  }

  /* ------------------------------------------------------------------------
     Feed Toolbar: Filter Tabs, Grid/Feed Toggle, Save & Copy Actions
     ------------------------------------------------------------------------ */
  function initFeed() {
    const grid = document.querySelector('[data-tweet-grid]');
    if (!grid) return;

    const cards = Array.from(grid.querySelectorAll('[data-tweet-card]'));
    const savedIds = loadSavedIds();
    const filterButtons = Array.from(document.querySelectorAll('[data-filter]'));
    const viewButtons = Array.from(document.querySelectorAll('[data-view]'));
    const savedCountEl = document.querySelector('[data-saved-count]');
    const dynamicEmpty = document.querySelector('[data-filter-empty]');
    let activeFilter = 'all';

    function updateSavedUI() {
      let validSaved = 0;
      cards.forEach((card) => {
        const id = card.getAttribute('data-tweet-id');
        const isSaved = savedIds.has(id);
        if (isSaved) validSaved++;
        card.setAttribute('data-saved', isSaved ? 'true' : 'false');
        const btn = card.querySelector('[data-save-btn]');
        if (btn) {
          btn.classList.toggle('is-saved', isSaved);
          btn.setAttribute('aria-pressed', isSaved ? 'true' : 'false');
          const label = btn.querySelector('span');
          if (label) label.textContent = isSaved ? 'Saved' : 'Save';
        }
      });
      if (savedCountEl) savedCountEl.textContent = String(validSaved);
    }

    function applyFilter(filter) {
      activeFilter = filter;
      filterButtons.forEach((b) => {
        const match = b.getAttribute('data-filter') === filter;
        b.classList.toggle('is-active', match);
        b.setAttribute('aria-selected', match ? 'true' : 'false');
      });

      let visible = 0;
      cards.forEach((card) => {
        const hasPhoto = card.getAttribute('data-has-photo') === 'true';
        const isSaved = card.getAttribute('data-saved') === 'true';
        let show = true;
        if (filter === 'media') show = hasPhoto;
        else if (filter === 'text') show = !hasPhoto;
        else if (filter === 'saved') show = isSaved;

        card.classList.toggle('is-hidden', !show);
        if (show) visible++;
      });

      if (dynamicEmpty) {
        dynamicEmpty.style.display = cards.length > 0 && visible === 0 ? '' : 'none';
      }
    }

    // View mode (grid / feed)
    function applyView(view) {
      const isFeed = view === 'feed';
      grid.classList.toggle('is-feed', isFeed);
      viewButtons.forEach((b) => {
        const active = b.getAttribute('data-view') === view;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      try {
        localStorage.setItem(STORAGE_VIEW, view);
      } catch {
        // Ignore storage errors
      }
    }

    try {
      const savedView = localStorage.getItem(STORAGE_VIEW);
      if (savedView === 'feed' || savedView === 'grid') {
        applyView(savedView);
      }
    } catch {
      // Ignore
    }

    filterButtons.forEach((btn) => {
      btn.addEventListener('click', () => applyFilter(btn.getAttribute('data-filter')));
    });

    viewButtons.forEach((btn) => {
      btn.addEventListener('click', () => applyView(btn.getAttribute('data-view')));
    });

    // Save/bookmark buttons
    grid.addEventListener('click', (e) => {
      const saveBtn = e.target.closest('[data-save-btn]');
      if (saveBtn) {
        const id = saveBtn.getAttribute('data-save-btn');
        if (savedIds.has(id)) {
          savedIds.delete(id);
          showToast('Removed from saved posts.');
        } else {
          savedIds.add(id);
          showToast('Saved to your bookmarks.', 'success');
        }
        persistSavedIds(savedIds);
        updateSavedUI();
        if (activeFilter === 'saved') applyFilter('saved');
        return;
      }

      const copyBtn = e.target.closest('[data-copy-btn]');
      if (copyBtn) {
        const text = copyBtn.getAttribute('data-copy-text') || '';
        const author = copyBtn.getAttribute('data-copy-author') || '';
        const payload = author ? `@${author}: ${text}` : text;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard
            .writeText(payload)
            .then(() => showToast('Post text copied to clipboard.', 'success'))
            .catch(() => showToast('Could not copy text.', 'error'));
        } else {
          showToast('Clipboard not available here.', 'error');
        }
      }
    });

    // Stagger entrance slightly
    cards.forEach((card, i) => {
      card.style.animationDelay = `${Math.min(i * 45, 360)}ms`;
    });

    updateSavedUI();
    applyFilter('all');
  }

  /* ------------------------------------------------------------------------
     Artwork Lightbox
     ------------------------------------------------------------------------ */
  function initLightbox() {
    const lightbox = document.querySelector('[data-lightbox]');
    if (!lightbox) return;

    const img = lightbox.querySelector('[data-lightbox-img]');
    const author = lightbox.querySelector('[data-lightbox-author]');
    const time = lightbox.querySelector('[data-lightbox-time]');
    const caption = lightbox.querySelector('[data-lightbox-caption]');
    const closeBtn = lightbox.querySelector('[data-lightbox-close]');
    const downloadLink = lightbox.querySelector('[data-lightbox-open]');

    function openFromTrigger(trigger) {
      const src = trigger.getAttribute('data-src');
      if (!src) return;
      img.src = src;
      img.alt = trigger.getAttribute('data-caption') || 'Anime artwork';
      author.textContent = `@${trigger.getAttribute('data-author') || ''}`;
      time.textContent = trigger.getAttribute('data-time') || '';
      caption.textContent = trigger.getAttribute('data-caption') || '';
      if (downloadLink) downloadLink.href = src;
      lightbox.classList.add('is-open');
      document.body.style.overflow = 'hidden';
      closeBtn.focus();
    }

    function close() {
      lightbox.classList.remove('is-open');
      document.body.style.overflow = '';
    }

    document.addEventListener('click', (e) => {
      const trigger = e.target.closest('[data-lightbox-trigger]');
      if (trigger) {
        e.preventDefault();
        openFromTrigger(trigger);
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && lightbox.classList.contains('is-open')) {
        close();
      }
      if (
        (e.key === 'Enter' || e.key === ' ') &&
        document.activeElement &&
        document.activeElement.matches('[data-lightbox-trigger]')
      ) {
        e.preventDefault();
        openFromTrigger(document.activeElement);
      }
    });

    closeBtn.addEventListener('click', close);
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) close();
    });
  }

  /* ------------------------------------------------------------------------
     Composer: Character Ring, Dropzone Preview & Live Card Preview
     ------------------------------------------------------------------------ */
  function initComposer() {
    const form = document.querySelector('[data-composer-form]');
    if (!form) return;

    const textarea = form.querySelector('textarea');
    const fileInput = form.querySelector('input[type="file"]');
    const clearCheckbox = form.querySelector('input[name$="-clear"]');
    const counter = document.querySelector('[data-char-counter]');
    const countText = document.querySelector('[data-char-count]');
    const ringFg = document.querySelector('[data-char-ring-fg]');
    const dropzone = document.querySelector('[data-dropzone]');
    const previewBox = document.querySelector('[data-upload-preview]');
    const previewImg = document.querySelector('[data-upload-preview-img]');
    const fileNameEl = document.querySelector('[data-upload-filename]');

    // Live Card Preview elements
    const cardText = document.querySelector('[data-live-text]');
    const cardMediaWrap = document.querySelector('[data-live-media-wrap]');
    const cardMediaImg = document.querySelector('[data-live-media-img]');
    const cardQuoteBanner = document.querySelector('[data-live-quote-banner]');
    const cardRoot = document.querySelector('[data-live-card]');

    const existingUrl = form.getAttribute('data-existing-photo') || '';
    const MAX = 240;
    const CIRCUMFERENCE = 2 * Math.PI * 8.5;

    if (ringFg) {
      ringFg.style.strokeDasharray = `${CIRCUMFERENCE}`;
    }

    function updateCounter() {
      if (!textarea) return;
      const len = textarea.value.length;
      if (countText) countText.textContent = `${len} / ${MAX}`;
      if (ringFg) {
        const pct = Math.min(len / MAX, 1);
        ringFg.style.strokeDashoffset = `${CIRCUMFERENCE * (1 - pct)}`;
      }
      if (counter) {
        counter.classList.toggle('is-warn', len >= MAX - 40 && len < MAX);
        counter.classList.toggle('is-limit', len >= MAX);
      }
      if (cardText) {
        const trimmed = textarea.value.trim();
        if (trimmed) {
          cardText.textContent = textarea.value;
          cardText.classList.remove('preview-placeholder-text');
        } else {
          cardText.textContent = 'Your anime take or scene caption will appear right here...';
          cardText.classList.add('preview-placeholder-text');
        }
      }
    }

    function setPreviewImage(src, label) {
      const has = Boolean(src);
      if (previewBox && previewImg) {
        previewBox.classList.toggle('has-image', has);
        if (has) previewImg.src = src;
        else previewImg.removeAttribute('src');
      }
      if (fileNameEl) {
        fileNameEl.textContent = label || '';
      }
      if (cardMediaWrap && cardMediaImg) {
        cardMediaWrap.style.display = has ? '' : 'none';
        if (has) cardMediaImg.src = src;
        else cardMediaImg.removeAttribute('src');
      }
      if (cardQuoteBanner) {
        cardQuoteBanner.style.display = has ? 'none' : '';
      }
      if (cardRoot) {
        cardRoot.classList.toggle('is-text-only', !has);
      }
    }

    if (textarea) {
      textarea.addEventListener('input', updateCounter);
      updateCounter();
    }

    if (existingUrl) {
      setPreviewImage(existingUrl, 'Current attached image');
    } else {
      setPreviewImage('', '');
    }

    if (fileInput) {
      fileInput.addEventListener('change', () => {
        const file = fileInput.files && fileInput.files[0];
        if (file) {
          if (clearCheckbox) clearCheckbox.checked = false;
          const reader = new FileReader();
          reader.onload = (ev) => {
            setPreviewImage(ev.target.result, file.name);
          };
          reader.readAsDataURL(file);
        } else if (existingUrl && (!clearCheckbox || !clearCheckbox.checked)) {
          setPreviewImage(existingUrl, 'Current attached image');
        } else {
          setPreviewImage('', '');
        }
      });
    }

    if (clearCheckbox) {
      clearCheckbox.addEventListener('change', () => {
        if (clearCheckbox.checked) {
          if (fileInput) fileInput.value = '';
          setPreviewImage('', 'Image will be removed when you save');
        } else {
          setPreviewImage(existingUrl, existingUrl ? 'Current attached image' : '');
        }
      });
    }

    if (dropzone) {
      ['dragenter', 'dragover'].forEach((evt) => {
        dropzone.addEventListener(evt, () => dropzone.classList.add('is-dragover'));
      });
      ['dragleave', 'drop'].forEach((evt) => {
        dropzone.addEventListener(evt, () => dropzone.classList.remove('is-dragover'));
      });
    }

    form.addEventListener('submit', () => {
      const submitBtn = form.querySelector('button[type="submit"]');
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Publishing...';
      }
    });
  }

  /* ------------------------------------------------------------------------
     Password Visibility Toggles (Auth pages)
     ------------------------------------------------------------------------ */
  function initPasswordToggles() {
    document.querySelectorAll('.auth-form input[type="password"]').forEach((input) => {
      if (input.parentElement.classList.contains('password-wrap')) return;
      const wrap = document.createElement('div');
      wrap.className = 'password-wrap';
      input.parentNode.insertBefore(wrap, input);
      wrap.appendChild(input);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pw-toggle';
      btn.setAttribute('aria-label', 'Show password');
      btn.innerHTML =
        '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/></svg>';

      btn.addEventListener('click', () => {
        const showing = input.type === 'text';
        input.type = showing ? 'password' : 'text';
        btn.setAttribute('aria-label', showing ? 'Show password' : 'Hide password');
        btn.innerHTML = showing
          ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/></svg>'
          : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49"/><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242"/><path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143"/><path d="m2 2 20 20"/></svg>';
      });

      wrap.appendChild(btn);
    });
  }

  /* ------------------------------------------------------------------------
     Boot
     ------------------------------------------------------------------------ */
  document.addEventListener('DOMContentLoaded', () => {
    applyAvatarGradients();
    initMobileNav();
    initFeed();
    initLightbox();
    initComposer();
    initPasswordToggles();
    initServerToasts();
  });
})();
