// Integración con Open-Meteo (histórico + pronóstico) para viento en Cádiz y Huelva
// Sin clave API, gratuito y con caché por (lat, lon, fecha) para acelerar el backfill masivo.

import { DIRECCIONES_VIENTO, INTENSIDADES_VIENTO, findLocalidad, normalizeText } from './data.js?v=58';
import { calculateTideInfo } from './tides.js';

const weatherCache = new Map();
const geocodeCache = new Map();

/**
 * Geocodifica automáticamente cualquier municipio o playa de España (fuera de los 25 de Cádiz/Huelva)
 * usando la API gratuita de Open-Meteo Geocoding (sin clave API y con caché).
 */
async function geocodeSpanishPlace(localidad, provincia, playa) {
  const candidates = [localidad, playa].map((s) => String(s || '').trim()).filter(Boolean);
  if (!candidates.length) return null;

  const provNorm = normalizeText(provincia);

  for (const query of candidates) {
    const cacheKey = `${normalizeText(query)}|${provNorm}`;
    if (geocodeCache.has(cacheKey)) {
      const cached = geocodeCache.get(cacheKey);
      if (cached) return cached;
      continue;
    }

    try {
      const countryOrder = provNorm.includes('PORTUGAL') ? ['PT', 'ES'] : ['ES', 'PT'];
      let results = [];
      for (const cc of countryOrder) {
        const params = new URLSearchParams({
          name: query,
          count: '5',
          language: cc === 'PT' ? 'pt' : 'es',
          format: 'json',
          countryCode: cc,
        });
        const resp = await fetch(`https://geocoding-api.open-meteo.com/v1/search?${params.toString()}`);
        if (!resp.ok) continue;
        const json = await resp.json();
        if (json.results?.length) {
          results = json.results;
          break;
        }
      }
      if (!results.length) {
        geocodeCache.set(cacheKey, null);
        continue;
      }

      // Priorizar coincidencia con la provincia si viene en el Excel
      let best = results[0];
      if (provNorm) {
        const match = results.find(
          (r) =>
            normalizeText(r.admin2 || '').includes(provNorm) ||
            normalizeText(r.admin1 || '').includes(provNorm)
        );
        if (match) best = match;
      }

      const resolved = {
        lat: best.latitude,
        lon: best.longitude,
        name: best.name || query,
        provincia: provincia || (best.admin2 ? best.admin2.toUpperCase() : ''),
      };
      geocodeCache.set(cacheKey, resolved);
      return resolved;
    } catch {
      geocodeCache.set(cacheKey, null);
    }
  }
  return null;
}

/**
 * Convierte grados meteorológicos (0° = Norte, 90° = Este, 180° = Sur, 270° = Oeste)
 * a las 8 direcciones de viento oficiales del formulario.
 */
export function degreesToCompass(deg) {
  if (deg === null || deg === undefined || Number.isNaN(Number(deg))) return '';
  const normalized = ((Number(deg) % 360) + 360) % 360;
  const idx = Math.round(normalized / 45) % 8;
  return DIRECCIONES_VIENTO[idx];
}

/**
 * Convierte velocidad del viento en km/h a los 9 rangos Beaufort del formulario.
 */
export function kmhToBeaufort(kmh) {
  if (kmh === null || kmh === undefined || Number.isNaN(Number(kmh))) return '';
  const v = Math.max(0, Number(kmh));
  if (v <= 2) return INTENSIDADES_VIENTO[0].label; // CALMA (0-2 Km/h)
  if (v < 6) return INTENSIDADES_VIENTO[1].label; // VENTOLINA (2-5 Km/h)
  if (v < 12) return INTENSIDADES_VIENTO[2].label; // FLOJITO (6-11 Km/h)
  if (v < 20) return INTENSIDADES_VIENTO[3].label; // FLOJO (12-19 Km/h)
  if (v < 29) return INTENSIDADES_VIENTO[4].label; // BONANCIBLE (20-28 Km/h)
  if (v < 39) return INTENSIDADES_VIENTO[5].label; // FRESQUITO (29-38 Km/h)
  if (v < 50) return INTENSIDADES_VIENTO[6].label; // FRESCO (39-49 Km/h)
  if (v < 62) return INTENSIDADES_VIENTO[7].label; // FRESCACHÓN (50-61 Km/h)
  return INTENSIDADES_VIENTO[8].label; // TEMPORAL (62-74 Km/h)
}

/**
 * Determina si una fecha (YYYY-MM-DD) debe consultarse en el endpoint archive o forecast de Open-Meteo.
 */
function pickOpenMeteoEndpoint(fechaStr) {
  const today = new Date();
  const target = new Date(`${fechaStr}T12:00:00Z`);
  const diffDays = (today.getTime() - target.getTime()) / 86400000;
  // Open-Meteo Archive suele tener un retardo de ~5 días; para fechas recientes usamos forecast
  if (diffDays > 5) {
    return 'https://archive-api.open-meteo.com/v1/archive';
  }
  return 'https://api.open-meteo.com/v1/forecast';
}

/**
 * Obtiene los datos horarios de viento para una coordenada y fecha desde Open-Meteo (con caché).
 */
async function fetchHourlyWind(lat, lon, fechaStr) {
  const cacheKey = `${lat.toFixed(3)},${lon.toFixed(3)},${fechaStr}`;
  if (weatherCache.has(cacheKey)) {
    return weatherCache.get(cacheKey);
  }

  const baseUrl = pickOpenMeteoEndpoint(fechaStr);
  const params = new URLSearchParams({
    latitude: lat.toFixed(4),
    longitude: lon.toFixed(4),
    start_date: fechaStr,
    end_date: fechaStr,
    hourly: 'wind_speed_10m,wind_direction_10m',
    wind_speed_unit: 'kmh',
    timezone: 'Europe/Madrid',
  });

  const url = `${baseUrl}?${params.toString()}`;
  const resp = await fetch(url);
  if (!resp.ok) {
    throw new Error(`Open-Meteo HTTP ${resp.status}`);
  }
  const json = await resp.json();
  if (!json.hourly || !json.hourly.time) {
    throw new Error('Sin datos horarios de viento para esa fecha');
  }

  weatherCache.set(cacheKey, json.hourly);
  return json.hourly;
}

/**
 * Calcula todos los campos auto-rellenables de "Meteo y Mar" para un avistamiento:
 * - direccionViento
 * - intensidadViento
 * - momentoMarea
 * - coeficiente
 * Devuelve también metadatos (km/h exactos, grados, curva de marea) para mostrar al usuario.
 */
export async function fetchMeteoAndTide({ fecha, hora, localidad, provincia, playa, lat, lon }) {
  if (!fecha) {
    throw new Error('Falta la fecha para calcular Meteo y Mar.');
  }

  const loc = findLocalidad(localidad) || findLocalidad(playa);
  const hasExactCoords =
    lat !== undefined &&
    lat !== '' &&
    lat !== null &&
    lon !== undefined &&
    lon !== '' &&
    lon !== null &&
    !Number.isNaN(Number(lat)) &&
    !Number.isNaN(Number(lon));

  let geocoded = null;
  if (!loc && !hasExactCoords) {
    geocoded = await geocodeSpanishPlace(localidad, provincia, playa);
    if (!geocoded) {
      throw new Error('No se encontraron coordenadas para esa localidad.');
    }
  }

  const queryLat = hasExactCoords ? Number(lat) : loc ? loc.lat : geocoded.lat;
  const queryLon = hasExactCoords ? Number(lon) : loc ? loc.lon : geocoded.lon;
  const tideOffsetMin = loc ? loc.tideOffsetMin : 0;

  // 1. Marea astronómica (síncrona, siempre funciona incluso sin conexión)
  const tideInfo = calculateTideInfo(fecha, hora, tideOffsetMin);

  // 2. Viento histórico / actual vía Open-Meteo
  let direccionViento = '';
  let intensidadViento = '';
  let windKmh = null;
  let windDeg = null;
  let weatherError = null;

  try {
    const hourly = await fetchHourlyWind(queryLat, queryLon, fecha);
    // Seleccionar la hora más cercana (si no hay hora, usar mediodía 12:00)
    let hourIdx = 12;
    if (hora && hora.includes(':')) {
      const [h, m] = hora.split(':').map((v) => Number(v) || 0);
      hourIdx = Math.min(23, Math.max(0, Math.round(h + m / 60)));
    }
    windKmh = hourly.wind_speed_10m?.[hourIdx] ?? null;
    windDeg = hourly.wind_direction_10m?.[hourIdx] ?? null;

    if (windDeg !== null) direccionViento = degreesToCompass(windDeg);
    if (windKmh !== null) intensidadViento = kmhToBeaufort(windKmh);
  } catch (err) {
    weatherError = err.message || 'No se pudo consultar Open-Meteo';
  }

  return {
    localidad: loc?.name || localidad || geocoded?.name || '',
    provincia: loc?.provincia || provincia || geocoded?.provincia || '',
    resolvedLat: queryLat,
    resolvedLon: queryLon,
    geocodedOutsideGulf: Boolean(geocoded),
    direccionViento,
    intensidadViento,
    momentoMarea: tideInfo?.momentoMarea || '',
    coeficiente: tideInfo?.coeficiente || '',
    meta: {
      windKmh,
      windDeg,
      tideInfo,
      weatherError,
      usedExactGps: hasExactCoords,
    },
  };
}

/**
 * Rellena en lote los campos Meteo y Mar para un array de informes (p. ej. Excel histórico).
 * @param {Array} reports
 * @param {Object} options { onlyMissing: true, onProgress: (done, total, stats) => void }
 */
export async function batchBackfillMeteoAndTide(reports, options = {}) {
  const { onlyMissing = true, onProgress } = options;
  const stats = {
    total: reports.length,
    processed: 0,
    updated: 0,
    skipped: 0,
    errors: 0,
  };

  for (let i = 0; i < reports.length; i++) {
    const r = reports[i];
    const needsWindDir = !onlyMissing || !r.direccionViento;
    const needsWindSpd = !onlyMissing || !r.intensidadViento;
    const needsTideState = Boolean(r.hora) && (!onlyMissing || !r.momentoMarea);
    const needsCoef = !onlyMissing || !r.coeficiente;

    const needsAnything = needsWindDir || needsWindSpd || needsTideState || needsCoef;
    if (!needsAnything || !r.fecha || (!r.localidad && !r.playa)) {
      stats.skipped++;
      stats.processed++;
      onProgress?.(stats.processed, stats.total, { ...stats });
      continue;
    }

    try {
      const res = await fetchMeteoAndTide({
        fecha: r.fecha,
        hora: r.hora,
        localidad: r.localidad,
        provincia: r.provincia,
        playa: r.playa,
        lat: r.latitud,
        lon: r.longitud,
      });

      let changed = false;
      if (needsWindDir && res.direccionViento) {
        r.direccionViento = res.direccionViento;
        changed = true;
      }
      if (needsWindSpd && res.intensidadViento) {
        r.intensidadViento = res.intensidadViento;
        changed = true;
      }
      if (needsTideState && res.momentoMarea) {
        r.momentoMarea = res.momentoMarea;
        changed = true;
      }
      if (needsCoef && res.coeficiente) {
        r.coeficiente = res.coeficiente;
        changed = true;
      }
      if (!r.provincia && res.provincia) {
        r.provincia = res.provincia;
        changed = true;
      }
      if (!r.localidad && res.localidad) {
        r.localidad = res.localidad;
        changed = true;
      }
      // Guardar coordenadas geocodificadas para localidades fuera de Cádiz/Huelva para que salgan en el mapa
      if (res.geocodedOutsideGulf && !r.latitud && !r.longitud && res.resolvedLat && res.resolvedLon) {
        r.latitud = String(Number(res.resolvedLat).toFixed(5));
        r.longitud = String(Number(res.resolvedLon).toFixed(5));
        changed = true;
      }

      if (changed) {
        r.meteoBackfilledAt = new Date().toISOString();
        stats.updated++;
      } else {
        stats.skipped++;
      }
    } catch {
      stats.errors++;
    }

    stats.processed++;
    onProgress?.(stats.processed, stats.total, { ...stats });

    // Pausa suave entre peticiones nuevas para respetar Open-Meteo (la caché evita esperas innecesarias)
    if (i < reports.length - 1) {
      await new Promise((resolve) => setTimeout(resolve, 60));
    }
  }

  return stats;
}
