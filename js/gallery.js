// Galería pública de fotos por categorías + panel de subida en Admin
// Almacena las fotos en el bucket público de Supabase Storage (sightings-media/gallery/<categoria>/)
// con manifiesto JSON + respaldo automático por listado de carpeta y caché local.

import { SUPABASE_CONFIG, isSupabaseConfigured, getSupabaseHeaders } from './supabase-config.js?v=70';
import { prepareMediaFile } from './storage.js?v=70';
import { getLang } from './i18n.js?v=70';

const GALLERY_CACHE_KEY = 'glaucostegus_gallery_cache_v1';
const MANIFEST_PATH = 'gallery/manifest.json';

export const GALLERY_CATEGORIES = [
  { id: 'la-especie', icon: '🐟', es: 'La especie', en: 'The species', defaultCover: './assets/banner-glaucostegus.jpg' },
  { id: 'campanas-marcaje', icon: '🏷️', es: 'Campañas de marcaje', en: 'Tagging campaigns', defaultCover: '' },
  { id: 'el-equipo', icon: '👥', es: 'El equipo', en: 'The team', defaultCover: './assets/gallery-equipo.jpg' },
  { id: 'capturas', icon: '🎣', es: 'Capturas', en: 'Catches', defaultCover: '' },
  { id: 'avistamientos', icon: '👀', es: 'Avistamientos', en: 'Sightings', defaultCover: '' },
];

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
  const out = {};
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

async function fetchManifestFromCloud() {
  if (!isSupabaseConfigured()) return null;
  try {
    const url = `${publicObjectUrl(MANIFEST_PATH)}?t=${Date.now()}`;
    const resp = await fetch(url, { cache: 'no-store' });
    if (!resp.ok) return null;
    const data = await resp.json();
    if (!data || typeof data !== 'object') return null;
    const out = emptyCatalog();
    for (const c of GALLERY_CATEGORIES) {
      out[c.id] = Array.isArray(data[c.id]) ? data[c.id] : [];
    }
    return out;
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
  const blob = new Blob([JSON.stringify(catalog)], { type: 'application/json' });
  const url = `${SUPABASE_CONFIG.url}/storage/v1/object/${SUPABASE_CONFIG.storageBucket}/${MANIFEST_PATH}`;
  try {
    const resp = await fetch(url, {
      method: 'POST',
      headers: getSupabaseHeaders({
        'Content-Type': 'application/json',
        'x-upsert': 'true',
      }),
      body: blob,
    });
    if (resp.ok) return true;
    // Reintentar con PUT si POST x-upsert requiere UPDATE
    const putResp = await fetch(url, {
      method: 'PUT',
      headers: getSupabaseHeaders({ 'Content-Type': 'application/json' }),
      body: blob,
    });
    return putResp.ok;
  } catch {
    return false;
  }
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
  const lightboxCaption = document.getElementById('lightbox-caption');
  const lightboxPrev = document.getElementById('lightbox-prev');
  const lightboxNext = document.getElementById('lightbox-next');

  // Elementos Admin
  const adminCatSelect = document.getElementById('admin-gallery-cat');
  const adminCaptionInput = document.getElementById('admin-gallery-caption');
  const adminFileInput = document.getElementById('admin-gallery-files');
  const adminStatusEl = document.getElementById('admin-gallery-status');
  const adminGridEl = document.getElementById('admin-gallery-grid');

  function catLabel(catId) {
    const c = GALLERY_CATEGORIES.find((x) => x.id === catId);
    if (!c) return catId;
    return getLang() === 'en' ? c.en : c.es;
  }

  function getCategoryPhotos(catId) {
    const uploaded = catalog[catId] || [];
    const builtins = BUILTIN_PHOTOS[catId] || [];
    return [...uploaded, ...builtins];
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
      // Usar la primera foto de la galería (o portada por defecto) como fondo del botón
      const cat = GALLERY_CATEGORIES.find((c) => c.id === catId);
      const coverUrl = items[0]?.url || cat?.defaultCover || '';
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
    const manifest = await fetchManifestFromCloud();
    if (manifest) {
      catalog = manifest;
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
      .map(
        (item, idx) => `
        <button type="button" class="gallery-photo-tile" data-lb-idx="${idx}">
          <img src="${escapeHtml(item.url)}" alt="${escapeHtml(item.caption || cat.es)}" loading="lazy" />
          ${item.caption ? `<span class="gallery-photo-cap">${escapeHtml(item.caption)}</span>` : ''}
        </button>
      `
      )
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
    lightboxItems = items;
    lightboxIdx = idx;
    updateLightbox();
    lightbox.classList.remove('hidden');
  }

  function updateLightbox() {
    const item = lightboxItems[lightboxIdx];
    if (!item) return;
    if (lightboxImg) {
      lightboxImg.src = item.url;
      lightboxImg.alt = item.caption || '';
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
    lightbox?.classList.add('hidden');
  }

  function renderAdminGrid() {
    if (!adminGridEl) return;
    const isEn = getLang() === 'en';
    const items = catalog[activeAdminCat] || [];
    if (!items.length) {
      adminGridEl.innerHTML = `<div class="admin-gallery-empty">${
        isEn ? 'No photos in this category yet.' : 'No hay fotos en esta categoría todavía.'
      }</div>`;
      return;
    }

    adminGridEl.innerHTML = items
      .map(
        (item) => `
        <div class="admin-gallery-thumb">
          <img src="${escapeHtml(item.url)}" alt="${escapeHtml(item.caption || '')}" loading="lazy" />
          ${item.caption ? `<div class="admin-gallery-cap">${escapeHtml(item.caption)}</div>` : ''}
          <button type="button" class="media-remove" data-del-gal-id="${escapeHtml(item.id)}" title="${isEn ? 'Delete photo' : 'Eliminar foto'}">✕</button>
        </div>
      `
      )
      .join('');

    adminGridEl.querySelectorAll('[data-del-gal-id]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const targetId = btn.dataset.delGalId;
        const msg = isEn ? 'Delete this photo from the public gallery?' : '¿Eliminar esta foto de la galería pública?';
        if (!confirm(msg)) return;
        const list = catalog[activeAdminCat] || [];
        const found = list.find((x) => x.id === targetId);
        catalog[activeAdminCat] = list.filter((x) => x.id !== targetId);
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

  if (adminFileInput) {
    adminFileInput.addEventListener('change', async () => {
      const files = Array.from(adminFileInput.files || []).filter((f) => f.type.startsWith('image/'));
      adminFileInput.value = '';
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
    });
  }

  window.addEventListener('glaucostegus:langchange', () => {
    renderAdminGrid();
    if (modal && !modal.classList.contains('hidden')) {
      renderPublicModal(activeModalCat);
    }
  });

  updatePublicCounts();
  renderAdminGrid();
  syncFromCloud();

  return { syncFromCloud };
}

function escapeHtml(str) {
  return String(str || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
