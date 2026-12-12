// Importación y exportación de Excel (.xlsx / .xls / .csv) con SheetJS
// Mapeo flexible de cabeceras del Google Form histórico de Proyecto Glaucostegus

import { EXCEL_COLUMNS, findLocalidad, normalizeText } from './data.js';

// Alias aceptados para cada columna canónica (todos en mayúsculas sin tildes)
const HEADER_ALIASES = {
  nombre: ['NOMBRE', 'NOMBRE Y APELLIDOS', 'PESCADOR', 'OBSERVADOR'],
  telefono: ['TELEFONO DE CONTACTO', 'TELEFONO', 'TLF', 'MOVIL', 'CONTACTO', 'WHATSAPP'],
  fecha: ['FECHA', 'DIA', 'FECHA DE CAPTURA', 'FECHA DEL AVISTAMIENTO'],
  hora: ['HORA', 'HORA APROXIMADA', 'HORA DE CAPTURA'],
  provincia: ['PROVINCIA'],
  localidad: ['LOCALIDAD', 'MUNICIPIO', 'PUEBLO', 'CIUDAD', 'LOCALIDAD*'],
  playa: ['NOMBRE DE LA PLAYA', 'PLAYA', 'ZONA', 'LUGAR', 'NOMBRE DE LA PLAYA*'],
  latitud: ['LATITUD', 'LAT', 'GPS LAT'],
  longitud: ['LONGITUD', 'LON', 'LNG', 'GPS LON'],
  direccionViento: ['DIRECCION DEL VIENTO', 'VIENTO DIRECCION', 'DIR VIENTO'],
  intensidadViento: ['INTENSIDAD DEL VIENTO', 'FUERZA DEL VIENTO', 'VELOCIDAD DEL VIENTO', 'VIENTO'],
  claridadAgua: ['CLARIDAD DEL AGUA', 'ESTADO DEL AGUA', 'VISIBILIDAD', 'TURBIDEZ'],
  momentoMarea: ['MOMENTO DE LA MAREA', 'ESTADO DE LA MAREA', 'MAREA'],
  coeficiente: ['COEFICIENTE', 'COEFICIENTE DE MAREA', 'COEF'],
  tecnica: ['TECNICA O ARTE EMPLEADO', 'TECNICA', 'ARTE', 'MODALIDAD', 'MODALIDAD DE PESCA'],
  cebo: ['CEBO USADO', 'CEBO', 'CARNADA'],
  linea: ['DIAMETRO/TIPO DE LINEA Y GAMETA USADO', 'LINEA Y GAMETA', 'LINEA', 'DIAMETRO'],
  anzuelo: ['NUMERO Y TIPO DE ANZUELO USADO', 'ANZUELO', 'ANZUELOS'],
  ejemplares: ['NUMERO DE EJEMPLARES', 'EJEMPLARES', 'CANTIDAD', 'NUMERO DE EJEMPLARES*'],
  sexo: ['SEXO'],
  marcaVisual: ['MARCA VISUAL', 'MARCADO', 'MARCA'],
  tamano: ['TAMANO APROXIMADO', 'TAMANO', 'TALLA', 'LONGITUD', 'TAMANO APROXIMADO*'],
  devuelto: ['DEVUELTO AL MEDIO', 'DEVUELTO', 'ESTADO', 'LIBERADO'],
  comentarios: ['COMENTARIOS', 'OBSERVACIONES', 'NOTAS'],
};

function matchHeaderToKey(rawHeader) {
  const norm = normalizeText(rawHeader).replace(/\*/g, '').replace(/\s+/g, ' ').trim();
  if (!norm) return null;

  for (const [key, aliases] of Object.entries(HEADER_ALIASES)) {
    for (const alias of aliases) {
      const aNorm = normalizeText(alias).replace(/\*/g, '').trim();
      if (norm === aNorm || norm.startsWith(aNorm)) {
        return key;
      }
    }
  }
  return null;
}

/**
 * Convierte fechas de Excel (número serial, objeto Date, DD/MM/YYYY o YYYY-MM-DD) a YYYY-MM-DD.
 */
function parseExcelDate(val) {
  if (val === null || val === undefined || val === '') return '';

  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    const y = val.getFullYear();
    const m = String(val.getMonth() + 1).padStart(2, '0');
    const d = String(val.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  // Número serial de Excel (ej. 45123)
  if (typeof val === 'number' && val > 20000 && val < 70000) {
    const utcDays = Math.floor(val - 25569);
    const d = new Date(utcDays * 86400 * 1000);
    const y = d.getUTCFullYear();
    const m = String(d.getUTCMonth() + 1).padStart(2, '0');
    const day = String(d.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  const str = String(val).trim();
  // YYYY-MM-DD
  const isoMatch = str.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (isoMatch) {
    return `${isoMatch[1]}-${isoMatch[2].padStart(2, '0')}-${isoMatch[3].padStart(2, '0')}`;
  }
  // DD/MM/YYYY o DD-MM-YYYY
  const esMatch = str.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/);
  if (esMatch) {
    const year = esMatch[3].length === 2 ? `20${esMatch[3]}` : esMatch[3];
    return `${year}-${esMatch[2].padStart(2, '0')}-${esMatch[1].padStart(2, '0')}`;
  }

  return str;
}

/**
 * Convierte horas de Excel (fracción de día 0..1, Date, o HH:MM(:SS)) a HH:MM.
 */
function parseExcelTime(val) {
  if (val === null || val === undefined || val === '') return '';

  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    return `${String(val.getHours()).padStart(2, '0')}:${String(val.getMinutes()).padStart(2, '0')}`;
  }

  if (typeof val === 'number') {
    const frac = val % 1;
    const totalMinutes = Math.round(frac * 24 * 60) % 1440;
    const h = Math.floor(totalMinutes / 60);
    const m = totalMinutes % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  const str = String(val).trim();
  const match = str.match(/(\d{1,2}):(\d{2})/);
  if (match) {
    return `${match[1].padStart(2, '0')}:${match[2]}`;
  }
  return str;
}

/**
 * Lee un archivo Excel/CSV y devuelve los registros normalizados + metadatos de importación.
 */
export async function parseExcelFile(file) {
  if (typeof window.XLSX === 'undefined') {
    throw new Error('La librería SheetJS (XLSX) no se ha cargado. Comprueba tu conexión.');
  }

  const buffer = await file.arrayBuffer();
  const workbook = window.XLSX.read(buffer, { type: 'array', cellDates: true });
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const rawRows = window.XLSX.utils.sheet_to_json(sheet, { defval: '' });

  if (!rawRows.length) {
    throw new Error('El archivo Excel está vacío.');
  }

  // Detectar correspondencia de cabeceras
  const sampleHeaders = Object.keys(rawRows[0]);
  const columnMap = new Map();
  const extraHeaders = [];

  for (const h of sampleHeaders) {
    const matchedKey = matchHeaderToKey(h);
    if (matchedKey && !Array.from(columnMap.values()).includes(matchedKey)) {
      columnMap.set(h, matchedKey);
    } else {
      extraHeaders.push(h);
    }
  }

  const reports = [];
  let missingMeteoCount = 0;

  rawRows.forEach((row, idx) => {
    const rec = {
      id: `xls-${Date.now()}-${idx}`,
      createdAt: new Date().toISOString(),
      source: 'excel',
      nombre: '',
      telefono: '',
      fecha: '',
      hora: '',
      provincia: '',
      localidad: '',
      playa: '',
      latitud: '',
      longitud: '',
      direccionViento: '',
      intensidadViento: '',
      claridadAgua: '',
      momentoMarea: '',
      coeficiente: '',
      tecnica: '',
      cebo: '',
      linea: '',
      anzuelo: '',
      ejemplares: '',
      sexo: '',
      marcaVisual: '',
      tamano: '',
      devuelto: '',
      comentarios: '',
      media: [],
      extraFields: {},
    };

    for (const [header, val] of Object.entries(row)) {
      const key = columnMap.get(header);
      if (!key) {
        if (val !== '' && val !== null && val !== undefined) {
          rec.extraFields[header] = val instanceof Date ? parseExcelDate(val) : String(val);
        }
        continue;
      }

      if (key === 'fecha') {
        rec.fecha = parseExcelDate(val);
      } else if (key === 'hora') {
        rec.hora = parseExcelTime(val);
      } else if (key === 'coeficiente') {
        rec.coeficiente = val === '' ? '' : String(val).trim();
      } else {
        rec[key] = val === null || val === undefined ? '' : String(val).trim();
      }
    }

    // Normalizar localidad y provincia si es posible
    const matchedLoc = findLocalidad(rec.localidad) || findLocalidad(rec.playa);
    if (matchedLoc) {
      if (!rec.localidad) rec.localidad = matchedLoc.name;
      else rec.localidad = matchedLoc.name;
      if (!rec.provincia) rec.provincia = matchedLoc.provincia;
    } else if (rec.provincia) {
      const pNorm = normalizeText(rec.provincia);
      if (pNorm.includes('CADIZ')) rec.provincia = 'CÁDIZ';
      else if (pNorm.includes('HUELVA')) rec.provincia = 'HUELVA';
    }

    // Saltar filas completamente vacías
    const hasContent = rec.fecha || rec.localidad || rec.playa || rec.nombre || rec.comentarios;
    if (!hasContent) return;

    if (!rec.direccionViento || !rec.intensidadViento || !rec.momentoMarea || !rec.coeficiente) {
      missingMeteoCount++;
    }

    reports.push(rec);
  });

  return {
    reports,
    sheetName,
    totalRows: reports.length,
    matchedColumns: columnMap.size,
    missingMeteoCount,
  };
}

/**
 * Exporta los informes actuales a un archivo .xlsx descargable con las columnas oficiales.
 */
export function exportReportsToExcel(reports, filenamePrefix = 'proyecto-glaucostegus') {
  if (typeof window.XLSX === 'undefined') {
    throw new Error('La librería SheetJS (XLSX) no se ha cargado.');
  }

  // Recopilar posibles columnas extra preservadas de una importación previa
  const extraKeys = new Set();
  for (const r of reports) {
    if (r.extraFields) {
      Object.keys(r.extraFields).forEach((k) => extraKeys.add(k));
    }
  }

  const rows = reports.map((r) => {
    const out = {};
    for (const col of EXCEL_COLUMNS) {
      out[col.header] = r[col.key] ?? '';
    }
    out['FOTOS / VIDEOS'] = (r.media || [])
      .map((m) => m.remoteUrl || m.name)
      .filter(Boolean)
      .join(', ');
    for (const ek of extraKeys) {
      out[ek] = r.extraFields?.[ek] ?? '';
    }
    return out;
  });

  const worksheet = window.XLSX.utils.json_to_sheet(rows);

  // Ajustar anchos de columna para lectura cómoda
  const colWidths = EXCEL_COLUMNS.map((c) => ({
    wch: Math.max(c.header.length + 2, c.key === 'comentarios' ? 38 : 18),
  }));
  colWidths.push({ wch: 24 });
  worksheet['!cols'] = colWidths;

  const workbook = window.XLSX.utils.book_new();
  window.XLSX.utils.book_append_sheet(workbook, worksheet, 'Avistamientos');

  const today = new Date().toISOString().slice(0, 10);
  window.XLSX.writeFile(workbook, `${filenamePrefix}-${today}.xlsx`);
}
