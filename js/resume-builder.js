/**
 * Resume Builder - Multi-step form, live preview, PDF export (html2pdf.js)
 */
(function () {
  'use strict';

  let currentStep = 1;
  const totalSteps = 5;
  let template = 'modern';
  let isExporting = false;

  const formData = {
    fullName: '',
    email: '',
    phone: '',
    location: '',
    summary: '',
    education: [],
    skills: '',
    projects: '',
    experience: '',
  };

  document.addEventListener('DOMContentLoaded', () => {
    initSteps();
    initTemplateSelector();
    bindInputs();
    updatePreview();
    initPdfExport();
  });

  function initSteps() {
    document.getElementById('btnNext')?.addEventListener('click', handleNext);
    document.getElementById('btnPrev')?.addEventListener('click', () => {
      if (currentStep > 1) {
        currentStep--;
        showStep(currentStep);
      }
    });
    showStep(1);
  }

  function validateCurrentStep() {
    const panel = document.querySelector(`.step-panel[data-step="${currentStep}"]`);
    if (!panel) return true;
    let valid = true;
    panel.querySelectorAll('input[required], textarea[required]').forEach((field) => {
      if (window.AWH?.validateField) {
        if (!AWH.validateField(field)) valid = false;
      } else if (!field.value.trim()) {
        field.classList.add('is-invalid');
        valid = false;
      }
    });
    return valid;
  }

  function showStep(step) {
    currentStep = step;
    document.querySelectorAll('.step-panel').forEach((p) => {
      p.classList.toggle('d-none', parseInt(p.dataset.step, 10) !== step);
    });
    document.querySelectorAll('.step-dot').forEach((dot) => {
      const n = parseInt(dot.dataset.step, 10);
      dot.classList.toggle('active', n === step);
      dot.classList.toggle('completed', n < step);
    });
    const prev = document.getElementById('btnPrev');
    const next = document.getElementById('btnNext');
    if (prev) prev.disabled = step === 1;
    if (next) next.textContent = step === totalSteps ? 'Finish' : 'Next';
  }

  function handleNext() {
    if (!validateCurrentStep()) return;
    if (currentStep < totalSteps) {
      currentStep++;
      showStep(currentStep);
    } else if (window.showToast) {
      showToast('Resume saved! Use Download PDF to export.');
    }
  }

  function initTemplateSelector() {
    document.querySelectorAll('[data-template]').forEach((btn) => {
      btn.addEventListener('click', () => {
        template = btn.dataset.template;
        document.querySelectorAll('[data-template]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        const preview = document.getElementById('resumePreview');
        if (preview) {
          preview.className = `resume-preview-panel resume-preview template-${template}`;
        }
        updatePreview();
      });
    });
  }

  function bindInputs() {
    const fields = ['fullName', 'email', 'phone', 'location', 'summary', 'skills', 'projects', 'experience'];
    fields.forEach((key) => {
      const el = document.getElementById(`resume_${key}`);
      el?.addEventListener('input', () => {
        formData[key] = el.value;
        updatePreview();
      });
    });

    document.getElementById('btnAddEducation')?.addEventListener('click', addEducationRow);
  }

  /* ---------- PDF Export (html2pdf.js) ---------- */
  function initPdfExport() {
    document.getElementById('btnDownload')?.addEventListener('click', exportResumePdf);
    document.getElementById('btnDownloadFooter')?.addEventListener('click', exportResumePdf);
  }

  function getPdfFilename() {
    const date = new Date().toISOString().slice(0, 10);
    return `resume-${date}.pdf`;
  }

  function setExportLoading(loading) {
    isExporting = loading;
    const buttons = [document.getElementById('btnDownload'), document.getElementById('btnDownloadFooter')];
    buttons.forEach((btn) => {
      if (!btn) return;
      btn.disabled = loading;
      if (loading) {
        btn.dataset.originalHtml = btn.innerHTML;
        btn.innerHTML = '<span class="spinner-border spinner-border-sm me-2" role="status"></span> Exporting...';
      } else if (btn.dataset.originalHtml) {
        btn.innerHTML = btn.dataset.originalHtml;
      }
    });
    if (window.showLoading) showLoading(loading);
  }

  function exportResumePdf() {
    if (isExporting) return;

    const source = document.getElementById('resumePreview');
    if (!source) return;

    if (typeof html2pdf === 'undefined') {
      if (window.showToast) showToast('PDF library is loading. Please try again.', 'info');
      return;
    }

    setExportLoading(true);

    const clone = source.cloneNode(true);
    clone.id = 'resumePreviewExport';
    clone.style.width = '210mm';
    clone.style.maxWidth = '210mm';
    clone.style.background = '#ffffff';
    clone.style.color = '#0f172a';
    clone.style.padding = '20px';
    clone.style.boxShadow = 'none';
    clone.style.border = 'none';
    clone.style.position = 'absolute';
    clone.style.left = '-9999px';
    clone.style.top = '0';

    clone.querySelectorAll('.text-primary').forEach((el) => {
      el.style.color = '#4F46E5';
    });
    clone.querySelectorAll('.badge').forEach((el) => {
      el.style.background = '#f1f5f9';
      el.style.color = '#0f172a';
    });

    document.body.appendChild(clone);

    const opt = {
      margin: [10, 10, 10, 10],
      filename: getPdfFilename(),
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: {
        scale: 2,
        useCORS: true,
        letterRendering: true,
        logging: false,
      },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
      pagebreak: { mode: ['avoid-all', 'css', 'legacy'] },
    };

    html2pdf()
      .set(opt)
      .from(clone)
      .save()
      .then(() => {
        document.body.removeChild(clone);
        setExportLoading(false);
        if (window.showToast) showToast('Resume downloaded successfully as PDF.');
      })
      .catch((err) => {
        console.error(err);
        if (clone.parentNode) document.body.removeChild(clone);
        setExportLoading(false);
        if (window.showToast) showToast('PDF export failed. Please try again.', 'info');
      });
  }

  function addEducationRow() {
    const school = document.getElementById('eduSchool')?.value.trim();
    const degree = document.getElementById('eduDegree')?.value.trim();
    const year = document.getElementById('eduYear')?.value.trim();
    if (!school || !degree) return;
    formData.education.push({ school, degree, year });
    document.getElementById('eduSchool').value = '';
    document.getElementById('eduDegree').value = '';
    document.getElementById('eduYear').value = '';
    renderEducationList();
    updatePreview();
  }

  function renderEducationList() {
    const list = document.getElementById('educationList');
    if (!list) return;
    list.innerHTML = formData.education
      .map(
        (e, i) => `
      <li class="list-group-item d-flex justify-content-between align-items-center">
        <span><strong>${e.degree}</strong> — ${e.school} ${e.year ? `(${e.year})` : ''}</span>
        <button type="button" class="btn btn-sm btn-link text-danger" data-remove-edu="${i}">Remove</button>
      </li>`
      )
      .join('');
    list.querySelectorAll('[data-remove-edu]').forEach((btn) => {
      btn.addEventListener('click', () => {
        formData.education.splice(parseInt(btn.dataset.removeEdu, 10), 1);
        renderEducationList();
        updatePreview();
      });
    });
  }

  function updatePreview() {
    const el = document.getElementById('resumePreview');
    if (!el) return;

    const name = formData.fullName || 'Your Name';
    const contact = [formData.email, formData.phone, formData.location].filter(Boolean).join(' · ') || 'email@example.com';
    const eduHtml =
      formData.education.length > 0
        ? formData.education.map((e) => `<li><strong>${e.degree}</strong>, ${e.school} ${e.year ? `— ${e.year}` : ''}</li>`).join('')
        : '<li class="text-muted">Add education in Step 2</li>';

    const skills = formData.skills
      ? formData.skills.split(',').map((s) => `<span class="badge bg-light text-dark me-1 mb-1">${s.trim()}</span>`).join('')
      : '<span class="text-muted small">Add skills in Step 3</span>';

    el.innerHTML = `
      <header class="mb-4">
        <h1 class="h3 fw-bold mb-1">${escapeHtml(name)}</h1>
        <p class="text-secondary small mb-0">${escapeHtml(contact)}</p>
      </header>
      ${formData.summary ? `<section class="mb-3"><h2 class="h6 text-uppercase text-primary fw-bold">Summary</h2><p class="small mb-0">${escapeHtml(formData.summary)}</p></section>` : ''}
      <section class="mb-3">
        <h2 class="h6 text-uppercase text-primary fw-bold">Education</h2>
        <ul class="small mb-0 ps-3">${eduHtml}</ul>
      </section>
      <section class="mb-3">
        <h2 class="h6 text-uppercase text-primary fw-bold">Skills</h2>
        <div>${skills}</div>
      </section>
      ${formData.projects ? `<section class="mb-3"><h2 class="h6 text-uppercase text-primary fw-bold">Projects</h2><p class="small mb-0" style="white-space: pre-line;">${escapeHtml(formData.projects)}</p></section>` : ''}
      ${formData.experience ? `<section><h2 class="h6 text-uppercase text-primary fw-bold">Experience</h2><p class="small mb-0" style="white-space: pre-line;">${escapeHtml(formData.experience)}</p></section>` : ''}
    `;
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }
})();
