/**
 * Project Showcase - gallery, modal preview, download
 */
(function () {
  'use strict';

  const SHOWCASE_ITEMS = [
    {
      id: 'home',
      title: 'Landing Page Preview',
      description:
        'Modern AI startup landing page with hero, features, pricing, testimonials, FAQ, and contact form. Fully responsive with dark mode.',
      image: 'assets/images/home-preview.png',
      icon: 'fa-home',
      gradient: 'linear-gradient(135deg, #4F46E5, #7C3AED)',
    },
    {
      id: 'dashboard',
      title: 'Dashboard Preview',
      description:
        'SaaS project management dashboard with KPI cards, Kanban task board, team section, activity timeline, and notifications.',
      image: 'assets/images/dashboard-preview.png',
      icon: 'fa-columns',
      gradient: 'linear-gradient(135deg, #06B6D4, #4F46E5)',
    },
    {
      id: 'analytics',
      title: 'Analytics Preview',
      description:
        'Data analytics dashboard with CSV upload, dynamic Chart.js visualizations, dataset preview, and column statistics.',
      image: 'assets/images/analytics-preview.png',
      icon: 'fa-chart-line',
      gradient: 'linear-gradient(135deg, #10B981, #06B6D4)',
    },
    {
      id: 'resume',
      title: 'Resume Builder Preview',
      description:
        'Multi-step resume builder with live preview, three templates, and high-quality PDF export via html2pdf.js.',
      image: 'assets/images/resume-preview.png',
      icon: 'fa-file-alt',
      gradient: 'linear-gradient(135deg, #F59E0B, #EF4444)',
    },
  ];

  let modalInstance = null;

  document.addEventListener('DOMContentLoaded', () => {
    renderGallery();
    initModal();
  });

  function renderGallery() {
    const grid = document.getElementById('showcaseGrid');
    if (!grid) return;

    grid.innerHTML = SHOWCASE_ITEMS.map((item) => createCardHtml(item)).join('');

    grid.querySelectorAll('[data-preview]').forEach((btn) => {
      btn.addEventListener('click', () => openModal(btn.dataset.preview));
    });

    grid.querySelectorAll('[data-download]').forEach((btn) => {
      btn.addEventListener('click', () => downloadImage(btn.dataset.download));
    });

    grid.querySelectorAll('.showcase-image-wrap').forEach((wrap) => {
      wrap.addEventListener('click', () => openModal(wrap.dataset.preview));
    });

    grid.querySelectorAll('.showcase-preview-img').forEach((img) => {
      img.addEventListener('error', () => handleImageError(img));
    });
  }

  function createCardHtml(item) {
    return `
    <div class="col-md-6 col-xl-6">
      <article class="modern-card showcase-card">
        <div class="showcase-image-wrap" data-preview="${item.id}" role="button" tabindex="0" aria-label="Preview ${item.title}">
          <img src="${item.image}" alt="${item.title}" class="showcase-preview-img" data-fallback-gradient="${item.gradient}" data-fallback-icon="${item.icon}" data-fallback-title="${item.title}">
        </div>
        <div class="p-4">
          <h2 class="h5 fw-bold mb-2">${item.title}</h2>
          <p class="text-secondary small mb-3">${item.description}</p>
          <div class="showcase-actions">
            <button type="button" class="btn btn-gradient btn-sm" data-preview="${item.id}"><i class="fas fa-expand me-1"></i> Preview</button>
            <button type="button" class="btn btn-outline-secondary btn-sm" data-download="${item.id}"><i class="fas fa-download me-1"></i> Download</button>
          </div>
        </div>
      </article>
    </div>`;
  }

  function handleImageError(img) {
    if (img.dataset.fallbackApplied) return;
    img.dataset.fallbackApplied = 'true';
    img.style.display = 'none';
    const wrap = img.parentElement;
    const placeholder = document.createElement('div');
    placeholder.className = 'showcase-placeholder';
    placeholder.style.background = img.dataset.fallbackGradient || 'var(--gradient-primary)';
    placeholder.style.color = '#fff';
    placeholder.innerHTML = `<i class="fas ${img.dataset.fallbackIcon || 'fa-image'}"></i><span>${img.dataset.fallbackTitle || 'Preview'}</span>`;
    wrap.appendChild(placeholder);
    img.dataset.placeholderMode = 'true';
  }

  function getItem(id) {
    return SHOWCASE_ITEMS.find((i) => i.id === id);
  }

  function initModal() {
    const el = document.getElementById('showcaseModal');
    if (el) modalInstance = new bootstrap.Modal(el);
  }

  function openModal(id) {
    const item = getItem(id);
    if (!item) return;

    const modalImg = document.getElementById('showcaseModalImg');
    const modalTitle = document.getElementById('showcaseModalLabel');
    const modalDesc = document.getElementById('showcaseModalDesc');
    const modalDownload = document.getElementById('showcaseModalDownload');

    if (modalTitle) modalTitle.textContent = item.title;
    if (modalDesc) modalDesc.textContent = item.description;
    if (modalImg) {
      modalImg.src = item.image;
      modalImg.alt = item.title;
      modalImg.onerror = () => {
        modalImg.style.display = 'none';
        const ph = document.getElementById('showcaseModalPlaceholder');
        if (ph) {
          ph.style.display = 'flex';
          ph.style.background = item.gradient;
          ph.innerHTML = `<i class="fas ${item.icon} fa-3x mb-3"></i><span class="fw-bold">${item.title}</span>`;
        }
      };
      modalImg.onload = () => {
        modalImg.style.display = 'block';
        const ph = document.getElementById('showcaseModalPlaceholder');
        if (ph) ph.style.display = 'none';
      };
      modalImg.src = item.image + '?t=' + Date.now();
    }
    if (modalDownload) {
      modalDownload.onclick = () => downloadImage(id);
    }

    modalInstance?.show();
  }

  function downloadImage(id) {
    const item = getItem(id);
    if (!item) return;

    const img = document.querySelector(`.showcase-preview-img[src*="${item.id}"]`) ||
      document.querySelector(`img[src="${item.image}"]`);

    if (img && !img.dataset.placeholderMode && img.complete && img.naturalWidth) {
      const link = document.createElement('a');
      link.href = img.src;
      link.download = item.image.split('/').pop();
      link.click();
      if (window.showToast) showToast('Screenshot download started.');
      return;
    }

    fetch(item.image)
      .then((r) => {
        if (!r.ok) throw new Error('not found');
        return r.blob();
      })
      .then((blob) => {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = item.image.split('/').pop();
        link.click();
        URL.revokeObjectURL(url);
        if (window.showToast) showToast('Screenshot downloaded.');
      })
      .catch(() => {
        if (window.showToast) showToast('Add PNG files to assets/images/ to enable download.', 'info');
      });
  }
})();
