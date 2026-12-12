// Motor astronómico de mareas para el Golfo de Cádiz y Huelva
// Síntesis armónica calibrada con la estación de referencia de Cádiz (IHM / Puertos del Estado)
// Funciona 100% offline para cualquier fecha histórica o futura.

const DEG2RAD = Math.PI / 180;

// Constituyentes armónicos principales para Cádiz (amplitud en metros, fase de Greenwich g en grados,
// velocidad angular en grados/hora)
const CADIZ_CONSTITUENTS = [
  { name: 'M2', amp: 1.005, phase: 57.5, speed: 28.9841042 },
  { name: 'S2', amp: 0.352, phase: 83.2, speed: 30.0000000 },
  { name: 'N2', amp: 0.208, phase: 40.1, speed: 28.4397295 },
  { name: 'K2', amp: 0.098, phase: 81.0, speed: 30.0821373 },
  { name: 'K1', amp: 0.062, phase: 48.0, speed: 15.0410686 },
  { name: 'O1', amp: 0.054, phase: 312.0, speed: 13.9430356 },
];

const MEAN_SEA_LEVEL = 1.85; // metros sobre el cero hidrográfico de Cádiz

/**
 * Convierte una fecha/hora local de España (Europe/Madrid) a timestamp UTC aproximado
 * teniendo en cuenta el horario de verano europeo (último domingo de marzo a último domingo de octubre).
 */
export function spanishLocalToUtcDate(fechaStr, horaStr = '12:00') {
  const [year, month, day] = fechaStr.split('-').map(Number);
  const [hour, minute] = (horaStr || '12:00').split(':').map((v) => Number(v) || 0);

  // Determinar si es horario de verano (CEST = UTC+2) o invierno (CET = UTC+1)
  const isDst = isEuropeMadridDst(year, month, day, hour);
  const offsetHours = isDst ? 2 : 1;

  return new Date(Date.UTC(year, month - 1, day, hour - offsetHours, minute, 0));
}

function lastSundayOfMonth(year, month1Based) {
  const lastDay = new Date(Date.UTC(year, month1Based, 0));
  const dayOfWeek = lastDay.getUTCDay();
  return lastDay.getUTCDate() - dayOfWeek;
}

function isEuropeMadridDst(year, month, day, hour) {
  if (month < 3 || month > 10) return false;
  if (month > 3 && month < 10) return true;
  if (month === 3) {
    const ls = lastSundayOfMonth(year, 3);
    return day > ls || (day === ls && hour >= 2);
  }
  // month === 10
  const ls = lastSundayOfMonth(year, 10);
  return day < ls || (day === ls && hour < 3);
}

/**
 * Calcula los argumentos astronómicos de equilibrio (V0) en grados para una fecha UTC
 * usando las fórmulas de Meeus / Schureman respecto a J2000.0.
 */
function equilibriumArgumentsDeg(utcDate) {
  // Días julianos desde J2000.0 (2000-01-01 12:00:00 UTC)
  const j2000Ms = Date.UTC(2000, 0, 1, 12, 0, 0);
  const d = (utcDate.getTime() - j2000Ms) / 86400000;
  const T = d / 36525.0;

  // Hora solar media de Greenwich en grados (0° a las 00:00 UTC)
  const hoursUtc =
    utcDate.getUTCHours() +
    utcDate.getUTCMinutes() / 60 +
    utcDate.getUTCSeconds() / 3600;
  const tau0 = hoursUtc * 15.0; // ángulo horario medio del Sol + 180°

  // Longitud media de la Luna (s)
  const s = mod360(218.3164477 + 481267.88123421 * T);
  // Longitud media del Sol (h)
  const h = mod360(280.4664567 + 36000.76982779 * T);
  // Longitud media del perigeo lunar (p)
  const p = mod360(83.3532465 + 4069.0137287 * T);

  // Ángulo horario lunar medio (tau = tau0 + h - s)
  const tau = mod360(tau0 + h - s);

  return {
    M2: mod360(2 * tau),
    S2: mod360(2 * tau0),
    N2: mod360(2 * tau - (s - p)),
    K2: mod360(2 * tau + 2 * s),
    K1: mod360(tau + s - 90),
    O1: mod360(tau - s + 90),
  };
}

function mod360(deg) {
  return ((deg % 360) + 360) % 360;
}

/**
 * Altura de la marea en metros para una fecha UTC y un desfase local en minutos respecto a Cádiz.
 */
export function tideHeightAt(utcDate, tideOffsetMin = 0) {
  const adjusted = new Date(utcDate.getTime() - tideOffsetMin * 60000);
  const args = equilibriumArgumentsDeg(adjusted);
  let height = MEAN_SEA_LEVEL;
  for (const c of CADIZ_CONSTITUENTS) {
    const angle = (args[c.name] - c.phase) * DEG2RAD;
    height += c.amp * Math.cos(angle);
  }
  return height;
}

/**
 * Calcula la curva de marea de un día completo (cada 10 minutos),
 * las pleamares y bajamares del día, el coeficiente SHOM (20-120)
 * y el momento exacto de la marea para la hora indicada.
 */
export function calculateTideInfo(fechaStr, horaStr, tideOffsetMin = 0) {
  if (!fechaStr) return null;

  const hasTime = Boolean(horaStr && horaStr.includes(':'));
  const targetUtc = spanishLocalToUtcDate(fechaStr, hasTime ? horaStr : '12:00');
  const dayStartUtc = spanishLocalToUtcDate(fechaStr, '00:00');

  // Muestreamos desde -4h hasta +28h del día para detectar bien los extremos cercanos a medianoche
  const stepMin = 10;
  const startOffsetMin = -240;
  const endOffsetMin = 28 * 60;
  const samples = [];

  for (let m = startOffsetMin; m <= endOffsetMin; m += stepMin) {
    const t = new Date(dayStartUtc.getTime() + m * 60000);
    samples.push({
      minuteOfDay: m,
      utc: t,
      height: tideHeightAt(t, tideOffsetMin),
    });
  }

  // Detectar pleamares y bajamares (máximos y mínimos locales)
  const extrema = [];
  for (let i = 1; i < samples.length - 1; i++) {
    const prev = samples[i - 1].height;
    const curr = samples[i].height;
    const next = samples[i + 1].height;
    if (curr >= prev && curr > next) {
      extrema.push({ type: 'PLEAMAR', ...samples[i] });
    } else if (curr <= prev && curr < next) {
      extrema.push({ type: 'BAJAMAR', ...samples[i] });
    }
  }

  // Filtrar extremos dentro del día natural (00:00 a 23:59) para mostrarlos al usuario
  const dayExtrema = extrema
    .filter((e) => e.minuteOfDay >= 0 && e.minuteOfDay < 1440)
    .map((e) => ({
      type: e.type,
      time: formatMinutesToHHMM(e.minuteOfDay),
      height: Number(e.height.toFixed(2)),
    }));

  // Calcular coeficiente de marea (escala 20-120 estándar SHOM / España)
  // Basado en la semiamplitud semidiurna del día (rango máximo / 2) respecto a la unidad de altura U (~1.42m en Cádiz)
  const daySamples = samples.filter((s) => s.minuteOfDay >= 0 && s.minuteOfDay <= 1440);
  const maxH = Math.max(...daySamples.map((s) => s.height));
  const minH = Math.min(...daySamples.map((s) => s.height));
  const halfRange = (maxH - minH) / 2;
  // En Cádiz: marea muerta extrema ~0.55m semiamplitud (coef ~28), media ~1.00m (coef ~70), viva ~1.55m (coef ~110)
  const rawCoef = Math.round((halfRange / 1.41) * 100);
  const coeficiente = Math.max(20, Math.min(120, rawCoef));

  // Determinar el momento exacto de la marea si tenemos hora
  let momentoMarea = '';
  let currentHeight = null;
  let targetMinuteOfDay = null;

  if (hasTime) {
    const [hh, mm] = horaStr.split(':').map((v) => Number(v) || 0);
    targetMinuteOfDay = hh * 60 + mm;
    currentHeight = Number(tideHeightAt(targetUtc, tideOffsetMin).toFixed(2));
    momentoMarea = classifyTideState(targetMinuteOfDay, extrema);
  }

  return {
    coeficiente: String(coeficiente),
    coeficienteNum: coeficiente,
    momentoMarea,
    currentHeight,
    targetMinuteOfDay,
    dayExtrema,
    daySamples: daySamples.filter((_, idx) => idx % 3 === 0).map((s) => ({
      minute: s.minuteOfDay,
      height: Number(s.height.toFixed(2)),
    })),
  };
}

function classifyTideState(targetMin, extrema) {
  if (!extrema.length) return '';

  // Buscar el extremo más cercano (antes o después)
  let nearest = extrema[0];
  let minAbsDiff = Math.abs(targetMin - extrema[0].minuteOfDay);

  for (const e of extrema) {
    const diff = Math.abs(targetMin - e.minuteOfDay);
    if (diff < minAbsDiff) {
      minAbsDiff = diff;
      nearest = e;
    }
  }

  // signedDiff > 0 significa que ya pasó el extremo; < 0 significa que falta para el extremo
  const signedDiff = targetMin - nearest.minuteOfDay;

  if (nearest.type === 'PLEAMAR') {
    if (Math.abs(signedDiff) <= 30) return 'PLEAMAR';
    if (signedDiff > 30 && signedDiff <= 75) return 'REPUNTE DE PLEAMAR';
    return signedDiff > 0 ? 'BAJANDO' : 'SUBIENDO';
  } else {
    // BAJAMAR
    if (Math.abs(signedDiff) <= 30) return 'BAJAMAR';
    if (signedDiff > 30 && signedDiff <= 75) return 'REPUNTE DE BAJAMAR';
    return signedDiff > 0 ? 'SUBIENDO' : 'BAJANDO';
  }
}

function formatMinutesToHHMM(totalMin) {
  const clamped = ((totalMin % 1440) + 1440) % 1440;
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
