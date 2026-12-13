// Persistencia de avistamientos (localStorage + IndexedDB para fotos/vídeos + soporte Supabase opcional)

import { DEMO_REPORTS, normalizeText } from './data.js';
import { SUPABASE_CONFIG, isSupabaseConfigured } from './supabase-config.js';

const STORAGE_KEY = 'glaucostegus_reports_v1';
const DEMO_SEEDED_KEY = 'glaucostegus_demo_seeded_v1';
const DB_NAME = 'glaucostegus_media_db';
const DB_STORE = 'media_files';

function openMediaDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(DB_STORE)) {
        db.createObjectStore(DB_STORE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

/**
 * Comprime imágenes en el navegador (máx. 1600px, JPEG 0.82) para subidas rápidas desde playa con 4G.
 * Los vídeos se guardan sin recomprimir (con aviso si superan 50MB).
 */
export async function prepareMediaFile(file) {
  const isImage = file.type.startsWith('image/');
  if (!isImage) {
    return {
      blob: file,
      name: file.name,
      type: file.type || 'video/mp4',
      size: file.size,
      kind: 'video',
    };
  }

  try {
    const bitmap = await createImageBitmap(file);
    const maxDim = 1600;
    let { width, height } = bitmap;
    if (width > maxDim || height > maxDim) {
      const ratio = Math.min(maxDim / width, maxDim / height);
      width = Math.round(width * ratio);
      height = Math.round(height * ratio);
    }
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();

    const compressedBlob = await new Promise((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', 0.82)
    );

    if (compressedBlob && compressedBlob.size < file.size) {
      return {
        blob: compressedBlob,
        name: file.name.replace(/\.[^.]+$/, '.jpg'),
        type: 'image/jpeg',
        size: compressedBlob.size,
        kind: 'image',
      };
    }
  } catch {
    // Si el navegador no soporta createImageBitmap para ese formato (ej. HEIC), guardamos el original
  }

  return {
    blob: file,
    name: file.name,
    type: file.type || 'image/jpeg',
    size: file.size,
    kind: 'image',
  };
}

export async function saveMediaFiles(files) {
  const savedRefs = [];
  if (!files || !files.length) return savedRefs;

  const db = await openMediaDb();

  for (const file of files) {
    const prepared = await prepareMediaFile(file);
    const id = `media-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    // Guardar siempre en IndexedDB local
    await new Promise((resolve, reject) => {
      const tx = db.transaction(DB_STORE, 'readwrite');
      tx.objectStore(DB_STORE).put({
        id,
        name: prepared.name,
        type: prepared.type,
        size: prepared.size,
        kind: prepared.kind,
        blob: prepared.blob,
        createdAt: new Date().toISOString(),
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });

    let remoteUrl = '';
    if (isSupabaseConfigured()) {
      try {
        remoteUrl = await uploadToSupabaseStorage(id, prepared);
      } catch (err) {
        console.warn('No se pudo subir multimedia a Supabase, guardado localmente:', err);
      }
    }

    savedRefs.push({
      id,
      name: prepared.name,
      type: prepared.type,
      kind: prepared.kind,
      size: prepared.size,
      remoteUrl,
    });
  }

  return savedRefs;
}

export async function getMediaRecord(id) {
  const db = await openMediaDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(DB_STORE, 'readonly');
    const req = tx.objectStore(DB_STORE).get(id);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
  });
}

async function uploadToSupabaseStorage(id, prepared) {
  const path = `${new Date().getFullYear()}/${id}-${prepared.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
  const url = `${SUPABASE_CONFIG.url}/storage/v1/object/${SUPABASE_CONFIG.storageBucket}/${path}`;
  const resp = await fetch(url, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_CONFIG.anonKey,
      Authorization: `Bearer ${SUPABASE_CONFIG.anonKey}`,
      'Content-Type': prepared.type,
    },
    body: prepared.blob,
  });
  if (!resp.ok) throw new Error(`Storage HTTP ${resp.status}`);
  return `${SUPABASE_CONFIG.url}/storage/v1/object/public/${SUPABASE_CONFIG.storageBucket}/${path}`;
}

export function loadReports() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore corrupt storage
  }

  // Sembrar 5 ejemplos la primera vez para que el panel y el mapa se vean con datos reales
  if (!localStorage.getItem(DEMO_SEEDED_KEY)) {
    localStorage.setItem(DEMO_SEEDED_KEY, '1');
    saveReports(DEMO_REPORTS);
    return [...DEMO_REPORTS];
  }
  return [];
}

export function saveReports(reports) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(reports));
}

export async function addReport(reportData) {
  const report = {
    id: `rep-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
    source: 'web',
    ...reportData,
  };

  const current = loadReports();
  current.unshift(report);
  saveReports(current);

  if (isSupabaseConfigured()) {
    await upsertReportsToSupabase([report]);
  }

  return report;
}

export async function syncReportsFromSupabase() {
  if (!isSupabaseConfigured()) return null;
  try {
    const url = `${SUPABASE_CONFIG.url}/rest/v1/${SUPABASE_CONFIG.tableName}?select=*&order=fecha.desc.nullslast,created_at.desc`;
    const resp = await fetch(url, {
      headers: {
        apikey: SUPABASE_CONFIG.anonKey,
        Authorization: `Bearer ${SUPABASE_CONFIG.anonKey}`,
      },
    });
    if (!resp.ok) throw new Error(`Supabase GET HTTP ${resp.status}`);
    const rows = await resp.json();
    if (!Array.isArray(rows)) return null;

    const remoteReports = rows.map(fromSupabaseRow);
    saveReports(remoteReports);
    return remoteReports;
  } catch (err) {
    console.warn('No se pudo cargar desde Supabase (usando caché local):', err);
    return null;
  }
}

export async function upsertReportsToSupabase(reportsList) {
  if (!isSupabaseConfigured() || !reportsList?.length) return false;
  try {
    // Subir en bloques de 50 filas para fiabilidad
    for (let i = 0; i < reportsList.length; i += 50) {
      const chunk = reportsList.slice(i, i + 50).map(toSupabaseRow);
      const resp = await fetch(
        `${SUPABASE_CONFIG.url}/rest/v1/${SUPABASE_CONFIG.tableName}?on_conflict=id`,
        {
          method: 'POST',
          headers: {
            apikey: SUPABASE_CONFIG.anonKey,
            Authorization: `Bearer ${SUPABASE_CONFIG.anonKey}`,
            'Content-Type': 'application/json',
            Prefer: 'resolution=merge-duplicates,return=minimal',
          },
          body: JSON.stringify(chunk),
        }
      );
      if (!resp.ok) throw new Error(`Supabase UPSERT HTTP ${resp.status}`);
    }
    return true;
  } catch (err) {
    console.warn('No se pudo sincronizar con Supabase:', err);
    return false;
  }
}

export async function deleteReportFromSupabase(id) {
  if (!isSupabaseConfigured() || !id) return false;
  try {
    const resp = await fetch(
      `${SUPABASE_CONFIG.url}/rest/v1/${SUPABASE_CONFIG.tableName}?id=eq.${encodeURIComponent(id)}`,
      {
        method: 'DELETE',
        headers: {
          apikey: SUPABASE_CONFIG.anonKey,
          Authorization: `Bearer ${SUPABASE_CONFIG.anonKey}`,
        },
      }
    );
    return resp.ok;
  } catch (err) {
    console.warn('No se pudo eliminar en Supabase:', err);
    return false;
  }
}

export function reportFingerprint(r) {
  return [
    r.fecha || '',
    r.hora || '',
    normalizeText(r.localidad),
    normalizeText(r.playa),
    normalizeText(r.tamano),
    normalizeText(r.sexo),
    normalizeText(r.nombre),
    normalizeText(r.comentarios).slice(0, 40),
  ].join('|');
}

export function deduplicateReports(list) {
  const seen = new Map();
  const out = [];
  for (const r of list) {
    const fp = reportFingerprint(r);
    if (!seen.has(fp)) {
      seen.set(fp, out.length);
      out.push(r);
    } else {
      // Conservar la versión que tenga más datos (meteo o fotos)
      const prevIdx = seen.get(fp);
      const prev = out[prevIdx];
      const prevScore =
        (prev.direccionViento ? 1 : 0) +
        (prev.momentoMarea ? 1 : 0) +
        (prev.coeficiente ? 1 : 0) +
        ((prev.media || []).length > 0 ? 2 : 0);
      const currScore =
        (r.direccionViento ? 1 : 0) +
        (r.momentoMarea ? 1 : 0) +
        (r.coeficiente ? 1 : 0) +
        ((r.media || []).length > 0 ? 2 : 0);
      if (currScore > prevScore) {
        out[prevIdx] = r;
      }
    }
  }
  return out;
}

export function mergeImportedReports(importedList, replaceExisting = false) {
  const existing = replaceExisting ? [] : loadReports().filter((r) => r.source !== 'demo');
  // Los recién importados van primero y se deduplican automáticamente contra los ya guardados
  const combined = deduplicateReports([...importedList, ...existing]);
  saveReports(combined);
  if (isSupabaseConfigured()) {
    upsertReportsToSupabase(combined);
  }
  return combined;
}

export function removeDuplicateReports() {
  const current = loadReports();
  const cleaned = deduplicateReports(current);
  saveReports(cleaned);
  return {
    reports: cleaned,
    removedCount: current.length - cleaned.length,
  };
}

export function updateReportById(id, patch) {
  const current = loadReports();
  const idx = current.findIndex((r) => r.id === id);
  if (idx === -1) return null;
  current[idx] = { ...current[idx], ...patch };
  saveReports(current);
  if (isSupabaseConfigured()) {
    upsertReportsToSupabase([current[idx]]);
  }
  return current[idx];
}

export function deleteReportById(id) {
  const current = loadReports().filter((r) => r.id !== id);
  saveReports(current);
  if (isSupabaseConfigured()) {
    deleteReportFromSupabase(id);
  }
  return current;
}

export function clearDemoReports() {
  const current = loadReports().filter((r) => r.source !== 'demo');
  saveReports(current);
  return current;
}

function toSupabaseRow(r) {
  return {
    id: r.id,
    created_at: r.createdAt,
    source: r.source,
    nombre: r.nombre,
    telefono: r.telefono,
    fecha: r.fecha || null,
    hora: r.hora || null,
    provincia: r.provincia,
    localidad: r.localidad,
    playa: r.playa,
    latitud: r.latitud ? Number(r.latitud) : null,
    longitud: r.longitud ? Number(r.longitud) : null,
    direccion_viento: r.direccionViento,
    intensidad_viento: r.intensidadViento,
    claridad_agua: r.claridadAgua,
    momento_marea: r.momentoMarea,
    coeficiente: r.coeficiente ? Number(r.coeficiente) : null,
    tecnica: r.tecnica,
    cebo: r.cebo,
    linea: r.linea,
    anzuelo: r.anzuelo,
    ejemplares: r.ejemplares,
    sexo: r.sexo,
    marca_visual: r.marcaVisual,
    tamano: r.tamano,
    devuelto: r.devuelto,
    comentarios: r.comentarios,
    media_urls: (r.media || []).map((m) => m.originalUrl || m.remoteUrl).filter(Boolean),
  };
}

function fromSupabaseRow(row) {
  const mediaUrls = Array.isArray(row.media_urls) ? row.media_urls : [];
  return {
    id: row.id,
    createdAt: row.created_at || new Date().toISOString(),
    source: row.source || 'cloud',
    nombre: row.nombre || '',
    telefono: row.telefono || '',
    fecha: row.fecha || '',
    hora: row.hora || '',
    provincia: row.provincia || '',
    localidad: row.localidad || '',
    playa: row.playa || '',
    latitud: row.latitud !== null && row.latitud !== undefined ? String(row.latitud) : '',
    longitud: row.longitud !== null && row.longitud !== undefined ? String(row.longitud) : '',
    direccionViento: row.direccion_viento || '',
    intensidadViento: row.intensidad_viento || '',
    claridadAgua: row.claridad_agua || '',
    momentoMarea: row.momento_marea || '',
    coeficiente: row.coeficiente !== null && row.coeficiente !== undefined ? String(row.coeficiente) : '',
    tecnica: row.tecnica || '',
    cebo: row.cebo || '',
    linea: row.linea || '',
    anzuelo: row.anzuelo || '',
    ejemplares: row.ejemplares || '',
    sexo: row.sexo || '',
    marcaVisual: row.marca_visual || '',
    tamano: row.tamano || '',
    devuelto: row.devuelto || '',
    comentarios: row.comentarios || '',
    media: mediaUrls.map((url, idx) => {
      const driveMatch =
        String(url).match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i) ||
        String(url).match(/drive\.google\.com\/open\?id=([a-zA-Z0-9_-]+)/i);
      const thumbUrl = driveMatch
        ? `https://drive.google.com/thumbnail?id=${driveMatch[1]}&sz=w1000`
        : url;
      const kind = /\.(mp4|mov|webm|m4v)(\?|$)/i.test(url) ? 'video' : 'image';
      return { name: `Archivo ${idx + 1}`, kind, remoteUrl: thumbUrl, originalUrl: url };
    }),
  };
}
