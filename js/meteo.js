// Integración con Open-Meteo (histórico + pronóstico) para viento en Cádiz y Huelva
// Sin clave API, gratuito y con caché por (lat, lon, fecha) para acelerar el backfill masivo.

import {
  DIRECCIONES_VIENTO,
  INTENSIDADES_VIENTO,
  findLocalidad,
  findNearestLocalidad,
  normalizeText,
} from './data.js?v=91';
import { calculateTideInfo } from './tides.js?v=91';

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
  // Las etiquetas son rangos enteros: se clasifica con el km/h redondeado para
  // que 11,7 km/h no salga como "FLOJITO (6-11)".
  const v = Math.round(Math.max(0, Number(kmh)));
  if (v <= 2) return INTENSIDADES_VIENTO[0].label; // CALMA (0-2 Km/h)
  if (v <= 5) return INTENSIDADES_VIENTO[1].label; // VENTOLINA (2-5 Km/h)
  if (v <= 11) return INTENSIDADES_VIENTO[2].label; // FLOJITO (6-11 Km/h)
  if (v <= 19) return INTENSIDADES_VIENTO[3].label; // FLOJO (12-19 Km/h)
  if (v <= 28) return INTENSIDADES_VIENTO[4].label; // BONANCIBLE (20-28 Km/h)
  if (v <= 38) return INTENSIDADES_VIENTO[5].label; // FRESQUITO (29-38 Km/h)
  if (v <= 49) return INTENSIDADES_VIENTO[6].label; // FRESCO (39-49 Km/h)
  if (v <= 61) return INTENSIDADES_VIENTO[7].label; // FRESCACHÓN (50-61 Km/h)
  return INTENSIDADES_VIENTO[8].label; // TEMPORAL (62-74 Km/h)
}

/**
 * Estrategia de viento Open-Meteo.
 *
 * Antes se pedía un solo modelo implícito (best_match). El 29-12-2026 en Punta
 * Umbría eso era ICON-EU y daba SO 2,4 km/h a las 20:00, cuando ECMWF/GFS ya
 * daban O/NO y AEMET observó NO 9 km/h en Huelva a las 19:00. Ahora se piden
 * tres modelos explícitos y se combinan con mediana vectorial, interpolando a
 * la hora exacta del avistamiento en vez de redondear a la hora más cercana.
 * Sigue siendo una estimación de modelo, no viento observado en la playa.
 */
const WIND_MODELS = ['icon_eu', 'ecmwf_ifs', 'gfs_seamless'];
const WIND_MODEL_LABELS = {
  icon_eu: 'ICON-EU',
  ecmwf_ifs: 'ECMWF',
  gfs_seamless: 'GFS',
  best_match: 'Open-Meteo',
};

function addDays(fechaStr, days) {
  const d = new Date(`${fechaStr}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function windRequestPlan(fechaStr) {
  const todayStr = new Date().toISOString().slice(0, 10);

  // Archivo de previsiones cortas: modelos fijos desde 2022-11-24.
  if (fechaStr >= '2022-11-24' && fechaStr <= todayStr) {
    return {
      baseUrl: 'https://historical-forecast-api.open-meteo.com/v1/forecast',
      models: WIND_MODELS,
      source: 'historical-forecast',
    };
  }

  // Fecha futura o de hoy aún no archivada: previsión con los mismos modelos.
  if (fechaStr > todayStr) {
    return {
      baseUrl: 'https://api.open-meteo.com/v1/forecast',
      models: WIND_MODELS,
      source: 'forecast',
    };
  }

  // Avistamientos antiguos: reanálisis. best_match usa ERA5 en fechas viejas.
  return {
    baseUrl: 'https://archive-api.open-meteo.com/v1/archive',
    models: ['best_match'],
    source: 'archive',
  };
}

async function fetchHourlyWind(lat, lon, fechaStr, timezone) {
  const plan = windRequestPlan(fechaStr);
  const cacheKey = `${lat.toFixed(3)},${lon.toFixed(3)},${fechaStr},${timezone},${plan.source}`;
  if (weatherCache.has(cacheKey)) {
    return weatherCache.get(cacheKey);
  }

  const params = new URLSearchParams({
    latitude: lat.toFixed(4),
    longitude: lon.toFixed(4),
    // Día siguiente incluido para interpolar avistamientos de las 23:xx.
    start_date: fechaStr,
    end_date: addDays(fechaStr, 1),
    hourly: 'wind_speed_10m,wind_direction_10m',
    wind_speed_unit: 'kmh',
    timezone,
    models: plan.models.join(','),
  });

  const resp = await fetch(`${plan.baseUrl}?${params.toString()}`);
  if (!resp.ok) {
    throw new Error(`Open-Meteo HTTP ${resp.status}`);
  }
  const json = await resp.json();
  const hourly = json.hourly;
  if (!hourly || !hourly.time) {
    throw new Error('Sin datos horarios de viento para esa fecha');
  }

  const series = [];
  for (const model of plan.models) {
    const suffix = plan.models.length > 1 ? `_${model}` : '';
    const speeds = hourly[`wind_speed_10m${suffix}`];
    const directions = hourly[`wind_direction_10m${suffix}`];
    if (Array.isArray(speeds) && Array.isArray(directions)) {
      series.push({ model, times: hourly.time, speeds, directions });
    }
  }
  if (!series.length) {
    throw new Error('Sin datos horarios de viento para esa fecha');
  }

  const result = { series, source: plan.source, gridLat: json.latitude, gridLon: json.longitude };
  weatherCache.set(cacheKey, result);
  return result;
}

function windVector(speedKmh, directionDeg) {
  const rad = (directionDeg * Math.PI) / 180;
  // Dirección meteorológica: grados desde los que viene el viento.
  return { u: -speedKmh * Math.sin(rad), v: -speedKmh * Math.cos(rad) };
}

function vectorToWind({ u, v }) {
  const speedKmh = Math.hypot(u, v);
  const directionDeg = ((Math.atan2(-u, -v) * 180) / Math.PI + 360) % 360;
  return { speedKmh, directionDeg };
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/**
 * Viento de un modelo interpolado vectorialmente a la fecha/hora exacta.
 */
function interpolateModelWind(series, fechaStr, horaStr) {
  const [hh, mm] = (horaStr || '12:00').split(':').map((v) => Number(v) || 0);
  const targetMinutes = hh * 60 + mm;
  const points = [];

  series.times.forEach((time, idx) => {
    const [datePart, timePart] = String(time).split('T');
    if (!timePart) return;
    const [h, m] = timePart.split(':').map((v) => Number(v) || 0);
    const dayOffset = datePart === fechaStr ? 0 : datePart > fechaStr ? 1440 : -1440;
    const speed = series.speeds[idx];
    const direction = series.directions[idx];
    if (speed === null || speed === undefined || direction === null || direction === undefined) return;
    points.push({ minutes: dayOffset + h * 60 + m, speed: Number(speed), direction: Number(direction) });
  });

  if (!points.length) return null;
  points.sort((a, b) => a.minutes - b.minutes);

  let before = points[0];
  let after = points[points.length - 1];
  for (const point of points) {
    if (point.minutes <= targetMinutes) before = point;
    if (point.minutes >= targetMinutes) {
      after = point;
      break;
    }
  }

  if (before.minutes === after.minutes) {
    return { model: series.model, speedKmh: before.speed, directionDeg: before.direction };
  }

  const fraction = Math.min(
    1,
    Math.max(0, (targetMinutes - before.minutes) / (after.minutes - before.minutes))
  );
  const a = windVector(before.speed, before.direction);
  const b = windVector(after.speed, after.direction);
  const mixed = vectorToWind({
    u: a.u + (b.u - a.u) * fraction,
    v: a.v + (b.v - a.v) * fraction,
  });
  return { model: series.model, ...mixed };
}

/**
 * Combina los modelos con mediana vectorial y mide cuánto discrepan.
 */
function combineWindModels(hourlyWind, fechaStr, horaStr) {
  const perModel = hourlyWind.series
    .map((series) => interpolateModelWind(series, fechaStr, horaStr))
    .filter(Boolean);
  if (!perModel.length) return null;

  const vectors = perModel.map((w) => windVector(w.speedKmh, w.directionDeg));
  const combined = vectorToWind({
    u: median(vectors.map((v) => v.u)),
    v: median(vectors.map((v) => v.v)),
  });

  const directions = perModel.map((w) => w.directionDeg);
  let directionSpreadDeg = 0;
  for (const a of directions) {
    for (const b of directions) {
      const diff = Math.abs(((a - b + 540) % 360) - 180);
      directionSpreadDeg = Math.max(directionSpreadDeg, diff);
    }
  }
  const speeds = perModel.map((w) => w.speedKmh);

  return {
    ...combined,
    perModel,
    directionSpreadDeg: Math.round(directionSpreadDeg),
    speedRangeKmh: [Math.min(...speeds), Math.max(...speeds)],
    source: hourlyWind.source,
    modelLabels: perModel.map((w) => WIND_MODEL_LABELS[w.model] || w.model),
  };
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

  // Con GPS exacto, el viento usa el punto real; para la marea, si el nombre no
  // está en el catálogo, se hereda el desfase de la localidad costera más cercana
  // en vez de caer por defecto al horario de Cádiz estando en Huelva o Portugal.
  const nearestTideLocalidad =
    !loc && hasExactCoords ? findNearestLocalidad(queryLat, queryLon) : null;
  const tideLocalidad =
    loc ||
    (nearestTideLocalidad && nearestTideLocalidad.distanceKm <= 80
      ? nearestTideLocalidad.localidad
      : null);
  const tideOffsetMin = tideLocalidad ? tideLocalidad.tideOffsetMin : 0;
  const tideHeightScale = tideLocalidad?.tideHeightScale || 1;
  const tideMeanLevel = tideLocalidad?.tideMeanLevel || 1.9;
  const timezone =
    tideLocalidad?.provincia === 'PORTUGAL' ||
    normalizeText(provincia).includes('PORTUGAL')
      ? 'Europe/Lisbon'
      : 'Europe/Madrid';

  // 1. Marea astronómica (síncrona, siempre funciona incluso sin conexión)
  const tideInfo = calculateTideInfo(fecha, hora, tideOffsetMin, {
    timezone,
    heightScale: tideHeightScale,
    meanLevel: tideMeanLevel,
  });

  // 2. Viento estimado por modelos vía Open-Meteo (no es una estación)
  let direccionViento = '';
  let intensidadViento = '';
  let windKmh = null;
  let windDeg = null;
  let windMeta = null;
  let weatherError = null;

  try {
    const hourlyWind = await fetchHourlyWind(queryLat, queryLon, fecha, timezone);
    windMeta = combineWindModels(hourlyWind, fecha, hora);
    if (!windMeta) throw new Error('Sin datos horarios de viento para esa fecha');

    windKmh = windMeta.speedKmh;
    windDeg = Math.round(windMeta.directionDeg) % 360;
    direccionViento = degreesToCompass(windDeg);
    intensidadViento = kmhToBeaufort(windKmh);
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
      tideLocalidad: tideLocalidad?.name || '',
      tideOffsetMin,
      tideHeightScale,
      timezone,
      windSource: windMeta?.source || '',
      windModels: windMeta?.modelLabels || [],
      windPerModel: windMeta?.perModel || [],
      windDirectionSpreadDeg: windMeta?.directionSpreadDeg ?? null,
      windSpeedRangeKmh: windMeta?.speedRangeKmh || null,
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
