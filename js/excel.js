// Importación y exportación de Excel (.xlsx / .xls / .csv) con SheetJS
// Mapeo flexible de cabeceras del Google Form histórico de Proyecto Glaucostegus
// Soporta enlaces de Google Drive / URLs de fotos Y también imágenes incrustadas dentro de .xlsx

import { EXCEL_COLUMNS, findLocalidad, normalizeText, normalizeCebo } from './data.js?v=58';

// Alias aceptados para cada columna canónica (todos en mayúsculas sin tildes)
const HEADER_ALIASES = {
  nombre: ['NOMBRE', 'NOMBRE Y APELLIDOS', 'CONTACTO', 'PESCADOR', 'OBSERVADOR'],
  telefono: ['TELEFONO DE CONTACTO', 'TELEFONO', 'TLF', 'MOVIL', 'WHATSAPP'],
  email: ['CORREO ELECTRONICO', 'EMAIL', 'E-MAIL', 'CORREO', 'MAIL'],
  fecha: ['FECHA', 'DIA', 'FECHA DE CAPTURA', 'FECHA DEL AVISTAMIENTO'],
  hora: ['HORA', 'HORA APROXIMADA', 'HORA DE CAPTURA'],
  provincia: ['PROVINCIA'],
  localidad: ['LOCALIDAD', 'MUNICIPIO', 'PUEBLO', 'CIUDAD', 'LOCALIDAD*'],
  playa: ['NOMBRE DE LA PLAYA', 'PLAYA', 'ZONA', 'LUGAR', 'NOMBRE DE LA PLAYA*'],
  latitud: ['LATITUD', 'LAT', 'GPS LAT'],
  longitud: ['LONGITUD', 'LON', 'LNG', 'GPS LON'],
  direccionViento: ['DIRECCION DEL VIENTO', 'VIENTO DIRECCION', 'DIR VIENTO'],
  intensidadViento: ['INTENSIDAD DEL VIENTO', 'FUERZA DEL VIENTO', 'VELOCIDAD DEL VIENTO', 'VIENTO'],
  claridadAgua: ['CLARIDAD DEL AGUA', 'ESTADO DEL AGUA', 'ESTADO DEL MAR', 'VISIBILIDAD', 'TURBIDEZ', 'CLARIDAD'],
  momentoMarea: ['MOMENTO DE LA MAREA', 'ESTADO DE LA MAREA', 'MAREA'],
  coeficiente: ['COEFICIENTE', 'COEFICIENTE DE MAREA', 'COEF'],
  tecnica: ['TECNICA O ARTE EMPLEADO', 'TECNICA', 'ARTE', 'MODALIDAD', 'MODALIDAD DE PESCA'],
  cebo: ['CEBO USADO', 'CEBO', 'CARNADA'],
  linea: ['DIAMETRO/TIPO DE LINEA Y GAMETA USADO', 'LINEA Y GAMETA', 'LINEA', 'DIAMETRO'],
  anzuelo: ['NUMERO Y TIPO DE ANZUELO USADO', 'ANZUELO', 'ANZUELOS'],
  ejemplares: ['NUMERO DE EJEMPLARES', 'EJEMPLARES', 'CANTIDAD', 'NUMERO DE EJEMPLARES*'],
  sexo: ['SEXO'],
  marcaVisual: ['MARCA VISUAL', 'TIENE MARCA VISUAL', 'TIENE MARCA', 'MARCADO', 'ETIQUETA', 'TAG'],
  tamano: ['TAMANO APROXIMADO', 'TAMANO', 'TALLA', 'LONGITUD', 'TAMANO APROXIMADO*'],
  devuelto: ['DEVUELTO AL MEDIO', 'DEVUELTO', 'DEVOLUCION', 'LIBERADO', 'ESTADO DEL EJEMPLAR'],
  comentarios: ['COMENTARIOS', 'OBSERVACIONES', 'NOTAS'],
  mediaUrls: [
    'FOTOS / VIDEOS',
    'FOTOS',
    'FOTO',
    'FOTOGRAFIA',
    'FOTOGRAFIAS',
    'IMAGEN',
    'IMAGENES',
    'VIDEO',
    'VIDEOS',
    'MULTIMEDIA',
    'ARCHIVO',
    'ARCHIVOS',
    'ADJUNTAR',
    'ENLACE FOTO',
    'LINK FOTO',
    'SUBIR FOTO',
  ],
};

function matchHeaderToKey(rawHeader) {
  const norm = normalizeText(rawHeader).replace(/\*/g, '').replace(/\s+/g, ' ').trim();
  if (!norm) return null;
  // Ignorar la columna "Marca temporal" / "Timestamp" automática de Google Forms
  if (norm === 'MARCA TEMPORAL' || norm === 'TIMESTAMP' || norm.startsWith('MARCA TEMPORAL')) {
    return null;
  }

  // 1. Primero buscar coincidencia EXACTA para evitar colisiones (ej. "ESTADO DEL AGUA" vs "ESTADO")
  for (const [key, aliases] of Object.entries(HEADER_ALIASES)) {
    for (const alias of aliases) {
      const aNorm = normalizeText(alias).replace(/\*/g, '').trim();
      if (norm === aNorm) return key;
    }
  }

  // 2. Después buscar coincidencia por prefijo (ej. "FOTOS O VIDEOS DE LA CAPTURA")
  for (const [key, aliases] of Object.entries(HEADER_ALIASES)) {
    for (const alias of aliases) {
      const aNorm = normalizeText(alias).replace(/\*/g, '').trim();
      if (aNorm.length >= 4 && (norm.startsWith(aNorm) || norm.includes(aNorm))) {
        return key;
      }
    }
  }
  return null;
}

/**
 * Convierte enlaces de Google Drive (open?id=, file/d/ID/view) en URLs de miniatura visibles directamente en <img>,
 * manteniendo también el enlace original para abrir a tamaño completo.
 */
function parseMediaUrlsFromCell(rawVal) {
  if (!rawVal) return [];
  const str = String(rawVal).trim();
  if (!str) return [];

  const matches = str.match(/https?:\/\/[^\s,;]+/gi) || [];
  return matches.map((url, idx) => {
    const cleanUrl = url.replace(/[)"'\]>]+$/, '');
    let thumbUrl = cleanUrl;
    let kind = /\.(mp4|mov|webm|m4v)(\?|$)/i.test(cleanUrl) ? 'video' : 'image';

    // Detectar ID de Google Drive
    const driveMatch =
      cleanUrl.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i) ||
      cleanUrl.match(/drive\.google\.com\/open\?id=([a-zA-Z0-9_-]+)/i) ||
      cleanUrl.match(/drive\.google\.com\/uc\?[^#]*id=([a-zA-Z0-9_-]+)/i);

    if (driveMatch) {
      const fileId = driveMatch[1];
      thumbUrl = `https://drive.google.com/thumbnail?id=${fileId}&sz=w1000`;
      kind = 'image';
    }

    return {
      name: `Foto Excel ${idx + 1}`,
      kind,
      remoteUrl: thumbUrl,
      originalUrl: cleanUrl,
    };
  });
}

/**
 * Extrae imágenes incrustadas directamente dentro de un archivo .xlsx (ZIP) y las asocia
 * a su fila de datos (índice 0-based en rawRows) leyendo xl/drawings/drawing*.xml.
 */
async function extractEmbeddedXlsxImages(arrayBuffer) {
  const imagesByDataRow = new Map();
  if (typeof DecompressionStream === 'undefined') return imagesByDataRow;

  try {
    const bytes = new Uint8Array(arrayBuffer);
    const view = new DataView(arrayBuffer);

    // Verificar firma ZIP (PK\x03\x04)
    if (bytes.length < 22 || view.getUint32(0, true) !== 0x04034b50) {
      return imagesByDataRow;
    }

    // Buscar End of Central Directory (EOCD: 0x06054b50)
    let eocdOffset = -1;
    const minSearch = Math.max(0, bytes.length - 65557);
    for (let i = bytes.length - 22; i >= minSearch; i--) {
      if (view.getUint32(i, true) === 0x06054b50) {
        eocdOffset = i;
        break;
      }
    }
    if (eocdOffset === -1) return imagesByDataRow;

    const cdCount = view.getUint16(eocdOffset + 10, true);
    const cdOffset = view.getUint32(eocdOffset + 16, true);

    const entries = new Map();
    let ptr = cdOffset;
    const decoder = new TextDecoder('utf-8');

    for (let i = 0; i < cdCount; i++) {
      if (view.getUint32(ptr, true) !== 0x02014b50) break;
      const compMethod = view.getUint16(ptr + 10, true);
      const compSize = view.getUint32(ptr + 20, true);
      const nameLen = view.getUint16(ptr + 28, true);
      const extraLen = view.getUint16(ptr + 30, true);
      const commentLen = view.getUint16(ptr + 32, true);
      const localHeaderOffset = view.getUint32(ptr + 42, true);
      const name = decoder.decode(bytes.subarray(ptr + 46, ptr + 46 + nameLen));

      entries.set(name, { compMethod, compSize, localHeaderOffset });
      ptr += 46 + nameLen + extraLen + commentLen;
    }

    async function readEntryBytes(name) {
      const e = entries.get(name);
      if (!e) return null;
      const lh = e.localHeaderOffset;
      if (view.getUint32(lh, true) !== 0x04034b50) return null;
      const nLen = view.getUint16(lh + 26, true);
      const eLen = view.getUint16(lh + 28, true);
      const start = lh + 30 + nLen + eLen;
      const slice = bytes.subarray(start, start + e.compSize);

      if (e.compMethod === 0) return slice;
      if (e.compMethod === 8) {
        const ds = new DecompressionStream('deflate-raw');
        const stream = new Blob([slice]).stream().pipeThrough(ds);
        const ab = await new Response(stream).arrayBuffer();
        return new Uint8Array(ab);
      }
      return null;
    }

    // Buscar archivos de dibujo (xl/drawings/drawing1.xml) y sus relaciones
    const drawingFiles = Array.from(entries.keys()).filter((k) => /^xl\/drawings\/drawing\d+\.xml$/i.test(k));
    for (const drawingPath of drawingFiles) {
      const drawingBytes = await readEntryBytes(drawingPath);
      if (!drawingBytes) continue;
      const drawingXml = decoder.decode(drawingBytes);

      const relsPath = drawingPath.replace('xl/drawings/', 'xl/drawings/_rels/') + '.rels';
      const relsBytes = await readEntryBytes(relsPath);
      if (!relsBytes) continue;
      const relsXml = decoder.decode(relsBytes);

      const rIdToTarget = new Map();
      const relRegex = /<Relationship[^>]*Id="([^"]+)"[^>]*Target="([^"]+)"/gi;
      let rm;
      while ((rm = relRegex.exec(relsXml)) !== null) {
        rIdToTarget.set(rm[1], rm[2]);
      }

      // Parsear cada ancla (<xdr:twoCellAnchor> o <xdr:oneCellAnchor>) para saber fila + rId de la imagen
      const anchorRegex = /<[^>]*CellAnchor[\s\S]*?<\/[^>]*CellAnchor>/gi;
      let am;
      while ((am = anchorRegex.exec(drawingXml)) !== null) {
        const block = am[0];
        const rowMatch = block.match(/<[^>]*from>[\s\S]*?<[^>]*row>(\d+)<\/[^>]*row>/i);
        const embedMatch = block.match(/r:embed="([^"]+)"/i);
        if (!rowMatch || !embedMatch) continue;

        const excelRow0 = Number(rowMatch[1]); // fila 0 es cabecera, fila 1 -> rawRows[0]
        const dataRowIdx = excelRow0 - 1;
        if (dataRowIdx < 0) continue;

        const target = rIdToTarget.get(embedMatch[1]);
        if (!target) continue;

        const mediaPath = target.startsWith('../')
          ? `xl/${target.replace(/^\.\.\//, '')}`
          : target.startsWith('/')
            ? target.slice(1)
            : `xl/drawings/${target}`;

        const imgBytes = await readEntryBytes(mediaPath);
        if (!imgBytes) continue;

        const ext = (mediaPath.split('.').pop() || 'jpg').toLowerCase();
        const mime =
          ext === 'png'
            ? 'image/png'
            : ext === 'webp'
              ? 'image/webp'
              : ext === 'gif'
                ? 'image/gif'
                : 'image/jpeg';

        // Convertir a File/Blob para guardarlo en IndexedDB
        const fileName = mediaPath.split('/').pop() || `imagen-${dataRowIdx + 1}.${ext}`;
        const fileObj = new File([imgBytes], fileName, { type: mime });

        if (!imagesByDataRow.has(dataRowIdx)) imagesByDataRow.set(dataRowIdx, []);
        imagesByDataRow.get(dataRowIdx).push(fileObj);
      }
    }
  } catch (err) {
    console.warn('No se pudieron extraer imágenes incrustadas del .xlsx:', err);
  }

  return imagesByDataRow;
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
  const isoMatch = str.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (isoMatch) {
    return `${isoMatch[1]}-${isoMatch[2].padStart(2, '0')}-${isoMatch[3].padStart(2, '0')}`;
  }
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
 * Lee un archivo Excel/CSV y devuelve los registros normalizados + metadatos de importación
 * (incluyendo enlaces de fotos/Google Drive e imágenes incrustadas en .xlsx).
 */
export async function parseExcelFile(file, saveMediaFn = null) {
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

  // Extraer posibles imágenes incrustadas dentro del .xlsx
  const embeddedImagesByRow = file.name.toLowerCase().endsWith('.xlsx')
    ? await extractEmbeddedXlsxImages(buffer)
    : new Map();

  // Detectar correspondencia de cabeceras (permitiendo varias columnas de fotos si existen)
  const sampleHeaders = Object.keys(rawRows[0]);
  const columnMap = new Map();
  const usedKeys = new Set();

  for (const h of sampleHeaders) {
    const matchedKey = matchHeaderToKey(h);
    if (matchedKey && (matchedKey === 'mediaUrls' || !usedKeys.has(matchedKey))) {
      columnMap.set(h, matchedKey);
      usedKeys.add(matchedKey);
    }
  }

  const reports = [];
  let missingMeteoCount = 0;
  let totalPhotosFound = 0;

  for (let idx = 0; idx < rawRows.length; idx++) {
    const row = rawRows[idx];
    const rec = {
      id: `xls-${Date.now()}-${idx}`,
      createdAt: new Date().toISOString(),
      source: 'excel',
      nombre: '',
      telefono: '',
      email: '',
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
          const strVal = val instanceof Date ? parseExcelDate(val) : String(val).trim();
          // Detectar URLs de fotos/Google Drive incluso en columnas con nombre no estándar
          if (/https?:\/\/(drive\.google\.com|lh\d\.googleusercontent\.com|.*\.(jpg|jpeg|png|webp|mp4|mov))/i.test(strVal)) {
            rec.media.push(...parseMediaUrlsFromCell(strVal));
          } else {
            rec.extraFields[header] = strVal;
          }
        }
        continue;
      }

      if (key === 'mediaUrls') {
        rec.media.push(...parseMediaUrlsFromCell(val));
      } else if (key === 'nombre') {
        const raw = val === null || val === undefined ? '' : String(val).trim();
        // Si la columna CONTACTO contiene un teléfono o "NOMBRE 600123456", separarlo inteligentemente
        const phoneMatch = raw.match(/(?:\+?\d[\d\s\-().]{6,}\d)/);
        if (phoneMatch) {
          const phone = phoneMatch[0].trim();
          const namePart = raw.replace(phoneMatch[0], '').replace(/[-–—/|,]+$/g, '').trim();
          if (namePart) rec.nombre = namePart;
          if (!rec.telefono) rec.telefono = phone;
        } else {
          rec.nombre = raw;
        }
      } else if (key === 'telefono') {
        const raw = val === null || val === undefined ? '' : String(val).trim();
        // Si en TELEFONO venía un nombre sin dígitos, moverlo a NOMBRE
        const digitCount = (raw.match(/\d/g) || []).length;
        if (raw && digitCount < 5 && !rec.nombre) {
          rec.nombre = raw;
        } else {
          rec.telefono = raw;
        }
      } else if (key === 'fecha') {
        rec.fecha = parseExcelDate(val);
      } else if (key === 'hora') {
        rec.hora = parseExcelTime(val);
      } else if (key === 'coeficiente') {
        rec.coeficiente = val === '' ? '' : String(val).trim();
      } else if (key === 'cebo') {
        rec.cebo = normalizeCebo(val);
      } else {
        rec[key] = val === null || val === undefined ? '' : String(val).trim();
      }
    }

    // Guardar imágenes incrustadas de esta fila en IndexedDB (si las hay)
    const embeddedFiles = embeddedImagesByRow.get(idx);
    if (embeddedFiles && embeddedFiles.length && saveMediaFn) {
      try {
        const savedRefs = await saveMediaFn(embeddedFiles);
        rec.media.push(...savedRefs);
      } catch (err) {
        console.warn('No se pudieron guardar imágenes incrustadas de la fila', idx, err);
      }
    }

    // Normalizar localidad y provincia si es posible
    const matchedLoc = findLocalidad(rec.localidad) || findLocalidad(rec.playa);
    if (matchedLoc) {
      rec.localidad = matchedLoc.name;
      // Si provincia está vacía o tiene erróneamente un nombre de localidad (ej. "EL PUERTO DE SANTA MARÍA"), corregirla
      const pNorm = normalizeText(rec.provincia);
      if (!pNorm || (pNorm !== 'CADIZ' && pNorm !== 'HUELVA' && pNorm !== 'PORTUGAL')) {
        rec.provincia = matchedLoc.provincia;
      } else {
        rec.provincia = pNorm === 'CADIZ' ? 'CÁDIZ' : pNorm === 'HUELVA' ? 'HUELVA' : 'PORTUGAL';
      }
    } else if (rec.provincia) {
      const pNorm = normalizeText(rec.provincia);
      if (pNorm.includes('CADIZ')) rec.provincia = 'CÁDIZ';
      else if (pNorm.includes('HUELVA')) rec.provincia = 'HUELVA';
      else if (pNorm.includes('PORTUGAL') || pNorm.includes('ALGARVE')) rec.provincia = 'PORTUGAL';
    }

    const hasContent = rec.fecha || rec.localidad || rec.playa || rec.nombre || rec.comentarios;
    if (!hasContent) continue;

    if (rec.media.length) totalPhotosFound += rec.media.length;

    if (!rec.direccionViento || !rec.intensidadViento || !rec.coeficiente || (rec.hora && !rec.momentoMarea)) {
      missingMeteoCount++;
    }

    reports.push(rec);
  }

  return {
    reports,
    sheetName,
    totalRows: reports.length,
    matchedColumns: columnMap.size,
    missingMeteoCount,
    totalPhotosFound,
  };
}

/**
 * Formatea una fecha YYYY-MM-DD a DD/MM/YY para exportación a Excel.
 */
function formatDateForExcel(val) {
  if (!val) return '';
  const str = String(val).trim();
  const iso = str.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (iso) {
    return `${iso[3].padStart(2, '0')}/${iso[2].padStart(2, '0')}/${iso[1].slice(-2)}`;
  }
  const dmy = str.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/);
  if (dmy) {
    return `${dmy[1].padStart(2, '0')}/${dmy[2].padStart(2, '0')}/${dmy[3].slice(-2)}`;
  }
  return str;
}

/**
 * Exporta los informes actuales a un archivo .xlsx descargable con las columnas oficiales.
 */
export function exportReportsToExcel(reports, filenamePrefix = 'proyecto-glaucostegus') {
  if (typeof window.XLSX === 'undefined') {
    throw new Error('La librería SheetJS (XLSX) no se ha cargado.');
  }

  const extraKeys = new Set();
  for (const r of reports) {
    if (r.extraFields) {
      Object.keys(r.extraFields).forEach((k) => extraKeys.add(k));
    }
  }

  const rows = reports.map((r) => {
    const out = {};
    for (const col of EXCEL_COLUMNS) {
      if (col.key === 'fecha') {
        out[col.header] = formatDateForExcel(r.fecha);
      } else if (col.key === 'mediaUrls') {
        out[col.header] = (r.media || [])
          .map((m) => m.originalUrl || m.remoteUrl || m.name)
          .filter(Boolean)
          .join(', ');
      } else {
        out[col.header] = r[col.key] ?? '';
      }
    }
    for (const ek of extraKeys) {
      out[ek] = r.extraFields?.[ek] ?? '';
    }
    return out;
  });

  const worksheet = window.XLSX.utils.json_to_sheet(rows);

  // Formato de tabla: activar AutoFiltro en todas las columnas y congelar la fila de cabecera
  if (worksheet['!ref']) {
    worksheet['!autofilter'] = { ref: worksheet['!ref'] };
  }
  worksheet['!views'] = [{ state: 'frozen', ySplit: 1 }];

  const customWidths = {
    fecha: 13,
    hora: 10,
    provincia: 14,
    localidad: 26,
    playa: 28,
    latitud: 13,
    longitud: 13,
    direccionViento: 20,
    intensidadViento: 26,
    claridadAgua: 24,
    momentoMarea: 22,
    coeficiente: 13,
    ejemplares: 14,
    tamano: 18,
    sexo: 16,
    marcaVisual: 14,
    devuelto: 20,
    mediaUrls: 34,
    tecnica: 24,
    cebo: 22,
    linea: 28,
    anzuelo: 22,
    comentarios: 40,
    nombre: 24,
    telefono: 20,
    email: 28,
  };
  const colWidths = EXCEL_COLUMNS.map((c) => ({
    wch: customWidths[c.key] || Math.max(c.header.length + 2, 18),
  }));
  for (let i = 0; i < extraKeys.size; i++) {
    colWidths.push({ wch: 20 });
  }
  worksheet['!cols'] = colWidths;

  const workbook = window.XLSX.utils.book_new();
  window.XLSX.utils.book_append_sheet(workbook, worksheet, 'Avistamientos');

  const today = new Date().toISOString().slice(0, 10);
  window.XLSX.writeFile(workbook, `${filenamePrefix}-${today}.xlsx`);
}
