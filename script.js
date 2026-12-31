(() => {
  'use strict';

  const CONFIG = Object.assign(
    { email: '', phone: '', instagram: '', location: '', bookingUrl: '' },
    window.NERISSA_SITE || {}
  );
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Footer year ---------- */
  const yearEl = $('#year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ---------- Header state + scroll progress ---------- */
  const header = $('#siteHeader');
  const progressBar = $('#pageProgress');
  let scrollTicking = false;

  function updateScrollUI() {
    const y = window.scrollY || document.documentElement.scrollTop || 0;
    if (header) header.classList.toggle('is-scrolled', y > 12);
    if (progressBar) {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const value = max > 0 ? Math.min(Math.max(y / max, 0), 1) : 0;
      progressBar.style.transform = `scaleX(${value})`;
    }
    const trayEl = document.getElementById('visitTray');
    const bookingSection = document.getElementById('booking');
    if (trayEl && bookingSection) {
      const rect = bookingSection.getBoundingClientRect();
      const inBooking = rect.top < window.innerHeight * 0.7 && rect.bottom > window.innerHeight * 0.3;
      trayEl.classList.toggle('is-tucked', inBooking);
    }
    scrollTicking = false;
  }

  window.addEventListener('scroll', () => {
    if (!scrollTicking) {
      scrollTicking = true;
      window.requestAnimationFrame(updateScrollUI);
    }
  }, { passive: true });
  window.addEventListener('resize', updateScrollUI, { passive: true });
  updateScrollUI();

  /* ---------- Reveal on scroll ---------- */
  const revealEls = $$('[data-reveal]');
  if ('IntersectionObserver' in window && !reduceMotion) {
    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach((el) => revealObserver.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }

  /* ---------- Mobile menu ---------- */
  const mobileMenu = $('#mobileMenu');
  const menuToggle = $('#menuToggle');
  const menuClose = $('#menuClose');
  let menuClosingByLink = false;

  function openMenu() {
    if (!mobileMenu || mobileMenu.open) return;
    if (typeof mobileMenu.showModal === 'function') mobileMenu.showModal();
    else mobileMenu.setAttribute('open', '');
    document.documentElement.classList.add('menu-open');
    menuToggle?.setAttribute('aria-expanded', 'true');
  }

  function closeMenu(restoreFocus = true) {
    if (!mobileMenu || !mobileMenu.open) return;
    if (!restoreFocus) menuClosingByLink = true;
    if (typeof mobileMenu.close === 'function') mobileMenu.close();
    else {
      mobileMenu.removeAttribute('open');
      mobileMenu.dispatchEvent(new Event('close'));
    }
  }

  menuToggle?.addEventListener('click', openMenu);
  menuClose?.addEventListener('click', () => closeMenu(true));
  mobileMenu?.addEventListener('click', (event) => {
    if (event.target === mobileMenu) closeMenu(true);
  });
  mobileMenu?.addEventListener('close', () => {
    document.documentElement.classList.remove('menu-open');
    menuToggle?.setAttribute('aria-expanded', 'false');
    if (!menuClosingByLink) menuToggle?.focus();
    menuClosingByLink = false;
  });
  $$('[data-menu-link]').forEach((link) => {
    link.addEventListener('click', () => {
      if (mobileMenu?.open) closeMenu(false);
    });
  });

  /* ---------- Toast ---------- */
  const toast = $('#toast');
  let toastTimer = 0;
  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), 2800);
  }

  /* ---------- Service filters ---------- */
  const serviceCards = $$('.service-card');
  const filterButtons = $$('.filter');
  filterButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const filter = button.dataset.filter;
      filterButtons.forEach((other) => {
        const active = other === button;
        other.classList.toggle('is-active', active);
        other.setAttribute('aria-pressed', String(active));
      });
      serviceCards.forEach((card) => {
        const matches = filter === 'all' || card.dataset.category === filter;
        card.classList.toggle('is-hidden', !matches);
      });
    });
  });

  /* ---------- Visit selections (wishlist) ---------- */
  const SERVICE_NAMES = serviceCards.map((card) => card.dataset.service).filter(Boolean);
  const STORAGE_KEY = 'nerissa-visit-v1';
  let selected = [];
  try {
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '[]');
    if (Array.isArray(saved)) selected = saved.filter((name) => SERVICE_NAMES.includes(name));
  } catch (error) {
    selected = [];
  }

  function saveSelection() {
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(selected)); } catch (error) { /* storage can be blocked */ }
  }
  const isSelected = (name) => selected.includes(name);

  function addService(name) {
    if (!SERVICE_NAMES.includes(name) || selected.includes(name)) return false;
    selected.push(name);
    saveSelection();
    syncAll();
    return true;
  }

  function removeService(name) {
    if (!selected.includes(name)) return false;
    selected = selected.filter((item) => item !== name);
    saveSelection();
    syncAll();
    return true;
  }

  function toggleService(name) {
    if (isSelected(name)) {
      removeService(name);
      showToast(`${name} removed from your visit.`);
    } else if (addService(name)) {
      showToast(`${name} added to your visit.`);
    }
  }

  function initAddButtons() {
    $$('[data-add]').forEach((button) => {
      const label = $('.add-btn__label', button);
      button.dataset.label = (label ? label.textContent : button.textContent).replace(/\s+/g, ' ').trim();
      button.setAttribute('aria-pressed', 'false');
      button.addEventListener('click', () => toggleService(button.dataset.add));
    });
  }

  function syncAddButtons() {
    $$('[data-add]').forEach((button) => {
      const active = isSelected(button.dataset.add);
      button.classList.toggle('is-added', active);
      button.setAttribute('aria-pressed', String(active));
      const label = $('.add-btn__label', button);
      if (label) {
        label.textContent = active ? 'In my visit' : button.dataset.label;
        const icon = $('.add-btn__icon', button);
        if (icon) icon.textContent = active ? '✓' : '+';
      } else {
        button.textContent = active ? 'In my visit ✓' : button.dataset.label;
      }
    });
  }

  const selectedBox = $('#selectedServices');
  function renderSelectedServices() {
    if (!selectedBox) return;
    selectedBox.innerHTML = '';
    if (!selected.length) {
      const empty = document.createElement('p');
      empty.className = 'empty';
      empty.textContent = "Nothing selected yet — that's okay. We'll find the right fit together.";
      selectedBox.appendChild(empty);
      return;
    }
    selected.forEach((name) => {
      const chip = document.createElement('span');
      chip.className = 'visit-chip';
      chip.appendChild(document.createTextNode(name));
      const removeButton = document.createElement('button');
      removeButton.type = 'button';
      removeButton.dataset.remove = name;
      removeButton.setAttribute('aria-label', `Remove ${name}`);
      removeButton.innerHTML = '&times;';
      chip.appendChild(removeButton);
      selectedBox.appendChild(chip);
    });
  }

  selectedBox?.addEventListener('click', (event) => {
    const button = event.target.closest('[data-remove]');
    if (!button) return;
    const name = button.dataset.remove;
    if (removeService(name)) showToast(`${name} removed from your visit.`);
  });

  const tray = $('#visitTray');
  const trayCount = $('#visitCount');
  const traySummary = $('#visitSummary');
  const trayClear = $('#visitClear');

  function renderVisitTray() {
    if (!tray) return;
    const count = selected.length;
    tray.hidden = count === 0;
    if (trayCount) trayCount.textContent = String(count);
    if (!traySummary) return;
    if (count === 1) traySummary.textContent = selected[0];
    else if (count === 2) traySummary.textContent = selected.join(' + ');
    else if (count > 2) traySummary.textContent = `${selected[0]} + ${selected[1]} + ${count - 2} more`;
    else traySummary.textContent = '';
  }

  trayClear?.addEventListener('click', () => {
    if (!selected.length) return;
    selected = [];
    saveSelection();
    syncAll();
    showToast('Your visit has been cleared.');
  });

  function syncAll() {
    syncAddButtons();
    renderSelectedServices();
    renderVisitTray();
    syncGuideAddButton();
  }

  /* ---------- Permanent makeup tabs ---------- */
  const pmuTabs = $$('.pmu-tab');
  const pmuPanels = $$('.pmu-panel');

  function activatePmuTab(tab, setFocus = false) {
    const finish = tab.dataset.finish;
    pmuTabs.forEach((item) => {
      const active = item === tab;
      item.setAttribute('aria-selected', String(active));
      item.tabIndex = active ? 0 : -1;
    });
    pmuPanels.forEach((panel) => {
      panel.hidden = panel.dataset.panel !== finish;
    });
    if (setFocus) tab.focus();
  }

  pmuTabs.forEach((tab) => {
    tab.addEventListener('click', () => activatePmuTab(tab));
    tab.addEventListener('keydown', (event) => {
      const keys = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Home', 'End'];
      if (!keys.includes(event.key)) return;
      event.preventDefault();
      let index = pmuTabs.indexOf(tab);
      if (event.key === 'Home') index = 0;
      else if (event.key === 'End') index = pmuTabs.length - 1;
      else if (event.key === 'ArrowRight' || event.key === 'ArrowDown') index = (index + 1) % pmuTabs.length;
      else index = (index - 1 + pmuTabs.length) % pmuTabs.length;
      activatePmuTab(pmuTabs[index], true);
    });
  });

  if (pmuTabs.length) {
    activatePmuTab(pmuTabs.find((tab) => tab.getAttribute('aria-selected') === 'true') || pmuTabs[0]);
  }

  /* ---------- Glow guide ---------- */
  const GUIDE_QUESTIONS = [
    {
      key: 'focus',
      prompt: 'What would you love to change?',
      hint: 'Pick the one that feels most like you today.',
      options: [
        { value: 'skin', label: 'My skin texture or glow', desc: 'Dullness, dryness, congestion or a tired complexion.' },
        { value: 'brows', label: 'My brows or lashes', desc: 'Shape, fullness or a look that lasts through spin class.' },
        { value: 'pmu', label: 'My everyday makeup routine', desc: 'Less time in the mirror, more waking up ready.' },
        { value: 'unsure', label: "I'm not sure yet", desc: 'That is completely okay. We will find a gentle starting point.' }
      ]
    },
    {
      key: 'mood',
      prompt: 'Pick your beauty mood.',
      hint: 'There is no wrong answer — only your answer.',
      options: [
        { value: 'bare', label: 'Barely there', desc: 'Skin that looks like skin. Brows that look born that way.' },
        { value: 'soft', label: 'Soft & polished', desc: 'A little glow, a little lift, nothing overdone.' },
        { value: 'glam', label: 'Full glam, always', desc: 'Defined, dressed up and ready for the front row.' }
      ]
    },
    {
      key: 'upkeep',
      prompt: 'How do you feel about upkeep?',
      hint: 'This helps us match the pace of your routine.',
      options: [
        { value: 'low', label: 'Keep it simple', desc: 'I want the lowest-maintenance option that still works.' },
        { value: 'medium', label: 'A little upkeep is fine', desc: 'I can keep up with a simple routine and touch-ups.' },
        { value: 'high', label: 'I love a routine', desc: 'I am happy to invest time in looking after my results.' }
      ]
    }
  ];

  function getGuideResult(answers) {
    const focus = answers.focus || 'unsure';
    const mood = answers.mood || 'soft';
    const upkeep = answers.upkeep || 'medium';

    if (focus === 'skin') {
      if (mood === 'glam' && upkeep === 'high') {
        return {
          title: 'A two-step glow plan.',
          why: "You want maximum glow and you're happy to keep a routine. Start with a Signature Glow Facial to reset your skin, then talk with Nerissa about a Custom Chemical Peel as your next step. We'll space them out and build from there.",
          services: ['Signature Glow Facial', 'Custom Chemical Peel']
        };
      }
      if (mood === 'bare' || upkeep === 'low') {
        return {
          title: 'A smooth, bare-skin glow.',
          why: "You like skin that looks like skin — just brighter. Dermaplaning gently lifts peach fuzz and dead skin so light bounces better and makeup sits smoothly. It's a simple, satisfying reset with no complicated routine.",
          services: ['Dermaplaning + Radiance']
        };
      }
      return {
        title: 'The everything-and-then-some facial.',
        why: "You want a polished finish and a little pampering. A Signature Glow Facial is built around your skin on the day — cleansing, gentle exfoliation, massage, a custom mask and a glow-ready finish. It's the perfect place to begin.",
        services: ['Signature Glow Facial']
      };
    }

    if (focus === 'brows') {
      if (mood === 'glam' && upkeep === 'high') {
        return {
          title: 'Wake-up-ready brows and lashes.',
          why: "You are ready for the full soft-glam upgrade. Ombré Powder Brows give you a softly filled-in brow that wakes up with you, and a Lash Lift & Tint opens the eyes without extensions. Together they turn a long mirror session into a few minutes.",
          services: ['Ombré Powder Brows', 'Lash Lift & Tint']
        };
      }
      if (mood === 'glam') {
        return {
          title: 'The brushed-up, wide-awake look.',
          why: "You love a polished finish but want to keep upkeep simple. Brow Lamination sets your natural hairs in a soft, fluffy direction, and a Lash Lift & Tint opens the eyes without extensions. Big impact, easy routine.",
          services: ['Brow Lamination', 'Lash Lift & Tint']
        };
      }
      if (mood === 'bare') {
        return {
          title: 'Your shape, only neater.',
          why: "You want to look like you, just a little more polished. Brow Design & Tint maps your natural shape, tidies the edges and adds a soft tint for fullness without any daily effort.",
          services: ['Brow Design & Tint']
        };
      }
      if (upkeep === 'high') {
        return {
          title: 'The brushed-up, wide-awake look.',
          why: "A brow lamination sets your natural hairs in a soft, fluffy direction, and a lash lift and tint opens the eyes without extensions. Together they are the ultimate low-effort polish — and easy to keep up with if you love a routine.",
          services: ['Brow Lamination', 'Lash Lift & Tint']
        };
      }
      return {
        title: 'The brushed-up brow.',
        why: "A brow lamination gives you fuller, fluffier brows that stay put — no gel, no daily styling. A custom tint adds depth, and you can always add a lash lift later if you catch the bug.",
        services: ['Brow Lamination']
      };
    }

    if (focus === 'pmu') {
      if (mood === 'bare') {
        return {
          title: 'Feathery, effortless brows.',
          why: "You want a natural finish with zero daily effort. Nano brows use fine, machine-created strokes that mimic real brow hair — soft, defined and tailored to your bone structure.",
          services: ['Nano Brows']
        };
      }
      if (mood === 'soft') {
        return {
          title: 'Soft-glam, on autopilot.',
          why: "Ombré Powder Brows give you a softly shaded, filled-in look that wakes up with you. It's polished without looking drawn on, and especially lovely if you like a soft, blended brow.",
          services: ['Ombré Powder Brows']
        };
      }
      return {
        title: 'The five-minute face.',
        why: "Lip blush adds a sheer, lasting flush of custom color, while a fine lash-line enhancement makes your eyes look brighter and lashes fuller. Together they turn a full makeup routine into a five-minute one.",
        services: ['Lip Blush', 'Permanent Eyeliner']
      };
    }

    // "I'm not sure yet"
    if (mood === 'glam') {
      if (upkeep === 'high') {
        return {
          title: 'The full glow-up.',
          why: "If you want the works, start with a Signature Glow Facial for a healthy canvas and Ombré Powder Brows for a softly defined, makeup-fresh finish. We can add or swap services at your consultation.",
          services: ['Signature Glow Facial', 'Ombré Powder Brows']
        };
      }
      return {
        title: 'Polished, from skin to brows.',
        why: "A Signature Glow Facial gives your skin a reset, and a Brow Lamination brushes your natural brows up into soft, fluffy shape. Together they are the perfect put-together-without-trying-too-hard combination — with no major commitment.",
        services: ['Signature Glow Facial', 'Brow Lamination']
      };
    }
    if (mood === 'soft') {
      return {
        title: 'Polished, from skin to brows.',
        why: "A Signature Glow Facial gives your skin a reset, and a Brow Lamination brushes your natural brows up into soft, fluffy shape. Together they are the perfect put-together-without-trying-too-hard combination.",
        services: ['Signature Glow Facial', 'Brow Lamination']
      };
    }
    if (upkeep === 'high') {
      return {
        title: 'Glow first, then brows.',
        why: "Start with a Signature Glow Facial; it's the best way to see how your skin responds and what it needs. Happy with that? A brow lamination is an easy next step that makes a noticeable difference.",
        services: ['Signature Glow Facial', 'Brow Lamination']
      };
    }
    return {
      title: 'A fresh start, no commitment.',
      why: "If you're not sure what you want, keep it simple: Brow Design & Tint tidies and defines your natural shape, and a Dermaplaning + Radiance session leaves skin smooth and luminous. Low pressure, lovely results.",
      services: ['Brow Design & Tint', 'Dermaplaning + Radiance']
    };
  }

  const guideBody = $('#guideBody');
  const guideStepLabel = $('#guideStepLabel');
  const guideDots = $('#guideDots');
  const guideBack = $('#guideBack');
  let guideStep = 0;
  let guideAnswers = {};
  let guideResultServices = [];

  function syncGuideAddButton() {
    const addButton = $('#guideAddBtn');
    if (!addButton) return;
    const allAdded = guideResultServices.length > 0 && guideResultServices.every(isSelected);
    addButton.disabled = allAdded;
    addButton.classList.toggle('is-added', allAdded);
    addButton.innerHTML = allAdded ? 'In my visit <span aria-hidden="true">✓</span>' : 'Add to my visit <span aria-hidden="true">→</span>';
  }

  function renderGuide(shouldFocus = true) {
    if (!guideBody) return;
    const isResult = guideStep >= GUIDE_QUESTIONS.length;
    if (guideStepLabel) {
      guideStepLabel.textContent = isResult ? 'Your glow starting point' : `Question ${guideStep + 1} of ${GUIDE_QUESTIONS.length}`;
    }
    if (guideDots) {
      Array.from(guideDots.children).forEach((dot, index) => {
        dot.classList.toggle('is-active', index <= Math.min(guideStep, GUIDE_QUESTIONS.length - 1));
      });
    }
    if (guideBack) guideBack.hidden = guideStep === 0;

    if (!isResult) {
      const question = GUIDE_QUESTIONS[guideStep];
      guideBody.innerHTML = `<div class="guide-step" data-step="${guideStep}">
        <h3 class="guide-q" tabindex="-1">${question.prompt}</h3>
        <p class="guide-hint">${question.hint}</p>
        <div class="guide-options" role="group" aria-label="${question.prompt}">
          ${question.options.map((option, index) => `<button class="guide-option" type="button" data-guide-value="${option.value}">
            <span class="guide-option__letter" aria-hidden="true">${String.fromCharCode(65 + index)}</span>
            <span class="guide-option__text"><strong>${option.label}</strong><small>${option.desc}</small></span>
            <span class="guide-option__arrow" aria-hidden="true">→</span>
          </button>`).join('')}
        </div>
      </div>`;
      const previous = guideAnswers[question.key];
      if (previous) {
        const chosen = guideBody.querySelector(`[data-guide-value="${previous}"]`);
        if (chosen) chosen.classList.add('is-chosen');
      }
    } else {
      const result = getGuideResult(guideAnswers);
      guideResultServices = result.services.slice();
      guideBody.innerHTML = `<div class="guide-result">
        <p class="guide-result__kicker"><span aria-hidden="true">✦</span> Your starting point</p>
        <h3 tabindex="-1">${result.title}</h3>
        <p class="guide-result__copy">${result.why}</p>
        <div class="guide-result__services">
          ${result.services.map((service, index) => `<div class="guide-result__service"><span aria-hidden="true">${String(index + 1).padStart(2, '0')}</span><strong>${service}</strong></div>`).join('')}
        </div>
        <div class="guide-result__actions">
          <button class="btn btn--ink" id="guideAddBtn" type="button">Add to my visit <span aria-hidden="true">→</span></button>
          <button class="text-link guide-restart" id="guideRestart" type="button">Start over <span aria-hidden="true">↺</span></button>
        </div>
        <p class="guide-result__fine">A starting point, not a prescription. We'll confirm the right plan together at your consultation.</p>
      </div>`;
      const addButton = $('#guideAddBtn', guideBody);
      if (addButton) {
        addButton.addEventListener('click', () => {
          const missing = result.services.filter((name) => !isSelected(name));
          missing.forEach((name) => addService(name));
          if (missing.length) {
            showToast(missing.length > 1 ? 'Both services added to your visit.' : `${missing[0]} added to your visit.`);
          }
        });
      }
      const restartButton = $('#guideRestart', guideBody);
      if (restartButton) {
        restartButton.addEventListener('click', () => {
          guideStep = 0;
          guideAnswers = {};
          renderGuide(true);
        });
      }
      syncGuideAddButton();
    }

    if (shouldFocus) {
      const heading = guideBody.querySelector('.guide-q, .guide-result h3');
      if (heading) heading.focus({ preventScroll: true });
    }
  }

  guideBody?.addEventListener('click', (event) => {
    const option = event.target.closest('[data-guide-value]');
    if (!option || guideStep >= GUIDE_QUESTIONS.length) return;
    const question = GUIDE_QUESTIONS[guideStep];
    guideAnswers[question.key] = option.dataset.guideValue;
    guideStep += 1;
    renderGuide(true);
  });

  guideBack?.addEventListener('click', () => {
    if (guideStep <= 0) return;
    guideStep -= 1;
    if (guideStep < GUIDE_QUESTIONS.length) {
      delete guideAnswers[GUIDE_QUESTIONS[guideStep].key];
    }
    renderGuide(true);
  });

  /* ---------- Direct contact details (from site.config.js) ---------- */
  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (character) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[character]));
  }

  const directContact = $('#directContact');
  function renderDirectContact() {
    if (!directContact) return;
    const email = String(CONFIG.email || '').trim();
    const phone = String(CONFIG.phone || '').trim();
    const instagram = String(CONFIG.instagram || '').trim().replace(/^@+/, '');
    const location = String(CONFIG.location || '').trim();
    const bookingUrl = String(CONFIG.bookingUrl || '').trim();
    const links = [];

    if (email) links.push(`<li><a class="contact-link" href="mailto:${escapeHtml(email)}"><span aria-hidden="true">✦</span>${escapeHtml(email)}</a></li>`);
    if (phone) links.push(`<li><a class="contact-link" href="tel:${escapeHtml(phone.replace(/[^\d+]/g, ''))}"><span aria-hidden="true">✦</span>${escapeHtml(phone)}</a></li>`);
    if (instagram) links.push(`<li><a class="contact-link" href="https://www.instagram.com/${encodeURIComponent(instagram)}/" target="_blank" rel="noopener noreferrer"><span aria-hidden="true">✦</span>@${escapeHtml(instagram)}</a></li>`);
    if (/^https?:\/\//i.test(bookingUrl)) links.push(`<li><a class="contact-link" href="${escapeHtml(bookingUrl)}" target="_blank" rel="noopener noreferrer"><span aria-hidden="true">✦</span>Book online</a></li>`);

    if (!links.length) {
      directContact.hidden = true;
      directContact.innerHTML = '';
      return;
    }

    if (location) {
      links.push(`<li><span class="contact-link contact-link--static"><span aria-hidden="true">✦</span>${escapeHtml(location)}</span></li>`);
    }
    directContact.innerHTML = `<p class="booking__contact-title">Prefer to reach out directly?</p><ul class="contact-list">${links.join('')}</ul>`;
    directContact.hidden = false;
  }

  /* ---------- Consultation request builder ---------- */
  const bookingForm = $('#bookingForm');
  const resultBox = $('#requestResult');
  const previewEl = $('#requestPreview');
  const resultTitle = $('#resultTitle');
  const resultCopy = $('#resultCopy');
  const resultFine = $('#resultFine');
  const emailAction = $('#requestEmail');
  const copyButton = $('#requestCopy');
  const shareButton = $('#requestShare');
  const editButton = $('#requestEdit');
  const fields = {
    name: $('#bfName'),
    email: $('#bfEmail'),
    phone: $('#bfPhone'),
    when: $('#bfWhen'),
    message: $('#bfMessage')
  };
  let preparedMessage = '';
  let preparedSubject = '';
  if (copyButton) copyButton.dataset.label = copyButton.textContent.trim();

  function setFieldError(input, message) {
    if (!input) return;
    const field = input.closest('.field');
    const error = field ? $('.field__error', field) : null;
    if (field) field.classList.toggle('has-error', Boolean(message));
    if (error) error.textContent = message || '';
    input.setAttribute('aria-invalid', message ? 'true' : 'false');
  }

  function emailIsValid(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
  }

  [fields.name, fields.email].forEach((input) => {
    input?.addEventListener('input', () => setFieldError(input, ''));
  });

  function buildRequestMessage() {
    const name = fields.name.value.trim();
    const email = fields.email.value.trim();
    const phone = fields.phone.value.trim();
    const when = fields.when.value.trim();
    const notes = fields.message.value.trim();
    const lines = [
      'Hello Nerissa,',
      '',
      "I'd love to book a consultation. Here are my details:",
      '',
      `Name: ${name}`,
      `Email: ${email}`
    ];
    if (phone) lines.push(`Phone: ${phone}`);
    if (when) lines.push(`Best days or times: ${when}`);
    lines.push('', 'Services I am curious about:');
    if (selected.length) selected.forEach((service) => lines.push(`- ${service}`));
    else lines.push('- Not sure yet — I would love a recommendation.');
    if (notes) lines.push('', 'A little more about what I am looking for:', notes);
    lines.push('', 'Thank you!', name);
    return lines.join('\n');
  }

  function validateBooking() {
    let firstInvalid = null;
    if (!fields.name.value.trim()) {
      setFieldError(fields.name, 'Please add your name.');
      firstInvalid = firstInvalid || fields.name;
    }
    const email = fields.email.value.trim();
    if (!email) {
      setFieldError(fields.email, 'Please add your email address.');
      firstInvalid = firstInvalid || fields.email;
    } else if (!emailIsValid(email)) {
      setFieldError(fields.email, 'That email does not look right. Please check it.');
      firstInvalid = firstInvalid || fields.email;
    }
    if (firstInvalid) {
      firstInvalid.focus();
      return false;
    }
    return true;
  }

  bookingForm?.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!validateBooking()) return;

    const name = fields.name.value.trim();
    preparedMessage = buildRequestMessage();
    preparedSubject = `Consultation request from ${name}`;
    if (previewEl) previewEl.textContent = preparedMessage;

    const recipient = String(CONFIG.email || '').trim();
    if (recipient) {
      if (emailAction) {
        emailAction.href = `mailto:${recipient}?subject=${encodeURIComponent(preparedSubject)}&body=${encodeURIComponent(preparedMessage)}`;
        emailAction.hidden = false;
      }
      if (resultCopy) resultCopy.textContent = 'Open your email app to send it straight to Nerissa — or copy it and send it however you like.';
      if (resultFine) resultFine.textContent = 'Nothing has been sent yet. Your message is only sent when you choose to send it.';
    } else {
      if (emailAction) emailAction.hidden = true;
      if (resultCopy) resultCopy.textContent = 'Copy your request below, then send it to Nerissa through the contact details you have. You can also share it straight from this device.';
      if (resultFine) resultFine.textContent = 'Nothing has been sent yet. Your message is only sent when you choose to send it.';
    }

    if (shareButton) shareButton.hidden = typeof navigator.share !== 'function';
    if (resultTitle) resultTitle.textContent = 'Your request is ready.';
    if (copyButton) copyButton.textContent = copyButton.dataset.label;
    bookingForm.hidden = true;
    if (resultBox) {
      resultBox.hidden = false;
      resultBox.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
      resultBox.focus({ preventScroll: true });
    }
  });

  async function copyToClipboard(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (error) { /* try the fallback below */ }
    try {
      const helper = document.createElement('textarea');
      helper.value = text;
      helper.setAttribute('readonly', '');
      helper.style.position = 'fixed';
      helper.style.opacity = '0';
      document.body.appendChild(helper);
      helper.select();
      const copied = document.execCommand('copy');
      helper.remove();
      return copied;
    } catch (error) {
      return false;
    }
  }

  copyButton?.addEventListener('click', async () => {
    if (!preparedMessage) return;
    const copied = await copyToClipboard(preparedMessage);
    const baseLabel = copyButton.dataset.label || 'Copy request';
    if (copied) {
      copyButton.textContent = 'Copied ✓';
      showToast('Request copied to your clipboard.');
      window.setTimeout(() => { copyButton.textContent = baseLabel; }, 2200);
    } else {
      showToast('Copy did not work. Select the message above and copy it.');
    }
  });

  shareButton?.addEventListener('click', async () => {
    if (!preparedMessage || typeof navigator.share !== 'function') return;
    try {
      await navigator.share({ title: 'Consultation request — Nerissa Dhanpat', text: preparedMessage });
    } catch (error) {
      if (error && error.name !== 'AbortError') showToast('Sharing is not available right now. Copy the request instead.');
    }
  });

  editButton?.addEventListener('click', () => {
    if (resultBox) resultBox.hidden = true;
    if (bookingForm) bookingForm.hidden = false;
    bookingForm?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
    fields.name?.focus({ preventScroll: true });
  });

  /* ---------- FAQ accordion ---------- */
  const faqItems = $$('.faq-item');
  faqItems.forEach((item) => {
    const button = $('.faq-q', item);
    if (!button) return;
    button.addEventListener('click', () => {
      const willOpen = !item.classList.contains('is-open');
      faqItems.forEach((other) => {
        if (other === item) return;
        other.classList.remove('is-open');
        $('.faq-q', other)?.setAttribute('aria-expanded', 'false');
      });
      item.classList.toggle('is-open', willOpen);
      button.setAttribute('aria-expanded', String(willOpen));
    });
  });

  /* ---------- Back to top ---------- */
  $('#toTop')?.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
  });

  /* ---------- Init ---------- */
  initAddButtons();
  if (guideBody) renderGuide(false);
  renderDirectContact();
  syncAll();
})();
