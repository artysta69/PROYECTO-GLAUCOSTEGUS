// Galería pública de fotos por categorías + panel de subida en Admin
// Almacena las fotos en el bucket público de Supabase Storage (sightings-media/gallery/<categoria>/)
// con manifiesto JSON + respaldo automático por listado de carpeta y caché local.

import {
  SUPABASE_CONFIG,
  isSupabaseConfigured,
  getSupabaseHeaders,
  getPublicHeaders,
  ensureFreshAdminSession,
} from './supabase-config.js?v=95';
import { prepareMediaFile, loadReports } from './storage.js?v=95';
import { getLang } from './i18n.js?v=92';

const GALLERY_CACHE_KEY = 'glaucostegus_gallery_cache_v1';
const MANIFEST_ROW_ID = '__gallery_manifest__';
const MANIFEST_PATH = 'gallery/manifest.json';

export const GALLERY_CATEGORIES = [
  { id: 'la-especie', icon: '🐟', es: 'La especie', en: 'The species', defaultCover: './assets/banner-glaucostegus.jpg' },
  { id: 'campanas-marcaje', icon: '🏷️', es: 'Campañas de marcaje', en: 'Tagging campaigns', defaultCover: '' },
  { id: 'el-equipo', icon: '👥', es: 'El equipo', en: 'The team', defaultCover: './assets/gallery-equipo.jpg' },
  { id: 'capturas', icon: '📸', es: 'Reportes', en: 'Reports', defaultCover: '' },
  { id: 'avistamientos', icon: '👀', es: 'Avistamientos', en: 'Sightings', defaultCover: '' },
  { id: 'videos', icon: '🎬', es: 'Vídeos', en: 'Videos', defaultCover: '', isVideo: true },
];

function parseVideoLink(rawUrl) {
  const url = String(rawUrl || '').trim();
  if (!/^https?:\/\//i.test(url)) return null;

  // YouTube (watch?v=, youtu.be/, shorts/, embed/)
  const ytMatch =
    url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/i);
  if (ytMatch) {
    const id = ytMatch[1];
    return {
      kind: 'video',
      provider: 'youtube',
      videoUrl: url,
      embedUrl: `https://www.youtube.com/embed/${id}?autoplay=1&rel=0`,
      url: `https://img.youtube.com/vi/${id}/hqdefault.jpg`,
    };
  }

  // Google Drive (/file/d/ID/ o open?id=ID)
  const driveMatch =
    url.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i) ||
    url.match(/drive\.google\.com\/open\?id=([a-zA-Z0-9_-]+)/i) ||
    url.match(/drive\.google\.com\/uc\?.*id=([a-zA-Z0-9_-]+)/i);
  if (driveMatch) {
    const id = driveMatch[1];
    return {
      kind: 'video',
      provider: 'drive',
      videoUrl: url,
      embedUrl: `https://drive.google.com/file/d/${id}/preview`,
      url: `https://drive.google.com/thumbnail?id=${id}&sz=w800`,
    };
  }

  // Vimeo
  const vimeoMatch = url.match(/vimeo\.com\/(?:video\/)?(\d+)/i);
  if (vimeoMatch) {
    const id = vimeoMatch[1];
    return {
      kind: 'video',
      provider: 'vimeo',
      videoUrl: url,
      embedUrl: `https://player.vimeo.com/video/${id}?autoplay=1`,
      url: '',
    };
  }

  // Archivo directo MP4 / WebM / MOV
  if (/\.(mp4|webm|mov|m4v)(\?|$)/i.test(url)) {
    return {
      kind: 'video',
      provider: 'direct',
      videoUrl: url,
      embedUrl: url,
      url: '',
    };
  }

  // Cualquier otro enlace de vídeo externo (Instagram, TikTok, etc.)
  return {
    kind: 'video',
    provider: 'external',
    videoUrl: url,
    embedUrl: '',
    url: '',
  };
}

const BUILTIN_PHOTOS = {
  'el-equipo': [
    {
      id: 'builtin-equipo-1',
      url: './assets/gallery-equipo.jpg',
      caption: 'Equipo Proyecto Glaucostegus',
      builtin: true,
    },
  ],
};

function emptyCatalog() {
  const out = { _covers: {}, _builtinCaptions: {}, _hiddenReportMedia: [] };
  for (const c of GALLERY_CATEGORIES) out[c.id] = [];
  return out;
}

function loadCachedCatalog() {
  try {
    const raw = localStorage.getItem(GALLERY_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        const out = emptyCatalog();
        out._covers = parsed._covers && typeof parsed._covers === 'object' ? { ...parsed._covers } : {};
        out._builtinCaptions =
          parsed._builtinCaptions && typeof parsed._builtinCaptions === 'object'
            ? { ...parsed._builtinCaptions }
            : {};
        out._hiddenReportMedia = Array.isArray(parsed._hiddenReportMedia) ? [...parsed._hiddenReportMedia] : [];
        for (const c of GALLERY_CATEGORIES) {
          out[c.id] = Array.isArray(parsed[c.id]) ? parsed[c.id] : [];
        }
        return out;
      }
    }
  } catch {
    // ignore corrupt cache
  }
  return emptyCatalog();
}

function saveCachedCatalog(catalog) {
  try {
    localStorage.setItem(GALLERY_CACHE_KEY, JSON.stringify(catalog));
  } catch {
    // ignore quota errors
  }
}

function publicObjectUrl(path) {
  return `${SUPABASE_CONFIG.url}/storage/v1/object/public/${SUPABASE_CONFIG.storageBucket}/${path}`;
}

function normalizeCatalogObj(data) {
  if (!data || typeof data !== 'object') return null;
  const out = emptyCatalog();
  out._covers = data._covers && typeof data._covers === 'object' ? { ...data._covers } : {};
  out._builtinCaptions =
    data._builtinCaptions && typeof data._builtinCaptions === 'object' ? { ...data._builtinCaptions } : {};
  out._hiddenReportMedia = Array.isArray(data._hiddenReportMedia) ? [...data._hiddenReportMedia] : [];
  for (const c of GALLERY_CATEGORIES) {
    out[c.id] = Array.isArray(data[c.id]) ? data[c.id] : [];
  }
  return out;
}

function catalogHasAnyData(cat) {
  if (!cat) return false;
  const hasPhotos = GALLERY_CATEGORIES.some((c) => (cat[c.id] || []).length > 0);
  const hasCovers = cat._covers && Object.keys(cat._covers).length > 0;
  const hasCaps = cat._builtinCaptions && Object.keys(cat._builtinCaptions).length > 0;
  const hasHidden = Array.isArray(cat._hiddenReportMedia) && cat._hiddenReportMedia.length > 0;
  return hasPhotos || hasCovers || hasCaps || hasHidden;
}

async function fetchManifestFromCloud() {
  if (!isSupabaseConfigured()) return null;
  // 1. Leer primero desde la tabla sightings (siempre en tiempo real, soporta UPDATE y sin caché CDN)
  try {
    const restUrl = `${SUPABASE_CONFIG.url}/rest/v1/${SUPABASE_CONFIG.tableName}?id=eq.${MANIFEST_ROW_ID}&select=comentarios`;
    const resp = await fetch(restUrl, {
      headers: getPublicHeaders(),
      cache: 'no-store',
    });
    if (resp.ok) {
      const rows = await resp.json();
      if (Array.isArray(rows) && rows[0]?.comentarios) {
        const parsed = JSON.parse(rows[0].comentarios);
        const norm = normalizeCatalogObj(parsed);
        if (norm) return { catalog: norm, fromRest: true };
      }
    }
  } catch {
    // fallback a Storage
  }

  // 2. Respaldo: antiguo manifest.json en Storage (solo si todavía no se ha migrado a la tabla)
  try {
    const url = `${publicObjectUrl(MANIFEST_PATH)}?t=${Date.now()}`;
    const resp = await fetch(url, { cache: 'no-store' });
    if (!resp.ok) return null;
    const data = await resp.json();
    const norm = normalizeCatalogObj(data);
    return norm ? { catalog: norm, fromRest: false } : null;
  } catch {
    return null;
  }
}

async function listCategoryObjectsFromCloud(catId) {
  if (!isSupabaseConfigured()) return [];
  try {
    const resp = await fetch(
      `${SUPABASE_CONFIG.url}/storage/v1/object/list/${SUPABASE_CONFIG.storageBucket}`,
      {
        method: 'POST',
        headers: getSupabaseHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          prefix: `gallery/${catId}`,
          limit: 100,
          offset: 0,
          sortBy: { column: 'created_at', order: 'desc' },
        }),
      }
    );
    if (!resp.ok) return [];
    const items = await resp.json();
    if (!Array.isArray(items)) return [];
    return items
      .filter((it) => it?.name && /\.(jpg|jpeg|png|webp|gif)$/i.test(it.name))
      .map((it) => {
        const path = `gallery/${catId}/${it.name}`;
        return {
          id: it.id || it.name,
          path,
          url: publicObjectUrl(path),
          caption: '',
          createdAt: it.created_at || new Date().toISOString(),
        };
      });
  } catch {
    return [];
  }
}

async function saveManifestToCloud(catalog) {
  if (!isSupabaseConfigured()) return false;
  await ensureFreshAdminSession();
  // Guardar en la tabla sightings (permite INSERT + UPDATE inmediato sin caché CDN)
  try {
    const resp = await fetch(
      `${SUPABASE_CONFIG.url}/rest/v1/${SUPABASE_CONFIG.tableName}?on_conflict=id`,
      {
        method: 'POST',
        headers: getSupabaseHeaders({
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates,return=minimal',
        }),
        body: JSON.stringify([
          {
            id: MANIFEST_ROW_ID,
            source: 'system_gallery',
            comentarios: JSON.stringify(catalog),
          },
        ]),
      }
    );
    if (resp.ok) return true;
  } catch {
    // ignore
  }
  return false;
}

async function uploadGalleryPhotoToCloud(catId, prepared) {
  const safeName = prepared.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const path = `gallery/${catId}/${Date.now()}-${Math.random().toString(36).slice(2, 6)}-${safeName}`;
  const url = `${SUPABASE_CONFIG.url}/storage/v1/object/${SUPABASE_CONFIG.storageBucket}/${path}`;
  const resp = await fetch(url, {
    method: 'POST',
    headers: getSupabaseHeaders({ 'Content-Type': prepared.type }),
    body: prepared.blob,
  });
  if (!resp.ok) throw new Error(`Storage HTTP ${resp.status}`);
  return {
    id: `gal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    path,
    url: publicObjectUrl(path),
    createdAt: new Date().toISOString(),
  };
}

async function deleteStorageObject(path) {
  if (!isSupabaseConfigured() || !path) return false;
  await ensureFreshAdminSession();
  try {
    const resp = await fetch(
      `${SUPABASE_CONFIG.url}/storage/v1/object/${SUPABASE_CONFIG.storageBucket}`,
      {
        method: 'DELETE',
        headers: getSupabaseHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ prefixes: [path] }),
      }
    );
    return resp.ok;
  } catch {
    return false;
  }
}

export function initGallery() {
  let catalog = loadCachedCatalog();
  let activeModalCat = GALLERY_CATEGORIES[0].id;
  let activeAdminCat = GALLERY_CATEGORIES[0].id;
  let selectedIds = new Set();
  let lightboxItems = [];
  let lightboxIdx = 0;

  // Elementos públicos
  const publicBtns = document.querySelectorAll('[data-gallery-cat]');
  const modal = document.getElementById('gallery-modal');
  const modalTitle = document.getElementById('gallery-modal-title');
  const modalTabs = document.getElementById('gallery-modal-tabs');
  const modalGrid = document.getElementById('gallery-modal-grid');

  // Lightbox
  const lightbox = document.getElementById('gallery-lightbox');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxVideoWrap = document.getElementById('lightbox-video-wrap');
  const lightboxCaption = document.getElementById('lightbox-caption');
  const lightboxPrev = document.getElementById('lightbox-prev');
  const lightboxNext = document.getElementById('lightbox-next');
  const lightboxShield = document.getElementById('lightbox-shield');

  // Protección de fotos subidas: sin clic derecho, sin arrastrar, sin guardar
  // con pulsación larga en móvil. (Disuasorio: una foto visible siempre se
  // puede capturar con captura de pantalla.)
  [modalGrid, lightbox].forEach((el) => {
    if (!el) return;
    el.addEventListener('contextmenu', (e) => {
      if (e.target.closest('.gallery-photo-tile, .lightbox-stage')) e.preventDefault();
    });
    el.addEventListener('dragstart', (e) => {
      if (e.target.closest('.gallery-photo-tile, .lightbox-stage')) e.preventDefault();
    });
  });

  // Elementos Admin
  const adminTabsEl = document.getElementById('admin-gallery-tabs');
  const adminCatSelect = document.getElementById('admin-gallery-cat');
  const adminVideoUrlField = document.getElementById('admin-gallery-video-url-field');
  const adminVideoUrlInput = document.getElementById('admin-gallery-video-url');
  const adminPhotoBtnsEl = document.getElementById('admin-gallery-photo-btns');
  const adminAddVideoBtn = document.getElementById('btn-admin-gallery-add-video');
  const adminCaptionInput = document.getElementById('admin-gallery-caption');
  const adminFileInput = document.getElementById('admin-gallery-files');
  const adminPasteBtn = document.getElementById('btn-admin-gallery-paste');
  const adminStatusEl = document.getElementById('admin-gallery-status');
  const adminBulkBarEl = document.getElementById('admin-gallery-bulk-bar');
  const adminGridEl = document.getElementById('admin-gallery-grid');

  function catLabel(catId) {
    const c = GALLERY_CATEGORIES.find((x) => x.id === catId);
    if (!c) return catId;
    return getLang() === 'en' ? c.en : c.es;
  }

  function buildReportCaption(report) {
    const place = [report.playa, report.localidad].filter(Boolean).join(' · ');
    const dateStr = report.fecha || '';
    const author = (report.nombre || '').trim();
    const head = [place, dateStr].filter(Boolean).join(' · ');
    if (head && author) return `${head} — ${author}`;
    return head || author || 'Reporte ciudadano';
  }

  function getReportGalleryItems(existingUrls) {
    const hiddenSet = new Set(Array.isArray(catalog._hiddenReportMedia) ? catalog._hiddenReportMedia : []);
    const seen = new Set(existingUrls || []);
    const out = [];
    const reports = loadReports();
    const bucketMarker = `/${SUPABASE_CONFIG.storageBucket}/`;

    for (const r of reports) {
      if (!r || !Array.isArray(r.media) || !r.media.length) continue;
      for (let i = 0; i < r.media.length; i++) {
        const m = r.media[i];
        const rawUrl = String(m?.remoteUrl || m?.originalUrl || '').trim();
        if (!rawUrl || !/^https?:\/\//i.test(rawUrl)) continue;
        // Solo incluir archivos subidos desde la app nueva (bucket sightings-media, donde la cesión de permisos es obligatoria),
        // excluyendo los enlaces históricos de Google Drive importados de Google Forms sin esa casilla de permiso.
        const isConsentedWebUpload = rawUrl.includes(bucketMarker);
        if (!isConsentedWebUpload) continue;
        if (hiddenSet.has(rawUrl) || seen.has(rawUrl)) continue;
        seen.add(rawUrl);

        const itemId = `rep-media-${r.id}-${i}`;
        const defaultCap = buildReportCaption(r);
        const caption =
          catalog._builtinCaptions && Object.prototype.hasOwnProperty.call(catalog._builtinCaptions, itemId)
            ? catalog._builtinCaptions[itemId]
            : defaultCap;
        const isVid = m.kind === 'video' || /\.(mp4|mov|webm|m4v)(\?|$)/i.test(rawUrl);

        if (isVid) {
          out.push({
            id: itemId,
            kind: 'video',
            provider: 'direct',
            videoUrl: rawUrl,
            embedUrl: rawUrl,
            url: '',
            mediaKeyUrl: rawUrl,
            caption,
            fromReport: true,
            reportId: r.id,
            createdAt: r.createdAt || r.fecha || '',
          });
        } else {
          out.push({
            id: itemId,
            url: rawUrl,
            mediaKeyUrl: rawUrl,
            caption,
            fromReport: true,
            reportId: r.id,
            createdAt: r.createdAt || r.fecha || '',
          });
        }
      }
    }
    return out;
  }

  function getCategoryPhotos(catId) {
    const uploaded = catalog[catId] || [];
    const builtins = (BUILTIN_PHOTOS[catId] || []).map((b) => ({
      ...b,
      caption:
        catalog._builtinCaptions && Object.prototype.hasOwnProperty.call(catalog._builtinCaptions, b.id)
          ? catalog._builtinCaptions[b.id]
          : b.caption,
    }));
    if (catId === 'capturas') {
      const existingUrls = uploaded.map((x) => x.url || x.videoUrl).filter(Boolean);
      const fromReports = getReportGalleryItems(existingUrls);
      return [...fromReports, ...uploaded, ...builtins];
    }
    return [...uploaded, ...builtins];
  }

  async function applyCaptionToIds(ids, newCaption) {
    const idSet = new Set(ids);
    const list = catalog[activeAdminCat] || [];
    const matchedUploaded = new Set();
    for (const item of list) {
      if (idSet.has(item.id)) {
        item.caption = newCaption;
        matchedUploaded.add(item.id);
      }
    }
    // Fotos integradas o procedentes de reportes ciudadanos: guardar el pie personalizado en _builtinCaptions
    for (const id of idSet) {
      if (!matchedUploaded.has(id)) {
        if (!catalog._builtinCaptions || typeof catalog._builtinCaptions !== 'object') {
          catalog._builtinCaptions = {};
        }
        catalog._builtinCaptions[id] = newCaption;
      }
    }
    saveCachedCatalog(catalog);
    await saveManifestToCloud(catalog);
  }

  function getActiveCoverUrl(catId) {
    const items = getCategoryPhotos(catId);
    const chosen = catalog._covers?.[catId];
    if (chosen && items.some((x) => x.url === chosen)) return chosen;
    const cat = GALLERY_CATEGORIES.find((c) => c.id === catId);
    return items[0]?.url || cat?.defaultCover || '';
  }

  function updatePublicCounts() {
    publicBtns.forEach((btn) => {
      const catId = btn.dataset.galleryCat;
      const items = getCategoryPhotos(catId);
      const count = items.length;
      const badge = btn.querySelector('.gallery-btn-count');
      if (badge) {
        badge.textContent = String(count);
        badge.classList.toggle('hidden', count === 0);
      }
      // Usar la portada elegida (o primera foto / portada por defecto) como fondo del botón
      const coverUrl = getActiveCoverUrl(catId);
      if (coverUrl) {
        btn.style.backgroundImage = `url('${coverUrl.replace(/'/g, "\\'")}')`;
        btn.classList.add('has-cover');
      } else {
        btn.style.backgroundImage = '';
        btn.classList.remove('has-cover');
      }
    });
  }

  async function syncFromCloud() {
    if (!isSupabaseConfigured()) return;
    const remote = await fetchManifestFromCloud();
    if (remote?.fromRest && remote.catalog) {
      catalog = remote.catalog;
    } else if (catalogHasAnyData(catalog)) {
      // Primera migración desde este dispositivo (ej. portátil donde ya se subieron fotos y portadas):
      // subir automáticamente el catálogo local a la nube para que todos los móviles lo reciban al instante.
      await saveManifestToCloud(catalog);
    } else if (remote?.catalog) {
      catalog = remote.catalog;
    } else {
      // Fallback: listar cada carpeta directamente en Storage
      const listed = emptyCatalog();
      await Promise.all(
        GALLERY_CATEGORIES.map(async (c) => {
          listed[c.id] = await listCategoryObjectsFromCloud(c.id);
        })
      );
      const anyFound = GALLERY_CATEGORIES.some((c) => listed[c.id].length > 0);
      if (anyFound) catalog = listed;
    }
    saveCachedCatalog(catalog);
    updatePublicCounts();
    renderAdminGrid();
    if (modal && !modal.classList.contains('hidden')) {
      renderPublicModal(activeModalCat);
    }
  }

  function renderPublicModal(catId) {
    activeModalCat = catId;
    const isEn = getLang() === 'en';
    const cat = GALLERY_CATEGORIES.find((c) => c.id === catId) || GALLERY_CATEGORIES[0];
    if (modalTitle) {
      modalTitle.textContent = `${cat.icon} ${isEn ? cat.en : cat.es}`;
    }

    if (modalTabs) {
      modalTabs.innerHTML = GALLERY_CATEGORIES.map((c) => {
        const count = getCategoryPhotos(c.id).length;
        return `
          <button type="button" class="gallery-tab-btn${c.id === catId ? ' active' : ''}" data-modal-cat="${c.id}">
            ${escapeHtml(isEn ? c.en : c.es)}${count ? ` (${count})` : ''}
          </button>
        `;
      }).join('');
      modalTabs.querySelectorAll('[data-modal-cat]').forEach((b) => {
        b.addEventListener('click', () => renderPublicModal(b.dataset.modalCat));
      });
    }

    const items = getCategoryPhotos(catId);
    if (!modalGrid) return;
    if (!items.length) {
      modalGrid.innerHTML = `
        <div class="gallery-empty">
          ${isEn ? 'No photos uploaded to this section yet.' : 'Todavía no hay fotos publicadas en esta sección.'}
        </div>
      `;
      return;
    }

    modalGrid.innerHTML = items
      .map((item, idx) => {
        const isVid = item.kind === 'video' || Boolean(item.videoUrl);
        const thumbHtml = item.url
          ? `<img src="${escapeHtml(item.url)}" alt="${escapeHtml(item.caption || cat.es)}" loading="lazy" draggable="false" class="protected-photo" />`
          : `<div class="gallery-video-placeholder">🎬</div>`;
        return `
        <button type="button" class="gallery-photo-tile${isVid ? ' is-video-tile' : ''}" data-lb-idx="${idx}">
          ${thumbHtml}
          <span class="photo-shield" aria-hidden="true"></span>
          ${isVid ? '<span class="video-play-badge" aria-hidden="true">▶</span>' : ''}
          ${item.caption ? `<span class="gallery-photo-cap">${escapeHtml(item.caption)}</span>` : ''}
        </button>
      `;
      })
      .join('');

    modalGrid.querySelectorAll('[data-lb-idx]').forEach((tile) => {
      tile.addEventListener('click', () => openLightbox(items, Number(tile.dataset.lbIdx)));
    });
  }

  function openPublicModal(catId) {
    if (!modal) return;
    renderPublicModal(catId);
    modal.classList.remove('hidden');
  }

  function closePublicModal() {
    modal?.classList.add('hidden');
  }

  function openLightbox(items, idx) {
    if (!lightbox || !items.length) return;
    const item = items[idx];
    // Si es un enlace externo sin reproductor embebido (ej. Instagram/TikTok), abrir directamente en nueva pestaña
    if (item && item.kind === 'video' && !item.embedUrl && item.videoUrl) {
      window.open(item.videoUrl, '_blank', 'noopener');
      return;
    }
    lightboxItems = items;
    lightboxIdx = idx;
    updateLightbox();
    lightbox.classList.remove('hidden');
  }

  function updateLightbox() {
    const item = lightboxItems[lightboxIdx];
    if (!item) return;
    const isVid = item.kind === 'video' || Boolean(item.videoUrl);

    if (isVid && lightboxVideoWrap) {
      lightboxImg?.classList.add('hidden');
      lightboxShield?.classList.add('hidden');
      lightboxVideoWrap.classList.remove('hidden');
      if (item.provider === 'direct') {
        lightboxVideoWrap.innerHTML = `<video src="${escapeHtml(item.embedUrl)}" controls controlslist="nodownload" disablepictureinpicture autoplay playsinline class="lightbox-video-player protected-photo"></video>`;
      } else if (item.embedUrl) {
        lightboxVideoWrap.innerHTML = `<iframe src="${escapeHtml(item.embedUrl)}" class="lightbox-video-iframe" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>`;
      } else {
        lightboxVideoWrap.innerHTML = `<a href="${escapeHtml(item.videoUrl)}" target="_blank" rel="noopener" class="btn btn-primary">▶ Abrir vídeo externo ↗</a>`;
      }
    } else {
      if (lightboxVideoWrap) {
        lightboxVideoWrap.innerHTML = '';
        lightboxVideoWrap.classList.add('hidden');
      }
      lightboxShield?.classList.remove('hidden');
      if (lightboxImg) {
        lightboxImg.classList.remove('hidden');
        lightboxImg.src = item.url;
        lightboxImg.alt = item.caption || '';
      }
    }

    if (lightboxCaption) {
      const counter = `${lightboxIdx + 1} / ${lightboxItems.length}`;
      lightboxCaption.textContent = item.caption ? `${item.caption} · ${counter}` : counter;
    }
    const multi = lightboxItems.length > 1;
    lightboxPrev?.classList.toggle('hidden', !multi);
    lightboxNext?.classList.toggle('hidden', !multi);
  }

  function closeLightbox() {
    if (lightboxVideoWrap) {
      lightboxVideoWrap.innerHTML = ''; // Detener reproducción de vídeo al cerrar
      lightboxVideoWrap.classList.add('hidden');
    }
    lightbox?.classList.add('hidden');
  }

  function renderAdminTabs() {
    if (!adminTabsEl) return;
    const isEn = getLang() === 'en';
    adminTabsEl.innerHTML = GALLERY_CATEGORIES.map((c) => {
      const count = getCategoryPhotos(c.id).length;
      return `
        <button type="button" class="gallery-tab-btn${c.id === activeAdminCat ? ' active' : ''}" data-admin-cat="${c.id}">
          ${escapeHtml(isEn ? c.en : c.es)}${count ? ` (${count})` : ''}
        </button>
      `;
    }).join('');
    adminTabsEl.querySelectorAll('[data-admin-cat]').forEach((b) => {
      b.addEventListener('click', () => {
        activeAdminCat = b.dataset.adminCat;
        selectedIds.clear();
        if (adminCatSelect) adminCatSelect.value = activeAdminCat;
        renderAdminGrid();
      });
    });
  }

  function renderBulkBar(items) {
    if (!adminBulkBarEl) return;
    const isEn = getLang() === 'en';
    if (!items.length) {
      adminBulkBarEl.classList.add('hidden');
      adminBulkBarEl.innerHTML = '';
      return;
    }
    // Limpiar IDs que ya no existan en esta carpeta
    const validIds = new Set(items.map((x) => x.id));
    selectedIds.forEach((id) => {
      if (!validIds.has(id)) selectedIds.delete(id);
    });

    const allSelected = selectedIds.size === items.length && items.length > 0;
    const count = selectedIds.size;

    adminBulkBarEl.classList.remove('hidden');
    adminBulkBarEl.innerHTML = `
      <div class="admin-bulk-left">
        <button type="button" id="btn-gal-toggle-all" class="btn btn-outline btn-sm">
          ${allSelected ? (isEn ? 'Deselect all' : 'Quitar selección') : (isEn ? '☑ Select all' : '☑ Seleccionar todas')}
        </button>
        <span class="admin-bulk-count">${
          count
            ? isEn
              ? `${count} selected`
              : `${count} seleccionada(s)`
            : isEn
              ? 'Check multiple photos to set their caption at once'
              : 'Marca varias fotos para ponerles pie de foto a la vez'
        }</span>
      </div>
      ${
        count > 0
          ? `<div class="admin-bulk-right">
               <input type="text" id="admin-bulk-caption-input" placeholder="${
                 isEn ? 'Caption for selected photos...' : 'Pie de foto para las seleccionadas...'
               }" />
               <button type="button" id="btn-gal-apply-bulk-cap" class="btn btn-teal btn-sm">
                 💾 ${isEn ? 'Apply caption' : 'Aplicar pie'}
               </button>
             </div>`
          : ''
      }
    `;

    document.getElementById('btn-gal-toggle-all')?.addEventListener('click', () => {
      if (allSelected) {
        selectedIds.clear();
      } else {
        items.forEach((it) => selectedIds.add(it.id));
      }
      renderAdminGrid();
    });

    document.getElementById('btn-gal-apply-bulk-cap')?.addEventListener('click', async () => {
      const inp = document.getElementById('admin-bulk-caption-input');
      const nextCap = (inp?.value || '').trim();
      const targetIds = Array.from(selectedIds);
      if (!targetIds.length) return;
      await applyCaptionToIds(targetIds, nextCap);
      selectedIds.clear();
      renderAdminGrid();
      if (adminStatusEl) {
        adminStatusEl.className = 'inline-feedback';
        adminStatusEl.textContent = isEn
          ? `✅ Caption updated for ${targetIds.length} photo(s).`
          : `✅ Pie de foto actualizado en ${targetIds.length} foto(s).`;
        adminStatusEl.classList.remove('hidden');
      }
    });
  }

  function syncAdminModeForCategory() {
    const isVideoCat = activeAdminCat === 'videos';
    if (adminVideoUrlField) adminVideoUrlField.style.display = isVideoCat ? '' : 'none';
    adminPhotoBtnsEl?.classList.toggle('hidden', isVideoCat);
    adminAddVideoBtn?.classList.toggle('hidden', !isVideoCat);
  }

  function renderAdminGrid() {
    renderAdminTabs();
    syncAdminModeForCategory();
    if (!adminGridEl) return;
    const isEn = getLang() === 'en';
    const items = getCategoryPhotos(activeAdminCat);
    const activeCover = getActiveCoverUrl(activeAdminCat);
    renderBulkBar(items);

    if (!items.length) {
      adminGridEl.innerHTML = `<div class="admin-gallery-empty">${
        activeAdminCat === 'videos'
          ? isEn
            ? 'No video links added yet. Paste a YouTube or Google Drive link above and click "+ Add video".'
            : 'No hay vídeos todavía. Pega un enlace de YouTube o Google Drive arriba y pulsa "+ Añadir vídeo".'
          : isEn
            ? 'No photos in this folder yet. Upload photos above and choose one as the button background.'
            : 'No hay fotos en esta carpeta todavía. Sube fotos arriba y elige cualquiera como fondo del botón.'
      }</div>`;
      return;
    }

    adminGridEl.innerHTML = items
      .map((item, idx) => {
        const isCover = item.url && item.url === activeCover;
        const isSel = selectedIds.has(item.id);
        const isVid = item.kind === 'video' || Boolean(item.videoUrl);
        const thumbHtml = item.url
          ? `<img src="${escapeHtml(item.url)}" alt="${escapeHtml(item.caption || '')}" loading="lazy" data-admin-lb-idx="${idx}" title="${isEn ? 'Click to preview' : 'Pulsa para ver'}" />`
          : `<div class="gallery-video-placeholder" data-admin-lb-idx="${idx}">🎬</div>`;
        return `
        <div class="admin-gallery-thumb${isCover ? ' is-cover' : ''}${isSel ? ' is-selected' : ''}">
          ${thumbHtml}
          ${isVid ? '<span class="video-play-badge video-play-badge-sm" aria-hidden="true">▶</span>' : ''}
          <label class="admin-select-box" title="${isEn ? 'Select for bulk caption' : 'Seleccionar para pie en bloque'}">
            <input type="checkbox" class="admin-gal-check" data-sel-id="${escapeHtml(item.id)}"${isSel ? ' checked' : ''} />
          </label>
          ${
            item.url
              ? `<button type="button" class="admin-cover-btn${isCover ? ' active' : ''}" data-set-cover-url="${escapeHtml(item.url)}" title="${isEn ? 'Use as button background' : 'Usar como fondo del botón'}">
                   ${isCover ? (isEn ? '★ Cover' : '★ Portada') : (isEn ? '☆ Cover' : '☆ Portada')}
                 </button>`
              : ''
          }
          ${
            !item.builtin
              ? `<button type="button" class="media-remove" data-del-gal-id="${escapeHtml(item.id)}" title="${isEn ? 'Delete' : 'Eliminar'}">✕</button>`
              : ''
          }
          <button type="button" class="admin-gallery-cap-btn" data-edit-cap-id="${escapeHtml(item.id)}" title="${isEn ? 'Add or edit caption' : 'Añadir o editar pie'}">
            <span>${item.caption ? escapeHtml(item.caption) : (isEn ? '+ Add title' : '+ Añadir título')}</span>
            <span class="cap-edit-ico">✏️</span>
          </button>
        </div>
      `;
      })
      .join('');

    adminGridEl.querySelectorAll('[data-admin-lb-idx]').forEach((img) => {
      img.addEventListener('click', () => openLightbox(items, Number(img.dataset.adminLbIdx)));
    });

    adminGridEl.querySelectorAll('.admin-gal-check').forEach((chk) => {
      chk.addEventListener('change', (e) => {
        e.stopPropagation();
        const id = chk.dataset.selId;
        if (chk.checked) selectedIds.add(id);
        else selectedIds.delete(id);
        renderAdminGrid();
      });
    });

    adminGridEl.querySelectorAll('[data-edit-cap-id]').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const targetId = btn.dataset.editCapId;
        const found = items.find((x) => x.id === targetId);
        const promptLabel = isEn
          ? 'Enter caption for this photo (leave blank to clear):'
          : 'Escribe el pie de foto (déjalo vacío para quitarlo):';
        const res = prompt(promptLabel, found?.caption || '');
        if (res === null) return;
        await applyCaptionToIds([targetId], res.trim());
        renderAdminGrid();
        if (adminStatusEl) {
          adminStatusEl.className = 'inline-feedback';
          adminStatusEl.textContent = isEn ? '✅ Photo caption saved.' : '✅ Pie de foto guardado.';
          adminStatusEl.classList.remove('hidden');
        }
      });
    });

    adminGridEl.querySelectorAll('[data-set-cover-url]').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const url = btn.dataset.setCoverUrl;
        if (!catalog._covers || typeof catalog._covers !== 'object') catalog._covers = {};
        catalog._covers[activeAdminCat] = url;
        saveCachedCatalog(catalog);
        updatePublicCounts();
        renderAdminGrid();
        await saveManifestToCloud(catalog);
        if (adminStatusEl) {
          adminStatusEl.className = 'inline-feedback';
          adminStatusEl.textContent = isEn
            ? `★ Button background updated for "${catLabel(activeAdminCat)}".`
            : `★ Fondo del botón actualizado para "${catLabel(activeAdminCat)}".`;
          adminStatusEl.classList.remove('hidden');
        }
      });
    });

    adminGridEl.querySelectorAll('[data-del-gal-id]').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const targetId = btn.dataset.delGalId;
        const foundInAll = items.find((x) => x.id === targetId);
        const msg = foundInAll?.fromReport
          ? isEn
            ? 'Remove this citizen photo from the public Reports album? (It will remain saved in the sighting record.)'
            : '¿Quitar esta foto del álbum público de Reportes? (Seguirá guardada en el registro del avistamiento.)'
          : isEn
            ? 'Delete this photo from the public gallery?'
            : '¿Eliminar esta foto de la galería pública?';
        if (!confirm(msg)) return;

        if (foundInAll?.fromReport) {
          const hideUrl = foundInAll.mediaKeyUrl || foundInAll.url || foundInAll.videoUrl;
          if (!Array.isArray(catalog._hiddenReportMedia)) catalog._hiddenReportMedia = [];
          if (hideUrl && !catalog._hiddenReportMedia.includes(hideUrl)) {
            catalog._hiddenReportMedia.push(hideUrl);
          }
          if (foundInAll.url && catalog._covers?.[activeAdminCat] === foundInAll.url) {
            delete catalog._covers[activeAdminCat];
          }
          saveCachedCatalog(catalog);
          updatePublicCounts();
          renderAdminGrid();
          await saveManifestToCloud(catalog);
          return;
        }

        const list = catalog[activeAdminCat] || [];
        const found = list.find((x) => x.id === targetId);
        catalog[activeAdminCat] = list.filter((x) => x.id !== targetId);
        if (found && catalog._covers?.[activeAdminCat] === found.url) {
          delete catalog._covers[activeAdminCat];
        }
        saveCachedCatalog(catalog);
        updatePublicCounts();
        renderAdminGrid();
        if (found?.path) await deleteStorageObject(found.path);
        await saveManifestToCloud(catalog);
      });
    });
  }

  // Eventos públicos
  publicBtns.forEach((btn) => {
    btn.addEventListener('click', () => openPublicModal(btn.dataset.galleryCat));
  });
  document.getElementById('gallery-modal-close')?.addEventListener('click', closePublicModal);
  document.getElementById('gallery-modal-close-btn')?.addEventListener('click', closePublicModal);
  document.getElementById('gallery-modal-backdrop')?.addEventListener('click', closePublicModal);

  document.getElementById('lightbox-close')?.addEventListener('click', closeLightbox);
  document.getElementById('lightbox-backdrop')?.addEventListener('click', closeLightbox);
  lightboxPrev?.addEventListener('click', () => {
    lightboxIdx = (lightboxIdx - 1 + lightboxItems.length) % lightboxItems.length;
    updateLightbox();
  });
  lightboxNext?.addEventListener('click', () => {
    lightboxIdx = (lightboxIdx + 1) % lightboxItems.length;
    updateLightbox();
  });

  // Eventos Admin
  if (adminCatSelect) {
    adminCatSelect.addEventListener('change', () => {
      activeAdminCat = adminCatSelect.value;
      renderAdminGrid();
    });
  }

  async function uploadGalleryFiles(rawFiles) {
    const files = Array.from(rawFiles || []).filter((f) => f && f.type && f.type.startsWith('image/'));
    if (!files.length) return;

    const isEn = getLang() === 'en';
    const catId = adminCatSelect?.value || activeAdminCat;
    const caption = (adminCaptionInput?.value || '').trim();

    if (adminStatusEl) {
      adminStatusEl.className = 'inline-feedback';
      adminStatusEl.textContent = isEn
        ? `Uploading ${files.length} photo(s) to "${catLabel(catId)}"...`
        : `Subiendo ${files.length} foto(s) a "${catLabel(catId)}"...`;
      adminStatusEl.classList.remove('hidden');
    }

    let uploaded = 0;
    const errors = [];

    for (const file of files) {
      try {
        const prepared = await prepareMediaFile(file);
        const entry = await uploadGalleryPhotoToCloud(catId, prepared);
        entry.caption = caption;
        catalog[catId] = [entry, ...(catalog[catId] || [])];
        uploaded++;
      } catch (err) {
        errors.push(err.message || String(err));
      }
    }

    if (uploaded > 0) {
      saveCachedCatalog(catalog);
      await saveManifestToCloud(catalog);
      if (adminCaptionInput) adminCaptionInput.value = '';
      updatePublicCounts();
      renderAdminGrid();
    }

    if (adminStatusEl) {
      if (errors.length === 0) {
        adminStatusEl.className = 'inline-feedback';
        adminStatusEl.textContent = isEn
          ? `✅ ${uploaded} photo(s) published to "${catLabel(catId)}".`
          : `✅ ${uploaded} foto(s) publicadas en "${catLabel(catId)}".`;
      } else {
        adminStatusEl.className = 'inline-feedback error';
        adminStatusEl.textContent = isEn
          ? `Uploaded ${uploaded}/${files.length}. Error: ${errors[0]}`
          : `Subidas ${uploaded}/${files.length}. Error: ${errors[0]}`;
      }
    }
  }

  if (adminFileInput) {
    adminFileInput.addEventListener('change', async () => {
      const files = Array.from(adminFileInput.files || []);
      adminFileInput.value = '';
      await uploadGalleryFiles(files);
    });
  }

  // Botón ➕ Añadir enlace de vídeo (YouTube, Google Drive, Vimeo, MP4...)
  adminAddVideoBtn?.addEventListener('click', async () => {
    const isEn = getLang() === 'en';
    const rawUrl = (adminVideoUrlInput?.value || '').trim();
    const parsed = parseVideoLink(rawUrl);
    if (!parsed) {
      if (adminStatusEl) {
        adminStatusEl.className = 'inline-feedback error';
        adminStatusEl.textContent = isEn
          ? 'Please paste a valid video URL (https://... from YouTube, Google Drive, Vimeo, or MP4).'
          : 'Pega un enlace válido de vídeo (https://... de YouTube, Google Drive, Vimeo o MP4).';
        adminStatusEl.classList.remove('hidden');
      }
      return;
    }

    const caption = (adminCaptionInput?.value || '').trim();
    const entry = {
      id: `vid-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      ...parsed,
      caption,
      createdAt: new Date().toISOString(),
    };
    catalog.videos = [entry, ...(catalog.videos || [])];
    saveCachedCatalog(catalog);
    await saveManifestToCloud(catalog);
    if (adminVideoUrlInput) adminVideoUrlInput.value = '';
    if (adminCaptionInput) adminCaptionInput.value = '';
    updatePublicCounts();
    renderAdminGrid();

    if (adminStatusEl) {
      adminStatusEl.className = 'inline-feedback';
      adminStatusEl.textContent = isEn
        ? '✅ Video link added to the public Videos gallery.'
        : '✅ Enlace de vídeo añadido a la galería pública de Vídeos.';
      adminStatusEl.classList.remove('hidden');
    }
  });

  // Botón 📋 Pegar desde el portapapeles
  adminPasteBtn?.addEventListener('click', async () => {
    const isEn = getLang() === 'en';
    if (!navigator.clipboard?.read) {
      if (adminStatusEl) {
        adminStatusEl.className = 'inline-feedback error';
        adminStatusEl.textContent = isEn
          ? 'Your browser blocks direct clipboard button — press Cmd+V / Ctrl+V instead!'
          : 'Tu navegador no permite leer el portapapeles desde botón; usa directamente Cmd+V / Ctrl+V.';
        adminStatusEl.classList.remove('hidden');
      }
      return;
    }
    try {
      const clipItems = await navigator.clipboard.read();
      const pastedFiles = [];
      for (const item of clipItems) {
        const imgType = item.types.find((t) => t.startsWith('image/'));
        if (imgType) {
          const blob = await item.getType(imgType);
          const ext = imgType.split('/')[1]?.replace('jpeg', 'jpg') || 'png';
          pastedFiles.push(new File([blob], `pegada-${Date.now()}.${ext}`, { type: imgType }));
        }
      }
      if (!pastedFiles.length) {
        if (adminStatusEl) {
          adminStatusEl.className = 'inline-feedback error';
          adminStatusEl.textContent = isEn
            ? 'No image found in clipboard. Copy an image first, then click Paste or press Cmd+V / Ctrl+V.'
            : 'No hay ninguna imagen en el portapapeles. Copia una imagen primero y pulsa Pegar o Cmd+V / Ctrl+V.';
          adminStatusEl.classList.remove('hidden');
        }
        return;
      }
      await uploadGalleryFiles(pastedFiles);
    } catch {
      if (adminStatusEl) {
        adminStatusEl.className = 'inline-feedback error';
        adminStatusEl.textContent = isEn
          ? 'Clipboard permission denied. You can also press Cmd+V / Ctrl+V anywhere in Admin.'
          : 'Permiso de portapapeles denegado. También puedes pulsar directamente Cmd+V / Ctrl+V en el panel Admin.';
        adminStatusEl.classList.remove('hidden');
      }
    }
  });

  // Atajo directo Cmd+V / Ctrl+V cuando el Panel Admin está visible y autenticado
  document.addEventListener('paste', async (e) => {
    const adminView = document.getElementById('view-admin');
    const adminProtected = document.getElementById('admin-protected-content');
    if (!adminView?.classList.contains('active') || adminProtected?.classList.contains('hidden')) return;

    const items = Array.from(e.clipboardData?.items || []);
    const imgFiles = items
      .filter((it) => it.kind === 'file' && it.type.startsWith('image/'))
      .map((it) => {
        const f = it.getAsFile();
        if (!f) return null;
        if (f.name) return f;
        const ext = (f.type.split('/')[1] || 'png').replace('jpeg', 'jpg');
        return new File([f], `pegada-${Date.now()}.${ext}`, { type: f.type });
      })
      .filter(Boolean);

    if (!imgFiles.length) return;
    e.preventDefault();
    await uploadGalleryFiles(imgFiles);
  });

  window.addEventListener('glaucostegus:langchange', () => {
    renderAdminGrid();
    if (modal && !modal.classList.contains('hidden')) {
      renderPublicModal(activeModalCat);
    }
  });

  function refresh() {
    updatePublicCounts();
    renderAdminGrid();
    if (modal && !modal.classList.contains('hidden')) {
      renderPublicModal(activeModalCat);
    }
  }

  updatePublicCounts();
  renderAdminGrid();
  syncFromCloud();

  return { syncFromCloud, refresh };
}

function escapeHtml(str) {
  return String(str || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
