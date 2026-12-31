// Persistencia de avistamientos (localStorage + IndexedDB para fotos/vídeos + soporte Supabase opcional)

import { DEMO_REPORTS, normalizeText, normalizeCebo } from './data.js?v=91';
import {
  SUPABASE_CONFIG,
  isSupabaseConfigured,
  getSupabaseHeaders,
  getPublicHeaders,
  ensureFreshAdminSession,
} from './supabase-config.js?v=95';

const STORAGE_KEY = 'glaucostegus_reports_v1';
const NOT_DUP_STORAGE_KEY = 'glaucostegus_not_dups_v1';
const NOT_DUP_ROW_ID = '__not_duplicates__';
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
    headers: getSupabaseHeaders({
      'Content-Type': prepared.type,
    }),
    body: prepared.blob,
  });
  if (!resp.ok) throw new Error(`Storage HTTP ${resp.status}`);
  return `${SUPABASE_CONFIG.url}/storage/v1/object/public/${SUPABASE_CONFIG.storageBucket}/${path}`;
}

function sanitizeMarcaVisual(val) {
  const s = String(val || '').trim();
  if (!s) return '';
  // Limpiar timestamps accidentales procedentes de la columna "Marca temporal" de Google Forms
  if (/GMT[+-]\d{4}|hora est[aá]ndar|^\w{3}\s+\w{3}\s+\d{2}\s+\d{4}\s+\d{2}:\d{2}/i.test(s)) {
    return '';
  }
  return s;
}

export function loadReports() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.map((r) =>
          r
            ? {
                ...r,
                cebo: r.cebo ? normalizeCebo(r.cebo) : r.cebo,
                marcaVisual: sanitizeMarcaVisual(r.marcaVisual),
              }
            : r
        );
      }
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
    cebo: normalizeCebo(reportData.cebo),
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
      headers: getPublicHeaders(),
    });
    if (!resp.ok) throw new Error(`Supabase GET HTTP ${resp.status}`);
    const rows = await resp.json();
    if (!Array.isArray(rows)) return null;

    // Si la nube ya tiene datos, usarlos como fuente de verdad;
    // extraer la lista de pares marcados como "no duplicados" y excluir registros internos del sistema.
    const notDupRow = rows.find((r) => r.id === NOT_DUP_ROW_ID);
    if (notDupRow?.comentarios) {
      try {
        const parsed = JSON.parse(notDupRow.comentarios);
        if (Array.isArray(parsed)) {
          const merged = new Set([...loadNotDuplicatePairs(), ...parsed]);
          saveNotDuplicatePairs(Array.from(merged));
        }
      } catch {
        // ignore
      }
    }

    const sightingRows = rows.filter(
      (r) =>
        r.id !== '__gallery_manifest__' &&
        r.id !== NOT_DUP_ROW_ID &&
        r.source !== 'system_gallery' &&
        r.source !== 'system_not_dups'
    );
    const remoteReports = sightingRows.map(fromSupabaseRow);
    saveReports(remoteReports);
    return remoteReports;
  } catch (err) {
    console.warn('No se pudo cargar desde Supabase (usando caché local):', err);
    return null;
  }
}

export async function upsertReportsToSupabase(reportsList) {
  if (!isSupabaseConfigured() || !reportsList?.length) return { ok: false, synced: 0, errors: [] };
  await ensureFreshAdminSession();
  let synced = 0;
  const errors = [];

  async function postRows(rows, stripEmail = false) {
    const payload = stripEmail
      ? rows.map(({ email, ...rest }) => rest)
      : rows;
    const resp = await fetch(
      `${SUPABASE_CONFIG.url}/rest/v1/${SUPABASE_CONFIG.tableName}?on_conflict=id`,
      {
        method: 'POST',
        headers: getSupabaseHeaders({
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates,return=minimal',
        }),
        body: JSON.stringify(payload),
      }
    );
    if (!resp.ok) {
      const detail = await resp.text().catch(() => '');
      if (!stripEmail && resp.status === 400 && /email/i.test(detail)) {
        console.warn('Columna "email" aún no creada en Supabase; guardando sin email hasta ejecutar la migración SQL.');
        return postRows(rows, true);
      }
      throw new Error(`HTTP ${resp.status}${detail ? `: ${detail.slice(0, 140)}` : ''}`);
    }
  }

  for (let i = 0; i < reportsList.length; i += 50) {
    const slice = reportsList.slice(i, i + 50);
    const chunk = slice.map(toSupabaseRow);
    try {
      await postRows(chunk);
      synced += chunk.length;
    } catch (chunkErr) {
      console.warn('Bloque rechazado por Supabase, reintentando fila por fila:', chunkErr);
      for (const row of chunk) {
        try {
          await postRows([row]);
          synced++;
        } catch (rowErr) {
          errors.push(`${row.id}: ${rowErr.message}`);
        }
      }
    }
  }

  return { ok: errors.length === 0, synced, errors };
}

export async function deleteReportFromSupabase(id) {
  if (!isSupabaseConfigured() || !id) return { ok: false, error: 'Supabase no configurado' };
  await ensureFreshAdminSession();
  try {
    const resp = await fetch(
      `${SUPABASE_CONFIG.url}/rest/v1/${SUPABASE_CONFIG.tableName}?id=eq.${encodeURIComponent(id)}`,
      {
        method: 'DELETE',
        headers: getSupabaseHeaders({ Prefer: 'return=representation' }),
      }
    );
    if (!resp.ok) {
      const detail = await resp.text().catch(() => '');
      const errMsg = `HTTP ${resp.status}${detail ? `: ${detail.slice(0, 140)}` : ''}`;
      console.warn('No se pudo eliminar en Supabase:', errMsg);
      return { ok: false, error: errMsg };
    }
    const deletedRows = await resp.json().catch(() => []);
    if (!Array.isArray(deletedRows) || deletedRows.length === 0) {
      const errMsg = 'Supabase devolvió 0 filas eliminadas (revisa las políticas RLS de DELETE/SELECT para authenticated o vuelve a iniciar sesión en Admin).';
      console.warn(errMsg, id);
      return { ok: false, error: errMsg };
    }
    return { ok: true };
  } catch (err) {
    console.warn('No se pudo eliminar en Supabase:', err);
    return { ok: false, error: err?.message || String(err) };
  }
}

function normalizePhoneDigits(val) {
  return String(val || '').replace(/\D/g, '').slice(-9);
}

/**
 * Devuelve true si dos registros tienen contactos claramente distintos
 * (por ejemplo, dos pescadores diferentes en la misma playa el mismo día).
 * Si alguno de los dos no tiene contacto, NO se consideran incompatibles (podrían ser duplicados).
 */
function haveConflictingContacts(a, b) {
  const telA = normalizePhoneDigits(a.telefono);
  const telB = normalizePhoneDigits(b.telefono);
  if (telA.length >= 7 && telB.length >= 7 && telA !== telB) return true;

  const emailA = normalizeText(a.email);
  const emailB = normalizeText(b.email);
  if (emailA && emailB && emailA !== emailB) return true;

  const nameA = normalizeText(a.nombre);
  const nameB = normalizeText(b.nombre);
  if (nameA && nameB && nameA !== nameB && !nameA.includes(nameB) && !nameB.includes(nameA)) {
    return true;
  }
  return false;
}

export function reportFingerprint(r) {
  return [
    r.fecha || '',
    r.hora || '',
    normalizeText(r.localidad),
    normalizeText(r.playa),
    normalizeText(r.tamano),
    normalizeText(r.sexo),
  ].join('|');
}

function pairKey(idA, idB) {
  return [String(idA || ''), String(idB || '')].sort().join('::');
}

export function loadNotDuplicatePairs() {
  try {
    const raw = localStorage.getItem(NOT_DUP_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return [];
}

function saveNotDuplicatePairs(pairs) {
  try {
    localStorage.setItem(NOT_DUP_STORAGE_KEY, JSON.stringify(pairs));
  } catch {
    // ignore
  }
}

export async function markGroupAsNotDuplicates(ids) {
  const uniqueIds = Array.from(new Set((ids || []).filter(Boolean)));
  if (uniqueIds.length < 2) return;
  const set = new Set(loadNotDuplicatePairs());
  for (let i = 0; i < uniqueIds.length; i++) {
    for (let j = i + 1; j < uniqueIds.length; j++) {
      set.add(pairKey(uniqueIds[i], uniqueIds[j]));
    }
  }
  const updated = Array.from(set);
  saveNotDuplicatePairs(updated);

  if (isSupabaseConfigured()) {
    await ensureFreshAdminSession();
    try {
      await fetch(`${SUPABASE_CONFIG.url}/rest/v1/${SUPABASE_CONFIG.tableName}?on_conflict=id`, {
        method: 'POST',
        headers: getSupabaseHeaders({
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates,return=minimal',
        }),
        body: JSON.stringify([
          {
            id: NOT_DUP_ROW_ID,
            source: 'system_not_dups',
            comentarios: JSON.stringify(updated),
          },
        ]),
      });
    } catch {
      // ignore offline
    }
  }
}

function clusterByFingerprintAndContact(list) {
  const notDupSet = new Set(loadNotDuplicatePairs());
  const byFp = new Map();
  for (const r of list) {
    const fp = reportFingerprint(r);
    if (!byFp.has(fp)) byFp.set(fp, []);
    byFp.get(fp).push(r);
  }

  // Dentro de cada fingerprint, separar en subgrupos compatibles por contacto y no descartados manualmente
  const clusters = [];
  for (const bucket of byFp.values()) {
    const subGroups = [];
    for (const r of bucket) {
      let placed = false;
      for (const sg of subGroups) {
        const incompatible = sg.some(
          (member) => haveConflictingContacts(member, r) || notDupSet.has(pairKey(member.id, r.id))
        );
        if (!incompatible) {
          sg.push(r);
          placed = true;
          break;
        }
      }
      if (!placed) subGroups.push([r]);
    }
    clusters.push(...subGroups);
  }
  return clusters;
}

export function deduplicateReports(list) {
  const clusters = clusterByFingerprintAndContact(list);
  const out = [];
  for (const group of clusters) {
    if (group.length === 1) {
      out.push(group[0]);
    } else {
      // Conservar la versión que tenga más datos (meteo, fotos o contacto)
      let best = group[0];
      let bestScore = -1;
      for (const r of group) {
        const score =
          (r.direccionViento ? 1 : 0) +
          (r.momentoMarea ? 1 : 0) +
          (r.coeficiente ? 1 : 0) +
          (r.nombre ? 1 : 0) +
          (r.telefono ? 1 : 0) +
          ((r.media || []).length > 0 ? 2 : 0);
        if (score > bestScore) {
          bestScore = score;
          best = r;
        }
      }
      out.push(best);
    }
  }
  return out;
}

export async function clearAllSupabaseSightings() {
  if (!isSupabaseConfigured()) return { ok: true };
  await ensureFreshAdminSession();
  try {
    const resp = await fetch(
      `${SUPABASE_CONFIG.url}/rest/v1/${SUPABASE_CONFIG.tableName}?id=not.in.(__gallery_manifest__,${NOT_DUP_ROW_ID})`,
      {
        method: 'DELETE',
        headers: getSupabaseHeaders(),
      }
    );
    if (!resp.ok) {
      const detail = await resp.text().catch(() => '');
      return { ok: false, error: `HTTP ${resp.status}${detail ? `: ${detail.slice(0, 140)}` : ''}` };
    }
    return { ok: true };
  } catch (err) {
    console.warn('No se pudieron limpiar los registros anteriores en Supabase:', err);
    return { ok: false, error: err?.message || String(err) };
  }
}

export async function mergeImportedReports(importedList, replaceExisting = false) {
  const existing = replaceExisting ? [] : loadReports().filter((r) => r.source !== 'demo');
  // Si se reemplaza todo, conservar las filas del Excel tal cual (ej. 2 ejemplares distintos el mismo día/playa)
  const combined = replaceExisting
    ? [...importedList]
    : deduplicateReports([...importedList, ...existing]);
  saveReports(combined);
  if (isSupabaseConfigured()) {
    if (replaceExisting) {
      await clearAllSupabaseSightings();
    }
    await upsertReportsToSupabase(combined);
  }
  return combined;
}

export function findDuplicateGroups(list) {
  const notDupSet = new Set(loadNotDuplicatePairs());
  // Para revisión manual lado a lado: agrupar por misma fecha + misma localidad (o playa),
  // aunque falte hora, tamaño, sexo o varíe ligeramente el nombre de la playa.
  // Se respetan los contactos distintos (dos pescadores distintos no se agrupan) y los marcados como "no duplicados".
  const byDayPlace = new Map();
  for (const r of list) {
    if (!r || !r.fecha) continue;
    const loc = normalizeText(r.localidad) || normalizeText(r.playa);
    if (!loc) continue;
    const key = `${r.fecha}|${loc}`;
    if (!byDayPlace.has(key)) byDayPlace.set(key, []);
    byDayPlace.get(key).push(r);
  }

  const groups = [];
  for (const bucket of byDayPlace.values()) {
    if (bucket.length < 2) continue;
    const subGroups = [];
    for (const r of bucket) {
      let placed = false;
      for (const sg of subGroups) {
        const incompatible = sg.some(
          (member) => haveConflictingContacts(member, r) || notDupSet.has(pairKey(member.id, r.id))
        );
        if (!incompatible) {
          sg.push(r);
          placed = true;
          break;
        }
      }
      if (!placed) subGroups.push([r]);
    }
    for (const sg of subGroups) {
      if (sg.length > 1) groups.push(sg);
    }
  }
  return groups;
}

export function removeDuplicateReports() {
  const current = loadReports();
  const cleaned = deduplicateReports(current);
  const keptIds = new Set(cleaned.map((r) => r.id));
  const removedIds = current.filter((r) => !keptIds.has(r.id)).map((r) => r.id);
  saveReports(cleaned);
  if (isSupabaseConfigured() && removedIds.length) {
    removedIds.forEach((id) => deleteReportFromSupabase(id));
  }
  return {
    reports: cleaned,
    removedCount: removedIds.length,
  };
}

export function updateReportById(id, patch, { skipCloud = false } = {}) {
  const current = loadReports();
  const idx = current.findIndex((r) => r.id === id);
  if (idx === -1) return null;
  current[idx] = { ...current[idx], ...patch };
  if (current[idx].cebo) {
    current[idx].cebo = normalizeCebo(current[idx].cebo);
  }
  saveReports(current);
  if (!skipCloud && isSupabaseConfigured()) {
    upsertReportsToSupabase([current[idx]]).then((res) => {
      if (res && !res.ok) {
        window.dispatchEvent(
          new CustomEvent('glaucostegus:clouderror', {
            detail: `No se pudo guardar el cambio en Supabase (${res.errors?.[0] || 'Error RLS/sesión'}).`,
          })
        );
      }
    });
  }
  return current[idx];
}

export function deleteReportById(id, { skipCloud = false } = {}) {
  const current = loadReports().filter((r) => r.id !== id);
  saveReports(current);
  if (!skipCloud && isSupabaseConfigured()) {
    deleteReportFromSupabase(id).then((res) => {
      if (res && !res.ok) {
        window.dispatchEvent(
          new CustomEvent('glaucostegus:clouderror', {
            detail: `No se pudo borrar el registro en Supabase (${res.error || 'Error RLS/sesión'}). Si recargas, volverá a aparecer hasta corregirlo.`,
          })
        );
      }
    });
  }
  return current;
}

export function clearDemoReports() {
  const current = loadReports().filter((r) => r.source !== 'demo');
  saveReports(current);
  return current;
}

function sanitizeIsoDateForPg(val) {
  const s = String(val || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const [y, m, d] = s.split('-').map(Number);
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() + 1 !== m || dt.getUTCDate() !== d) return null;
  return s;
}

function sanitizeNumberForPg(val, isInt = false) {
  if (val === null || val === undefined || val === '') return null;
  const n = isInt ? parseInt(String(val), 10) : Number(String(val).replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}

function toSupabaseRow(r) {
  return {
    id: r.id,
    created_at: r.createdAt || new Date().toISOString(),
    source: r.source || 'web',
    nombre: r.nombre || '',
    telefono: r.telefono || '',
    email: r.email || '',
    fecha: sanitizeIsoDateForPg(r.fecha),
    hora: r.hora || null,
    provincia: r.provincia || '',
    localidad: r.localidad || '',
    playa: r.playa || '',
    latitud: sanitizeNumberForPg(r.latitud, false),
    longitud: sanitizeNumberForPg(r.longitud, false),
    direccion_viento: r.direccionViento || '',
    intensidad_viento: r.intensidadViento || '',
    claridad_agua: r.claridadAgua || '',
    momento_marea: r.momentoMarea || '',
    coeficiente: sanitizeNumberForPg(r.coeficiente, true),
    tecnica: r.tecnica || '',
    cebo: r.cebo || '',
    linea: r.linea || '',
    anzuelo: r.anzuelo || '',
    ejemplares: r.ejemplares || '',
    sexo: r.sexo || '',
    marca_visual: r.marcaVisual || '',
    tamano: r.tamano || '',
    devuelto: r.devuelto || '',
    comentarios: r.comentarios || '',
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
    email: row.email || '',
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
    cebo: normalizeCebo(row.cebo || ''),
    linea: row.linea || '',
    anzuelo: row.anzuelo || '',
    ejemplares: row.ejemplares || '',
    sexo: row.sexo || '',
    marcaVisual: sanitizeMarcaVisual(row.marca_visual),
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
