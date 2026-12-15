// Mapa interactivo de avistamientos en el litoral de Cádiz y Huelva (Leaflet)
// Posiciona los registros en coordenadas costeras reales de cada playa (nunca tierra adentro)
// y agrupa múltiples avistamientos de la misma playa en burbujas numeradas de "punto caliente".

import { findLocalidad, normalizeText } from './data.js?v=58';

// Coordenadas exactas a pie de playa / orilla de las principales playas de Cádiz y Huelva
const BEACH_COORDS = [
  // El Puerto de Santa María
  { match: ['VALDELAGRANA', 'TORUNOS', 'LEVANTE'], lat: 36.5715, lon: -6.2240 },
  { match: ['PUNTILLA'], lat: 36.5835, lon: -6.2450 },
  { match: ['CALITA', 'MURALLA', 'PUERTO SHERRY'], lat: 36.5815, lon: -6.2595 },
  { match: ['REDES', 'ANCLA'], lat: 36.5920, lon: -6.2710 },
  { match: ['SANTA CATALINA', 'VISTAHARMONA'], lat: 36.5895, lon: -6.2655 },
  { match: ['FUENTEBRAVIA'], lat: 36.6050, lon: -6.2895 },
  // Rota
  { match: ['CHORRILLO', 'ROMPIDILLO'], lat: 36.6185, lon: -6.3490 },
  { match: ['COSTILLA'], lat: 36.6215, lon: -6.3645 },
  { match: ['PUNTA CANDOR'], lat: 36.6455, lon: -6.3945 },
  { match: ['PIEDRAS GORDAS', 'CORRALES', 'AGUADULCE'], lat: 36.6565, lon: -6.4025 },
  { match: ['COSTA BALLENA', 'BALLENA'], lat: 36.6835, lon: -6.4160 },
  // Chipiona
  { match: ['TRES PIEDRAS'], lat: 36.7055, lon: -6.4255 },
  { match: ['CAMARON', 'LAGUNA'], lat: 36.7185, lon: -6.4335 },
  { match: ['REGLA'], lat: 36.7305, lon: -6.4405 },
  { match: ['CRUZ DEL MAR', 'CANTERAS'], lat: 36.7405, lon: -6.4385 },
  { match: ['MICAELA', 'MONTIJO'], lat: 36.7485, lon: -6.4215 },
  // Sanlúcar de Barrameda
  { match: ['JARA'], lat: 36.7665, lon: -6.3910 },
  { match: ['PILETAS', 'CALZADA'], lat: 36.7785, lon: -6.3675 },
  { match: ['BAJO DE GUIA', 'BONANZA'], lat: 36.7915, lon: -6.3540 },
  // Cádiz / San Fernando / Puerto Real
  { match: ['CALETA'], lat: 36.5305, lon: -6.3065 },
  { match: ['SANTA MARIA DEL MAR'], lat: 36.5225, lon: -6.2895 },
  { match: ['VICTORIA'], lat: 36.5065, lon: -6.2795 },
  { match: ['CORTADURA'], lat: 36.4795, lon: -6.2655 },
  { match: ['CAMPOSOTO', 'BOQUERON', 'CASTILLO'], lat: 36.4285, lon: -6.2355 },
  { match: ['CACHUCHA', 'RIO SAN PEDRO', 'MINISTRA'], lat: 36.5260, lon: -6.1975 },
  // Chiclana / Conil / Vejer / Barbate / Tarifa
  { match: ['SANCTI PETRI'], lat: 36.3895, lon: -6.2125 },
  { match: ['BARROSA', 'NOVO SANCTI PETRI'], lat: 36.3665, lon: -6.1835 },
  { match: ['LOMA DEL PUERCO', 'TORRE DEL PUERCO'], lat: 36.3385, lon: -6.1650 },
  { match: ['ROCHE', 'ACEITE'], lat: 36.3025, lon: -6.1405 },
  { match: ['FUENTE DEL GALLO', 'ROQUEO', 'FONTANILLA'], lat: 36.2835, lon: -6.1035 },
  { match: ['BATELES'], lat: 36.2725, lon: -6.0915 },
  { match: ['CASTILNOVO'], lat: 36.2585, lon: -6.0825 },
  { match: ['PALMAR'], lat: 36.2285, lon: -6.0685 },
  { match: ['ZAHORA', 'TRAFALGAR', 'CANOS DE MECA'], lat: 36.1865, lon: -6.0265 },
  { match: ['HIERBABUENA', 'CARMEN'], lat: 36.1855, lon: -5.9255 },
  { match: ['ZAHARA', 'ATLANTERRA', 'ALEMANES'], lat: 36.1285, lon: -5.8475 },
  { match: ['BOLONIA'], lat: 36.0875, lon: -5.7745 },
  { match: ['VALDEVAQUEROS', 'PUNTA PALOMA'], lat: 36.0655, lon: -5.6915 },
  { match: ['LANCES', 'PLAYA CHICA'], lat: 36.0235, lon: -5.6195 },
  // Bahía de Algeciras / Campo de Gibraltar
  { match: ['GETARES', 'SAN GARCIA'], lat: 36.0965, lon: -5.4365 },
  { match: ['RINCONCILLO'], lat: 36.1535, lon: -5.4425 },
  { match: ['PALMONES'], lat: 36.1735, lon: -5.4335 },
  { match: ['GUADARRANQUE', 'PUENTE MAYORGA', 'CAMPAMENTO'], lat: 36.1815, lon: -5.3945 },
  { match: ['PONIENTE'], lat: 36.1595, lon: -5.3565 },
  { match: ['SANTA BARBARA', 'SOBREVELA', 'ATUNARA', 'TORRENUEVA'], lat: 36.1765, lon: -5.3355 },
  { match: ['ALCAIDESA', 'TORREGUADIARO', 'SOTOGRANDE'], lat: 36.2795, lon: -5.2715 },
  // Huelva
  { match: ['MATALASCANAS', 'TORRE DE LA HIGUERA', 'CANO GUERRERO', 'DONANA'], lat: 36.9995, lon: -6.5645 },
  { match: ['CUESTA MANELI', 'CASTILLA', 'ARENAS GORDAS'], lat: 37.0685, lon: -6.6835 },
  { match: ['MAZAGON', 'PARADOR', 'ROMPECULOS', 'TORRE DEL LORO', 'CIPARSA', 'VIGIA'], lat: 37.1295, lon: -6.8325 },
  { match: ['ESPIGON', 'SALTES'], lat: 37.1475, lon: -6.9245 },
  { match: ['CANALETA', 'PUNTA UMBRIA', 'ALTAIR'], lat: 37.1775, lon: -6.9685 },
  { match: ['ENEBRALES', 'BOTA', 'MATA NEGRA'], lat: 37.1965, lon: -7.0155 },
  { match: ['PORTIL', 'NUEVO PORTIL'], lat: 37.2075, lon: -7.0585 },
  { match: ['ROMPIDO', 'FLECHA', 'SAN MIGUEL'], lat: 37.2055, lon: -7.1285 },
  { match: ['NUEVA UMBRIA', 'ANTILLA', 'SANTA PURA'], lat: 37.2035, lon: -7.2085 },
  { match: ['ISLANTILLA', 'URBASUR', 'REDONDELA'], lat: 37.2035, lon: -7.2395 },
  { match: ['CASITA AZUL', 'PLAYA CENTRAL', 'SANTANA', 'CAIMAN', 'GAVIOTA'], lat: 37.1955, lon: -7.3265 },
  { match: ['PUNTA DEL MORAL', 'ISLA CANELA', 'HARAGANES', 'SAN BRUNO'], lat: 37.1735, lon: -7.3825 },
  // Portugal (Algarve, Costa Vicentina, Alentejo y Lisboa/Setúbal)
  { match: ['MONTE GORDO', 'SANTO ANTONIO', 'LOTA', 'MANTA ROTA', 'CACELA'], lat: 37.1765, lon: -7.4525 },
  { match: ['CABANAS', 'ILHA DE TAVIRA', 'BARRIL', 'TERRA ESTREITA', 'SANTA LUZIA'], lat: 37.1105, lon: -7.6245 },
  { match: ['FUSETA', 'ARMONA', 'CULATRA'], lat: 37.0185, lon: -7.8085 },
  { match: ['PRAIA DE FARO', 'ILHA DO FAROL', 'DESERTA', 'BARRETA', 'RIA FORMOSA'], lat: 36.9985, lon: -7.9915 },
  { match: ['QUARTEIRA', 'VILAMOURA', 'VALE DO LOBO', 'QUINTA DO LAGO', 'TRAFAL', 'ALMARGEM'], lat: 37.0655, lon: -8.1005 },
  { match: ['FALESIA', 'OLHOS DE AGUA', 'PESCADORES', 'GALE', 'SAO RAFAEL', 'SALGADOS'], lat: 37.0845, lon: -8.2505 },
  { match: ['ARMACAO DE PERA', 'PERA', 'BENAGIL', 'CARVOEIRO', 'MARINHA', 'FERRAGUDO'], lat: 37.0945, lon: -8.4685 },
  { match: ['ROCHA', 'VAU', 'ALVOR', 'TRES IRMAOS'], lat: 37.1165, lon: -8.5365 },
  { match: ['MEIA PRAIA', 'PORTO DE MOS', 'PRAIA DA LUZ', 'DONA ANA'], lat: 37.1135, lon: -8.6535 },
  { match: ['SALEMA', 'BURGAU', 'MARETA', 'TONEL', 'BELICHE', 'AMADO', 'CARRAPATEIRA', 'SAGRES'], lat: 37.0075, lon: -8.9385 },
  { match: ['ARRIFANA', 'MONTE CLERIGO', 'AMOREIRA', 'ODECEIXE'], lat: 37.3185, lon: -8.8675 },
  { match: ['ZAMBUJEIRA', 'ALMOGRAVE', 'MILFONTES'], lat: 37.7235, lon: -8.7865 },
  { match: ['PORTO COVO', 'SAO TORPES', 'MELIDES', 'COMPORTA', 'TROIA'], lat: 38.3785, lon: -8.8045 },
  { match: ['FIGUEIRINHA', 'GALAPOS', 'ARRABIDA', 'SESIMBRA', 'LAGOA DE ALBUFEIRA', 'MECO'], lat: 38.4425, lon: -9.1015 },
  { match: ['CAPARICA', 'FONTE DA TELHA', 'MORENA'], lat: 38.6365, lon: -9.2395 },
  { match: ['CARCAVELOS', 'GUINCHO', 'PRAIA GRANDE', 'MACAS'], lat: 38.6785, lon: -9.3365 },
];

function findBeachCoords(playaStr) {
  if (!playaStr) return null;
  const norm = normalizeText(playaStr);
  if (!norm) return null;
  for (const entry of BEACH_COORDS) {
    if (entry.match.some((kw) => norm.includes(kw))) {
      return { lat: entry.lat, lon: entry.lon };
    }
  }
  return null;
}

export class SightingsMap {
  constructor(containerId, onSelectReport = null, options = {}) {
    this.containerId = containerId;
    this.onSelectReport = onSelectReport;
    this.publicMode = Boolean(options.publicMode);
    this.map = null;
    this.markersLayer = null;
    this.lastReports = [];
  }

  init() {
    if (this.map || typeof window.L === 'undefined') return;

    this.map = window.L.map(this.containerId, {
      center: [36.74, -6.38],
      zoom: 8,
      scrollWheelZoom: false,
    });

    window.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(this.map);

    this.markersLayer = window.L.layerGroup().addTo(this.map);

    // Re-escalar burbujas y círculos al hacer zoom para ver con precisión el tramo de costa
    this.map.on('zoomend', () => {
      if (this.lastReports.length) {
        this.renderReports(this.lastReports);
      }
    });
  }

  refreshSize() {
    if (!this.map) this.init();
    setTimeout(() => {
      this.map?.invalidateSize();
    }, 80);
  }

  renderReports(reports) {
    if (!this.map) this.init();
    if (!this.markersLayer) return;

    this.lastReports = reports;
    this.markersLayer.clearLayers();

    // Factor de escala según el zoom: al acercar (zoom >= 10) los círculos se hacen más finos y pequeños
    const zoom = this.map.getZoom ? this.map.getZoom() : 8;
    const zoomShrink = zoom <= 8 ? 1 : Math.max(0.58, 1 - (zoom - 8) * 0.085);

    // Agrupamos registros en la misma coordenada costera (playa/localidad) en un marcador limpio
    // para evitar dispersar puntos tierra adentro. Los registros con GPS exacto mantienen su punto exacto.
    const groups = new Map();

    reports.forEach((r) => {
      const hasExactGps =
        r.latitud !== undefined &&
        r.latitud !== '' &&
        r.latitud !== null &&
        r.longitud !== undefined &&
        r.longitud !== '' &&
        r.longitud !== null &&
        !Number.isNaN(Number(r.latitud)) &&
        !Number.isNaN(Number(r.longitud));

      const beachPt = findBeachCoords(r.playa);
      const loc = findLocalidad(r.localidad) || findLocalidad(r.playa);

      let lat;
      let lon;
      let isExact = false;

      if (hasExactGps) {
        lat = Number(r.latitud);
        lon = Number(r.longitud);
        isExact = true;
      } else if (beachPt) {
        lat = beachPt.lat;
        lon = beachPt.lon;
      } else if (loc) {
        lat = loc.lat;
        lon = loc.lon;
      } else {
        return;
      }

      // Agrupar puntos muy próximos (misma playa o ~100m) en una burbuja limpia en la orilla
      const key = `${lat.toFixed(3)},${lon.toFixed(3)}`;
      if (!groups.has(key)) {
        groups.set(key, {
          lat,
          lon,
          isExact,
          label: r.playa || loc?.name || r.localidad || 'Avistamiento',
          locName: loc ? `${loc.name} (${loc.provincia})` : `${r.localidad || ''} ${r.provincia || ''}`.trim(),
          items: [],
        });
      }
      groups.get(key).items.push(r);
    });

    groups.forEach((group) => {
      const count = group.items.length;
      const totalSpecimens = group.items.reduce((acc, r) => acc + parseSpecimenNum(r.ejemplares), 0);

      // Color dominante del grupo
      const hasGreen = group.items.some((r) => pickMarkerColor(r.devuelto) === '#16794c');
      const allRed = group.items.every((r) => pickMarkerColor(r.devuelto) === '#c0392b');
      const color = allRed ? '#c0392b' : hasGreen ? '#16794c' : '#d97706';

      let marker;
      if (count === 1) {
        const r = group.items[0];
        const singleColor = pickMarkerColor(r.devuelto);
        const radius = Math.max(4.2, Number((6.2 * zoomShrink).toFixed(1)));
        marker = window.L.circleMarker([group.lat, group.lon], {
          radius,
          fillColor: singleColor,
          color: '#ffffff',
          weight: zoom >= 11 ? 1.4 : 1.8,
          opacity: 1,
          fillOpacity: 0.9,
        });
      } else {
        const baseSize = Math.min(28, 18 + Math.round(Math.sqrt(count) * 2.4));
        const size = Math.max(15, Math.round(baseSize * zoomShrink));
        const fontSize = Math.max(9.5, Math.round(size * 0.45));
        const borderW = zoom >= 11 ? 1.5 : 2;
        const icon = window.L.divIcon({
          className: 'map-cluster-wrap',
          html: `<div style="width:${size}px;height:${size}px;border-radius:999px;background:${color};color:#fff;border:${borderW}px solid #fff;box-shadow:0 2px 7px rgba(0,0,0,0.38);display:flex;align-items:center;justify-content:center;font-family:Inter,sans-serif;font-weight:800;font-size:${fontSize}px;line-height:1;">${count}</div>`,
          iconSize: [size, size],
          iconAnchor: [size / 2, size / 2],
        });
        marker = window.L.marker([group.lat, group.lon], { icon });
      }

      const popupHtml =
        count === 1
          ? buildSinglePopup(group.items[0], group.locName, group.isExact, this.publicMode, Boolean(this.onSelectReport))
          : buildGroupPopup(group, totalSpecimens, this.publicMode, Boolean(this.onSelectReport));

      marker.bindPopup(popupHtml, { maxWidth: 290 });
      marker.on('popupopen', (e) => {
        e.popup
          .getElement()
          ?.querySelectorAll('[data-open-report]')
          .forEach((btn) => {
            btn.addEventListener('click', () => this.onSelectReport?.(btn.dataset.openReport));
          });
      });

      this.markersLayer.addLayer(marker);
    });
  }
}

function buildSinglePopup(r, locLabel, isExact, publicMode, canOpen) {
  return `
    <div style="min-width:195px;font-family:Inter,sans-serif;font-size:12.5px;line-height:1.45;color:#122433;">
      <strong style="color:#0B2545;font-size:13.5px;">${escapeHtml(r.playa || 'Avistamiento')}</strong><br/>
      <span style="color:#5b6b7f;">${escapeHtml(locLabel)}${isExact ? ' · 📍 GPS' : ''}</span><br/>
      <hr style="border:none;border-top:1px solid #e5ebf1;margin:6px 0;" />
      <div><b>Fecha:</b> ${escapeHtml(r.fecha || '—')} ${escapeHtml(r.hora || '')}</div>
      <div><b>Ejemplares:</b> ${escapeHtml(r.ejemplares || '1')} · <b>Talla:</b> ${escapeHtml(r.tamano || '—')}</div>
      <div><b>Estado:</b> ${escapeHtml(r.devuelto || 'Sin especificar')}</div>
      ${r.direccionViento ? `<div><b>Viento:</b> ${escapeHtml(r.direccionViento)}</div>` : ''}
      ${r.momentoMarea ? `<div><b>Marea:</b> ${escapeHtml(r.momentoMarea)} (Coef. ${escapeHtml(r.coeficiente || '—')})</div>` : ''}
      ${
        !publicMode && canOpen
          ? `<button type="button" data-open-report="${escapeHtml(r.id)}" style="margin-top:8px;width:100%;padding:5px 8px;border:none;border-radius:6px;background:#0B2545;color:#fff;font-weight:600;cursor:pointer;">Ver ficha completa</button>`
          : ''
      }
    </div>
  `;
}

function buildGroupPopup(group, totalSpecimens, publicMode, canOpen) {
  const rowsHtml = group.items
    .slice(0, 15)
    .map(
      (r) => `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:4px 0;border-bottom:1px solid #edf2f6;">
        <div>
          <strong style="color:#0B2545;">${escapeHtml(r.fecha || 'Sin fecha')}</strong>
          <span style="color:#5b6b7f;">· ${escapeHtml(r.tamano || '—')} · ${escapeHtml(r.devuelto || '—')}</span>
        </div>
        ${
          !publicMode && canOpen
            ? `<button type="button" data-open-report="${escapeHtml(r.id)}" style="padding:2px 7px;border:none;border-radius:5px;background:#0B2545;color:#fff;font-size:11px;font-weight:600;cursor:pointer;flex-shrink:0;">Ver</button>`
            : ''
        }
      </div>
    `
    )
    .join('');

  const moreNote =
    group.items.length > 15
      ? `<div style="margin-top:5px;font-size:11px;color:#5b6b7f;">+ ${group.items.length - 15} avistamiento(s) más en esta playa</div>`
      : '';

  return `
    <div style="min-width:225px;font-family:Inter,sans-serif;font-size:12px;line-height:1.4;color:#122433;">
      <strong style="color:#0B2545;font-size:13.5px;">${escapeHtml(group.label)}</strong><br/>
      <span style="color:#5b6b7f;">${escapeHtml(group.locName)}</span>
      <div style="margin:5px 0 6px;font-weight:700;color:#16794c;">${group.items.length} registros · ${totalSpecimens} ejemplares</div>
      <div style="max-height:160px;overflow-y:auto;padding-right:4px;">
        ${rowsHtml}
      </div>
      ${moreNote}
    </div>
  `;
}

function pickMarkerColor(devuelto) {
  const norm = normalizeText(devuelto);
  if (norm === 'SI' || norm.includes('VIVO')) return '#16794c';
  if (norm.includes('MUERTO')) return '#c0392b';
  return '#d97706';
}

function parseSpecimenNum(val) {
  const n = parseInt(val, 10);
  return Number.isNaN(n) ? 1 : n;
}

function escapeHtml(str) {
  return String(str || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
