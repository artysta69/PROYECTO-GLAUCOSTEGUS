// Mapa interactivo de avistamientos en el litoral de Cádiz y Huelva (Leaflet)

import { findLocalidad, normalizeText } from './data.js';

export class SightingsMap {
  constructor(containerId, onSelectReport = null, options = {}) {
    this.containerId = containerId;
    this.onSelectReport = onSelectReport;
    this.publicMode = Boolean(options.publicMode);
    this.map = null;
    this.markersLayer = null;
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

    this.markersLayer.clearLayers();

    // Agrupamos ligeramente por localidad para aplicar un micro-desplazamiento determinista
    // y evitar que varios avistamientos en la misma localidad se tapen entre sí.
    const countsByLoc = new Map();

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

      const loc = findLocalidad(r.localidad) || findLocalidad(r.playa);
      if (!hasExactGps && !loc) return;

      let lat;
      let lon;
      if (hasExactGps) {
        lat = Number(r.latitud);
        lon = Number(r.longitud);
      } else {
        const n = countsByLoc.get(loc.name) || 0;
        countsByLoc.set(loc.name, n + 1);

        const angle = (n * 137.5 * Math.PI) / 180;
        const radius = n === 0 ? 0 : 0.008 + Math.min(n, 20) * 0.0012;
        lat = loc.lat + Math.cos(angle) * radius;
        lon = loc.lon + Math.sin(angle) * radius;
      }

      const color = pickMarkerColor(r.devuelto);
      const specimenCount = parseSpecimenNum(r.ejemplares);
      const markerRadius = Math.min(13, 6.5 + specimenCount * 1.4);

      const marker = window.L.circleMarker([lat, lon], {
        radius: markerRadius,
        fillColor: color,
        color: '#ffffff',
        weight: 2,
        opacity: 1,
        fillOpacity: 0.88,
      });

      const locLabel = loc ? `${loc.name} (${loc.provincia})` : `${r.localidad || ''} ${r.provincia || ''}`.trim();
      const popupHtml = `
        <div style="min-width:190px;font-family:Inter,sans-serif;font-size:12.5px;line-height:1.45;">
          <strong style="color:#0B2545;font-size:13.5px;">${escapeHtml(r.playa || loc?.name || 'Avistamiento')}</strong><br/>
          <span style="color:#5b6b7f;">${escapeHtml(locLabel)}${hasExactGps ? ' · 📍 GPS exacto' : ''}</span><br/>
          <hr style="border:none;border-top:1px solid #e5ebf1;margin:6px 0;" />
          <div><b>Fecha:</b> ${escapeHtml(r.fecha || '—')} ${escapeHtml(r.hora || '')}</div>
          <div><b>Ejemplares:</b> ${escapeHtml(r.ejemplares || '—')} · <b>Talla:</b> ${escapeHtml(r.tamano || '—')}</div>
          <div><b>Estado:</b> ${escapeHtml(r.devuelto || 'Sin especificar')}</div>
          ${r.direccionViento ? `<div><b>Viento:</b> ${escapeHtml(r.direccionViento)}</div>` : ''}
          ${r.momentoMarea ? `<div><b>Marea:</b> ${escapeHtml(r.momentoMarea)} (Coef. ${escapeHtml(r.coeficiente || '—')})</div>` : ''}
          ${
            !this.publicMode && this.onSelectReport
              ? `<button type="button" data-open-report="${escapeHtml(r.id)}" style="margin-top:8px;width:100%;padding:5px 8px;border:none;border-radius:6px;background:#0B2545;color:#fff;font-weight:600;cursor:pointer;">Ver ficha completa</button>`
              : ''
          }
        </div>
      `;

      marker.bindPopup(popupHtml);
      marker.on('popupopen', (e) => {
        const btn = e.popup.getElement()?.querySelector('[data-open-report]');
        if (btn) {
          btn.addEventListener('click', () => this.onSelectReport?.(r.id));
        }
      });

      this.markersLayer.addLayer(marker);
    });
  }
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
