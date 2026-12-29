// Proyecto Glaucostegus — Catálogo de campos, localidades y constantes oficiales

export const PROJECT_CONTACT = {
  email: 'glaucostegus@gmail.com',
  whatsapp: '614020290',
  whatsappIntl: '34614020290',
  species: 'Glaucostegus cemiculus',
  commonName: 'Pez guitarra común / Guitarra barbanegra',
};

export const PROVINCIAS = ['CÁDIZ', 'HUELVA'];

// Localidades costeras de Cádiz, Huelva y Portugal con coordenadas de referencia,
// desfase de marea en minutos (en tiempo absoluto) respecto a Cádiz y escala de
// carrera de marea respecto a Cádiz. Portugal usa hora Europe/Lisbon en meteo.js.
export const LOCALIDADES = [
  // CÁDIZ
  {
    name: 'San Roque',
    provincia: 'CÁDIZ',
    lat: 36.1830,
    lon: -5.3830,
    tideOffsetMin: -25,
    tideHeightScale: 0.32,
    tideMeanLevel: 0.61,
    beaches: ['Guadarranque', 'Puente Mayorga', 'Campamento', 'La Alcaidesa', 'Torreguadiaro', 'Sotogrande', 'Cala Sardina'],
  },
  {
    name: 'La Línea de la Concepción',
    provincia: 'CÁDIZ',
    lat: 36.1681,
    lon: -5.3486,
    tideOffsetMin: -25,
    tideHeightScale: 0.32,
    tideMeanLevel: 0.61,
    beaches: ['Levante', 'Poniente', 'Santa Bárbara', 'Sobrevela', 'Torrenueva', 'La Atunara', 'La Alcaidesa'],
  },
  {
    name: 'Los Barrios',
    provincia: 'CÁDIZ',
    lat: 36.1780,
    lon: -5.4370,
    tideOffsetMin: -25,
    tideHeightScale: 0.32,
    tideMeanLevel: 0.61,
    beaches: ['Palmones', 'Guadacorte'],
  },
  {
    name: 'Algeciras',
    provincia: 'CÁDIZ',
    lat: 36.1310,
    lon: -5.4470,
    tideOffsetMin: -25,
    tideHeightScale: 0.32,
    tideMeanLevel: 0.61,
    beaches: ['El Rinconcillo', 'Getares', 'San García', 'La Concha', 'Cala Arenas'],
  },
  {
    name: 'Tarifa',
    provincia: 'CÁDIZ',
    lat: 36.0139,
    lon: -5.6069,
    tideOffsetMin: -25,
    tideHeightScale: 0.42,
    tideMeanLevel: 0.83,
    beaches: ['Playa Chica', 'Los Lances Sur', 'Los Lances Norte', 'Valdevaqueros', 'Punta Paloma', 'Bolonia', 'El Cañuelo', 'Atlanterra', 'Los Alemanes'],
  },
  {
    name: 'Barbate',
    provincia: 'CÁDIZ',
    lat: 36.1924,
    lon: -5.9219,
    tideOffsetMin: -15,
    tideHeightScale: 0.68,
    tideMeanLevel: 1.34,
    beaches: ['El Carmen', 'Hierbabuena', 'Zahara de los Atunes', 'Pajares', 'Los Caños de Meca', 'Faro de Trafalgar', 'Zahora'],
  },
  {
    name: 'Vejer de la Frontera',
    provincia: 'CÁDIZ',
    lat: 36.2380,
    lon: -6.0580,
    tideOffsetMin: -12,
    tideHeightScale: 0.78,
    tideMeanLevel: 1.8,
    beaches: ['El Palmar', 'Torre Nueva (El Palmar)'],
  },
  {
    name: 'Conil de la Frontera',
    provincia: 'CÁDIZ',
    lat: 36.2770,
    lon: -6.0885,
    tideOffsetMin: -10,
    tideHeightScale: 0.88,
    tideMeanLevel: 1.72,
    beaches: ['Castilnovo', 'Los Bateles', 'La Fontanilla', 'El Roqueo', 'Fuente del Gallo', 'Cala del Aceite', 'Calas de Roche', 'Roche'],
  },
  {
    name: 'Chiclana de la Frontera',
    provincia: 'CÁDIZ',
    lat: 36.3730,
    lon: -6.1780,
    tideOffsetMin: -5,
    tideHeightScale: 0.97,
    tideMeanLevel: 1.9,
    beaches: ['La Barrosa', 'Novo Sancti Petri', 'Sancti Petri', 'La Loma del Puerco', 'Lavaculos'],
  },
  {
    name: 'San Fernando',
    provincia: 'CÁDIZ',
    lat: 36.4530,
    lon: -6.2250,
    tideOffsetMin: -2,
    tideHeightScale: 1.0,
    tideMeanLevel: 1.9,
    beaches: ['Camposoto', 'Punta del Boquerón', 'La Casería', 'El Castillo'],
  },
  {
    name: 'Cádiz',
    provincia: 'CÁDIZ',
    lat: 36.5170,
    lon: -6.2830,
    tideOffsetMin: 0,
    tideHeightScale: 1.0,
    tideMeanLevel: 1.9,
    beaches: ['Cortadura', 'La Victoria', 'Santa María del Mar', 'La Caleta'],
  },
  {
    name: 'Puerto Real',
    provincia: 'CÁDIZ',
    lat: 36.5280,
    lon: -6.1910,
    tideOffsetMin: 5,
    tideHeightScale: 1.0,
    tideMeanLevel: 1.9,
    beaches: ['La Cachucha', 'Río San Pedro', 'La Ministra', 'El Conchal'],
  },
  {
    name: 'El Puerto de Santa María',
    provincia: 'CÁDIZ',
    lat: 36.5940,
    lon: -6.2370,
    tideOffsetMin: 3,
    tideHeightScale: 1.0,
    tideMeanLevel: 1.9,
    beaches: ['Valdelagrana', 'Levante (Los Toruños)', 'La Puntilla', 'La Calita', 'La Muralla', 'Puerto Sherry', 'Las Redes', 'El Ancla', 'Santa Catalina', 'Fuentebravía'],
  },
  {
    name: 'Rota',
    provincia: 'CÁDIZ',
    lat: 36.6230,
    lon: -6.3600,
    tideOffsetMin: 4,
    tideHeightScale: 1.0,
    tideMeanLevel: 1.9,
    beaches: ['El Chorrillo', 'La Costilla', 'Punta Candor', 'Piedras Gordas', 'Los Corrales', 'Aguadulce', 'Costa Ballena'],
  },
  {
    name: 'Chipiona',
    provincia: 'CÁDIZ',
    lat: 36.7360,
    lon: -6.4370,
    tideOffsetMin: 8,
    tideHeightScale: 1.0,
    tideMeanLevel: 1.9,
    beaches: ['Las Tres Piedras', 'Camarón - La Laguna', 'Regla', 'Cruz del Mar', 'Las Canteras', 'Micaela', 'Montijo'],
  },
  {
    name: 'Sanlúcar de Barrameda',
    provincia: 'CÁDIZ',
    lat: 36.7780,
    lon: -6.3570,
    tideOffsetMin: 18,
    tideHeightScale: 0.95,
    tideMeanLevel: 1.9,
    beaches: ['La Jara', 'Las Piletas', 'La Calzada', 'Bajo de Guía', 'Bonanza'],
  },

  // HUELVA
  {
    name: 'Almonte',
    provincia: 'HUELVA',
    lat: 37.0070,
    lon: -6.5610,
    tideOffsetMin: 8,
    tideHeightScale: 1.0,
    tideMeanLevel: 1.9,
    beaches: ['Matalascañas', 'Torre de la Higuera', 'Caño Guerrero', 'Playa de Castilla', 'Cuesta Maneli', 'Doñana'],
  },
  {
    name: 'Moguer',
    provincia: 'HUELVA',
    lat: 37.1360,
    lon: -6.8320,
    tideOffsetMin: 5,
    tideHeightScale: 1.0,
    tideMeanLevel: 1.9,
    beaches: ['Mazagón', 'El Parador', 'Rompeculos', 'Torre del Loro', 'Arenas Gordas'],
  },
  {
    name: 'Palos de la Frontera',
    provincia: 'HUELVA',
    lat: 37.1330,
    lon: -6.8340,
    tideOffsetMin: 5,
    tideHeightScale: 1.0,
    tideMeanLevel: 1.9,
    beaches: ['Mazagón', 'Las Dunas', 'Ciparsa', 'El Vigía', 'Chicago', 'Remo'],
  },
  {
    name: 'Huelva',
    provincia: 'HUELVA',
    lat: 37.2130,
    lon: -6.9530,
    tideOffsetMin: 5,
    tideHeightScale: 1.0,
    tideMeanLevel: 1.9,
    beaches: ['Espigón Juan Carlos I', 'Isla Saltés', 'Punta del Sebo'],
  },
  {
    name: 'Punta Umbría',
    provincia: 'HUELVA',
    lat: 37.1810,
    lon: -6.9660,
    tideOffsetMin: 5,
    tideHeightScale: 1.0,
    tideMeanLevel: 1.9,
    beaches: ['La Canaleta', 'Playa Urbana / Altair', 'La Ría', 'Los Enebrales', 'La Bota', 'Mata Negra', 'El Portil'],
  },
  {
    name: 'Cartaya',
    provincia: 'HUELVA',
    lat: 37.2120,
    lon: -7.1290,
    tideOffsetMin: 7,
    tideHeightScale: 1.0,
    tideMeanLevel: 1.9,
    beaches: ['Nuevo Portil', 'San Miguel', 'El Rompido', 'La Flecha del Rompido', 'Caño de la Culata'],
  },
  {
    name: 'Lepe',
    provincia: 'HUELVA',
    lat: 37.2060,
    lon: -7.2050,
    tideOffsetMin: 8,
    tideHeightScale: 1.0,
    tideMeanLevel: 1.9,
    beaches: ['Nueva Umbría', 'Santa Pura', 'La Antilla', 'Islantilla'],
  },
  {
    name: 'Isla Cristina',
    provincia: 'HUELVA',
    lat: 37.1990,
    lon: -7.3260,
    tideOffsetMin: 8,
    tideHeightScale: 1.0,
    tideMeanLevel: 1.9,
    beaches: ['Islantilla', 'Urbasur', 'La Redondela', 'El Hoyo', 'La Casita Azul', 'Playa Central', 'Santana', 'Punta del Caimán', 'Isla de la Gaviota'],
  },
  {
    name: 'Ayamonte',
    provincia: 'HUELVA',
    lat: 37.1770,
    lon: -7.3860,
    tideOffsetMin: 15,
    tideHeightScale: 0.92,
    tideMeanLevel: 1.7,
    beaches: ['Punta del Moral', 'Los Haraganes', 'Isla Canela', 'San Bruno'],
  },

  // --- PORTUGAL (Algarve, Costa Vicentina, Alentejo y Lisboa/Setúbal) ---
  {
    name: 'Vila Real de Santo António',
    provincia: 'PORTUGAL',
    lat: 37.1765,
    lon: -7.4525,
    tideOffsetMin: 12,
    tideHeightScale: 0.92,
    tideMeanLevel: 1.7,
    beaches: ['Praia de Santo António', 'Monte Gordo', 'Praia da Lota', 'Manta Rota', 'Cacela Velha'],
  },
  {
    name: 'Tavira',
    provincia: 'PORTUGAL',
    lat: 37.1105,
    lon: -7.6245,
    tideOffsetMin: 5,
    tideHeightScale: 0.95,
    tideMeanLevel: 1.85,
    beaches: ['Praia de Cabanas', 'Ilha de Tavira', 'Praia do Barril', 'Terra Estreita', 'Santa Luzia'],
  },
  {
    name: 'Olhão',
    provincia: 'PORTUGAL',
    lat: 37.0185,
    lon: -7.8085,
    tideOffsetMin: 2,
    tideHeightScale: 0.97,
    tideMeanLevel: 1.9,
    beaches: ['Praia da Fuseta', 'Ilha da Armona', 'Ilha da Culatra'],
  },
  {
    name: 'Faro',
    provincia: 'PORTUGAL',
    lat: 36.9985,
    lon: -7.9915,
    tideOffsetMin: 0,
    tideHeightScale: 0.98,
    tideMeanLevel: 1.94,
    beaches: ['Praia de Faro', 'Ilha do Farol', 'Ilha Deserta / Barreta', 'Ria Formosa'],
  },
  {
    name: 'Loulé',
    provincia: 'PORTUGAL',
    lat: 37.0655,
    lon: -8.1005,
    tideOffsetMin: -5,
    tideHeightScale: 0.97,
    tideMeanLevel: 1.94,
    beaches: ['Quarteira', 'Vilamoura', 'Vale do Lobo', 'Quinta do Lago', 'Praia do Trafal', 'Praia do Almargem'],
  },
  {
    name: 'Albufeira',
    provincia: 'PORTUGAL',
    lat: 37.0845,
    lon: -8.2505,
    tideOffsetMin: -15,
    tideHeightScale: 0.95,
    tideMeanLevel: 1.94,
    beaches: ['Praia da Falésia', 'Olhos de Água', 'Praia dos Pescadores', 'Praia da Galé', 'Praia de São Rafael', 'Salgados'],
  },
  {
    name: 'Lagoa',
    provincia: 'PORTUGAL',
    lat: 37.0945,
    lon: -8.4685,
    tideOffsetMin: -30,
    tideHeightScale: 0.9,
    tideMeanLevel: 1.92,
    beaches: ['Armação de Pêra', 'Praia Grande de Pêra', 'Benagil', 'Carvoeiro', 'Praia da Marinha', 'Ferragudo'],
  },
  {
    name: 'Portimão',
    provincia: 'PORTUGAL',
    lat: 37.1165,
    lon: -8.5365,
    tideOffsetMin: -35,
    tideHeightScale: 0.88,
    tideMeanLevel: 1.92,
    beaches: ['Praia da Rocha', 'Praia do Vau', 'Alvor', 'Praia dos Três Irmãos'],
  },
  {
    name: 'Lagos',
    provincia: 'PORTUGAL',
    lat: 37.1135,
    lon: -8.6535,
    tideOffsetMin: -45,
    tideHeightScale: 0.88,
    tideMeanLevel: 1.91,
    beaches: ['Meia Praia', 'Praia de Porto de Mós', 'Praia da Luz', 'Dona Ana'],
  },
  {
    name: 'Vila do Bispo / Sagres',
    provincia: 'PORTUGAL',
    lat: 37.0075,
    lon: -8.9385,
    tideOffsetMin: -40,
    tideHeightScale: 0.9,
    tideMeanLevel: 1.92,
    beaches: ['Salema', 'Burgau', 'Praia da Mareta', 'Tonel', 'Beliche', 'Praia do Amado', 'Carrapateira'],
  },
  {
    name: 'Aljezur',
    provincia: 'PORTUGAL',
    lat: 37.3185,
    lon: -8.8675,
    tideOffsetMin: -30,
    tideHeightScale: 0.92,
    tideMeanLevel: 1.92,
    beaches: ['Arrifana', 'Monte Clérigo', 'Amoreira', 'Odeceixe'],
  },
  {
    name: 'Odemira',
    provincia: 'PORTUGAL',
    lat: 37.7235,
    lon: -8.7865,
    tideOffsetMin: -20,
    tideHeightScale: 0.95,
    tideMeanLevel: 1.92,
    beaches: ['Zambujeira do Mar', 'Almograve', 'Vila Nova de Milfontes'],
  },
  {
    name: 'Sines / Grândola',
    provincia: 'PORTUGAL',
    lat: 38.3785,
    lon: -8.8045,
    tideOffsetMin: 0,
    tideHeightScale: 0.97,
    tideMeanLevel: 1.94,
    beaches: ['Porto Covo', 'São Torpes', 'Melides', 'Praia da Comporta', 'Tróia'],
  },
  {
    name: 'Setúbal / Sesimbra',
    provincia: 'PORTUGAL',
    lat: 38.4425,
    lon: -9.1015,
    tideOffsetMin: 10,
    tideHeightScale: 0.98,
    tideMeanLevel: 1.94,
    beaches: ['Praia da Figueirinha', 'Galápos', 'Portinho da Arrábida', 'Sesimbra', 'Lagoa de Albufeira', 'Praia do Meco'],
  },
  {
    name: 'Almada / Costa da Caparica',
    provincia: 'PORTUGAL',
    lat: 38.6365,
    lon: -9.2395,
    tideOffsetMin: 15,
    tideHeightScale: 0.98,
    tideMeanLevel: 1.94,
    beaches: ['Costa da Caparica', 'Fonte da Telha', 'Praia da Morena'],
  },
  {
    name: 'Cascais / Sintra',
    provincia: 'PORTUGAL',
    lat: 38.6785,
    lon: -9.3365,
    tideOffsetMin: 15,
    tideHeightScale: 0.98,
    tideMeanLevel: 1.94,
    beaches: ['Carcavelos', 'Praia do Guincho', 'Praia Grande', 'Praia das Maçãs'],
  },
];

// Mapa rápido por nombre normalizado
export const LOCALIDAD_BY_NAME = new Map(
  LOCALIDADES.map((loc) => [normalizeText(loc.name), loc])
);

export function normalizeText(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .trim();
}

export function findLocalidad(query) {
  if (!query) return null;
  const norm = normalizeText(query);
  if (LOCALIDAD_BY_NAME.has(norm)) return LOCALIDAD_BY_NAME.get(norm);
  // Búsqueda parcial para nombres abreviados (ej. "El Puerto", "Sanlucar", "Conil", "Chiclana")
  for (const loc of LOCALIDADES) {
    const locNorm = normalizeText(loc.name);
    if (locNorm.includes(norm) || norm.includes(locNorm)) {
      return loc;
    }
  }
  // Búsqueda por nombre de playa conocida (ej. "Matalascañas" -> Almonte, "Mazagón" -> Moguer)
  for (const loc of LOCALIDADES) {
    if (loc.beaches.some((b) => normalizeText(b) === norm || norm.includes(normalizeText(b)))) {
      return loc;
    }
  }
  return null;
}

export function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function findNearestLocalidad(lat, lon) {
  let nearest = null;
  let minDistKm = Infinity;
  for (const loc of LOCALIDADES) {
    const d = haversineKm(lat, lon, loc.lat, loc.lon);
    if (d < minDistKm) {
      minDistKm = d;
      nearest = loc;
    }
  }
  return nearest ? { localidad: nearest, distanceKm: minDistKm } : null;
}

// 8 direcciones de viento
export const DIRECCIONES_VIENTO = [
  'NORTE (N)',
  'NORESTE (NE)',
  'ESTE (E)',
  'SURESTE (SE)',
  'SUR (S)',
  'SUROESTE (SO)',
  'OESTE (O)',
  'NOROESTE (NO)',
];

// 9 rangos Beaufort en km/h
export const INTENSIDADES_VIENTO = [
  { label: 'CALMA (0-2 Km/h)', min: 0, max: 2 },
  { label: 'VENTOLINA (2-5 Km/h)', min: 2, max: 5 },
  { label: 'FLOJITO (6-11 Km/h)', min: 6, max: 11 },
  { label: 'FLOJO (12-19 Km/h)', min: 12, max: 19 },
  { label: 'BONANCIBLE (20-28 Km/h)', min: 20, max: 28 },
  { label: 'FRESQUITO (29-38 Km/h)', min: 29, max: 38 },
  { label: 'FRESCO (39-49 Km/h)', min: 39, max: 49 },
  { label: 'FRESCACHÓN (50-61 Km/h)', min: 50, max: 61 },
  { label: 'TEMPORAL (62-74 Km/h)', min: 62, max: 999 },
];

export const CLARIDAD_AGUA = [
  'MUY CLARA / CRISTALINA',
  'CLARA',
  'ALGO TURBIA',
  'TURBIA',
  'MUY TURBIA / CHOCOLATE',
];

export const MOMENTOS_MAREA = [
  'PLEAMAR',
  'REPUNTE DE PLEAMAR',
  'BAJANDO',
  'BAJAMAR',
  'REPUNTE DE BAJAMAR',
  'SUBIENDO',
];

// 9 opciones de técnica o arte empleado
export const TECNICAS_PESCA = [
  'SURFCASTING',
  'SPINNING',
  'EMBARCACIÓN FONDEADA',
  'CURRICÁN',
  'KAYAK',
  'PESCA SUBMARINA',
  'CORCHEO / BOYA',
  'ARTE PROFESIONAL / RED / PALANGRE',
  'OBSERVACIÓN / SIN PESCA',
];

// 19 opciones de cebo usado
export const CEBOS_USADOS = [
  'CHOCO / SEPIA',
  'CALAMAR',
  'CHIPIRÓN',
  'SARDINA',
  'CABALLA',
  'BOQUERÓN',
  'MUERGO / NAVAJA',
  'GUSANA DE PLAYA / CATALANA',
  'TITA',
  'AMERICANO',
  'COREANO',
  'CANGREJO',
  'LANGOSTINO / GAMBA',
  'PULPO',
  'CONCHA FINA / ALMEJA',
  'ERIZO',
  'SEÑUELO ARTIFICIAL',
  'NINGUNO (AVISTAMIENTO)',
  'OTRO',
];

// Normaliza variantes equivalentes de cebo (ej. "CHOCO" / "SEPIA" / "CHOCO O SEPIA" -> "CHOCO / SEPIA";
// "MUERGO" / "NAVAJA" / "NAVAJA / MUERGO" -> "MUERGO / NAVAJA") para estadísticas y registros consistentes.
const OTHER_BAITS_FOR_CHOCO =
  /\b(SARDINA|TITA|AMERICAN[OA]|COREAN[OA]|CANGREJO|CALAMAR|CHIPIRON|PULPO|GAMBA|LANGOSTINO|CABALLA|BOQUERON|GUSAN[AO]|LISA|CONCHA|MEJILLON|ALMEJA|ERIZO|MUERGO|MUERGOS|NAVAJA|NAVAJAS)\b/;
const OTHER_BAITS_FOR_MUERGO =
  /\b(SARDINA|TITA|AMERICAN[OA]|COREAN[OA]|CANGREJO|CALAMAR|CHIPIRON|PULPO|GAMBA|LANGOSTINO|CABALLA|BOQUERON|GUSAN[AO]|LISA|CONCHA|MEJILLON|ALMEJA|ERIZO|CHOCO|CHOCOS|SEPIA|SEPIAS)\b/;

export function normalizeCebo(raw) {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  const norm = normalizeText(trimmed);

  if (/\b(CHOCO|CHOCOS|SEPIA|SEPIAS)\b/.test(norm) && !OTHER_BAITS_FOR_CHOCO.test(norm)) {
    return 'CHOCO / SEPIA';
  }
  if (/\b(MUERGO|MUERGOS|NAVAJA|NAVAJAS)\b/.test(norm) && !OTHER_BAITS_FOR_MUERGO.test(norm)) {
    return 'MUERGO / NAVAJA';
  }
  return trimmed;
}

export const NUMERO_EJEMPLARES = ['1', '2', '3', '4 o +'];

export const SEXOS = ['MACHO', 'HEMBRA', 'SIN DETERMINAR'];

export const MARCA_VISUAL = ['SI', 'NO'];

export const TAMANOS_APROXIMADOS = [
  '20-50 cm',
  '50-80 cm',
  '80-120 cm',
  '120-160 cm',
  '160-200 cm',
  '200-230 cm',
  '230-260 cm',
  '> 260 cm',
];

export const DEVUELTO_AL_MEDIO = [
  'SI',
  'NO',
  'ENCONTRADO MUERTO',
  'OBSERVADO VIVO',
];

// Columnas canónicas para exportación Excel (en el orden exacto de la app: Protocolo 01 -> 05)
export const EXCEL_COLUMNS = [
  // Protocolo 01: Espacio y Tiempo
  { key: 'fecha', header: 'FECHA' },
  { key: 'hora', header: 'HORA' },
  { key: 'provincia', header: 'PROVINCIA' },
  { key: 'localidad', header: 'LOCALIDAD' },
  { key: 'playa', header: 'NOMBRE DE LA PLAYA' },
  { key: 'latitud', header: 'LATITUD' },
  { key: 'longitud', header: 'LONGITUD' },
  // Protocolo 02: Meteo y Mar
  { key: 'direccionViento', header: 'DIRECCION DEL VIENTO' },
  { key: 'intensidadViento', header: 'INTENSIDAD DEL VIENTO' },
  { key: 'claridadAgua', header: 'CLARIDAD DEL AGUA' },
  { key: 'momentoMarea', header: 'MOMENTO DE LA MAREA' },
  { key: 'coeficiente', header: 'COEFICIENTE' },
  // Protocolo 03: Biometría / Ejemplar
  { key: 'ejemplares', header: 'NUMERO DE EJEMPLARES' },
  { key: 'tamano', header: 'TAMAÑO APROXIMADO' },
  { key: 'sexo', header: 'SEXO' },
  { key: 'marcaVisual', header: 'MARCA VISUAL' },
  { key: 'devuelto', header: 'DEVUELTO AL MEDIO' },
  // Protocolo 04: Evidencia
  { key: 'mediaUrls', header: 'FOTOS / VIDEOS' },
  // Protocolo 05: Pesca y Contacto
  { key: 'tecnica', header: 'TECNICA O ARTE EMPLEADO' },
  { key: 'cebo', header: 'CEBO USADO' },
  { key: 'linea', header: 'DIAMETRO/TIPO DE LINEA Y GAMETA USADO' },
  { key: 'anzuelo', header: 'NÚMERO Y TIPO DE ANZUELO USADO' },
  { key: 'comentarios', header: 'COMENTARIOS' },
  { key: 'nombre', header: 'NOMBRE' },
  { key: 'telefono', header: 'TELEFONO DE CONTACTO' },
  { key: 'email', header: 'CORREO ELECTRONICO' },
];

// Datos de demostración realistas para explorar el panel antes de subir el Excel real
export const DEMO_REPORTS = [
  {
    id: 'demo-1',
    createdAt: '2025-07-14T21:15:00Z',
    source: 'demo',
    nombre: 'Carlos M.',
    telefono: '600123456',
    fecha: '2025-07-14',
    hora: '20:45',
    provincia: 'CÁDIZ',
    localidad: 'Chiclana de la Frontera',
    playa: 'La Barrosa',
    direccionViento: 'OESTE (O)',
    intensidadViento: 'FLOJO (12-19 Km/h)',
    claridadAgua: 'CLARA',
    momentoMarea: 'SUBIENDO',
    coeficiente: '84',
    tecnica: 'SURFCASTING',
    cebo: 'CHOCO / SEPIA',
    linea: '0.20 mm trenzado + gameta fluorocarbono 0.40 mm',
    anzuelo: 'Nº 2/0 pico loro',
    ejemplares: '1',
    sexo: 'HEMBRA',
    marcaVisual: 'NO',
    tamano: '100-120 cm',
    devuelto: 'SI',
    comentarios: 'Devuelto en perfecto estado en menos de 2 minutos. Capturado a unos 90m.',
    mediaIds: [],
  },
  {
    id: 'demo-2',
    createdAt: '2025-08-03T07:30:00Z',
    source: 'demo',
    nombre: 'Lucía R.',
    telefono: '',
    fecha: '2025-08-03',
    hora: '07:10',
    provincia: 'HUELVA',
    localidad: 'Almonte',
    playa: 'Matalascañas',
    direccionViento: '',
    intensidadViento: '',
    claridadAgua: 'ALGO TURBIA',
    momentoMarea: '',
    coeficiente: '',
    tecnica: 'SURFCASTING',
    cebo: 'SARDINA',
    linea: '0.25 mm monofilamento + puente 0.50 mm',
    anzuelo: 'Nº 1/0',
    ejemplares: '2',
    sexo: 'SIN DETERMINAR',
    marcaVisual: 'NO',
    tamano: '50-80 cm',
    devuelto: 'SI',
    comentarios: 'Dos juveniles en la misma mañana cerca de la Torre de la Higuera. (Sin datos meteo — listo para probar auto-relleno)',
    mediaIds: [],
  },
  {
    id: 'demo-3',
    createdAt: '2025-09-19T18:20:00Z',
    source: 'demo',
    nombre: 'Antonio G.',
    telefono: '611222333',
    fecha: '2025-09-19',
    hora: '18:00',
    provincia: 'CÁDIZ',
    localidad: 'Conil de la Frontera',
    playa: 'Castilnovo',
    direccionViento: '',
    intensidadViento: '',
    claridadAgua: 'MUY CLARA / CRISTALINA',
    momentoMarea: '',
    coeficiente: '',
    tecnica: 'OBSERVACIÓN / SIN PESCA',
    cebo: 'NINGUNO (AVISTAMIENTO)',
    linea: '',
    anzuelo: '',
    ejemplares: '1',
    sexo: 'MACHO',
    marcaVisual: 'SI',
    tamano: '120-150 cm',
    devuelto: 'OBSERVADO VIVO',
    comentarios: 'Avistado descansando en fondo de arena a 2m de profundidad haciendo snorkel. Tenía marca amarilla en aleta dorsal.',
    mediaIds: [],
  },
  {
    id: 'demo-4',
    createdAt: '2025-06-22T22:40:00Z',
    source: 'demo',
    nombre: 'Manuel S.',
    telefono: '',
    fecha: '2025-06-22',
    hora: '22:15',
    provincia: 'HUELVA',
    localidad: 'Punta Umbría',
    playa: 'Los Enebrales',
    direccionViento: 'SUROESTE (SO)',
    intensidadViento: 'BONANCIBLE (20-28 Km/h)',
    claridadAgua: 'TURBIA',
    momentoMarea: 'PLEAMAR',
    coeficiente: '76',
    tecnica: 'SURFCASTING',
    cebo: 'MUERGO / NAVAJA',
    linea: '0.22 mm + gameta 0.35 mm',
    anzuelo: 'Nº 1 chinu',
    ejemplares: '1',
    sexo: 'MACHO',
    marcaVisual: 'NO',
    tamano: '80-100 cm',
    devuelto: 'SI',
    comentarios: 'Liberado rápidamente en la orilla.',
    mediaIds: [],
  },
  {
    id: 'demo-5',
    createdAt: '2025-10-05T11:00:00Z',
    source: 'demo',
    nombre: 'Elena P.',
    telefono: '',
    fecha: '2025-10-05',
    hora: '10:30',
    provincia: 'CÁDIZ',
    localidad: 'Rota',
    playa: 'Costa Ballena',
    direccionViento: '',
    intensidadViento: '',
    claridadAgua: 'CLARA',
    momentoMarea: '',
    coeficiente: '',
    tecnica: 'OBSERVACIÓN / SIN PESCA',
    cebo: 'NINGUNO (AVISTAMIENTO)',
    linea: '',
    anzuelo: '',
    ejemplares: '1',
    sexo: 'HEMBRA',
    marcaVisual: 'NO',
    tamano: '20-50 cm',
    devuelto: 'ENCONTRADO MUERTO',
    comentarios: 'Ejemplar neonato varado en la orilla sin signos externos de anzuelo.',
    mediaIds: [],
  },
];
