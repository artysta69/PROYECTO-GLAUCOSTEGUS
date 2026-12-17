// Generador interactivo de gráficos científicos (individual y comparativo de 2 campos)
// Usa Chart.js (CDN) sobre los registros filtrados del Panel Científico.

import { TAMANOS_APROXIMADOS, MOMENTOS_MAREA, DIRECCIONES_VIENTO, normalizeCebo } from './data.js?v=70';
import { getLang } from './i18n.js?v=70';

const MONTHS_ES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const PALETTE = [
  '#38bdf8', // cyan
  '#d7a64c', // gold
  '#34d399', // emerald
  '#f87171', // coral red
  '#a78bfa', // violet
  '#fb923c', // orange
  '#2dd4bf', // teal
  '#f472b6', // pink
  '#facc15', // yellow
  '#60a5fa', // sky blue
  '#4ade80', // lime green
  '#e879f9', // fuchsia
];

export const CHART_FIELDS = [
  { key: 'mes', es: 'Mes del año', en: 'Month of year' },
  { key: 'anio', es: 'Año', en: 'Year' },
  { key: 'horaTramo', es: 'Franja horaria', en: 'Time of day' },
  { key: 'provincia', es: 'Provincia', en: 'Province' },
  { key: 'localidad', es: 'Localidad', en: 'Town / Locality' },
  { key: 'playa', es: 'Playa (Top 15)', en: 'Beach (Top 15)' },
  { key: 'tamano', es: 'Tamaño aproximado', en: 'Approximate length' },
  { key: 'sexo', es: 'Sexo', en: 'Sex' },
  { key: 'ejemplares', es: 'Número de ejemplares', en: 'Number of specimens' },
  { key: 'marcaVisual', es: 'Marca visual', en: 'Visual tag' },
  { key: 'devuelto', es: 'Devuelto al medio', en: 'Returned to sea' },
  { key: 'direccionViento', es: 'Dirección del viento', en: 'Wind direction' },
  { key: 'intensidadViento', es: 'Intensidad del viento', en: 'Wind strength' },
  { key: 'claridadAgua', es: 'Claridad del agua', en: 'Water clarity' },
  { key: 'momentoMarea', es: 'Momento de la marea', en: 'Tide state' },
  { key: 'coeficienteTramo', es: 'Coeficiente de marea', en: 'Tide coefficient' },
  { key: 'tecnica', es: 'Técnica o arte de pesca', en: 'Fishing technique / gear' },
  { key: 'cebo', es: 'Cebo usado', en: 'Bait used' },
];

function extractFieldValue(r, fieldKey, isEn) {
  const missing = isEn ? 'Unspecified' : 'Sin dato';
  switch (fieldKey) {
    case 'mes': {
      const m = String(r.fecha || '').match(/^\d{4}-(\d{2})-/);
      if (!m) return missing;
      const idx = parseInt(m[1], 10) - 1;
      if (idx < 0 || idx > 11) return missing;
      return (isEn ? MONTHS_EN : MONTHS_ES)[idx];
    }
    case 'anio': {
      const m = String(r.fecha || '').match(/^(\d{4})-/);
      return m ? m[1] : missing;
    }
    case 'horaTramo': {
      const m = String(r.hora || '').match(/^(\d{1,2}):/);
      if (!m) return missing;
      const h = parseInt(m[1], 10);
      if (h < 6) return isEn ? 'Night (00–06h)' : 'Madrugada (00–06h)';
      if (h < 12) return isEn ? 'Morning (06–12h)' : 'Mañana (06–12h)';
      if (h < 18) return isEn ? 'Afternoon (12–18h)' : 'Tarde (12–18h)';
      return isEn ? 'Evening (18–24h)' : 'Noche (18–24h)';
    }
    case 'coeficienteTramo': {
      const c = parseInt(r.coeficiente, 10);
      if (Number.isNaN(c)) return missing;
      if (c < 45) return isEn ? 'Neap (<45)' : 'Marea muerta (<45)';
      if (c < 70) return isEn ? 'Moderate (45–69)' : 'Media (45–69)';
      if (c < 90) return isEn ? 'High (70–89)' : 'Alta (70–89)';
      return isEn ? 'Spring (≥90)' : 'Marea viva (≥90)';
    }
    case 'cebo': {
      const normalized = normalizeCebo(r.cebo);
      return normalized || missing;
    }
    default: {
      const raw = String(r[fieldKey] || '').trim();
      return raw || missing;
    }
  }
}

function sortCategories(fieldKey, entries, isEn) {
  const missing = isEn ? 'Unspecified' : 'Sin dato';

  if (fieldKey === 'mes') {
    const order = isEn ? MONTHS_EN : MONTHS_ES;
    return entries.sort((a, b) => {
      const ia = order.indexOf(a[0]);
      const ib = order.indexOf(b[0]);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });
  }
  if (fieldKey === 'anio') {
    return entries.sort((a, b) => {
      if (a[0] === missing) return 1;
      if (b[0] === missing) return -1;
      return a[0].localeCompare(b[0]);
    });
  }
  if (fieldKey === 'horaTramo') {
    const order = isEn
      ? ['Night (00–06h)', 'Morning (06–12h)', 'Afternoon (12–18h)', 'Evening (18–24h)']
      : ['Madrugada (00–06h)', 'Mañana (06–12h)', 'Tarde (12–18h)', 'Noche (18–24h)'];
    return entries.sort((a, b) => {
      const ia = order.indexOf(a[0]);
      const ib = order.indexOf(b[0]);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });
  }
  if (fieldKey === 'coeficienteTramo') {
    const order = isEn
      ? ['Neap (<45)', 'Moderate (45–69)', 'High (70–89)', 'Spring (≥90)']
      : ['Marea muerta (<45)', 'Media (45–69)', 'Alta (70–89)', 'Marea viva (≥90)'];
    return entries.sort((a, b) => {
      const ia = order.indexOf(a[0]);
      const ib = order.indexOf(b[0]);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });
  }
  if (fieldKey === 'tamano') {
    return entries.sort((a, b) => {
      const ia = TAMANOS_APROXIMADOS.indexOf(a[0]);
      const ib = TAMANOS_APROXIMADOS.indexOf(b[0]);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      if (a[0] === missing) return 1;
      if (b[0] === missing) return -1;
      return b[1] - a[1];
    });
  }
  if (fieldKey === 'momentoMarea') {
    return entries.sort((a, b) => {
      const ia = MOMENTOS_MAREA.indexOf(a[0]);
      const ib = MOMENTOS_MAREA.indexOf(b[0]);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return b[1] - a[1];
    });
  }
  if (fieldKey === 'direccionViento') {
    return entries.sort((a, b) => {
      const ia = DIRECCIONES_VIENTO.indexOf(a[0]);
      const ib = DIRECCIONES_VIENTO.indexOf(b[0]);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return b[1] - a[1];
    });
  }

  // Por defecto: mayor frecuencia primero, "Sin dato" al final
  entries.sort((a, b) => {
    if (a[0] === missing) return 1;
    if (b[0] === missing) return -1;
    return b[1] - a[1];
  });

  if (fieldKey === 'playa' && entries.length > 15) {
    return entries.slice(0, 15);
  }
  return entries;
}

function getMetricWeight(r, metric) {
  if (metric === 'specimens') {
    const n = parseInt(r.ejemplares, 10);
    return Number.isNaN(n) ? 1 : n;
  }
  return 1;
}

export function initChartsPanel() {
  const field1El = document.getElementById('chart-field-1');
  const field2El = document.getElementById('chart-field-2');
  const typeEl = document.getElementById('chart-type');
  const metricEl = document.getElementById('chart-metric');
  const downloadBtn = document.getElementById('btn-chart-download');
  const canvas = document.getElementById('analytics-chart-canvas');
  const emptyEl = document.getElementById('analytics-chart-empty');
  const summaryEl = document.getElementById('analytics-chart-summary');

  if (!field1El || !field2El || !canvas) {
    return { update: () => {} };
  }

  let chartInstance = null;
  let lastReports = [];

  function populateFieldSelects() {
    const isEn = getLang() === 'en';
    const prev1 = field1El.value || 'mes';
    const prev2 = field2El.value || '';

    field1El.innerHTML = CHART_FIELDS.map(
      (f) => `<option value="${f.key}">${isEn ? f.en : f.es}</option>`
    ).join('');
    field1El.value = prev1;

    field2El.innerHTML =
      `<option value="">${isEn ? '— None (single field) —' : '— Ninguno (gráfico individual) —'}</option>` +
      CHART_FIELDS.map((f) => `<option value="${f.key}">${isEn ? f.en : f.es}</option>`).join('');
    field2El.value = prev2;

    if (metricEl) {
      const prevM = metricEl.value || 'records';
      metricEl.innerHTML = isEn
        ? `<option value="records">Sightings (count)</option><option value="specimens">Specimens (sum)</option>`
        : `<option value="records">Avistamientos (registros)</option><option value="specimens">Ejemplares (suma)</option>`;
      metricEl.value = prevM;
    }

    syncChartTypeOptions();
  }

  function syncChartTypeOptions() {
    if (!typeEl) return;
    const isEn = getLang() === 'en';
    const hasCompare = Boolean(field2El.value && field2El.value !== field1El.value);
    const prev = typeEl.value;

    if (hasCompare) {
      typeEl.innerHTML = isEn
        ? `<option value="bar">Grouped bars</option><option value="stacked">Stacked bars</option><option value="horizontalStacked">Horizontal stacked</option><option value="line">Multi-line</option>`
        : `<option value="bar">Barras agrupadas</option><option value="stacked">Barras apiladas</option><option value="horizontalStacked">Barras horizontales apiladas</option><option value="line">Líneas comparativas</option>`;
      if (['bar', 'stacked', 'horizontalStacked', 'line'].includes(prev)) {
        typeEl.value = prev;
      }
    } else {
      typeEl.innerHTML = isEn
        ? `<option value="bar">Vertical bars</option><option value="horizontalBar">Horizontal bars</option><option value="line">Line chart</option><option value="doughnut">Doughnut</option>`
        : `<option value="bar">Barras verticales</option><option value="horizontalBar">Barras horizontales</option><option value="line">Líneas</option><option value="doughnut">Circular (Donut)</option>`;
      if (['bar', 'horizontalBar', 'line', 'doughnut'].includes(prev)) {
        typeEl.value = prev;
      }
    }
  }

  function renderChart(reports) {
    lastReports = reports || [];
    const isEn = getLang() === 'en';

    if (typeof window.Chart === 'undefined') {
      if (emptyEl) {
        emptyEl.textContent = isEn ? 'Chart library is loading...' : 'Cargando librería de gráficos...';
        emptyEl.classList.remove('hidden');
      }
      return;
    }

    if (!lastReports.length) {
      if (chartInstance) {
        chartInstance.destroy();
        chartInstance = null;
      }
      if (emptyEl) {
        emptyEl.textContent = isEn
          ? 'No records match the current filters.'
          : 'No hay registros que coincidan con los filtros actuales.';
        emptyEl.classList.remove('hidden');
      }
      if (summaryEl) summaryEl.textContent = '';
      return;
    }

    emptyEl?.classList.add('hidden');

    const f1 = field1El.value || 'mes';
    const f2 = field2El.value && field2El.value !== f1 ? field2El.value : '';
    const chartMode = typeEl?.value || 'bar';
    const metric = metricEl?.value || 'records';

    const f1Label = CHART_FIELDS.find((f) => f.key === f1)?.[isEn ? 'en' : 'es'] || f1;
    const f2Label = f2 ? CHART_FIELDS.find((f) => f.key === f2)?.[isEn ? 'en' : 'es'] || f2 : '';
    const metricLabel =
      metric === 'specimens'
        ? isEn
          ? 'Specimens'
          : 'Ejemplares'
        : isEn
          ? 'Sightings'
          : 'Registros';

    if (summaryEl) {
      summaryEl.textContent = f2
        ? `${f1Label} × ${f2Label} · ${lastReports.length} ${isEn ? 'records' : 'registros'}`
        : `${f1Label} · ${lastReports.length} ${isEn ? 'records' : 'registros'}`;
    }

    // Calcular totales del campo 1
    const totals1 = new Map();
    for (const r of lastReports) {
      const k1 = extractFieldValue(r, f1, isEn);
      totals1.set(k1, (totals1.get(k1) || 0) + getMetricWeight(r, metric));
    }
    const sorted1 = sortCategories(f1, Array.from(totals1.entries()), isEn);
    const labels = sorted1.map((e) => e[0]);

    let chartJsType = 'bar';
    let indexAxis = 'x';
    let stacked = false;

    if (chartMode === 'horizontalBar') {
      chartJsType = 'bar';
      indexAxis = 'y';
    } else if (chartMode === 'horizontalStacked') {
      chartJsType = 'bar';
      indexAxis = 'y';
      stacked = true;
    } else if (chartMode === 'stacked') {
      chartJsType = 'bar';
      stacked = true;
    } else if (chartMode === 'line') {
      chartJsType = 'line';
    } else if (chartMode === 'doughnut' && !f2) {
      chartJsType = 'doughnut';
    }

    let datasets = [];

    if (!f2) {
      const values = sorted1.map((e) => e[1]);
      const bgColors =
        chartJsType === 'doughnut'
          ? labels.map((_, i) => PALETTE[i % PALETTE.length])
          : chartJsType === 'line'
            ? 'rgba(56, 189, 248, 0.22)'
            : labels.map((_, i) => (i === 0 && f1 !== 'mes' && f1 !== 'anio' ? '#d7a64c' : 'rgba(56, 189, 248, 0.78)'));
      const borderColors =
        chartJsType === 'doughnut'
          ? '#0e2231'
          : chartJsType === 'line'
            ? '#38bdf8'
            : labels.map((_, i) => (i === 0 && f1 !== 'mes' && f1 !== 'anio' ? '#f3cd7e' : '#7dd3fc'));

      datasets = [
        {
          label: metricLabel,
          data: values,
          backgroundColor: bgColors,
          borderColor: borderColors,
          borderWidth: chartJsType === 'line' ? 2.5 : 1.5,
          borderRadius: chartJsType === 'bar' ? 6 : 0,
          tension: 0.3,
          fill: chartJsType === 'line',
          pointRadius: chartJsType === 'line' ? 4 : 0,
          pointBackgroundColor: '#d7a64c',
        },
      ];
    } else {
      // Comparación de 2 campos (tabla cruzada f1 x f2)
      const totals2 = new Map();
      const matrix = new Map();
      for (const r of lastReports) {
        const k1 = extractFieldValue(r, f1, isEn);
        if (!labels.includes(k1)) continue;
        const k2 = extractFieldValue(r, f2, isEn);
        const w = getMetricWeight(r, metric);
        totals2.set(k2, (totals2.get(k2) || 0) + w);
        const cellKey = `${k1}|||${k2}`;
        matrix.set(cellKey, (matrix.get(cellKey) || 0) + w);
      }

      // Limitar a las 10 series principales del campo 2 para mantener legibilidad
      let series2 = sortCategories(f2, Array.from(totals2.entries()), isEn).map((e) => e[0]);
      if (series2.length > 10) {
        series2 = series2.slice(0, 10);
      }

      datasets = series2.map((s2, idx) => {
        const color = PALETTE[idx % PALETTE.length];
        return {
          label: s2,
          data: labels.map((k1) => matrix.get(`${k1}|||${s2}`) || 0),
          backgroundColor: chartJsType === 'line' ? `${color}33` : `${color}cc`,
          borderColor: color,
          borderWidth: chartJsType === 'line' ? 2.5 : 1.2,
          borderRadius: chartJsType === 'bar' ? 4 : 0,
          tension: 0.28,
          fill: false,
          pointRadius: chartJsType === 'line' ? 3.5 : 0,
        };
      });
    }

    if (chartInstance) {
      chartInstance.destroy();
    }

    const isDoughnut = chartJsType === 'doughnut';
    chartInstance = new window.Chart(canvas.getContext('2d'), {
      type: chartJsType,
      data: { labels, datasets },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        indexAxis,
        interaction: {
          mode: isDoughnut ? 'nearest' : 'index',
          intersect: isDoughnut,
        },
        plugins: {
          legend: {
            display: Boolean(f2) || isDoughnut,
            position: isDoughnut ? 'right' : 'top',
            labels: {
              color: '#dbeaf2',
              boxWidth: 12,
              padding: 12,
              font: { family: 'Inter, sans-serif', size: 11.5 },
            },
          },
          tooltip: {
            backgroundColor: 'rgba(11, 28, 41, 0.95)',
            titleColor: '#f6d89c',
            bodyColor: '#ffffff',
            borderColor: 'rgba(215, 166, 76, 0.45)',
            borderWidth: 1,
            padding: 10,
          },
        },
        scales: isDoughnut
          ? {}
          : {
              x: {
                stacked,
                ticks: {
                  color: '#c9e0ec',
                  font: { size: 11 },
                  maxRotation: 40,
                },
                grid: { color: 'rgba(130, 206, 224, 0.1)' },
              },
              y: {
                stacked,
                beginAtZero: true,
                ticks: {
                  color: '#c9e0ec',
                  precision: 0,
                  font: { size: 11 },
                },
                grid: { color: 'rgba(130, 206, 224, 0.12)' },
              },
            },
      },
    });
  }

  field1El.addEventListener('change', () => {
    syncChartTypeOptions();
    renderChart(lastReports);
  });
  field2El.addEventListener('change', () => {
    syncChartTypeOptions();
    renderChart(lastReports);
  });
  typeEl?.addEventListener('change', () => renderChart(lastReports));
  metricEl?.addEventListener('change', () => renderChart(lastReports));

  downloadBtn?.addEventListener('click', () => {
    if (!chartInstance) return;
    // Fondo oscuro oceánico al exportar PNG para que no salga transparente
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = canvas.width;
    exportCanvas.height = canvas.height;
    const ctx = exportCanvas.getContext('2d');
    ctx.fillStyle = '#0e2231';
    ctx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
    ctx.drawImage(canvas, 0, 0);

    const link = document.createElement('a');
    const f1 = field1El.value || 'grafico';
    const f2 = field2El.value ? `_vs_${field2El.value}` : '';
    link.download = `glaucostegus-${f1}${f2}.png`;
    link.href = exportCanvas.toDataURL('image/png');
    link.click();
  });

  window.addEventListener('glaucostegus:langchange', () => {
    populateFieldSelects();
    renderChart(lastReports);
  });

  populateFieldSelects();

  return {
    update: renderChart,
  };
}
