/**
 * Analytics Dashboard - CSV upload, dynamic Chart.js, data table
 */
(function () {
  'use strict';

  const STORAGE_CSV = 'awh-analytics-csv';
  const STORAGE_FILENAME = 'awh-analytics-filename';

  const SAMPLE_CSV = `Month,Revenue,Users,Expenses,Conversion,Growth
Jan,42000,10200,28000,4.2,18
Feb,48500,11000,29500,4.5,20
Mar,51200,11500,30100,4.6,21
Apr,55800,12100,31800,4.7,22
May,61200,12400,32500,4.8,23
Jun,68400,12840,33200,4.8,24`;

  let charts = {};
  let dataset = null;
  let numericColumns = [];
  let labelColumn = null;
  let staticTableInitialized = false;

  document.addEventListener('DOMContentLoaded', () => {
    if (typeof Chart === 'undefined') return;
    initCsvUpload();
    initDataTable();

    const stored = localStorage.getItem(STORAGE_CSV);
    if (stored) {
      try {
        applyDataset(stored, localStorage.getItem(STORAGE_FILENAME) || 'saved-dataset.csv', false);
      } catch (e) {
        console.warn(e);
        loadSampleData(false);
      }
    } else {
      loadSampleData(false);
    }
  });

  /* ---------- CSV Parsing ---------- */
  function parseCSV(text) {
    const trimmed = text.trim();
    if (!trimmed) throw new Error('CSV file is empty.');

    const lines = trimmed.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length < 2) {
      throw new Error('CSV must include a header row and at least one data row.');
    }

    const headers = parseCSVLine(lines[0]);
    if (headers.length < 2) {
      throw new Error('CSV must contain at least two columns.');
    }

    const rows = [];
    for (let i = 1; i < lines.length; i++) {
      const values = parseCSVLine(lines[i]);
      if (values.every((v) => v === '')) continue;
      const row = {};
      headers.forEach((h, idx) => {
        row[h] = values[idx] !== undefined ? values[idx] : '';
      });
      rows.push(row);
    }

    if (rows.length === 0) throw new Error('No valid data rows found in CSV.');

    return { headers, rows };
  }

  function parseCSVLine(line) {
    const result = [];
    let current = '';
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        result.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    result.push(current.trim());
    return result;
  }

  function parseNumeric(value) {
    if (value === null || value === undefined || value === '') return NaN;
    const n = parseFloat(String(value).replace(/[$,%\s]/g, ''));
    return n;
  }

  function detectNumericColumns(headers, rows) {
    return headers.filter((header) => {
      const values = rows.map((r) => r[header]).filter((v) => v !== '' && v != null);
      if (values.length === 0) return false;
      const numericCount = values.filter((v) => !isNaN(parseNumeric(v))).length;
      return numericCount / values.length >= 0.8;
    });
  }

  function detectLabelColumn(headers, numericCols) {
    const nonNumeric = headers.filter((h) => !numericCols.includes(h));
    if (nonNumeric.length > 0) return nonNumeric[0];
    return headers[0];
  }

  function columnStats(header, rows) {
    const values = rows.map((r) => parseNumeric(r[header])).filter((n) => !isNaN(n));
    if (values.length === 0) {
      return { count: 0, mean: '-', min: '-', max: '-', sum: '-' };
    }
    const sum = values.reduce((a, b) => a + b, 0);
    const mean = sum / values.length;
    return {
      count: values.length,
      mean: formatNumber(mean),
      min: formatNumber(Math.min(...values)),
      max: formatNumber(Math.max(...values)),
      sum: formatNumber(sum),
    };
  }

  function formatNumber(n) {
    if (Math.abs(n) >= 1000) {
      return n.toLocaleString(undefined, { maximumFractionDigits: 1 });
    }
    return n.toLocaleString(undefined, { maximumFractionDigits: 2 });
  }

  function formatKpiValue(header, value) {
    const h = header.toLowerCase();
    if (h.includes('revenue') || h.includes('expense') || h.includes('amount') || h.includes('sales')) {
      return '$' + formatNumber(value);
    }
    if (h.includes('conversion') || h.includes('growth') || h.includes('rate')) {
      return formatNumber(value) + '%';
    }
    return formatNumber(value);
  }

  /* ---------- UI: Upload ---------- */
  function initCsvUpload() {
    const zone = document.getElementById('csvDropZone');
    const input = document.getElementById('csvFileInput');
    const browseBtn = document.getElementById('csvBrowseBtn');
    const clearBtn = document.getElementById('csvClearBtn');

    if (!zone || !input) return;

    browseBtn?.addEventListener('click', () => input.click());

    input.addEventListener('change', () => {
      const file = input.files?.[0];
      if (file) handleFile(file);
      input.value = '';
    });

    ['dragenter', 'dragover'].forEach((evt) => {
      zone.addEventListener(evt, (e) => {
        e.preventDefault();
        e.stopPropagation();
        zone.classList.add('drag-over');
      });
    });

    ['dragleave', 'drop'].forEach((evt) => {
      zone.addEventListener(evt, (e) => {
        e.preventDefault();
        e.stopPropagation();
        zone.classList.remove('drag-over');
      });
    });

    zone.addEventListener('drop', (e) => {
      const file = e.dataTransfer?.files?.[0];
      if (file) handleFile(file);
    });

    clearBtn?.addEventListener('click', () => {
      localStorage.removeItem(STORAGE_CSV);
      localStorage.removeItem(STORAGE_FILENAME);
      loadSampleData(true);
    });
  }

  function handleFile(file) {
    hideUploadError();

    if (!file.name.toLowerCase().endsWith('.csv')) {
      showUploadError('Please upload a valid .csv file.');
      return;
    }

    showUploadProgress(true);

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = reader.result;
        applyDataset(text, file.name, true);
        showUploadProgress(false);
        showUploadSuccess('Dataset uploaded successfully');
      } catch (err) {
        showUploadProgress(false);
        showUploadError(err.message || 'Invalid CSV file. Please check the format.');
      }
    };
    reader.onerror = () => {
      showUploadProgress(false);
      showUploadError('Could not read the file. Please try again.');
    };
    reader.readAsText(file);
  }

  function showUploadProgress(show) {
    const bar = document.getElementById('csvUploadProgress');
    if (!bar) return;
    bar.classList.toggle('d-none', !show);
    if (show) {
      bar.querySelector('.progress-bar')?.classList.add('animate-progress');
    }
  }

  function showUploadSuccess(message) {
    const el = document.getElementById('csvUploadSuccess');
    if (el) {
      el.textContent = message;
      el.classList.remove('d-none');
    }
    setTimeout(() => el?.classList.add('d-none'), 5000);
  }

  function showUploadError(message) {
    const el = document.getElementById('csvUploadError');
    if (el) {
      el.textContent = message;
      el.classList.remove('d-none');
    }
  }

  function hideUploadError() {
    document.getElementById('csvUploadError')?.classList.add('d-none');
  }

  function updateFilenameDisplay(name, isSample) {
    const el = document.getElementById('csvFileName');
    if (el) {
      el.textContent = isSample ? `${name} (sample)` : name;
      el.classList.remove('d-none');
    }
  }

  /* ---------- Dataset Application ---------- */
  function loadSampleData(showMessage) {
    applyDataset(SAMPLE_CSV, 'sample-analytics.csv', false);
    if (showMessage && window.showToast) {
      showToast('Loaded sample analytics dataset.');
    }
  }

  function applyDataset(csvText, filename, persist) {
    dataset = parseCSV(csvText);
    numericColumns = detectNumericColumns(dataset.headers, dataset.rows);
    labelColumn = detectLabelColumn(dataset.headers, numericColumns);

    if (numericColumns.length === 0) {
      throw new Error('No numeric columns detected. Include columns with numeric values.');
    }

    if (persist) {
      try {
        localStorage.setItem(STORAGE_CSV, csvText);
        localStorage.setItem(STORAGE_FILENAME, filename);
      } catch (e) {
        if (window.showToast) showToast('Dataset loaded but could not save (storage limit).', 'info');
      }
    }

    updateFilenameDisplay(filename, filename.includes('sample'));
    updateKpis();
    updateCharts();
    renderPreviewTable();
    renderColumnStats();
    updateChartTitles();
    hideUploadError();
  }

  function updateChartTitles() {
    const lineTitle = document.getElementById('lineChartTitle');
    const barTitle = document.getElementById('barChartTitle');
    const pieTitle = document.getElementById('pieChartTitle');
    const doughnutTitle = document.getElementById('doughnutChartTitle');

    if (!numericColumns.length) return;
    const primary = numericColumns[0];
    const secondary = numericColumns[1] || primary;

    if (lineTitle) lineTitle.textContent = `${primary}${numericColumns[1] ? ' vs ' + secondary : ''} (Line)`;
    if (barTitle) barTitle.textContent = `${primary} (Bar)`;
    if (pieTitle) pieTitle.textContent = `${primary} Distribution (Pie)`;
    if (doughnutTitle) doughnutTitle.textContent = `${secondary} Share (Doughnut)`;
  }

  function updateKpis() {
    const kpiMap = [
      { id: 'kpiRevenue', keys: ['revenue', 'sales', 'amount'], fallback: 0 },
      { id: 'kpiUsers', keys: ['users', 'user', 'customers', 'visitors'], fallback: 1 },
      { id: 'kpiConversion', keys: ['conversion', 'rate'], fallback: 2 },
      { id: 'kpiGrowth', keys: ['growth'], fallback: 3 },
    ];

    kpiMap.forEach((kpi, index) => {
      const el = document.getElementById(kpi.id);
      if (!el) return;

      let col = numericColumns.find((c) => kpi.keys.some((k) => c.toLowerCase().includes(k)));
      if (!col) col = numericColumns[index] || numericColumns[0];

      const values = dataset.rows.map((r) => parseNumeric(r[col])).filter((n) => !isNaN(n));
      const latest = values[values.length - 1] ?? 0;
      const prev = values[values.length - 2];
      let changeEl = el.parentElement?.querySelector('.change');

      el.textContent = formatKpiValue(col, latest);

      if (changeEl && prev !== undefined && !isNaN(prev) && prev !== 0) {
        const pct = ((latest - prev) / Math.abs(prev)) * 100;
        const positive = pct >= 0;
        changeEl.className = `change ${positive ? 'positive' : 'negative'}`;
        changeEl.textContent = `${positive ? '+' : ''}${pct.toFixed(1)}%`;
      }
    });
  }

  function getChartColors() {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    return {
      text: isDark ? '#94A3B8' : '#64748B',
      grid: isDark ? 'rgba(51, 65, 85, 0.5)' : 'rgba(226, 232, 240, 0.8)',
      primary: '#4F46E5',
      secondary: '#7C3AED',
      accent: '#06B6D4',
      success: '#10B981',
      warning: '#F59E0B',
      palette: ['#4F46E5', '#7C3AED', '#06B6D4', '#10B981', '#F59E0B', '#EF4444'],
    };
  }

  function destroyCharts() {
    Object.keys(charts).forEach((key) => {
      if (charts[key]) {
        charts[key].destroy();
        delete charts[key];
      }
    });
  }

  function getLabels() {
    return dataset.rows.map((r) => String(r[labelColumn] ?? '').slice(0, 24) || '—');
  }

  function getNumericSeries(col) {
    return dataset.rows.map((r) => parseNumeric(r[col]));
  }

  function updateCharts() {
    destroyCharts();
    const c = getChartColors();
    Chart.defaults.font.family = "'Inter', sans-serif";
    Chart.defaults.color = c.text;

    const labels = getLabels();
    const col1 = numericColumns[0];
    const col2 = numericColumns[1] || numericColumns[0];
    const data1 = getNumericSeries(col1);
    const data2 = getNumericSeries(col2);

    const lineCtx = document.getElementById('revenueLineChart');
    if (lineCtx) {
      const datasets = [
        {
          label: col1,
          data: data1,
          borderColor: c.primary,
          backgroundColor: 'rgba(79, 70, 229, 0.1)',
          fill: true,
          tension: 0.4,
        },
      ];
      if (col2 !== col1) {
        datasets.push({
          label: col2,
          data: data2,
          borderColor: c.accent,
          backgroundColor: 'transparent',
          tension: 0.4,
        });
      }
      charts.line = new Chart(lineCtx, {
        type: 'line',
        data: { labels, datasets },
        options: chartOptions(c, true),
      });
    }

    const barCtx = document.getElementById('usersBarChart');
    if (barCtx) {
      charts.bar = new Chart(barCtx, {
        type: 'bar',
        data: {
          labels,
          datasets: [{ label: col1, data: data1, backgroundColor: c.primary, borderRadius: 6 }],
        },
        options: chartOptions(c, true),
      });
    }

    const pieCtx = document.getElementById('trafficPieChart');
    if (pieCtx) {
      charts.pie = new Chart(pieCtx, {
        type: 'pie',
        data: {
          labels,
          datasets: [{ data: data1, backgroundColor: c.palette }],
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'right' } } },
      });
    }

    const doughnutCtx = document.getElementById('planDoughnutChart');
    if (doughnutCtx) {
      charts.doughnut = new Chart(doughnutCtx, {
        type: 'doughnut',
        data: {
          labels,
          datasets: [{ data: data2, backgroundColor: c.palette, borderWidth: 0 }],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '65%',
          plugins: { legend: { position: 'bottom' } },
        },
      });
    }
  }

  function chartOptions(c, showLegend) {
    return {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { position: 'bottom', display: showLegend } },
      scales: {
        y: { grid: { color: c.grid }, beginAtZero: true },
        x: { grid: { display: false } },
      },
    };
  }

  function renderPreviewTable() {
    const table = document.getElementById('csvPreviewTable');
    if (!table || !dataset) return;

    const thead = table.querySelector('thead');
    const tbody = table.querySelector('tbody');
    const maxRows = 10;

    thead.innerHTML = `<tr>${dataset.headers.map((h) => `<th>${escapeHtml(h)}</th>`).join('')}</tr>`;
    tbody.innerHTML = dataset.rows
      .slice(0, maxRows)
      .map(
        (row) =>
          `<tr>${dataset.headers.map((h) => `<td>${escapeHtml(String(row[h] ?? ''))}</td>`).join('')}</tr>`
      )
      .join('');

    const note = document.getElementById('csvPreviewNote');
    if (note) {
      note.textContent =
        dataset.rows.length > maxRows
          ? `Showing ${maxRows} of ${dataset.rows.length} rows`
          : `${dataset.rows.length} rows`;
    }
  }

  function renderColumnStats() {
    const container = document.getElementById('columnStatsBody');
    if (!container || !dataset) return;

    container.innerHTML = numericColumns
      .map((col) => {
        const s = columnStats(col, dataset.rows);
        return `<tr>
          <td class="fw-semibold">${escapeHtml(col)}</td>
          <td>${s.count}</td>
          <td>${s.mean}</td>
          <td>${s.min}</td>
          <td>${s.max}</td>
          <td>${s.sum}</td>
        </tr>`;
      })
      .join('');
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  /* ---------- Static transaction table (preserved) ---------- */
  function initDataTable() {
    const table = document.getElementById('analyticsTable');
    if (!table || staticTableInitialized) return;
    staticTableInitialized = true;

    const tbody = table.querySelector('tbody');
    const rows = Array.from(tbody.querySelectorAll('tr'));
    let sortCol = -1;
    let sortAsc = true;

    const searchInput = document.getElementById('tableSearch');
    const filterSelect = document.getElementById('tableFilter');

    function renderRows(filtered) {
      tbody.innerHTML = '';
      if (filtered.length === 0) {
        tbody.innerHTML =
          '<tr><td colspan="5" class="text-center py-4 text-secondary">No matching records found.</td></tr>';
        return;
      }
      filtered.forEach((row) => tbody.appendChild(row));
    }

    function getFiltered() {
      const q = (searchInput?.value || '').toLowerCase();
      const status = filterSelect?.value || 'all';
      return rows.filter((row) => {
        const text = row.textContent.toLowerCase();
        const matchSearch = !q || text.includes(q);
        const rowStatus = row.dataset.status || '';
        const matchFilter = status === 'all' || rowStatus === status;
        return matchSearch && matchFilter;
      });
    }

    function sortRows(colIndex) {
      const filtered = getFiltered();
      if (sortCol === colIndex) sortAsc = !sortAsc;
      else {
        sortCol = colIndex;
        sortAsc = true;
      }

      filtered.sort((a, b) => {
        const aVal = a.cells[colIndex]?.textContent.trim() || '';
        const bVal = b.cells[colIndex]?.textContent.trim() || '';
        const aNum = parseFloat(aVal.replace(/[$,%]/g, ''));
        const bNum = parseFloat(bVal.replace(/[$,%]/g, ''));
        if (!isNaN(aNum) && !isNaN(bNum)) {
          return sortAsc ? aNum - bNum : bNum - aNum;
        }
        return sortAsc ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
      });

      table.querySelectorAll('th').forEach((th, i) => {
        th.classList.toggle('sorted', i === sortCol);
      });

      renderRows(filtered);
    }

    searchInput?.addEventListener('input', () => renderRows(getFiltered()));
    filterSelect?.addEventListener('change', () => renderRows(getFiltered()));

    table.querySelectorAll('th[data-sort]').forEach((th) => {
      th.addEventListener('click', () => sortRows(parseInt(th.dataset.sort, 10)));
    });
  }
})();
