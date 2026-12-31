// Panel Científico / Admin: KPIs, importación Excel, backfill Meteo y Mar, filtros, tabla, mapa y exportación

import {
  LOCALIDADES,
  DEVUELTO_AL_MEDIO,
  DIRECCIONES_VIENTO,
  INTENSIDADES_VIENTO,
  CLARIDAD_AGUA,
  MOMENTOS_MAREA,
  TECNICAS_PESCA,
  CEBOS_USADOS,
  SEXOS,
  MARCA_VISUAL,
  NUMERO_EJEMPLARES,
  TAMANOS_APROXIMADOS,
  normalizeText,
} from './data.js?v=91';
import {
  loadReports,
  saveReports,
  mergeImportedReports,
  updateReportById,
  deleteReportById,
  clearDemoReports,
  getMediaRecord,
  saveMediaFiles,
  deduplicateReports,
  findDuplicateGroups,
  loadNotDuplicatePairs,
  markGroupAsNotDuplicates,
  removeDuplicateReports,
  upsertReportsToSupabase,
  deleteReportFromSupabase,
  clearAllSupabaseSightings,
} from './storage.js?v=97';
import { parseExcelFile, exportReportsToExcel } from './excel.js?v=91';
import { batchBackfillMeteoAndTide, fetchMeteoAndTide } from './meteo.js?v=91';
import { SightingsMap } from './map.js?v=91';
import { initChartsPanel } from './charts.js?v=91';
import { t, getLang } from './i18n.js?v=97';
import { SUPABASE_CONFIG, getPublicHeaders, isSupabaseConfigured } from './supabase-config.js?v=95';

export function initAdminDashboard({ onCountChange }) {
  const kpiTotal = document.getElementById('kpi-total');
  const kpiSpecimens = document.getElementById('kpi-specimens');
  const kpiReleased = document.getElementById('kpi-released');
  const kpiMeteo = document.getElementById('kpi-meteo');
  const missingCountEl = document.getElementById('missing-meteo-count');

  const excelInput = document.getElementById('excel-file-input');
  const replaceModeEl = document.getElementById('excel-replace-mode');
  const deleteAllReportsBtn = document.getElementById('btn-delete-all-reports');
  const importFeedback = document.getElementById('excel-import-feedback');

  const backfillBtn = document.getElementById('btn-run-backfill');
  const overwriteModeEl = document.getElementById('backfill-overwrite-mode');
  const progressWrap = document.getElementById('backfill-progress-wrap');
  const progressFill = document.getElementById('backfill-progress-fill');
  const progressText = document.getElementById('backfill-progress-text');

  const exportBtn = document.getElementById('btn-export-excel');
  const syncCloudBtn = document.getElementById('btn-sync-cloud');
  const clearDemoBtn = document.getElementById('btn-clear-demo');
  const scanPhotoDupsBtn = document.getElementById('btn-scan-photo-dups');
  const reviewDupsBtn = document.getElementById('btn-review-dups');
  const dupGroupsCountEl = document.getElementById('dup-groups-count');
  const dedupBtn = document.getElementById('btn-dedup-reports');
  const dupCountEl = document.getElementById('dup-count');
  const dupModal = document.getElementById('dup-review-modal');
  const dupModalBody = document.getElementById('dup-modal-body');
  const dupModalSub = document.getElementById('dup-modal-sub');

  const filterSearch = document.getElementById('filter-search');
  const filterProvincia = document.getElementById('filter-provincia');
  const filterLocalidad = document.getElementById('filter-localidad');
  const filterDevuelto = document.getElementById('filter-devuelto');
  const filterMeteo = document.getElementById('filter-meteo');
  const clearFiltersBtn = document.getElementById('btn-clear-filters');

  const tbody = document.getElementById('reports-tbody');
  const filteredCountEl = document.getElementById('table-filtered-count');

  // Modal de detalle y edición
  const modal = document.getElementById('detail-modal');
  const modalBody = document.getElementById('modal-body');
  const modalTitle = document.getElementById('modal-title');
  const modalDeleteBtn = document.getElementById('modal-delete-btn');
  const modalEditBtn = document.getElementById('modal-edit-btn');
  const modalSaveBtn = document.getElementById('modal-save-btn');
  const modalCancelEditBtn = document.getElementById('modal-cancel-edit-btn');
  const modalCloseBtn = document.getElementById('modal-close-btn');
  let activeModalReportId = null;
  let isModalEditing = false;

  let allReports = loadReports();

  // ===== Copia de seguridad + medidor de almacenamiento =====
  const backupBtn = document.getElementById('btn-download-backup');
  const backupInfoEl = document.getElementById('backup-last-info');
  const storageInfoEl = document.getElementById('storage-usage-info');
  const storageFillEl = document.getElementById('storage-meter-fill');
  const BACKUP_KEY = 'glaucostegus_last_backup';
  const STORAGE_LIMIT = 1024 * 1024 * 1024; // 1 GB plan gratuito

  function refreshBackupInfo() {
    if (!backupInfoEl) return;
    const last = localStorage.getItem(BACKUP_KEY);
    if (!last) { backupInfoEl.textContent = '⚠️ Nunca se ha descargado una copia desde este navegador.'; return; }
    const days = Math.floor((Date.now() - Number(last)) / 86400000);
    const fecha = new Date(Number(last)).toLocaleDateString('es-ES');
    backupInfoEl.textContent = days >= 30
      ? `⚠️ Última copia: ${fecha} (hace ${days} días). Toca hacer otra.`
      : `Última copia: ${fecha}${days === 0 ? ' (hoy)' : ` (hace ${days} día${days === 1 ? '' : 's'})`}.`;
  }

  async function downloadFullBackup() {
    if (!isSupabaseConfigured()) { alert('Supabase no está configurado.'); return; }
    backupBtn.disabled = true;
    backupBtn.textContent = '⏳ Preparando copia…';
    try {
      const rows = [];
      const pageSize = 1000;
      for (let offset = 0; ; offset += pageSize) {
        const resp = await fetch(
          `${SUPABASE_CONFIG.url}/rest/v1/${SUPABASE_CONFIG.tableName}?select=*&order=id&limit=${pageSize}&offset=${offset}`,
          { headers: getPublicHeaders(), cache: 'no-store' }
        );
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const page = await resp.json();
        rows.push(...page);
        if (page.length < pageSize) break;
      }
      const backup = {
        proyecto: 'Proyecto Glaucostegus',
        fecha: new Date().toISOString(),
        tabla: SUPABASE_CONFIG.tableName,
        total_registros: rows.length,
        registros: rows,
      };
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `copia-glaucostegus-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(a.href);
      localStorage.setItem(BACKUP_KEY, String(Date.now()));
      refreshBackupInfo();
    } catch (err) {
      alert(`No se pudo descargar la copia: ${err.message || err}`);
    } finally {
      backupBtn.disabled = false;
      backupBtn.textContent = '⬇️ Descargar copia completa';
    }
  }
  backupBtn?.addEventListener('click', downloadFullBackup);
  refreshBackupInfo();

  async function measureStorageUsage() {
    if (!storageInfoEl || !isSupabaseConfigured()) return;
    try {
      let totalBytes = 0;
      let fileCount = 0;
      const queue = [''];
      while (queue.length) {
        const prefix = queue.shift();
        for (let offset = 0; ; offset += 1000) {
          const resp = await fetch(`${SUPABASE_CONFIG.url}/storage/v1/object/list/${SUPABASE_CONFIG.storageBucket}`, {
            method: 'POST',
            headers: getPublicHeaders({ 'Content-Type': 'application/json' }),
            body: JSON.stringify({ prefix, limit: 1000, offset }),
          });
          if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
          const items = await resp.json();
          if (!Array.isArray(items) || !items.length) break;
          for (const it of items) {
            if (!it?.name) continue;
            if (it.id === null || it.metadata == null) queue.push(prefix ? `${prefix}/${it.name}` : it.name);
            else { fileCount += 1; totalBytes += Number(it.metadata.size || 0); }
          }
          if (items.length < 1000) break;
        }
      }
      const mb = totalBytes / (1024 * 1024);
      const pct = Math.min(100, (totalBytes / STORAGE_LIMIT) * 100);
      if (storageFillEl) {
        storageFillEl.style.width = `${Math.max(1, pct)}%`;
        storageFillEl.className = pct >= 90 ? 'danger' : pct >= 80 ? 'warn' : '';
        storageFillEl.id = 'storage-meter-fill';
      }
      storageInfoEl.textContent =
        `Fotos y vídeos: ${mb >= 1024 ? `${(mb / 1024).toFixed(2)} GB` : `${mb.toFixed(0)} MB`} de 1 GB (${pct.toFixed(0)}%) · ${fileCount} archivos` +
        (pct >= 80 ? ' ⚠️ Queda poco espacio.' : '');
    } catch {
      storageInfoEl.textContent = 'No se pudo calcular el espacio usado.';
    }
  }
  measureStorageUsage();

  // ===== Exportación Darwin Core (GBIF / iNaturalist) =====
  const dwcBtn = document.getElementById('btn-export-dwc');
  async function exportDarwinCore() {
    if (!isSupabaseConfigured()) { alert('Supabase no está configurado.'); return; }
    dwcBtn.disabled = true;
    dwcBtn.textContent = '⏳ Preparando CSV…';
    try {
      const rows = [];
      const pageSize = 1000;
      for (let offset = 0; ; offset += pageSize) {
        const resp = await fetch(
          `${SUPABASE_CONFIG.url}/rest/v1/${SUPABASE_CONFIG.tableName}?select=*&order=fecha&limit=${pageSize}&offset=${offset}`,
          { headers: getPublicHeaders(), cache: 'no-store' }
        );
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const page = await resp.json();
        rows.push(...page);
        if (page.length < pageSize) break;
      }
      const sightings = rows.filter((r) => r.source !== 'system_gallery' && !String(r.id || '').startsWith('__'));
      const cols = ['occurrenceID','basisOfRecord','scientificName','kingdom','phylum','class','order','family','genus','specificEpithet',
        'eventDate','eventTime','year','month','day','country','countryCode','stateProvince','locality','decimalLatitude','decimalLongitude',
        'geodeticDatum','individualCount','sex','lifeStage','occurrenceStatus','occurrenceRemarks','recordedBy','associatedMedia','datasetName'];
      const esc = (v) => {
        const str = v === undefined || v === null ? '' : String(v);
        return /[",\n]/.test(str) ? `"${str.replaceAll('"', '""')}"` : str;
      };
      const lines = [cols.join(',')];
      for (const r of sightings) {
        const fecha = r.fecha ? String(r.fecha).slice(0, 10) : '';
        const [y, m, d] = fecha.split('-');
        const media = Array.isArray(r.media_urls) ? r.media_urls.join(' | ') : '';
        const remarks = [r.comentarios, r.devuelto ? `Devuelto al medio: ${r.devuelto}` : '', r.tamano ? `Tamaño aprox.: ${r.tamano}` : '',
          r.tecnica ? `Técnica: ${r.tecnica}` : '', r.marca_visual ? `Marca visual: ${r.marca_visual}` : ''].filter(Boolean).join('; ');
        const count = parseInt(String(r.ejemplares || '').replace(/[^0-9]/g, ''), 10);
        lines.push([
          r.id, 'HumanObservation', 'Glaucostegus cemiculus', 'Animalia', 'Chordata', 'Chondrichthyes',
          'Rhinopristiformes', 'Glaucostegidae', 'Glaucostegus', 'cemiculus',
          fecha, r.hora || '', y || '', m ? Number(m) : '', d ? Number(d) : '',
          'Spain', 'ES', r.provincia || '', [r.localidad, r.playa].filter(Boolean).join(' - '),
          r.latitud ?? '', r.longitud ?? '', (r.latitud != null && r.longitud != null) ? 'WGS84' : '',
          Number.isFinite(count) && count > 0 ? count : '', r.sexo || '', '', 'present', remarks,
          r.nombre || '', media, 'Proyecto Glaucostegus',
        ].map(esc).join(','));
      }
      const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `glaucostegus-darwin-core-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(a.href);
    } catch (err) {
      alert(`No se pudo exportar: ${err.message || err}`);
    } finally {
      dwcBtn.disabled = false;
      dwcBtn.textContent = '🌍 Exportar Darwin Core (CSV)';
    }
  }
  dwcBtn?.addEventListener('click', exportDarwinCore);



  // Inicializar filtros
  LOCALIDADES.forEach((loc) => {
    const opt = document.createElement('option');
    opt.value = loc.name;
    const tag = loc.provincia === 'CÁDIZ' ? 'CA' : loc.provincia === 'HUELVA' ? 'HU' : 'PT';
    opt.textContent = `${loc.name} (${tag})`;
    filterLocalidad.appendChild(opt);
  });

  DEVUELTO_AL_MEDIO.forEach((optText) => {
    const opt = document.createElement('option');
    opt.value = optText;
    opt.textContent = optText;
    filterDevuelto.appendChild(opt);
  });

  const map = new SightingsMap('sightings-map', (id) => openDetailModal(id));
  const charts = initChartsPanel();

  // Al desplegar el acordeón del Mapa o Gráficos, refrescar tamaño para evitar lienzo en gris
  document.getElementById('acc-map')?.addEventListener('toggle', (e) => {
    if (e.target.open) {
      setTimeout(() => {
        map.refreshSize();
        map.renderReports(sortReportsList(getFilteredReports()));
      }, 60);
    }
  });
  document.getElementById('acc-charts')?.addEventListener('toggle', (e) => {
    if (e.target.open) {
      setTimeout(() => charts.update(sortReportsList(getFilteredReports())), 60);
    }
  });

  // Estado de ordenación tipo Excel en las cabeceras de la tabla
  let sortKey = 'fecha';
  let sortDir = 'desc'; // 'asc' | 'desc'

  function updateSortHeadersUi() {
    document.querySelectorAll('.data-table th.sortable-th[data-sort]').forEach((th) => {
      const active = th.dataset.sort === sortKey;
      th.classList.toggle('sort-active', active);
      const icon = th.querySelector('.sort-icon');
      if (icon) {
        icon.textContent = active ? (sortDir === 'asc' ? '▲' : '▼') : '⇅';
      }
    });
  }

  document.querySelectorAll('.data-table th.sortable-th[data-sort]').forEach((th) => {
    th.addEventListener('click', (e) => {
      // Si el usuario hace doble clic rápido, ignorar el 2º clic para que no vuelva atrás
      if (e.detail > 1) return;
      const key = th.dataset.sort;
      if (sortKey === key) {
        sortDir = sortDir === 'asc' ? 'desc' : 'asc';
      } else {
        sortKey = key;
        sortDir = key === 'fecha' ? 'desc' : 'asc';
      }
      updateSortHeadersUi();
      renderAll();
    });
  });

  function getSortValue(r, key) {
    switch (key) {
      case 'fecha':
        return r.fecha ? `${r.fecha} ${r.hora || '00:00'}` : '';
      case 'localidad':
        return normalizeText(`${r.localidad || ''} ${r.playa || ''}`).trim();
      case 'ejemplar': {
        const idx = TAMANOS_APROXIMADOS.indexOf(r.tamano || '');
        if (idx !== -1) return idx * 100 + parseSpecimenCount(r.ejemplares);
        const m = String(r.tamano || '').match(/(\d+)/);
        if (m) return parseInt(m[1], 10);
        return '';
      }
      case 'devuelto':
        return normalizeText(r.devuelto || '');
      case 'viento':
        return normalizeText(`${r.direccionViento || ''} ${r.intensidadViento || ''}`).trim();
      case 'marea': {
        const coef = parseInt(r.coeficiente, 10);
        if (!r.momentoMarea && Number.isNaN(coef)) return '';
        return `${normalizeText(r.momentoMarea || 'ZZZ')}|${Number.isNaN(coef) ? 999 : String(coef).padStart(3, '0')}`;
      }
      case 'pesca':
        return normalizeText(`${r.tecnica || ''} ${r.cebo || ''}`).trim();
      default:
        return '';
    }
  }

  function sortReportsList(list) {
    const mult = sortDir === 'asc' ? 1 : -1;
    return [...list].sort((a, b) => {
      const va = getSortValue(a, sortKey);
      const vb = getSortValue(b, sortKey);
      const emptyA = va === '' || va === null || va === undefined;
      const emptyB = vb === '' || vb === null || vb === undefined;
      if (emptyA && emptyB) return 0;
      if (emptyA) return 1; // Vacíos siempre al final, como en Excel
      if (emptyB) return -1;
      if (typeof va === 'number' && typeof vb === 'number') {
        return (va - vb) * mult;
      }
      return String(va).localeCompare(String(vb), 'es', { numeric: true }) * mult;
    });
  }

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
  // Eliminar TODOS los registros (con doble confirmación; conserva la Galería Pública)
  deleteAllReportsBtn?.addEventListener('click', async () => {
    const isEn = getLang() === 'en';
    const count = allReports.length;
    const warn1 = isEn
      ? `⚠️ WARNING: This will permanently delete ALL ${count} sighting record(s) locally AND in Supabase.\n\nYour Public Gallery photos and covers will NOT be deleted.\n\nDo you want to continue?`
      : `⚠️ AVISO: Esto eliminará permanentemente TODOS los ${count} registro(s) de avistamientos tanto en este dispositivo como en Supabase.\n\nLas fotos y portadas de tu Galería Pública NO se borrarán.\n\n¿Quieres continuar?`;
    if (!confirm(warn1)) return;

    const keyword = isEn ? 'DELETE' : 'BORRAR';
    const typed = prompt(
      isEn
        ? `Final confirmation: type ${keyword} in uppercase to delete all ${count} records:`
        : `Confirmación final: escribe ${keyword} en mayúsculas para eliminar todos los ${count} registros:`
    );
    if ((typed || '').trim() !== keyword) {
      alert(isEn ? 'Cancelled — no records were deleted.' : 'Cancelado — no se borró ningún registro.');
      return;
    }

    deleteAllReportsBtn.disabled = true;
    const origText = deleteAllReportsBtn.textContent;
    deleteAllReportsBtn.textContent = isEn ? 'Deleting...' : 'Eliminando...';
    try {
      const res = await clearAllSupabaseSightings();
      if (!res?.ok) {
        alert(
          isEn
            ? `❌ Could not delete records in Supabase: ${res?.error || 'unknown error'}`
            : `❌ No se pudieron eliminar los registros en Supabase: ${res?.error || 'error desconocido'}`
        );
        return;
      }
      saveReports([]);
      allReports = [];
      window.dispatchEvent(new Event('glaucostegus:reportschanged'));
      renderAll();
      showImportFeedback(
        'ok',
        isEn
          ? '✅ All sighting records have been deleted (Public Gallery preserved).'
          : '✅ Todos los registros de avistamientos han sido eliminados (Galería Pública intacta).'
      );
    } finally {
      deleteAllReportsBtn.disabled = false;
      deleteAllReportsBtn.textContent = origText;
    }
  });

  excelInput.addEventListener('change', async () => {
    const file = excelInput.files?.[0];
    if (!file) return;
    excelInput.value = '';

    importFeedback.className = 'inline-feedback';
    importFeedback.textContent = `Leyendo ${file.name}...`;
    importFeedback.classList.remove('hidden');

    try {
      const result = await parseExcelFile(file, saveMediaFiles);
      allReports = await mergeImportedReports(result.reports, replaceModeEl.checked);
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
      upsertReportsToSupabase(allReports);
      progressText.textContent = `Completado: ${stats.updated} actualizados, ${stats.skipped} omitidos${stats.errors ? `, ${stats.errors} con error` : ''}.`;
      renderAll();
    } finally {
      backfillBtn.disabled = false;
    }
  });

  // Subir manualmente todos los registros actuales a Supabase
  syncCloudBtn?.addEventListener('click', async () => {
    const nonDemo = allReports.filter((r) => r.source !== 'demo');
    if (!nonDemo.length) {
      alert('No hay registros reales para subir a la nube.');
      return;
    }
    syncCloudBtn.disabled = true;
    syncCloudBtn.textContent = '☁️ Sincronizando...';
    const res = await upsertReportsToSupabase(nonDemo);
    syncCloudBtn.disabled = false;
    if (res.ok) {
      syncCloudBtn.textContent = `✅ ${res.synced} en la nube`;
    } else if (res.synced > 0) {
      syncCloudBtn.textContent = `⚠️ ${res.synced}/${nonDemo.length} subidos`;
      alert(`Se subieron ${res.synced} de ${nonDemo.length} registros.\nErrores:\n${res.errors.slice(0, 5).join('\n')}`);
    } else {
      syncCloudBtn.textContent = '⚠️ Error al sincronizar';
      alert(`Error al sincronizar con Supabase:\n${res.errors.slice(0, 5).join('\n') || 'Comprueba la conexión'}`);
    }
    setTimeout(() => {
      syncCloudBtn.textContent = t('btnSyncCloud');
    }, 3500);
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

  let activeCustomDupGroups = null;

  // Buscar reportes que compartan la misma foto (URL/ID idéntico, huella visual dHash o misma fecha/zona con foto)
  function normalizePhotoKey(rawUrl) {
    const u = String(rawUrl || '').trim();
    if (!u) return '';
    const driveMatch =
      u.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i) ||
      u.match(/drive\.google\.com\/(?:open|thumbnail|uc)\?[^#]*id=([a-zA-Z0-9_-]+)/i);
    if (driveMatch) return `drive:${driveMatch[1]}`;
    return u.split('#')[0];
  }

  function computeImageSignature(url) {
    return new Promise((resolve) => {
      const tryLoad = (useCors) => {
        const img = new Image();
        if (useCors) img.crossOrigin = 'anonymous';
        const timer = setTimeout(() => resolve({ hash: null, w: 0, h: 0 }), 6500);
        img.onload = () => {
          clearTimeout(timer);
          const w = img.naturalWidth || 0;
          const h = img.naturalHeight || 0;
          if (!useCors) {
            resolve({ hash: null, w, h });
            return;
          }
          try {
            const canvas = document.createElement('canvas');
            canvas.width = 9;
            canvas.height = 8;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, 9, 8);
            const data = ctx.getImageData(0, 0, 9, 8).data;
            let bits = 0n;
            let maxColorDiff = 0;
            for (let y = 0; y < 8; y++) {
              for (let x = 0; x < 8; x++) {
                const i1 = (y * 9 + x) * 4;
                const i2 = (y * 9 + x + 1) * 4;
                const cDiff = Math.max(
                  Math.abs(data[i1] - data[i1 + 1]),
                  Math.abs(data[i1 + 1] - data[i1 + 2]),
                  Math.abs(data[i1] - data[i1 + 2])
                );
                if (cDiff > maxColorDiff) maxColorDiff = cDiff;
                const g1 = data[i1] * 0.299 + data[i1 + 1] * 0.587 + data[i1 + 2] * 0.114;
                const g2 = data[i2] * 0.299 + data[i2 + 1] * 0.587 + data[i2 + 2] * 0.114;
                bits = (bits << 1n) | (g1 > g2 ? 1n : 0n);
              }
            }
            // Ignorar iconos genéricos en blanco y negro (ej. miniatura de cinta de vídeo de Google Drive)
            resolve({ hash: maxColorDiff < 8 ? null : bits, w, h });
          } catch {
            resolve({ hash: null, w, h });
          }
        };
        img.onerror = () => {
          clearTimeout(timer);
          if (useCors) tryLoad(false);
          else resolve({ hash: null, w: 0, h: 0 });
        };
        img.src = url;
      };
      tryLoad(true);
    });
  }

  function hammingDistance64(a, b) {
    let x = a ^ b;
    let dist = 0;
    while (x > 0n) {
      dist += Number(x & 1n);
      x >>= 1n;
    }
    return dist;
  }

  function daysBetweenDates(d1, d2) {
    if (!d1 || !d2) return 9999;
    const t1 = Date.parse(d1);
    const t2 = Date.parse(d2);
    if (Number.isNaN(t1) || Number.isNaN(t2)) return 9999;
    return Math.abs(t1 - t2) / 86400000;
  }

  async function findPhotoDuplicateGroups(reports, onProgress) {
    const notDupSet = new Set(loadNotDuplicatePairs());
    const pairKeyLocal = (a, b) => [String(a || ''), String(b || '')].sort().join('::');

    const entries = [];
    for (const r of reports) {
      const photos = (r.media || []).filter(
        (m) => m && m.kind !== 'video' && (m.remoteUrl || m.originalUrl) && !/\.(mp4|mov|webm|m4v)(\?|$)/i.test(m.originalUrl || m.remoteUrl || '')
      );
      if (!photos.length) continue;
      entries.push({
        report: r,
        photos: photos.map((m) => ({
          url: m.remoteUrl || m.originalUrl,
          key: normalizePhotoKey(m.originalUrl || m.remoteUrl),
          sig: null,
        })),
      });
    }

    // Calcular firmas visuales (dHash + dimensiones) en lotes paralelos de 10
    const allPhotoObjs = entries.flatMap((e) => e.photos);
    const sigCache = new Map();
    const uniqueUrls = Array.from(new Set(allPhotoObjs.map((p) => p.url)));
    let done = 0;
    const CONCURRENCY = 10;
    for (let i = 0; i < uniqueUrls.length; i += CONCURRENCY) {
      const slice = uniqueUrls.slice(i, i + CONCURRENCY);
      const results = await Promise.all(slice.map((u) => computeImageSignature(u)));
      slice.forEach((u, idx) => sigCache.set(u, results[idx]));
      done += slice.length;
      onProgress?.(done, uniqueUrls.length);
    }
    allPhotoObjs.forEach((p) => {
      p.sig = sigCache.get(p.url) || { hash: null, w: 0, h: 0 };
    });

    // Union-Find para agrupar reportes que compartan foto
    const parent = entries.map((_, i) => i);
    const findRoot = (i) => (parent[i] === i ? i : (parent[i] = findRoot(parent[i])));
    const union = (i, j) => {
      const ri = findRoot(i);
      const rj = findRoot(j);
      if (ri !== rj) parent[ri] = rj;
    };

    for (let i = 0; i < entries.length; i++) {
      for (let j = i + 1; j < entries.length; j++) {
        const ra = entries[i].report;
        const rb = entries[j].report;
        if (notDupSet.has(pairKeyLocal(ra.id, rb.id))) continue;

        let matched = false;
        // 1. Mismo enlace o mismo ID de Google Drive
        for (const pa of entries[i].photos) {
          for (const pb of entries[j].photos) {
            if (pa.key && pb.key && pa.key === pb.key) {
              matched = true;
              break;
            }
            // 2. Misma huella visual dHash (distancia <= 7 de 64 bits)
            if (pa.sig?.hash !== null && pb.sig?.hash !== null && hammingDistance64(pa.sig.hash, pb.sig.hash) <= 7) {
              matched = true;
              break;
            }
          }
          if (matched) break;
        }

        // 3. Respaldo para fotos sin CORS (Drive): misma fecha (±2 días) + misma localidad/playa o mismo autor
        if (!matched) {
          const dayDiff = daysBetweenDates(ra.fecha, rb.fecha);
          const sameLoc = ra.localidad && rb.localidad && normalizeText(ra.localidad) === normalizeText(rb.localidad);
          const samePlaya = ra.playa && rb.playa && normalizeText(ra.playa) === normalizeText(rb.playa);
          const sameAuthor = ra.nombre && rb.nombre && normalizeText(ra.nombre) === normalizeText(rb.nombre);
          if (dayDiff <= 2 && (sameLoc || samePlaya || sameAuthor)) {
            matched = true;
          }
        }

        if (matched) union(i, j);
      }
    }

    const clusters = new Map();
    for (let i = 0; i < entries.length; i++) {
      const root = findRoot(i);
      if (!clusters.has(root)) clusters.set(root, []);
      clusters.get(root).push(entries[i].report);
    }

    return Array.from(clusters.values()).filter((g) => g.length > 1);
  }

  scanPhotoDupsBtn?.addEventListener('click', async () => {
    const isEn = getLang() === 'en';
    const origText = scanPhotoDupsBtn.textContent;
    scanPhotoDupsBtn.disabled = true;
    scanPhotoDupsBtn.textContent = isEn ? '⏳ Scanning photos...' : '⏳ Analizando fotos...';
    try {
      const groups = await findPhotoDuplicateGroups(allReports, (done, total) => {
        scanPhotoDupsBtn.textContent = isEn
          ? `⏳ Photos ${done}/${total}...`
          : `⏳ Fotos ${done}/${total}...`;
      });
      activeCustomDupGroups = groups;
      openDuplicateReviewModal(groups);
    } finally {
      scanPhotoDupsBtn.disabled = false;
      scanPhotoDupsBtn.textContent = origText;
    }
  });

  // Revisar duplicados lado a lado
  reviewDupsBtn?.addEventListener('click', () => {
    activeCustomDupGroups = null;
    openDuplicateReviewModal();
  });

  function closeDuplicateReviewModal() {
    activeCustomDupGroups = null;
    dupModal?.classList.add('hidden');
  }
  document.getElementById('dup-modal-close')?.addEventListener('click', closeDuplicateReviewModal);
  document.getElementById('dup-modal-close-btn')?.addEventListener('click', closeDuplicateReviewModal);
  document.getElementById('dup-modal-backdrop')?.addEventListener('click', closeDuplicateReviewModal);

  function refreshActiveCustomDupGroups() {
    if (!activeCustomDupGroups) return null;
    const byId = new Map(allReports.map((r) => [r.id, r]));
    const notDupSet = new Set(loadNotDuplicatePairs());
    const pairKeyLocal = (a, b) => [String(a || ''), String(b || '')].sort().join('::');
    activeCustomDupGroups = activeCustomDupGroups
      .map((g) => g.map((r) => byId.get(r.id)).filter(Boolean))
      .filter((g) => {
        if (g.length < 2) return false;
        // Descartar si todos los pares del grupo ya fueron marcados como no duplicados
        for (let i = 0; i < g.length; i++) {
          for (let j = i + 1; j < g.length; j++) {
            if (!notDupSet.has(pairKeyLocal(g[i].id, g[j].id))) return true;
          }
        }
        return false;
      });
    return activeCustomDupGroups;
  }

  function openDuplicateReviewModal(customGroups = null) {
    if (!dupModal || !dupModalBody) return;
    const isEn = getLang() === 'en';
    const isPhotoMode = Array.isArray(customGroups) || Array.isArray(activeCustomDupGroups);
    const groups = Array.isArray(customGroups)
      ? customGroups
      : activeCustomDupGroups
        ? refreshActiveCustomDupGroups()
        : findDuplicateGroups(allReports);

    if (dupModalSub) {
      const totalExtra = groups.reduce((acc, g) => acc + (g.length - 1), 0);
      dupModalSub.textContent = groups.length
        ? isEn
          ? `${isPhotoMode ? '🖼️ Photo scan · ' : ''}${groups.length} group(s) · ${totalExtra} extra duplicate(s) to review`
          : `${isPhotoMode ? '🖼️ Escaneo de fotos · ' : ''}${groups.length} grupo(s) · ${totalExtra} posible(s) duplicado(s) para revisar`
        : isEn
          ? 'All clear'
          : 'Sin duplicados';
    }

    if (!groups.length) {
      dupModalBody.innerHTML = `
        <div class="dup-empty-state">
          ✅ ${isEn ? 'No duplicate records remain!' : '¡No quedan registros duplicados!'}
        </div>
      `;
      dupModal.classList.remove('hidden');
      return;
    }

    const compareFields = [
      ['fecha', isEn ? 'Date' : 'Fecha'],
      ['hora', isEn ? 'Time' : 'Hora'],
      ['provincia', isEn ? 'Province' : 'Provincia'],
      ['localidad', isEn ? 'Town' : 'Localidad'],
      ['playa', isEn ? 'Beach' : 'Playa'],
      ['ejemplares', isEn ? 'Specimens' : 'Ejemplares'],
      ['tamano', isEn ? 'Size' : 'Tamaño'],
      ['sexo', isEn ? 'Sex' : 'Sexo'],
      ['marcaVisual', isEn ? 'Visual tag' : 'Marca visual'],
      ['devuelto', isEn ? 'Returned' : 'Devuelto'],
      ['direccionViento', isEn ? 'Wind dir.' : 'Viento dir.'],
      ['intensidadViento', isEn ? 'Wind force' : 'Viento fuerza'],
      ['momentoMarea', isEn ? 'Tide' : 'Marea'],
      ['coeficiente', isEn ? 'Coef.' : 'Coef.'],
      ['claridadAgua', isEn ? 'Water clarity' : 'Claridad agua'],
      ['tecnica', isEn ? 'Gear' : 'Técnica'],
      ['cebo', isEn ? 'Bait' : 'Cebo'],
      ['linea', isEn ? 'Line' : 'Línea'],
      ['anzuelo', isEn ? 'Hook' : 'Anzuelo'],
      ['nombre', isEn ? 'Name' : 'Nombre'],
      ['telefono', isEn ? 'Phone' : 'Teléfono'],
      ['email', 'Email'],
      ['comentarios', isEn ? 'Comments' : 'Comentarios'],
    ];

    dupModalBody.innerHTML = groups
      .map((group, gIdx) => {
        const head = group[0];
        const title = `${head.fecha || '—'} · ${head.playa || '—'} (${head.localidad || '—'})`;

        // Detectar qué campos difieren dentro de este grupo
        const differingKeys = new Set();
        for (const [key] of compareFields) {
          const vals = new Set(group.map((r) => String(r[key] || '').trim()));
          if (vals.size > 1) differingKeys.add(key);
        }
        const mediaCounts = new Set(group.map((r) => (r.media || []).length));
        if (mediaCounts.size > 1) differingKeys.add('media');

        const cardsHtml = group
          .map((r, rIdx) => {
            const mediaList = r.media || [];
            const rowsHtml = compareFields
              .map(([key, label]) => {
                const val = String(r[key] || '').trim();
                const isDiff = differingKeys.has(key);
                if (!val && !isDiff) return '';
                return `
                  <div class="dup-row${isDiff ? ' dup-row-diff' : ''}">
                    <span>${escapeHtml(label)}</span>
                    <strong>${escapeHtml(val || '—')}</strong>
                  </div>
                `;
              })
              .join('');

            const mediaDiff = differingKeys.has('media');
            const thumbsHtml = mediaList
              .map((m, mIdx) => {
                const mediaInner = m.remoteUrl
                  ? `<a href="${escapeHtml(m.originalUrl || m.remoteUrl)}" target="_blank" rel="noopener" title="${isEn ? 'Open full photo' : 'Abrir foto grande'}"><img src="${escapeHtml(m.remoteUrl)}" alt="" class="dup-thumb${isPhotoMode ? ' dup-thumb-lg' : ''}" loading="lazy" /></a>`
                  : `<span class="dup-media-chip">📷 ${escapeHtml(m.name || 'Foto')}</span>`;
                return `
                  <div class="dup-thumb-item">
                    ${mediaInner}
                    <button
                      type="button"
                      class="detail-media-remove dup-thumb-remove"
                      data-dup-remove-report="${escapeHtml(r.id)}"
                      data-dup-remove-idx="${mIdx}"
                      title="${isEn ? 'Delete this photo/video from this record' : 'Eliminar esta foto/vídeo de este registro'}"
                    >✕</button>
                  </div>
                `;
              })
              .join('');

            const selectCheckHtml =
              group.length > 2
                ? `<label class="dup-select-merge">
                     <input type="checkbox" class="dup-merge-check" data-dup-group="${gIdx}" data-dup-id="${escapeHtml(r.id)}" />
                     <span>${isEn ? 'Select to merge' : 'Seleccionar'}</span>
                   </label>`
                : '';

            return `
              <div class="dup-card">
                <div class="dup-card-head">
                  <div class="dup-card-head-left">
                    ${selectCheckHtml}
                    <strong>${isEn ? 'Record' : 'Registro'} #${rIdx + 1}</strong>
                  </div>
                  <span class="dup-source-tag">${escapeHtml(r.source || 'web')} · ${escapeHtml(String(r.id || '').slice(-6))}</span>
                </div>
                ${thumbsHtml ? `<div class="dup-thumbs-row dup-thumbs-top">${thumbsHtml}</div>` : ''}
                <div class="dup-card-rows">
                  ${rowsHtml}
                  <div class="dup-row${mediaDiff ? ' dup-row-diff' : ''}">
                    <span>${isEn ? 'Photos/Videos' : 'Fotos/Vídeos'}</span>
                    <strong>${mediaList.length}</strong>
                  </div>
                </div>
                <div class="dup-card-foot">
                  <button type="button" class="btn btn-danger-outline btn-sm dup-delete-one-btn" data-dup-delete-id="${escapeHtml(r.id)}">
                    🗑️ ${isEn ? 'Delete this one' : 'Eliminar este'}
                  </button>
                </div>
              </div>
            `;
          })
          .join('');

        const mergeSelectedBtnHtml =
          group.length > 2
            ? `<button type="button" class="btn btn-teal btn-sm dup-merge-selected-btn hidden" data-dup-merge-selected="${gIdx}">
                 🔀 ${isEn ? 'Merge selected' : 'Fusionar seleccionados'} (<span class="dup-sel-count">0</span>)
               </button>`
            : '';

        const mergeAllLabel =
          group.length > 2
            ? `🔀 ${isEn ? `Merge all (${group.length}) into 1` : `Fusionar todos (${group.length}) en 1`}`
            : `🔀 ${isEn ? 'Merge into 1 record' : 'Fusionar en 1 registro'}`;

        return `
          <div class="dup-group" data-dup-group-wrap="${gIdx}">
            <div class="dup-group-head">
              <span class="dup-group-badge">${isEn ? 'Group' : 'Grupo'} ${gIdx + 1} / ${groups.length}</span>
              <strong>${escapeHtml(title)}</strong>
              <span class="dup-group-count">${group.length} ${isEn ? 'copies' : 'copias'}</span>
              <button type="button" class="btn btn-outline btn-sm dup-not-dup-btn" data-dup-ignore-group="${gIdx}">
                ✓ ${isEn ? 'Not duplicates' : 'No son duplicados'}
              </button>
              ${mergeSelectedBtnHtml}
              <button type="button" class="btn btn-teal btn-sm dup-merge-group-btn" data-dup-merge-group="${gIdx}">
                ${mergeAllLabel}
              </button>
            </div>
            <div class="dup-side-by-side" style="--dup-cols: ${Math.min(group.length, 3)};">
              ${cardsHtml}
            </div>
            <div class="dup-group-foot">
              <button type="button" class="btn btn-outline btn-sm dup-not-dup-btn" data-dup-ignore-group="${gIdx}">
                ✓ ${isEn ? 'Not duplicates' : 'No son duplicados'}
              </button>
              ${mergeSelectedBtnHtml}
              <button type="button" class="btn btn-teal btn-sm dup-merge-group-btn" data-dup-merge-group="${gIdx}">
                ${mergeAllLabel}
              </button>
            </div>
          </div>
        `;
      })
      .join('');

    async function mergeSubsetIntoOne(subset) {
      if (!subset || subset.length < 2) return;
      const confirmMsg = isEn
        ? `Merge these ${subset.length} records into 1 complete record?\n\nAll non-empty fields, comments, and photos from them will be combined into one, and the redundant copies will be removed locally and in the cloud.`
        : `¿Fusionar estos ${subset.length} registros en 1 solo registro completo?\n\nSe combinarán todos los campos rellenos, comentarios y fotos en uno solo, y se eliminarán las copias sobrantes localmente y en la nube.`;
      if (!confirm(confirmMsg)) return;

      const score = (r) =>
        Object.values(r).filter((v) => typeof v === 'string' && v.trim()).length +
        (r.media || []).length * 3;
      const ordered = [...subset].sort((a, b) => score(b) - score(a));
      const primary = ordered[0];
      const others = ordered.slice(1);

      const scalarFields = [
        'fecha',
        'hora',
        'provincia',
        'localidad',
        'playa',
        'latitud',
        'longitud',
        'direccionViento',
        'intensidadViento',
        'claridadAgua',
        'momentoMarea',
        'coeficiente',
        'tecnica',
        'cebo',
        'linea',
        'anzuelo',
        'ejemplares',
        'sexo',
        'marcaVisual',
        'tamano',
        'devuelto',
        'nombre',
        'telefono',
        'email',
      ];

      const mergedPatch = {};
      for (const key of scalarFields) {
        let best = String(primary[key] || '').trim();
        for (const o of others) {
          const cand = String(o[key] || '').trim();
          if (!best && cand) {
            best = cand;
          } else if (best && cand && cand.length > best.length && normalizeText(cand).includes(normalizeText(best))) {
            best = cand;
          }
        }
        if (best) mergedPatch[key] = best;
      }

      const commentParts = [];
      const seenComments = new Set();
      for (const r of ordered) {
        const c = String(r.comentarios || '').trim();
        if (c && !seenComments.has(normalizeText(c))) {
          seenComments.add(normalizeText(c));
          commentParts.push(c);
        }
      }
      mergedPatch.comentarios = commentParts.join(' / ');

      // Deduplicar fotos/vídeos por ID normalizado (evita duplicar el mismo archivo de Google Drive con distinta URL)
      const mergedMedia = [];
      const seenMedia = new Set();
      for (const r of ordered) {
        for (const m of r.media || []) {
          const mKey = normalizePhotoKey(m.originalUrl || m.remoteUrl) || m.id || m.name;
          if (mKey && !seenMedia.has(mKey)) {
            seenMedia.add(mKey);
            mergedMedia.push(m);
          }
        }
      }
      mergedPatch.media = mergedMedia;

      const extraMerged = {};
      for (const r of [...others].reverse()) {
        if (r.extraFields) Object.assign(extraMerged, r.extraFields);
      }
      if (primary.extraFields) Object.assign(extraMerged, primary.extraFields);
      if (Object.keys(extraMerged).length) mergedPatch.extraFields = extraMerged;

      const prevScroll = dupModalBody.scrollTop;
      const updatedPrimary = updateReportById(primary.id, mergedPatch, { skipCloud: true });
      for (const o of others) {
        deleteReportById(o.id, { skipCloud: true });
      }
      allReports = loadReports();
      window.dispatchEvent(new Event('glaucostegus:reportschanged'));
      renderAll();
      openDuplicateReviewModal();
      dupModalBody.scrollTop = prevScroll;

      // Sincronizar con Supabase y avisar inmediatamente si falla el guardado o el borrado
      if (isSupabaseConfigured()) {
        const cloudErrors = [];
        if (updatedPrimary) {
          const upRes = await upsertReportsToSupabase([updatedPrimary]);
          if (!upRes.ok) cloudErrors.push(`Guardar fusionado: ${upRes.errors?.[0] || 'error'}`);
        }
        for (const o of others) {
          const delRes = await deleteReportFromSupabase(o.id);
          if (!delRes.ok) cloudErrors.push(`Borrar ${o.id}: ${delRes.error || 'error'}`);
        }
        if (cloudErrors.length) {
          alert(
            `⚠️ Fusión guardada localmente, pero Supabase rechazó la sincronización:\n\n${cloudErrors.join('\n')}\n\nEjecuta el SQL de políticas Admin en Supabase y vuelve a iniciar sesión en Admin.`
          );
        }
      }
    }

    // Selección individual de registros en grupos de 3+ para fusionar solo los que coinciden
    dupModalBody.querySelectorAll('.dup-merge-check').forEach((chk) => {
      chk.addEventListener('change', () => {
        const gIdx = chk.dataset.dupGroup;
        const wrap = dupModalBody.querySelector(`[data-dup-group-wrap="${gIdx}"]`);
        if (!wrap) return;
        const checked = wrap.querySelectorAll('.dup-merge-check:checked');
        wrap.querySelectorAll(`[data-dup-merge-selected="${gIdx}"]`).forEach((btn) => {
          btn.classList.toggle('hidden', checked.length < 2);
          const cnt = btn.querySelector('.dup-sel-count');
          if (cnt) cnt.textContent = String(checked.length);
        });
      });
    });

    dupModalBody.querySelectorAll('[data-dup-merge-selected]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const gIdx = Number(btn.dataset.dupMergeSelected);
        const group = groups[gIdx];
        const wrap = dupModalBody.querySelector(`[data-dup-group-wrap="${gIdx}"]`);
        if (!group || !wrap) return;
        const selectedIds = new Set(
          Array.from(wrap.querySelectorAll('.dup-merge-check:checked')).map((c) => c.dataset.dupId)
        );
        const subset = group.filter((r) => selectedIds.has(r.id));
        mergeSubsetIntoOne(subset);
      });
    });

    dupModalBody.querySelectorAll('[data-dup-ignore-group]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const gIdx = Number(btn.dataset.dupIgnoreGroup);
        const group = groups[gIdx];
        if (!group || group.length < 2) return;
        await markGroupAsNotDuplicates(group.map((r) => r.id));
        renderAll();
        openDuplicateReviewModal();
      });
    });

    dupModalBody.querySelectorAll('[data-dup-merge-group]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const gIdx = Number(btn.dataset.dupMergeGroup);
        mergeSubsetIntoOne(groups[gIdx]);
      });
    });

    // Eliminar una foto/vídeo duplicado directamente desde esta pantalla (sin salir del modal ni perder el scroll)
    dupModalBody.querySelectorAll('[data-dup-remove-report]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const reportId = btn.dataset.dupRemoveReport;
        const mIdx = Number(btn.dataset.dupRemoveIdx);
        const msg = isEn
          ? 'Delete this photo/video from this record?'
          : '¿Eliminar esta foto o vídeo de este registro?';
        if (!confirm(msg)) return;
        const fresh = allReports.find((item) => item.id === reportId);
        if (!fresh || !Array.isArray(fresh.media)) return;
        const nextMedia = fresh.media.filter((_, i) => i !== mIdx);
        const prevScroll = dupModalBody.scrollTop;
        updateReportById(reportId, { media: nextMedia });
        allReports = loadReports();
        window.dispatchEvent(new Event('glaucostegus:reportschanged'));
        renderAll();
        openDuplicateReviewModal();
        dupModalBody.scrollTop = prevScroll;
      });
    });

    dupModalBody.querySelectorAll('[data-dup-delete-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetId = btn.dataset.dupDeleteId;
        const msg = isEn
          ? 'Are you sure you want to permanently delete this record?'
          : '¿Seguro que quieres eliminar permanentemente este registro?';
        if (!confirm(msg)) return;
        allReports = deleteReportById(targetId);
        window.dispatchEvent(new Event('glaucostegus:reportschanged'));
        renderAll();
        openDuplicateReviewModal();
      });
    });

    dupModal.classList.remove('hidden');
  }

  // Eliminar duplicados ya guardados (con aviso de confirmación)
  dedupBtn?.addEventListener('click', () => {
    const dupCount = allReports.length - deduplicateReports(allReports).length;
    if (dupCount <= 0) return;
    const isEn = getLang() === 'en';
    const warningMsg = isEn
      ? `⚠️ Are you sure you want to automatically delete ${dupCount} duplicate record(s)?\n\nThis will delete them locally and in the cloud. If you prefer to compare them side by side first, click "Cancel" and use "🔍 Review duplicates".`
      : `⚠️ ¿Estás seguro de que quieres eliminar automáticamente ${dupCount} registro(s) duplicado(s)?\n\nSe borrarán tanto localmente como en la nube. Si prefieres compararlos lado a lado antes, pulsa "Cancelar" y usa "🔍 Revisar duplicados".`;
    if (!confirm(warningMsg)) return;
    const res = removeDuplicateReports();
    allReports = res.reports;
    renderAll();
  });

  // Eventos del modal
  document.getElementById('modal-close').addEventListener('click', closeModal);
  modalCloseBtn.addEventListener('click', closeModal);
  document.getElementById('modal-backdrop').addEventListener('click', closeModal);
  modalEditBtn?.addEventListener('click', () => {
    if (activeModalReportId) openEditMode(activeModalReportId);
  });
  modalCancelEditBtn?.addEventListener('click', () => {
    if (activeModalReportId) openDetailModal(activeModalReportId);
  });
  modalSaveBtn?.addEventListener('click', handleSaveModalEdit);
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
    const dupGroups = findDuplicateGroups(allReports);
    if (dedupBtn && dupCountEl) {
      dupCountEl.textContent = String(dupCount);
      dedupBtn.classList.toggle('hidden', dupCount === 0);
    }
    if (reviewDupsBtn && dupGroupsCountEl) {
      dupGroupsCountEl.textContent = String(dupGroups.length);
      reviewDupsBtn.classList.remove('hidden');
    }

    const filtered = getFilteredReports();
    const sorted = sortReportsList(filtered);
    filteredCountEl.textContent = String(sorted.length);

    renderTable(sorted);
    map.renderReports(sorted);
    charts.update(sorted);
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

  function setModalMode(editing) {
    isModalEditing = editing;
    modalEditBtn?.classList.toggle('hidden', editing);
    modalCloseBtn?.classList.toggle('hidden', editing);
    modalSaveBtn?.classList.toggle('hidden', !editing);
    modalCancelEditBtn?.classList.toggle('hidden', !editing);
  }

  async function openDetailModal(id) {
    const r = allReports.find((item) => item.id === id);
    if (!r) return;
    activeModalReportId = id;
    setModalMode(false);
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
      ['Contacto', [r.nombre || 'Anónimo', r.telefono, r.email].filter(Boolean).join(' · ')],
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

    // Cargar fotos/vídeos guardados en IndexedDB o URL remota (con botón ✕ para borrar fotos duplicadas)
    if (r.media && r.media.length) {
      const mediaSection = document.getElementById('modal-media-section');
      mediaSection.innerHTML = `<h4 style="margin:0 0 8px;color:#d7a64c;">Fotos y vídeos adjuntos (${r.media.length})</h4><div class="detail-media-grid" id="modal-media-grid"></div>`;
      const grid = document.getElementById('modal-media-grid');

      for (let mIdx = 0; mIdx < r.media.length; mIdx++) {
        const ref = r.media[mIdx];
        let src = ref.remoteUrl || '';
        const openHref = ref.originalUrl || src;
        if (!src && ref.id) {
          const rec = await getMediaRecord(ref.id);
          if (rec?.blob) src = URL.createObjectURL(rec.blob);
        }
        if (!src) continue;
        const inner =
          ref.kind === 'video'
            ? `<video src="${src}" controls playsinline></video>`
            : `<a href="${escapeHtml(openHref || src)}" target="_blank" rel="noopener" title="Abrir imagen original"><img src="${escapeHtml(src)}" alt="${escapeHtml(ref.name)}" loading="lazy" /></a>`;
        grid.insertAdjacentHTML(
          'beforeend',
          `<div class="detail-media-item">
            ${inner}
            <button type="button" class="detail-media-remove" data-remove-media-idx="${mIdx}" title="Eliminar esta foto/vídeo del registro">✕</button>
          </div>`
        );
      }

      grid.querySelectorAll('[data-remove-media-idx]').forEach((btn) => {
        btn.addEventListener('click', async (e) => {
          e.preventDefault();
          e.stopPropagation();
          const idx = Number(btn.dataset.removeMediaIdx);
          if (!confirm('¿Eliminar esta foto o vídeo de este registro?')) return;
          const fresh = allReports.find((item) => item.id === id);
          if (!fresh || !Array.isArray(fresh.media)) return;
          const nextMedia = fresh.media.filter((_, i) => i !== idx);
          updateReportById(id, { media: nextMedia });
          allReports = loadReports();
          window.dispatchEvent(new Event('glaucostegus:reportschanged'));
          renderAll();
          await openDetailModal(id);
        });
      });
    }
  }

  let pendingEditMedia = null;

  function openEditMode(id) {
    const r = allReports.find((item) => item.id === id);
    if (!r) return;
    pendingEditMedia = Array.isArray(r.media) ? [...r.media] : [];
    setModalMode(true);
    modalTitle.textContent = `Editando: ${r.playa || 'Avistamiento'} (${r.fecha || ''})`;

    const optHtml = (list, current) => {
      const hasCurrent = current && !list.includes(current);
      const items = [
        `<option value="">Sin especificar</option>`,
        ...(hasCurrent ? [`<option value="${escapeHtml(current)}" selected>${escapeHtml(current)}</option>`] : []),
        ...list.map(
          (v) => `<option value="${escapeHtml(v)}"${v === current ? ' selected' : ''}>${escapeHtml(v)}</option>`
        ),
      ];
      return items.join('');
    };

    modalBody.innerHTML = `
      <form id="modal-edit-form" class="modal-edit-grid">
        <div class="field">
          <label>Fecha</label>
          <input type="date" name="fecha" value="${escapeHtml(r.fecha || '')}" />
        </div>
        <div class="field">
          <label>Hora</label>
          <input type="text" name="hora" value="${escapeHtml(r.hora || '')}" placeholder="HH:MM" />
        </div>
        <div class="field">
          <label>Provincia / País</label>
          <input type="text" name="provincia" value="${escapeHtml(r.provincia || '')}" placeholder="CÁDIZ / HUELVA / PORTUGAL" />
        </div>
        <div class="field">
          <label>Localidad</label>
          <input type="text" name="localidad" value="${escapeHtml(r.localidad || '')}" />
        </div>
        <div class="field modal-edit-full">
          <label>Nombre de la playa</label>
          <input type="text" name="playa" value="${escapeHtml(r.playa || '')}" />
        </div>
        <div class="field">
          <label>Latitud GPS</label>
          <input type="text" name="latitud" value="${escapeHtml(r.latitud || '')}" placeholder="Ej. 36.5170" />
        </div>
        <div class="field">
          <label>Longitud GPS</label>
          <input type="text" name="longitud" value="${escapeHtml(r.longitud || '')}" placeholder="Ej. -6.2830" />
        </div>

        <div class="modal-edit-meteo-bar modal-edit-full">
          <div style="display:flex;flex-direction:column;gap:4px;">
            <span id="edit-meteo-msg">Al completar Fecha, Hora y Localidad se calcularán automáticamente el viento y la marea.</span>
            <label class="checkbox-inline" style="text-transform:none;color:var(--text-muted);font-size:0.76rem;">
              <input type="checkbox" id="edit-auto-meteo-toggle" checked />
              <span>Auto-actualizar viento y marea al cambiar fecha, hora o lugar</span>
            </label>
          </div>
          <button type="button" id="btn-edit-recalc-meteo" class="btn btn-teal btn-sm">⚡ Recalcular Meteo/Marea</button>
        </div>

        <div class="field">
          <label>Dirección del viento</label>
          <select name="direccionViento">${optHtml(DIRECCIONES_VIENTO, r.direccionViento)}</select>
        </div>
        <div class="field">
          <label>Intensidad del viento</label>
          <select name="intensidadViento">${optHtml(INTENSIDADES_VIENTO.map((x) => x.label), r.intensidadViento)}</select>
        </div>
        <div class="field">
          <label>Momento de la marea</label>
          <select name="momentoMarea">${optHtml(MOMENTOS_MAREA, r.momentoMarea)}</select>
        </div>
        <div class="field">
          <label>Coeficiente</label>
          <input type="number" name="coeficiente" min="20" max="120" value="${escapeHtml(r.coeficiente || '')}" />
        </div>
        <div class="field">
          <label>Claridad del agua</label>
          <select name="claridadAgua">${optHtml(CLARIDAD_AGUA, r.claridadAgua)}</select>
        </div>
        <div class="field">
          <label>Devuelto al medio</label>
          <select name="devuelto">${optHtml(DEVUELTO_AL_MEDIO, r.devuelto)}</select>
        </div>

        <div class="field">
          <label>Número de ejemplares</label>
          <select name="ejemplares">${optHtml(NUMERO_EJEMPLARES, r.ejemplares)}</select>
        </div>
        <div class="field">
          <label>Tamaño aproximado</label>
          <select name="tamano">${optHtml(TAMANOS_APROXIMADOS, r.tamano)}</select>
        </div>
        <div class="field">
          <label>Sexo</label>
          <select name="sexo">${optHtml(SEXOS, r.sexo)}</select>
        </div>
        <div class="field">
          <label>Marca visual</label>
          <select name="marcaVisual">${optHtml(MARCA_VISUAL, r.marcaVisual)}</select>
        </div>

        <div class="field">
          <label>Técnica o arte</label>
          <select name="tecnica">${optHtml(TECNICAS_PESCA, r.tecnica)}</select>
        </div>
        <div class="field">
          <label>Cebo usado</label>
          <select name="cebo">${optHtml(CEBOS_USADOS, r.cebo)}</select>
        </div>
        <div class="field">
          <label>Línea y gameta</label>
          <input type="text" name="linea" value="${escapeHtml(r.linea || '')}" />
        </div>
        <div class="field">
          <label>Anzuelo</label>
          <input type="text" name="anzuelo" value="${escapeHtml(r.anzuelo || '')}" />
        </div>

        <div class="field">
          <label>Nombre</label>
          <input type="text" name="nombre" value="${escapeHtml(r.nombre || '')}" />
        </div>
        <div class="field">
          <label>Teléfono</label>
          <input type="tel" name="telefono" value="${escapeHtml(r.telefono || '')}" />
        </div>
        <div class="field">
          <label>Correo electrónico</label>
          <input type="email" name="email" value="${escapeHtml(r.email || '')}" />
        </div>

        <div class="field modal-edit-full">
          <label>Comentarios</label>
          <textarea name="comentarios" rows="3">${escapeHtml(r.comentarios || '')}</textarea>
        </div>

        <div class="field modal-edit-full">
          <label>Fotos y vídeos actuales (<span id="edit-media-count">${(r.media || []).length}</span>) — pulsa ✕ para eliminar duplicados</label>
          <div id="edit-existing-media-grid" class="detail-media-grid"></div>
        </div>

        <div class="field modal-edit-full">
          <label>Añadir fotos o vídeos adicionales (opcional)</label>
          <input type="file" id="modal-edit-media" accept="image/*,video/*" multiple />
        </div>
      </form>
    `;

    const editMediaGrid = document.getElementById('edit-existing-media-grid');
    const editMediaCountEl = document.getElementById('edit-media-count');

    async function renderEditMediaGrid() {
      if (!editMediaGrid) return;
      editMediaGrid.innerHTML = '';
      if (editMediaCountEl) editMediaCountEl.textContent = String(pendingEditMedia.length);
      if (!pendingEditMedia.length) {
        editMediaGrid.innerHTML = `<span style="font-size:0.8rem;color:var(--text-muted);">Sin fotos ni vídeos adjuntos.</span>`;
        return;
      }
      for (let mIdx = 0; mIdx < pendingEditMedia.length; mIdx++) {
        const ref = pendingEditMedia[mIdx];
        let src = ref.remoteUrl || '';
        const openHref = ref.originalUrl || src;
        if (!src && ref.id) {
          const rec = await getMediaRecord(ref.id);
          if (rec?.blob) src = URL.createObjectURL(rec.blob);
        }
        const inner = !src
          ? `<div style="padding:18px;text-align:center;font-size:0.78rem;color:var(--text-muted);">📷 ${escapeHtml(ref.name || 'Archivo')}</div>`
          : ref.kind === 'video'
            ? `<video src="${src}" controls playsinline></video>`
            : `<a href="${escapeHtml(openHref || src)}" target="_blank" rel="noopener" title="Abrir imagen original"><img src="${escapeHtml(src)}" alt="${escapeHtml(ref.name)}" loading="lazy" /></a>`;
        editMediaGrid.insertAdjacentHTML(
          'beforeend',
          `<div class="detail-media-item">
            ${inner}
            <button type="button" class="detail-media-remove" data-edit-remove-idx="${mIdx}" title="Quitar esta foto/vídeo">✕</button>
          </div>`
        );
      }
      editMediaGrid.querySelectorAll('[data-edit-remove-idx]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          const idx = Number(btn.dataset.editRemoveIdx);
          pendingEditMedia.splice(idx, 1);
          renderEditMediaGrid();
        });
      });
    }
    renderEditMediaGrid();

    const editForm = document.getElementById('modal-edit-form');
    const recalcBtn = document.getElementById('btn-edit-recalc-meteo');
    const autoToggle = document.getElementById('edit-auto-meteo-toggle');
    const msgEl = document.getElementById('edit-meteo-msg');
    let editAutoTimer = null;

    async function runEditMeteoCalc(isManual = false) {
      const fd = new FormData(editForm);
      const fecha = String(fd.get('fecha') || '').trim();
      const hora = String(fd.get('hora') || '').trim();
      const localidad = String(fd.get('localidad') || '').trim();
      const provincia = String(fd.get('provincia') || '').trim();
      const playa = String(fd.get('playa') || '').trim();
      const lat = String(fd.get('latitud') || '').trim();
      const lon = String(fd.get('longitud') || '').trim();

      if (!fecha || (!localidad && !playa && !(lat && lon))) {
        if (isManual) {
          msgEl.textContent = 'Necesitas al menos Fecha y Localidad (o Playa/GPS) para calcular Meteo y Mar.';
        }
        return;
      }

      recalcBtn.disabled = true;
      msgEl.textContent = 'Consultando Open-Meteo y calculando marea...';
      try {
        const res = await fetchMeteoAndTide({ fecha, hora, localidad, provincia, playa, lat, lon });
        if (res.direccionViento) editForm.elements.direccionViento.value = res.direccionViento;
        if (res.intensidadViento) editForm.elements.intensidadViento.value = res.intensidadViento;
        if (res.momentoMarea) editForm.elements.momentoMarea.value = res.momentoMarea;
        if (res.coeficiente) editForm.elements.coeficiente.value = res.coeficiente;
        if (res.provincia && !editForm.elements.provincia.value) {
          editForm.elements.provincia.value = res.provincia;
        }
        if (res.geocodedOutsideGulf && !lat && !lon && res.resolvedLat && res.resolvedLon) {
          editForm.elements.latitud.value = Number(res.resolvedLat).toFixed(5);
          editForm.elements.longitud.value = Number(res.resolvedLon).toFixed(5);
        }
        msgEl.textContent = `✅ Actualizado: ${res.direccionViento || '—'} · ${res.intensidadViento || '—'} · Coef. ${res.coeficiente || '—'}${res.momentoMarea ? ` (${res.momentoMarea})` : ''}`;
      } catch (err) {
        msgEl.textContent = err.message || 'No se pudo recalcular.';
      } finally {
        recalcBtn.disabled = false;
      }
    }

    recalcBtn?.addEventListener('click', () => runEditMeteoCalc(true));

    // Auto-calcular al completar o modificar Fecha, Hora, Localidad, Playa o GPS
    ['fecha', 'hora', 'localidad', 'playa', 'latitud', 'longitud'].forEach((fieldName) => {
      const el = editForm.elements[fieldName];
      if (!el) return;
      el.addEventListener('change', () => {
        if (!autoToggle?.checked) return;
        clearTimeout(editAutoTimer);
        editAutoTimer = setTimeout(() => runEditMeteoCalc(false), 380);
      });
    });
  }

  async function handleSaveModalEdit() {
    if (!activeModalReportId || !isModalEditing) return;
    const editForm = document.getElementById('modal-edit-form');
    if (!editForm) return;

    modalSaveBtn.disabled = true;
    modalSaveBtn.textContent = 'Guardando...';

    try {
      const fd = new FormData(editForm);
      const patch = {};
      for (const [k, v] of fd.entries()) {
        patch[k] = String(v || '').trim();
      }

      const existing = allReports.find((x) => x.id === activeModalReportId);
      const baseMedia = Array.isArray(pendingEditMedia) ? [...pendingEditMedia] : [...(existing?.media || [])];
      const fileInput = document.getElementById('modal-edit-media');
      if (fileInput?.files?.length) {
        const newMedia = await saveMediaFiles(Array.from(fileInput.files));
        patch.media = [...baseMedia, ...newMedia];
      } else {
        patch.media = baseMedia;
      }

      updateReportById(activeModalReportId, patch);
      allReports = loadReports();
      window.dispatchEvent(new Event('glaucostegus:reportschanged'));
      renderAll();
      await openDetailModal(activeModalReportId);
    } finally {
      modalSaveBtn.disabled = false;
      modalSaveBtn.textContent = '💾 Guardar cambios';
    }
  }

  function closeModal() {
    modal.classList.add('hidden');
    activeModalReportId = null;
    setModalMode(false);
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
