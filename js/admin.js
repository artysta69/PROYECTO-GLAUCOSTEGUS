// Panel Científico / Admin: KPIs, importación Excel, backfill Meteo y Mar, filtros, tabla, mapa y exportación

import { LOCALIDADES, DEVUELTO_AL_MEDIO, normalizeText } from './data.js';
import {
  loadReports,
  saveReports,
  mergeImportedReports,
  deleteReportById,
  clearDemoReports,
  getMediaRecord,
  saveMediaFiles,
  deduplicateReports,
  removeDuplicateReports,
} from './storage.js?v=24';
import { parseExcelFile, exportReportsToExcel } from './excel.js?v=24';
import { batchBackfillMeteoAndTide } from './meteo.js?v=24';
import { SightingsMap } from './map.js';

export function initAdminDashboard({ onCountChange }) {
  const kpiTotal = document.getElementById('kpi-total');
  const kpiSpecimens = document.getElementById('kpi-specimens');
  const kpiReleased = document.getElementById('kpi-released');
  const kpiMeteo = document.getElementById('kpi-meteo');
  const missingCountEl = document.getElementById('missing-meteo-count');

  const excelInput = document.getElementById('excel-file-input');
  const replaceModeEl = document.getElementById('excel-replace-mode');
  const importFeedback = document.getElementById('excel-import-feedback');

  const backfillBtn = document.getElementById('btn-run-backfill');
  const overwriteModeEl = document.getElementById('backfill-overwrite-mode');
  const progressWrap = document.getElementById('backfill-progress-wrap');
  const progressFill = document.getElementById('backfill-progress-fill');
  const progressText = document.getElementById('backfill-progress-text');

  const exportBtn = document.getElementById('btn-export-excel');
  const clearDemoBtn = document.getElementById('btn-clear-demo');
  const dedupBtn = document.getElementById('btn-dedup-reports');
  const dupCountEl = document.getElementById('dup-count');

  const filterSearch = document.getElementById('filter-search');
  const filterProvincia = document.getElementById('filter-provincia');
  const filterLocalidad = document.getElementById('filter-localidad');
  const filterDevuelto = document.getElementById('filter-devuelto');
  const filterMeteo = document.getElementById('filter-meteo');
  const clearFiltersBtn = document.getElementById('btn-clear-filters');

  const tbody = document.getElementById('reports-tbody');
  const filteredCountEl = document.getElementById('table-filtered-count');

  // Modal de detalle
  const modal = document.getElementById('detail-modal');
  const modalBody = document.getElementById('modal-body');
  const modalTitle = document.getElementById('modal-title');
  const modalDeleteBtn = document.getElementById('modal-delete-btn');
  let activeModalReportId = null;

  let allReports = loadReports();

  // Inicializar filtros
  LOCALIDADES.forEach((loc) => {
    const opt = document.createElement('option');
    opt.value = loc.name;
    opt.textContent = `${loc.name} (${loc.provincia === 'CÁDIZ' ? 'CA' : 'HU'})`;
    filterLocalidad.appendChild(opt);
  });

  DEVUELTO_AL_MEDIO.forEach((optText) => {
    const opt = document.createElement('option');
    opt.value = optText;
    opt.textContent = optText;
    filterDevuelto.appendChild(opt);
  });

  const map = new SightingsMap('sightings-map', (id) => openDetailModal(id));

  // Eventos de filtros
  [filterSearch, filterProvincia, filterLocalidad, filterDevuelto, filterMeteo].forEach((el) => {
    el.addEventListener('input', renderAll);
    el.addEventListener('change', renderAll);
  });

  clearFiltersBtn.addEventListener('click', () => {
    filterSearch.value = '';
    filterProvincia.value = '';
    filterLocalidad.value = '';
    filterDevuelto.value = '';
    filterMeteo.value = '';
    renderAll();
  });

  // Importar Excel histórico
  excelInput.addEventListener('change', async () => {
    const file = excelInput.files?.[0];
    if (!file) return;
    excelInput.value = '';

    importFeedback.className = 'inline-feedback';
    importFeedback.textContent = `Leyendo ${file.name}...`;
    importFeedback.classList.remove('hidden');

    try {
      const result = await parseExcelFile(file, saveMediaFiles);
      allReports = mergeImportedReports(result.reports, replaceModeEl.checked);
      const photoNote = result.totalPhotosFound
        ? ` · 📷 ${result.totalPhotosFound} foto(s)/enlace(s) detectados`
        : '';
      importFeedback.textContent = `Importados ${result.totalRows} registros (${result.matchedColumns} columnas reconocidas${photoNote}). ${result.missingMeteoCount} pendientes de Meteo y Mar.`;
      renderAll();
    } catch (err) {
      importFeedback.className = 'inline-feedback error';
      importFeedback.textContent = `Error al importar: ${err.message || err}`;
    }
  });

  // Ejecutar Backfill masivo de Meteo y Mar
  backfillBtn.addEventListener('click', async () => {
    if (!allReports.length) return;
    const onlyMissing = !overwriteModeEl.checked;

    backfillBtn.disabled = true;
    progressWrap.classList.remove('hidden');
    progressFill.style.width = '0%';
    progressText.textContent = `0 / ${allReports.length}`;

    try {
      const stats = await batchBackfillMeteoAndTide(allReports, {
        onlyMissing,
        onProgress: (done, total) => {
          const pct = Math.round((done / Math.max(1, total)) * 100);
          progressFill.style.width = `${pct}%`;
          progressText.textContent = `${done} / ${total} (${pct}%)`;
        },
      });

      saveReports(allReports);
      progressText.textContent = `Completado: ${stats.updated} actualizados, ${stats.skipped} omitidos${stats.errors ? `, ${stats.errors} con error` : ''}.`;
      renderAll();
    } finally {
      backfillBtn.disabled = false;
    }
  });

  // Exportar a Excel
  exportBtn.addEventListener('click', () => {
    const filtered = getFilteredReports();
    const listToExport = filtered.length ? filtered : allReports;
    if (!listToExport.length) {
      alert('No hay registros para exportar.');
      return;
    }
    exportReportsToExcel(listToExport);
  });

  // Limpiar ejemplos demo
  clearDemoBtn.addEventListener('click', () => {
    allReports = clearDemoReports();
    renderAll();
  });

  // Eliminar duplicados ya guardados
  dedupBtn?.addEventListener('click', () => {
    const res = removeDuplicateReports();
    allReports = res.reports;
    renderAll();
  });

  // Eventos del modal
  document.getElementById('modal-close').addEventListener('click', closeModal);
  document.getElementById('modal-close-btn').addEventListener('click', closeModal);
  document.getElementById('modal-backdrop').addEventListener('click', closeModal);
  modalDeleteBtn.addEventListener('click', () => {
    if (!activeModalReportId) return;
    if (!confirm('¿Seguro que quieres eliminar este registro?')) return;
    allReports = deleteReportById(activeModalReportId);
    closeModal();
    renderAll();
  });

  function refreshFromStorage() {
    allReports = loadReports();
    renderAll();
  }

  function onViewShown() {
    map.refreshSize();
    renderAll();
  }

  function getFilteredReports() {
    const q = normalizeText(filterSearch.value);
    const prov = filterProvincia.value;
    const loc = filterLocalidad.value;
    const dev = filterDevuelto.value;
    const meteo = filterMeteo.value;

    return allReports.filter((r) => {
      if (prov && normalizeText(r.provincia) !== normalizeText(prov)) return false;
      if (loc && normalizeText(r.localidad) !== normalizeText(loc)) return false;
      if (dev && normalizeText(r.devuelto) !== normalizeText(dev)) return false;

      const isComplete = isMeteoComplete(r);
      if (meteo === 'missing' && isComplete) return false;
      if (meteo === 'complete' && !isComplete) return false;

      if (q) {
        const hay = normalizeText(
          `${r.playa} ${r.localidad} ${r.provincia} ${r.nombre} ${r.cebo} ${r.tecnica} ${r.comentarios} ${r.fecha}`
        );
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function renderAll() {
    onCountChange?.(allReports.length);

    // KPIs globales
    const total = allReports.length;
    const specimens = allReports.reduce((acc, r) => acc + parseSpecimenCount(r.ejemplares), 0);
    const released = allReports.filter((r) => {
      const d = normalizeText(r.devuelto);
      return d === 'SI' || d.includes('VIVO');
    }).length;
    const meteoComplete = allReports.filter(isMeteoComplete).length;
    const missingMeteo = total - meteoComplete;

    kpiTotal.textContent = String(total);
    kpiSpecimens.textContent = String(specimens);
    kpiReleased.textContent = total ? `${Math.round((released / total) * 100)}%` : '0%';
    kpiMeteo.textContent = total ? `${Math.round((meteoComplete / total) * 100)}%` : '0%';
    missingCountEl.textContent = String(missingMeteo);

    const hasDemo = allReports.some((r) => r.source === 'demo');
    clearDemoBtn.classList.toggle('hidden', !hasDemo);

    const dupCount = allReports.length - deduplicateReports(allReports).length;
    if (dedupBtn && dupCountEl) {
      dupCountEl.textContent = String(dupCount);
      dedupBtn.classList.toggle('hidden', dupCount === 0);
    }

    const filtered = getFilteredReports();
    filteredCountEl.textContent = String(filtered.length);

    renderTable(filtered);
    map.renderReports(filtered);
  }

  function renderTable(list) {
    if (!list.length) {
      tbody.innerHTML = `
        <tr>
          <td colspan="8" style="text-align:center;padding:30px;color:#5b6b7f;">
            No hay registros que coincidan con los filtros actuales.
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = list
      .map((r) => {
        const badgeClass = getStatusBadgeClass(r.devuelto);
        const mediaCount = (r.media || []).length;
        const meteoOk = isMeteoComplete(r);

        return `
          <tr>
            <td>
              <div class="cell-main">${escapeHtml(r.fecha || '—')}</div>
              <div class="cell-sub">${escapeHtml(r.hora || 'Sin hora')}</div>
            </td>
            <td>
              <div class="cell-main">${escapeHtml(r.playa || '—')}</div>
              <div class="cell-sub">${escapeHtml(r.localidad || '—')} · ${escapeHtml(r.provincia || '—')}</div>
            </td>
            <td>
              <div class="cell-main">${escapeHtml(r.ejemplares || '1')} ej. · ${escapeHtml(r.tamano || '—')}</div>
              <div class="cell-sub">${escapeHtml(r.sexo || 'Sin det.')}${r.marcaVisual === 'SI' ? ' · 🏷️ Marca' : ''}${mediaCount ? ` · 📷 ${mediaCount}` : ''}</div>
            </td>
            <td>
              <span class="status-badge ${badgeClass}">${escapeHtml(r.devuelto || 'Sin dato')}</span>
            </td>
            <td>
              ${
                r.direccionViento || r.intensidadViento
                  ? `<div class="cell-main">${escapeHtml(r.direccionViento || '—')}</div><div class="cell-sub">${escapeHtml(r.intensidadViento || '—')}</div>`
                  : `<span class="status-badge badge-amber">Pendiente</span>`
              }
            </td>
            <td>
              ${
                r.momentoMarea || r.coeficiente
                  ? `<div class="cell-main">${escapeHtml(r.momentoMarea || '—')}</div><div class="cell-sub">Coef. ${escapeHtml(r.coeficiente || '—')}</div>`
                  : `<span class="status-badge badge-amber">Pendiente</span>`
              }
            </td>
            <td>
              <div class="cell-main">${escapeHtml(r.tecnica || '—')}</div>
              <div class="cell-sub">${escapeHtml(r.cebo || '—')}</div>
            </td>
            <td>
              <button type="button" class="btn btn-outline btn-sm" data-view-id="${escapeHtml(r.id)}">
                ${meteoOk ? 'Ver' : 'Ver / Revisar'}
              </button>
            </td>
          </tr>
        `;
      })
      .join('');

    tbody.querySelectorAll('[data-view-id]').forEach((btn) => {
      btn.addEventListener('click', () => openDetailModal(btn.dataset.viewId));
    });
  }

  async function openDetailModal(id) {
    const r = allReports.find((item) => item.id === id);
    if (!r) return;
    activeModalReportId = id;
    modalTitle.textContent = `${r.playa || 'Avistamiento'} — ${r.localidad || ''} (${r.fecha || ''})`;

    const items = [
      ['Fecha y Hora', `${r.fecha || '—'} ${r.hora || ''}`],
      ['Provincia / Localidad', `${r.provincia || '—'} · ${r.localidad || '—'}`],
      ['Playa', r.playa || '—'],
      ['Coordenadas GPS', r.latitud && r.longitud ? `${Number(r.latitud).toFixed(5)}, ${Number(r.longitud).toFixed(5)}` : 'Aproximada por localidad'],
      ['Ejemplares / Talla', `${r.ejemplares || '—'} · ${r.tamano || '—'}`],
      ['Sexo / Marca visual', `${r.sexo || '—'} · Marca: ${r.marcaVisual || '—'}`],
      ['Devuelto al medio', r.devuelto || '—'],
      ['Dirección viento', r.direccionViento || 'Sin calcular'],
      ['Intensidad viento', r.intensidadViento || 'Sin calcular'],
      ['Momento marea', r.momentoMarea || 'Sin calcular'],
      ['Coeficiente', r.coeficiente || 'Sin calcular'],
      ['Claridad del agua', r.claridadAgua || '—'],
      ['Técnica / Arte', r.tecnica || '—'],
      ['Cebo usado', r.cebo || '—'],
      ['Línea y gameta', r.linea || '—'],
      ['Anzuelo', r.anzuelo || '—'],
      ['Contacto', `${r.nombre || 'Anónimo'}${r.telefono ? ` · ${r.telefono}` : ''}`],
    ];

    modalBody.innerHTML = `
      <div class="detail-grid">
        ${items
          .map(
            ([label, val]) => `
            <div class="detail-item">
              <span>${escapeHtml(label)}</span>
              <strong>${escapeHtml(val)}</strong>
            </div>
          `
          )
          .join('')}
      </div>
      ${
        r.comentarios
          ? `<div class="detail-item" style="margin-bottom:14px;"><span>Comentarios</span><strong>${escapeHtml(r.comentarios)}</strong></div>`
          : ''
      }
      <div id="modal-media-section"></div>
    `;

    modal.classList.remove('hidden');

    // Cargar fotos/vídeos guardados en IndexedDB o URL remota
    if (r.media && r.media.length) {
      const mediaSection = document.getElementById('modal-media-section');
      mediaSection.innerHTML = `<h4 style="margin:0 0 8px;color:#d7a64c;">Fotos y vídeos adjuntos (${r.media.length})</h4><div class="detail-media-grid" id="modal-media-grid"></div>`;
      const grid = document.getElementById('modal-media-grid');

      for (const ref of r.media) {
        let src = ref.remoteUrl || '';
        const openHref = ref.originalUrl || src;
        if (!src && ref.id) {
          const rec = await getMediaRecord(ref.id);
          if (rec?.blob) src = URL.createObjectURL(rec.blob);
        }
        if (!src) continue;
        const el =
          ref.kind === 'video'
            ? `<video src="${src}" controls playsinline></video>`
            : `<a href="${escapeHtml(openHref || src)}" target="_blank" rel="noopener" title="Abrir imagen original"><img src="${escapeHtml(src)}" alt="${escapeHtml(ref.name)}" loading="lazy" /></a>`;
        grid.insertAdjacentHTML('beforeend', el);
      }
    }
  }

  function closeModal() {
    modal.classList.add('hidden');
    activeModalReportId = null;
  }

  // Render inicial
  renderAll();

  return {
    refreshFromStorage,
    onViewShown,
  };
}

function isMeteoComplete(r) {
  return Boolean(r.direccionViento && r.intensidadViento && r.coeficiente && (!r.hora || r.momentoMarea));
}

function parseSpecimenCount(val) {
  const n = parseInt(val, 10);
  return Number.isNaN(n) ? 1 : n;
}

function getStatusBadgeClass(devuelto) {
  const norm = normalizeText(devuelto);
  if (norm === 'SI' || norm.includes('VIVO')) return 'badge-green';
  if (norm.includes('MUERTO')) return 'badge-red';
  if (norm === 'NO') return 'badge-amber';
  return 'badge-neutral';
}

function escapeHtml(str) {
  return String(str || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
