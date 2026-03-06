
/* ============================================================
   UTILITAIRE : sélecteur simplifié
============================================================ */
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

/* ============================================================
   1. CURSEUR PERSONNALISÉ
============================================================ */
(function initCursor() {
  const cursor   = $('#cursor');
  const follower = $('#cursorFollower');
  if (!cursor || !follower) return;

  let mouseX = 0, mouseY = 0;
  let followX = 0, followY = 0;

  document.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;

    // Curseur principal : suit immédiatement
    cursor.style.left = mouseX + 'px';
    cursor.style.top  = mouseY + 'px';
  });

  // Follower : lag via requestAnimationFrame
  function animateFollower() {
    followX += (mouseX - followX) * 0.14;
    followY += (mouseY - followY) * 0.14;
    follower.style.left = followX + 'px';
    follower.style.top  = followY + 'px';
    requestAnimationFrame(animateFollower);
  }
  animateFollower();

  // Agrandir le follower sur les éléments interactifs
  const hoverTargets = 'a, button, input, textarea, .project-card, .skill-card, .filter-btn';
  document.addEventListener('mouseover', (e) => {
    if (e.target.matches(hoverTargets) || e.target.closest(hoverTargets)) {
      document.body.classList.add('cursor-hover');
    }
  });
  document.addEventListener('mouseout', (e) => {
    if (e.target.matches(hoverTargets) || e.target.closest(hoverTargets)) {
      document.body.classList.remove('cursor-hover');
    }
  });
})();

/* ============================================================
   2. NAVIGATION
============================================================ */
(function initNav() {
  const header    = $('#header');
  const navToggle = $('#navToggle');
  const navLinks  = $('#navLinks');
  const links     = $$('.nav-link');

  /* -- 2a. Classe "scrolled" sur le header -- */
  function onScroll() {
    header.classList.toggle('scrolled', window.scrollY > 40);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll(); // état initial

  /* -- 2b. Hamburger (mobile) -- */
  if (navToggle && navLinks) {
    navToggle.addEventListener('click', () => {
      const isOpen = navLinks.classList.toggle('open');
      navToggle.classList.toggle('open', isOpen);
      navToggle.setAttribute('aria-expanded', isOpen);
      // Bloquer le scroll du body quand le menu est ouvert
      document.body.style.overflow = isOpen ? 'hidden' : '';
    });

    // Fermer le menu au clic sur un lien
    links.forEach(link => {
      link.addEventListener('click', () => {
        navLinks.classList.remove('open');
        navToggle.classList.remove('open');
        navToggle.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
      });
    });
  }

  /* -- 2c. Lien actif selon la section visible -- */
  const sections = $$('section[id]');

  const navObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const id = entry.target.getAttribute('id');
        links.forEach(link => {
          const href = link.getAttribute('href').replace('#', '');
          link.classList.toggle('active', href === id);
        });
      }
    });
  }, {
    rootMargin: `-${parseInt(getComputedStyle(document.documentElement).getPropertyValue('--header-h') || 68)}px 0px -60% 0px`
  });

  sections.forEach(sec => navObserver.observe(sec));
})();

/* ============================================================
   3. ANIMATIONS REVEAL AU SCROLL
============================================================ */
(function initReveal() {
  const elements = $$('.reveal');
  if (!elements.length) return;

  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry, i) => {
      if (entry.isIntersecting) {
      
        const siblings = $$('.reveal', entry.target.parentElement);
        const idx = siblings.indexOf(entry.target);
        entry.target.style.transitionDelay = (idx * 0.08) + 's';
        entry.target.classList.add('visible');
        revealObserver.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0.12,
    rootMargin: '0px 0px -40px 0px'
  });

  elements.forEach(el => revealObserver.observe(el));
})();

/* ============================================================
   4. BARRES DE COMPÉTENCES
============================================================ */
(function initSkillBars() {
  const fills = $$('.skill-fill');
  if (!fills.length) return;

  const skillObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const level = entry.target.getAttribute('data-level') || '0';
        // Déclencher l'animation CSS via la largeur
        entry.target.style.width = level + '%';
        skillObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.4 });

  fills.forEach(fill => skillObserver.observe(fill));
})();

/* ============================================================
   5. FILTRES PROJETS
============================================================ */
(function initFilters() {
  const filterBtns = $$('.filter-btn');
  const projectCards = $$('.project-card');
  if (!filterBtns.length) return;

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      // Mettre à jour le bouton actif
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      const filter = btn.getAttribute('data-filter');

      projectCards.forEach(card => {
        const category = card.getAttribute('data-category');
        const show = filter === 'all' || category === filter;

        if (show) {
          card.classList.remove('hidden');
          // Réanimer l'entrée
          card.classList.remove('visible');
          // Forcer le reflow pour relancer la transition
          void card.offsetWidth;
          card.style.transitionDelay = '0s';
          card.classList.add('visible');
        } else {
          card.classList.add('hidden');
        }
      });
    });
  });
})();

/* ============================================================
   6. FORMULAIRE DE CONTACT
   (Simulation côté client — connecte à ton backend ou EmailJS)
============================================================ */
(function initContactForm() {
  const form   = $('#contactForm');
  const status = $('#formStatus');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const btn = form.querySelector('button[type="submit"]');
    const name    = $('#name').value.trim();
    const email   = $('#email').value.trim();
    const message = $('#message').value.trim();

    // Validation simple
    if (!name || !email || !message) {
      showStatus('Merci de remplir tous les champs obligatoires.', 'error');
      return;
    }
    if (!isValidEmail(email)) {
      showStatus('Adresse e-mail invalide.', 'error');
      return;
    }

    // État chargement
    btn.textContent = 'Envoi en cours…';
    btn.disabled = true;

    try {
      /* ✏️ Remplace cette simulation par ton vrai appel API :
         - fetch('/api/contact', { method: 'POST', body: JSON.stringify({name, email, message}) })
         - ou EmailJS : emailjs.send('service_id', 'template_id', { name, email, message })
      */
      await simulateSend();

      showStatus('✓ Message envoyé ! Je vous répondrai rapidement.', 'success');
      form.reset();
    } catch (err) {
      showStatus('Une erreur est survenue. Veuillez réessayer.', 'error');
    } finally {
      btn.textContent = 'Envoyer le message';
      btn.disabled = false;
    }
  });

  function showStatus(msg, type) {
    status.textContent = msg;
    status.className = 'form-status ' + type;
    setTimeout(() => {
      status.textContent = '';
      status.className = 'form-status';
    }, 6000);
  }

  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  // Simulation d'un envoi réseau (1,2s)
  function simulateSend() {
    return new Promise(resolve => setTimeout(resolve, 1200));
  }
})();

/* ============================================================
   7. ANNÉE DYNAMIQUE (FOOTER)
============================================================ */
(function initYear() {
  const el = $('#year');
  if (el) el.textContent = new Date().getFullYear();
})();