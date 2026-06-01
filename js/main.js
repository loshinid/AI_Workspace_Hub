/**
 * AI Workspace Hub - Main JavaScript
 * Global utilities: theme, sidebar, navbar, forms, loading
 */

(function () {
  'use strict';

  const STORAGE_THEME = 'awh-theme';
  const STORAGE_FAVORITES = 'awh-favorites';

  /* ---------- Theme Management ---------- */
  function getStoredTheme() {
    return localStorage.getItem(STORAGE_THEME) || 'light';
  }

  function setTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(STORAGE_THEME, theme);
    document.querySelectorAll('.theme-toggle i').forEach((icon) => {
      icon.className = theme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
    });
    document.querySelectorAll('[data-theme-label]').forEach((el) => {
      el.textContent = theme === 'dark' ? 'Light Mode' : 'Dark Mode';
    });
    const settingsToggle = document.getElementById('settingsDarkMode');
    if (settingsToggle) settingsToggle.checked = theme === 'dark';
  }

  function initTheme() {
    setTheme(getStoredTheme());
    document.querySelectorAll('.theme-toggle, [data-theme-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = getStoredTheme() === 'dark' ? 'light' : 'dark';
        setTheme(next);
      });
    });
    const settingsToggle = document.getElementById('settingsDarkMode');
    if (settingsToggle) {
      settingsToggle.addEventListener('change', (e) => {
        setTheme(e.target.checked ? 'dark' : 'light');
      });
    }
  }

  /* ---------- Sidebar (Dashboard Layout) ---------- */
  function initSidebar() {
    const sidebar = document.getElementById('appSidebar');
    const overlay = document.getElementById('sidebarOverlay');
    const toggleBtns = document.querySelectorAll('[data-sidebar-toggle]');

    if (!sidebar) return;

    function openSidebar() {
      sidebar.classList.add('show');
      overlay?.classList.add('show');
      document.body.style.overflow = 'hidden';
    }

    function closeSidebar() {
      sidebar.classList.remove('show');
      overlay?.classList.remove('show');
      document.body.style.overflow = '';
    }

    toggleBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        if (sidebar.classList.contains('show')) closeSidebar();
        else openSidebar();
      });
    });

    overlay?.addEventListener('click', closeSidebar);

    window.addEventListener('resize', () => {
      if (window.innerWidth >= 992) closeSidebar();
    });

    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    sidebar.querySelectorAll('.nav-link').forEach((link) => {
      const href = link.getAttribute('href');
      if (href && (href === currentPage || href.endsWith(currentPage))) {
        link.classList.add('active');
      }
    });
  }

  /* ---------- Landing Navbar Scroll ---------- */
  function initLandingNavbar() {
    const navbar = document.querySelector('.navbar-landing');
    if (!navbar) return;

    function onScroll() {
      if (window.scrollY > 40) navbar.classList.add('scrolled');
      else navbar.classList.remove('scrolled');
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    const navLinks = navbar.querySelectorAll('.nav-link-custom[href^="#"]');
    navLinks.forEach((link) => {
      link.addEventListener('click', (e) => {
        const target = document.querySelector(link.getAttribute('href'));
        if (target) {
          e.preventDefault();
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
          const collapse = navbar.querySelector('.navbar-collapse');
          if (collapse?.classList.contains('show')) {
            bootstrap.Collapse.getOrCreateInstance(collapse).hide();
          }
        }
      });
    });
  }

  /* ---------- Form Validation ---------- */
  function validateField(field) {
    const value = (field.value || '').trim();
    let valid = true;
    let message = '';

    if (field.hasAttribute('required') && !value) {
      valid = false;
      message = 'This field is required.';
    } else if (field.type === 'email' && value) {
      const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRe.test(value)) {
        valid = false;
        message = 'Please enter a valid email address.';
      }
    } else if (field.minLength && value.length < field.minLength) {
      valid = false;
      message = `Minimum ${field.minLength} characters required.`;
    }

    field.classList.toggle('is-invalid', !valid);
    field.classList.toggle('is-valid', valid && value);
    const feedback = field.parentElement.querySelector('.invalid-feedback');
    if (feedback) feedback.textContent = message;

    return valid;
  }

  function initFormValidation() {
    document.querySelectorAll('form[data-validate]').forEach((form) => {
      form.querySelectorAll('input, textarea, select').forEach((field) => {
        field.addEventListener('blur', () => validateField(field));
      });

      form.addEventListener('submit', (e) => {
        let valid = true;
        form.querySelectorAll('input, textarea, select').forEach((field) => {
          if (!validateField(field)) valid = false;
        });
        if (!valid) {
          e.preventDefault();
          return;
        }
        if (form.dataset.validate === 'demo') {
          e.preventDefault();
          showToast(form.dataset.successMessage || 'Submitted successfully!');
          form.reset();
          form.querySelectorAll('.is-valid, .is-invalid').forEach((f) => {
            f.classList.remove('is-valid', 'is-invalid');
          });
        }
      });
    });
  }

  /* ---------- Loading Overlay ---------- */
  window.showLoading = function (show = true) {
    let overlay = document.getElementById('loadingOverlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'loadingOverlay';
      overlay.className = 'loading-overlay';
      overlay.innerHTML = '<div class="spinner-custom" role="status" aria-label="Loading"></div>';
      overlay.setAttribute('aria-hidden', 'true');
      document.body.appendChild(overlay);
    }
    overlay.classList.toggle('active', show);
    overlay.setAttribute('aria-hidden', show ? 'false' : 'true');
  };

  /* ---------- Toast Notifications ---------- */
  window.showToast = function (message, type = 'success') {
    const toastEl = document.getElementById('globalToast');
    if (!toastEl) {
      alert(message);
      return;
    }
    const body = toastEl.querySelector('.toast-body');
    const icon = toastEl.querySelector('.toast-icon');
    if (body) body.textContent = message;
    if (icon) {
      icon.className =
        type === 'success'
          ? 'fas fa-check-circle text-success me-2 toast-icon'
          : 'fas fa-info-circle text-primary me-2 toast-icon';
    }
    const toast = bootstrap.Toast.getOrCreateInstance(toastEl);
    toast.show();
  };

  /* ---------- Favorites (AI Tools) ---------- */
  window.getFavorites = function () {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_FAVORITES) || '[]');
    } catch {
      return [];
    }
  };

  window.toggleFavorite = function (toolId) {
    const favs = window.getFavorites();
    const idx = favs.indexOf(toolId);
    if (idx >= 0) favs.splice(idx, 1);
    else favs.push(toolId);
    localStorage.setItem(STORAGE_FAVORITES, JSON.stringify(favs));
    return favs.includes(toolId);
  };

  window.isFavorite = function (toolId) {
    return window.getFavorites().includes(toolId);
  };

  /* ---------- Newsletter ---------- */
  function initNewsletter() {
    const form = document.getElementById('newsletterForm');
    if (!form) return;
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = form.querySelector('input[type="email"]');
      if (email && validateField(email)) {
        showToast('Thanks for subscribing to AI Workspace Hub updates!');
        form.reset();
      }
    });
  }

  /* ---------- Animate on Scroll ---------- */
  function initScrollAnimations() {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('animate-fade-in-up');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -40px 0px' }
    );

    document.querySelectorAll('[data-animate]').forEach((el) => observer.observe(el));
  }

  /* ---------- AI Tools Directory ---------- */
  const AI_TOOLS = [
    { id: 't1', name: 'WriteFlow AI', category: 'writing', icon: 'fa-pen-fancy', color: '#4F46E5', rating: 4.8, desc: 'Long-form content and blog drafts with brand voice tuning.' },
    { id: 't2', name: 'CodePilot', category: 'coding', icon: 'fa-code', color: '#7C3AED', rating: 4.9, desc: 'Pair programming assistant with repo-aware context and test generation.' },
    { id: 't3', name: 'PixelMind Studio', category: 'design', icon: 'fa-palette', color: '#06B6D4', rating: 4.7, desc: 'Generate UI mockups, icons, and design system variants instantly.' },
    { id: 't4', name: 'GrowthGenius', category: 'marketing', icon: 'fa-bullhorn', color: '#10B981', rating: 4.6, desc: 'Campaign copy, ad variants, and SEO briefs optimized for conversion.' },
    { id: 't5', name: 'LearnSphere', category: 'education', icon: 'fa-graduation-cap', color: '#F59E0B', rating: 4.5, desc: 'Adaptive lesson plans and quiz generation for educators.' },
    { id: 't6', name: 'FocusForge', category: 'productivity', icon: 'fa-bolt', color: '#EF4444', rating: 4.7, desc: 'Smart task prioritization and meeting summaries across your stack.' },
    { id: 't7', name: 'GrammarGuard Pro', category: 'writing', icon: 'fa-spell-check', color: '#4F46E5', rating: 4.6, desc: 'Real-time grammar, tone, and clarity suggestions for professional writing.' },
    { id: 't8', name: 'DebugSense', category: 'coding', icon: 'fa-bug', color: '#7C3AED', rating: 4.8, desc: 'Analyze stack traces and suggest fixes with security best practices.' },
    { id: 't9', name: 'LayoutLens', category: 'design', icon: 'fa-layer-group', color: '#06B6D4', rating: 4.4, desc: 'Responsive layout recommendations from wireframe uploads.' },
    { id: 't10', name: 'AdVantage AI', category: 'marketing', icon: 'fa-chart-line', color: '#10B981', rating: 4.7, desc: 'Multi-channel ad creative testing with performance predictions.' },
    { id: 't11', name: 'TutorBridge', category: 'education', icon: 'fa-chalkboard-teacher', color: '#F59E0B', rating: 4.5, desc: 'Personalized tutoring dialogues across STEM and humanities.' },
    { id: 't12', name: 'CalendarIQ', category: 'productivity', icon: 'fa-calendar-alt', color: '#EF4444', rating: 4.6, desc: 'Intelligent scheduling that respects focus time and time zones.' },
    { id: 't13', name: 'StoryArc', category: 'writing', icon: 'fa-book-open', color: '#4F46E5', rating: 4.7, desc: 'Narrative structure tools for fiction, scripts, and brand storytelling.' },
    { id: 't14', name: 'RefactorAI', category: 'coding', icon: 'fa-recycle', color: '#7C3AED', rating: 4.8, desc: 'Safe code refactoring with diff previews and migration guides.' },
    { id: 't15', name: 'BrandCanvas', category: 'design', icon: 'fa-paint-brush', color: '#06B6D4', rating: 4.5, desc: 'Logo concepts and brand guidelines from mood board inputs.' },
    { id: 't16', name: 'EmailPulse', category: 'marketing', icon: 'fa-envelope', color: '#10B981', rating: 4.6, desc: 'Drip sequences and A/B subject lines powered by engagement data.' },
    { id: 't17', name: 'ExamCraft', category: 'education', icon: 'fa-clipboard-check', color: '#F59E0B', rating: 4.4, desc: 'Build assessments aligned to learning objectives and rubrics.' },
    { id: 't18', name: 'NoteSync AI', category: 'productivity', icon: 'fa-sticky-note', color: '#EF4444', rating: 4.7, desc: 'Connect notes across tools with automatic tagging and summaries.' },
    { id: 't19', name: 'PressPilot', category: 'writing', icon: 'fa-newspaper', color: '#4F46E5', rating: 4.5, desc: 'Press releases and media kits tailored to journalist preferences.' },
    { id: 't20', name: 'API Architect', category: 'coding', icon: 'fa-project-diagram', color: '#7C3AED', rating: 4.9, desc: 'OpenAPI specs and SDK stubs from natural language requirements.' },
    { id: 't21', name: 'MotionMuse', category: 'design', icon: 'fa-film', color: '#06B6D4', rating: 4.6, desc: 'Micro-interaction prototypes and Lottie export for product teams.' },
    { id: 't22', name: 'SocialSpark', category: 'marketing', icon: 'fa-hashtag', color: '#10B981', rating: 4.7, desc: 'Platform-specific social posts with hashtag and timing recommendations.' },
    { id: 't23', name: 'LangLab', category: 'education', icon: 'fa-language', color: '#F59E0B', rating: 4.8, desc: 'Conversational language practice with pronunciation feedback.' },
    { id: 't24', name: 'WorkflowWeaver', category: 'productivity', icon: 'fa-sitemap', color: '#EF4444', rating: 4.6, desc: 'No-code automation between Slack, Notion, and CRM tools.' },
    { id: 't25', name: 'LegalDraft AI', category: 'writing', icon: 'fa-gavel', color: '#4F46E5', rating: 4.4, desc: 'Contract clause suggestions with plain-language explanations.' },
    { id: 't26', name: 'TestForge', category: 'coding', icon: 'fa-vial', color: '#7C3AED', rating: 4.8, desc: 'Unit and integration test scaffolding from user stories.' },
    { id: 't27', name: '3D Vision Studio', category: 'design', icon: 'fa-cube', color: '#06B6D4', rating: 4.5, desc: 'Product renders and environment scenes for e-commerce catalogs.' },
    { id: 't28', name: 'InfluencerMatch', category: 'marketing', icon: 'fa-user-friends', color: '#10B981', rating: 4.5, desc: 'Find and brief creators aligned with campaign KPIs.' },
    { id: 't29', name: 'ResearchMate', category: 'education', icon: 'fa-search', color: '#F59E0B', rating: 4.7, desc: 'Literature reviews with citation management and synthesis maps.' },
    { id: 't30', name: 'InboxZero AI', category: 'productivity', icon: 'fa-inbox', color: '#EF4444', rating: 4.8, desc: 'Email triage, draft replies, and follow-up reminders.' },
    { id: 't31', name: 'SubtitleSmith', category: 'writing', icon: 'fa-closed-captioning', color: '#4F46E5', rating: 4.6, desc: 'Accurate captions and translations for video content teams.' },
    { id: 't32', name: 'CloudDeploy Bot', category: 'coding', icon: 'fa-cloud-upload-alt', color: '#7C3AED', rating: 4.7, desc: 'Infrastructure-as-code templates with cost estimates.' },
  ];

  function renderStars(rating) {
    const full = Math.floor(rating);
    const half = rating % 1 >= 0.5;
    let html = '';
    for (let i = 0; i < full; i++) html += '<i class="fas fa-star"></i>';
    if (half) html += '<i class="fas fa-star-half-alt"></i>';
    for (let i = full + (half ? 1 : 0); i < 5; i++) html += '<i class="far fa-star"></i>';
    return html;
  }

  function initAITools() {
    const grid = document.getElementById('toolsGrid');
    if (!grid) return;

    const categoryLabels = {
      writing: 'Writing',
      coding: 'Coding',
      design: 'Design',
      marketing: 'Marketing',
      education: 'Education',
      productivity: 'Productivity',
    };

    function renderTools() {
      const q = (document.getElementById('toolsSearch')?.value || '').toLowerCase();
      const cat = document.querySelector('.filter-chip.active')?.dataset.filter || 'all';

      const filtered = AI_TOOLS.filter((t) => {
        const matchCat = cat === 'all' || t.category === cat;
        const matchQ =
          !q ||
          t.name.toLowerCase().includes(q) ||
          t.desc.toLowerCase().includes(q) ||
          t.category.includes(q);
        return matchCat && matchQ;
      });

      const empty = document.getElementById('toolsEmpty');
      if (filtered.length === 0) {
        grid.innerHTML = '';
        empty?.classList.remove('d-none');
        return;
      }
      empty?.classList.add('d-none');

      grid.innerHTML = filtered
        .map((t) => {
          const fav = window.isFavorite(t.id);
          return `
        <div class="col-sm-6 col-lg-4 col-xl-3" data-tool-card>
          <article class="modern-card tool-card h-100">
            <div class="card-actions">
              <button type="button" class="btn-favorite ${fav ? 'active' : ''}" data-fav="${t.id}" aria-label="Toggle favorite">
                <i class="fas fa-heart"></i>
              </button>
            </div>
            <div class="tool-logo" style="background:${t.color}"><i class="fas ${t.icon}"></i></div>
            <h3 class="h6 fw-bold mb-1">${t.name}</h3>
            <span class="badge-category badge bg-light text-secondary mb-2">${categoryLabels[t.category]}</span>
            <div class="rating-stars mb-2">${renderStars(t.rating)} <small class="text-secondary ms-1">${t.rating}</small></div>
            <p class="text-secondary small mb-0">${t.desc}</p>
          </article>
        </div>`;
        })
        .join('');

      grid.querySelectorAll('[data-fav]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const active = window.toggleFavorite(btn.dataset.fav);
          btn.classList.toggle('active', active);
        });
      });
    }

    document.getElementById('toolsSearch')?.addEventListener('input', renderTools);
    document.querySelectorAll('.filter-chip[data-filter]').forEach((chip) => {
      chip.addEventListener('click', () => {
        document.querySelectorAll('.filter-chip[data-filter]').forEach((c) => c.classList.remove('active'));
        chip.classList.add('active');
        renderTools();
      });
    });

    renderTools();
  }

  /* ---------- Profile Photo Upload ---------- */
  const STORAGE_PROFILE_PHOTO = 'awh-profile-photo';
  const PROFILE_MAX_BYTES = 5 * 1024 * 1024;
  const PROFILE_ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];

  function initProfilePhoto() {
    const avatar = document.getElementById('profileAvatar');
    const input = document.getElementById('profilePhotoInput');
    const dropZone = document.getElementById('profilePhotoDrop');
    const uploadBtn = document.getElementById('profileUploadBtn');
    const removeBtn = document.getElementById('profileRemovePhoto');
    const errorEl = document.getElementById('profilePhotoError');

    if (!avatar) return;

    function showError(msg) {
      if (!errorEl) return;
      errorEl.textContent = msg;
      errorEl.classList.remove('d-none');
    }

    function hideError() {
      errorEl?.classList.add('d-none');
    }

    function setAvatarDisplay(dataUrl, initials) {
      if (dataUrl) {
        avatar.style.backgroundImage = `url(${dataUrl})`;
        avatar.style.backgroundSize = 'cover';
        avatar.style.backgroundPosition = 'center';
        avatar.textContent = '';
        avatar.classList.add('has-photo');
      } else {
        avatar.style.backgroundImage = '';
        avatar.textContent = initials || 'JM';
        avatar.classList.remove('has-photo');
      }
    }

    function savePhoto(dataUrl) {
      try {
        localStorage.setItem(STORAGE_PROFILE_PHOTO, dataUrl);
      } catch (e) {
        showError('Could not save photo. Try a smaller image.');
      }
    }

    function loadStoredPhoto() {
      const stored = localStorage.getItem(STORAGE_PROFILE_PHOTO);
      if (stored) setAvatarDisplay(stored);
    }

    function resizeImage(file, callback) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const max = 400;
          let { width, height } = img;
          if (width > max || height > max) {
            const ratio = Math.min(max / width, max / height);
            width = Math.round(width * ratio);
            height = Math.round(height * ratio);
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);
          const quality = file.type === 'image/png' ? undefined : 0.85;
          const dataUrl = canvas.toDataURL(file.type === 'image/png' ? 'image/png' : 'image/jpeg', quality);
          callback(dataUrl);
        };
        img.onerror = () => showError('Could not process this image.');
        img.src = e.target.result;
      };
      reader.onerror = () => showError('Could not read the file.');
      reader.readAsDataURL(file);
    }

    function processFile(file) {
      hideError();
      if (!file) return;

      if (!PROFILE_ALLOWED_TYPES.includes(file.type)) {
        showError('Please upload PNG, JPG, JPEG, or WEBP only.');
        return;
      }
      if (file.size > PROFILE_MAX_BYTES) {
        showError('Image must be 5 MB or smaller.');
        return;
      }

      resizeImage(file, (dataUrl) => {
        setAvatarDisplay(dataUrl);
        savePhoto(dataUrl);
        if (window.showToast) showToast('Profile photo updated.');
      });
    }

    uploadBtn?.addEventListener('click', () => input?.click());
    input?.addEventListener('change', () => {
      processFile(input.files?.[0]);
      input.value = '';
    });

    removeBtn?.addEventListener('click', () => {
      localStorage.removeItem(STORAGE_PROFILE_PHOTO);
      setAvatarDisplay(null, 'JM');
      hideError();
      if (window.showToast) showToast('Profile photo removed.');
    });

    if (dropZone) {
      ['dragenter', 'dragover'].forEach((evt) => {
        dropZone.addEventListener(evt, (e) => {
          e.preventDefault();
          dropZone.classList.add('drag-over');
        });
      });
      ['dragleave', 'drop'].forEach((evt) => {
        dropZone.addEventListener(evt, (e) => {
          e.preventDefault();
          dropZone.classList.remove('drag-over');
        });
      });
      dropZone.addEventListener('drop', (e) => {
        processFile(e.dataTransfer?.files?.[0]);
      });
    }

    loadStoredPhoto();
  }

  window.getProfilePhoto = function () {
    return localStorage.getItem(STORAGE_PROFILE_PHOTO);
  };

  /* ---------- Init ---------- */
  document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    initSidebar();
    initLandingNavbar();
    initFormValidation();
    initNewsletter();
    initScrollAnimations();
    initAITools();
    initProfilePhoto();
  });

  window.AWH = { setTheme, getStoredTheme, validateField };
})();
