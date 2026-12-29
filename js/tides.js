// Motor astronómico de mareas para el Golfo de Cádiz y Huelva
// Síntesis armónica calibrada con la estación de referencia de Cádiz (IHM / Puertos del Estado)
// Funciona 100% offline para cualquier fecha histórica o futura.

const DEG2RAD = Math.PI / 180;

// Constituyentes armónicos de Cádiz de TICON-4 (Hart-Davis, Dettmering y Seitz,
// 2025, CC BY 4.0): amplitud en metros y fase de Greenwich g en grados.
// Incluye las semidiurnas menores y las diurnas principales; con solo M2/S2/N2/K2
// la curva salía desplazada y con las pleamares de mañana/tarde invertidas en altura.
const CADIZ_CONSTITUENTS = [
  { name: 'M2', amp: 1.0310, phase: 57.55 },
  { name: 'S2', amp: 0.3725, phase: 83.72 },
  { name: 'N2', amp: 0.2182, phase: 41.23 },
  { name: 'K2', amp: 0.1055, phase: 80.83 },
  { name: 'NU2', amp: 0.0415, phase: 43.69 },
  { name: 'MU2', amp: 0.0377, phase: 18.44 },
  { name: '2N2', amp: 0.0318, phase: 24.62 },
  { name: 'L2', amp: 0.0226, phase: 66.04 },
  { name: 'T2', amp: 0.0209, phase: 68.65 },
  { name: 'LAMBDA2', amp: 0.0060, phase: 44.03 },
  { name: 'K1', amp: 0.0671, phase: 42.90 },
  { name: 'O1', amp: 0.0688, phase: 301.25 },
];

// Nivel medio calibrado contra tablas de Cádiz/Huelva: con 1,85 m las pleamares
// salían bajas y con el MSL teórico de 1,945 m salían altas unos 5 cm.
const MEAN_SEA_LEVEL = 1.90; // metros sobre un cero próximo al hidrográfico

// El coeficiente de marea (20-120) no se calcula con la amplitud local de Cádiz/Huelva:
// por definición es el coeficiente semidiurno de Brest (escala SHOM). Usamos las
// constantes semidiurnas de Brest de TICON-4 (Hart-Davis, Dettmering y Seitz, 2025,
// CC BY 4.0) y elegimos el ciclo de pleamar de Brest más cercano a la fecha/hora
// del avistamiento. Así, una misma tarde no hereda el coeficiente de la mañana.
const BREST_SEMIDIURNAL_CONSTITUENTS = [
  { name: 'M2', amp: 2.0509, phase: 108.92 },
  { name: 'S2', amp: 0.7488, phase: 148.20 },
  { name: 'N2', amp: 0.4169, phase: 90.56 },
  { name: 'K2', amp: 0.2136, phase: 145.80 },
  { name: 'MU2', amp: 0.0857, phase: 104.94 },
  { name: 'NU2', amp: 0.0778, phase: 86.54 },
  { name: 'L2', amp: 0.0639, phase: 102.88 },
  { name: '2N2', amp: 0.0569, phase: 72.68 },
  { name: 'T2', amp: 0.0418, phase: 138.43 },
  { name: 'LAMBDA2', amp: 0.0263, phase: 75.69 },
];

// En la escala SHOM, coeficiente 100 equivale a una semiamplitud semidiurna de
// 3,05 m en Brest (amplitud total de 6,10 m en la marea viva media de equinoccio).
const BREST_COEF_REFERENCE_HALF_RANGE = 3.05;

/**
 * Convierte una fecha/hora local a UTC. La app cubre España (Europe/Madrid,
 * UTC+1/+2) y Portugal (Europe/Lisbon, UTC+0/+1): tratar una hora portuguesa
 * como si fuera española desplazaba la marea y el viento una hora entera.
 */
export function localToUtcDate(fechaStr, horaStr = '12:00', timezone = 'Europe/Madrid') {
  const [year, month, day] = fechaStr.split('-').map(Number);
  const [hour, minute] = (horaStr || '12:00').split(':').map((v) => Number(v) || 0);

  const isDst = isEuropeDst(year, month, day, hour);
  const baseOffsetHours = timezone === 'Europe/Lisbon' ? 0 : 1;
  const offsetHours = baseOffsetHours + (isDst ? 1 : 0);

  return new Date(Date.UTC(year, month - 1, day, hour - offsetHours, minute, 0));
}

export function spanishLocalToUtcDate(fechaStr, horaStr = '12:00') {
  return localToUtcDate(fechaStr, horaStr, 'Europe/Madrid');
}

function lastSundayOfMonth(year, month1Based) {
  const lastDay = new Date(Date.UTC(year, month1Based, 0));
  const dayOfWeek = lastDay.getUTCDay();
  return lastDay.getUTCDate() - dayOfWeek;
}

function isEuropeDst(year, month, day, hour) {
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

  // Longitud media del nodo ascendente lunar, para las correcciones nodales f/u.
  const nodeLongitude = mod360(125.04452 - 1934.136261 * T + 0.0020708 * T * T);

  // Ángulo horario lunar medio (tau = tau0 + h - s)
  const tau = mod360(tau0 + h - s);

  return {
    M2: mod360(2 * tau),
    S2: mod360(2 * tau0),
    N2: mod360(2 * tau - (s - p)),
    K2: mod360(2 * tau + 2 * s),
    MU2: mod360(2 * tau - 2 * s + 2 * h),
    NU2: mod360(2 * tau - s + 2 * h - p),
    // L2 y LAMBDA2 llevan +180° en el argumento extendido de Doodson, y las
    // diurnas K1/O1 van con el signo contrario al que tenía la app: sin esto,
    // su contribución entraba invertida y deformaba la curva local.
    L2: mod360(2 * tau + s - p + 180),
    '2N2': mod360(2 * tau - 2 * s + 2 * p),
    T2: mod360(2 * tau + 2 * s - 3 * h),
    LAMBDA2: mod360(2 * tau + s - 2 * h + p + 180),
    K1: mod360(tau + s + 90),
    O1: mod360(tau - s - 90),
    nodeLongitude,
  };
}

function mod360(deg) {
  return ((deg % 360) + 360) % 360;
}

/**
 * Correcciones nodales (factor f y ángulo u) para las constituyentes semidiurnas.
 * Sin ellas, el coeficiente calculado se desvía varios puntos según el año.
 */
function nodalCorrection(name, nodeLongitudeDeg) {
  const n = nodeLongitudeDeg * DEG2RAD;

  if (['M2', 'N2', 'MU2', 'NU2', 'L2', '2N2', 'LAMBDA2'].includes(name)) {
    return {
      factor: 1.0004 - 0.0373 * Math.cos(n) + 0.0002 * Math.cos(2 * n),
      angle: -2.14 * Math.sin(n),
    };
  }

  if (name === 'K2') {
    return {
      factor:
        1.0241 +
        0.2863 * Math.cos(n) +
        0.0083 * Math.cos(2 * n) -
        0.0015 * Math.cos(3 * n),
      angle: -17.74 * Math.sin(n) + 0.68 * Math.sin(2 * n) - 0.04 * Math.sin(3 * n),
    };
  }

  if (name === 'K1') {
    return {
      factor:
        1.0060 +
        0.1150 * Math.cos(n) -
        0.0088 * Math.cos(2 * n) +
        0.0006 * Math.cos(3 * n),
      angle: -8.86 * Math.sin(n) + 0.68 * Math.sin(2 * n) - 0.07 * Math.sin(3 * n),
    };
  }

  if (name === 'O1') {
    return {
      factor:
        1.0089 +
        0.1871 * Math.cos(n) -
        0.0147 * Math.cos(2 * n) +
        0.0014 * Math.cos(3 * n),
      angle: 10.80 * Math.sin(n) - 1.34 * Math.sin(2 * n) + 0.19 * Math.sin(3 * n),
    };
  }

  // S2 y T2 son solares: no llevan corrección nodal apreciable.
  return { factor: 1, angle: 0 };
}

/**
 * Altura semidiurna de Brest sobre su nivel medio. Solo se usa para el coeficiente;
 * la curva y las pleamares/bajamares que ve el usuario siguen siendo las locales.
 */
function brestSemidiurnalHeightAt(utcDate) {
  const args = equilibriumArgumentsDeg(utcDate);
  let height = 0;

  for (const c of BREST_SEMIDIURNAL_CONSTITUENTS) {
    const nodal = nodalCorrection(c.name, args.nodeLongitude);
    const angle = (args[c.name] + nodal.angle - c.phase) * DEG2RAD;
    height += nodal.factor * c.amp * Math.cos(angle);
  }

  return height;
}

/**
 * Coeficiente de marea 20-120 en la escala de Brest/SHOM para el ciclo más
 * cercano a una fecha/hora UTC. El SHOM publica un coeficiente por pleamar,
 * no uno único para todo el día: por eso la hora del avistamiento importa.
 */
export function calculateTideCoefficient(targetUtc) {
  const stepMin = 5;
  const windowMin = 18 * 60;
  const samples = [];

  for (let m = -windowMin; m <= windowMin; m += stepMin) {
    const t = new Date(targetUtc.getTime() + m * 60000);
    samples.push({ minuteOffset: m, height: brestSemidiurnalHeightAt(t) });
  }

  let nearestMaximum = null;
  for (let i = 1; i < samples.length - 1; i++) {
    const prev = samples[i - 1].height;
    const curr = samples[i].height;
    const next = samples[i + 1].height;
    if (curr < prev || curr <= next) continue;

    if (
      !nearestMaximum ||
      Math.abs(samples[i].minuteOffset) < Math.abs(nearestMaximum.minuteOffset)
    ) {
      nearestMaximum = samples[i];
    }
  }

  if (!nearestMaximum) return 70;

  const rawCoef = Math.round(
    (nearestMaximum.height / BREST_COEF_REFERENCE_HALF_RANGE) * 100
  );
  return Math.max(20, Math.min(120, rawCoef));
}

/**
 * Altura de la marea en metros para una fecha UTC y un desfase local en minutos respecto a Cádiz.
 */
export function tideHeightAt(utcDate, tideOffsetMin = 0, heightScale = 1, meanLevel = MEAN_SEA_LEVEL) {
  const adjusted = new Date(utcDate.getTime() - tideOffsetMin * 60000);
  const args = equilibriumArgumentsDeg(adjusted);
  let anomaly = 0;
  for (const c of CADIZ_CONSTITUENTS) {
    const nodal = nodalCorrection(c.name, args.nodeLongitude);
    const angle = (args[c.name] + nodal.angle - c.phase) * DEG2RAD;
    anomaly += nodal.factor * c.amp * Math.cos(angle);
  }
  // heightScale adapta la carrera al lugar: en el Estrecho la marea es unas
  // tres veces menor que en Cádiz y sin escalar salían pleamares de 3 m en Algeciras.
  return meanLevel + heightScale * anomaly;
}

/**
 * Calcula la curva local de marea de un día completo (cada 10 minutos),
 * las pleamares y bajamares del día, el coeficiente de Brest/SHOM (20-120)
 * del ciclo más cercano y el momento exacto de la marea para la hora indicada.
 */
export function calculateTideInfo(fechaStr, horaStr, tideOffsetMin = 0, options = {}) {
  if (!fechaStr) return null;

  const timezone = options.timezone || 'Europe/Madrid';
  const heightScale = options.heightScale || 1;
  const meanLevel = options.meanLevel || MEAN_SEA_LEVEL;
  const hasTime = Boolean(horaStr && horaStr.includes(':'));
  const targetUtc = localToUtcDate(fechaStr, hasTime ? horaStr : '12:00', timezone);
  const dayStartUtc = localToUtcDate(fechaStr, '00:00', timezone);

  // Muestreamos desde -4h hasta +28h del día para detectar bien los extremos cercanos a medianoche.
  // Cada 5 minutos: con 10, las horas de pleamar/bajamar salían redondeadas a la decena.
  const stepMin = 5;
  const startOffsetMin = -240;
  const endOffsetMin = 28 * 60;
  const samples = [];

  for (let m = startOffsetMin; m <= endOffsetMin; m += stepMin) {
    const t = new Date(dayStartUtc.getTime() + m * 60000);
    samples.push({
      minuteOfDay: m,
      utc: t,
      height: tideHeightAt(t, tideOffsetMin, heightScale, meanLevel),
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

  const daySamples = samples.filter((s) => s.minuteOfDay >= 0 && s.minuteOfDay <= 1440);

  // Coeficiente en la escala de Brest/SHOM. No depende de la localidad ni de su
  // desfase: depende del ciclo. Si no hay hora, se usa el ciclo más cercano al
  // mediodía, igual que el resto del cálculo usa las 12:00 como referencia.
  const coeficiente = calculateTideCoefficient(targetUtc);

  // Determinar el momento exacto de la marea si tenemos hora
  let momentoMarea = '';
  let currentHeight = null;
  let targetMinuteOfDay = null;

  if (hasTime) {
    const [hh, mm] = horaStr.split(':').map((v) => Number(v) || 0);
    targetMinuteOfDay = hh * 60 + mm;
    currentHeight = Number(tideHeightAt(targetUtc, tideOffsetMin, heightScale, meanLevel).toFixed(2));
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
