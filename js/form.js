// Lógica del formulario público de reporte rápido (< 1 min en móvil)

import {
  LOCALIDADES,
  DIRECCIONES_VIENTO,
  INTENSIDADES_VIENTO,
  CLARIDAD_AGUA,
  MOMENTOS_MAREA,
  TECNICAS_PESCA,
  CEBOS_USADOS,
  NUMERO_EJEMPLARES,
  SEXOS,
  MARCA_VISUAL,
  TAMANOS_APROXIMADOS,
  DEVUELTO_AL_MEDIO,
  findLocalidad,
  findNearestLocalidad,
} from './data.js?v=91';
import { fetchMeteoAndTide } from './meteo.js?v=91';
import { addReport, saveMediaFiles } from './storage.js?v=93';
import { t, getLang } from './i18n.js?v=91';

const OBSERVER_STORAGE_KEY = 'glaucostegus_observer_v1';
const MEDIA_CONSENT_STORAGE_KEY = 'glaucostegus_media_consent_v1';

export function initPublicForm({ onReportSaved, onOpenAdmin }) {
  const form = document.getElementById('sighting-form');
  const successBox = document.getElementById('form-success');
  const successSummary = document.getElementById('success-summary');
  const errorBox = document.getElementById('form-error');
  const submitBtn = document.getElementById('btn-submit');

  const nombreEl = document.getElementById('f-nombre');
  const telefonoEl = document.getElementById('f-telefono');
  const emailEl = document.getElementById('f-email');
  const observerCardEl = document.getElementById('observer-card');
  const observerBarEl = document.getElementById('observer-collapsed-bar');
  const observerBarNameEl = document.getElementById('observer-collapsed-name');
  const observerBarMetaEl = document.getElementById('observer-collapsed-meta');
  const switchObserverBtn = document.getElementById('btn-switch-observer');
  const collapseObserverBtn = document.getElementById('btn-collapse-observer');

  function hasCompleteObserver() {
    return Boolean(
      (nombreEl?.value || '').trim() &&
      (telefonoEl?.value || '').trim() &&
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test((emailEl?.value || '').trim())
    );
  }

  function setObserverCollapsed(collapsed) {
    if (!observerCardEl || !observerBarEl) return;
    const canCollapse = collapsed && hasCompleteObserver();
    observerCardEl.classList.toggle('hidden', canCollapse);
    observerBarEl.classList.toggle('hidden', !canCollapse);
    collapseObserverBtn?.classList.toggle('hidden', !hasCompleteObserver());
    if (canCollapse) {
      if (observerBarNameEl) observerBarNameEl.textContent = (nombreEl?.value || '').trim();
    }
  }

  function loadSavedObserver() {
    try {
      const raw = localStorage.getItem(OBSERVER_STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (saved && typeof saved === 'object') {
        if (nombreEl && saved.nombre) nombreEl.value = saved.nombre;
        if (telefonoEl && saved.telefono) telefonoEl.value = saved.telefono;
        if (emailEl && saved.email) emailEl.value = saved.email;
      }
    } catch {
      // ignore storage errors
    }
    setObserverCollapsed(hasCompleteObserver());
  }

  function saveObserverDetails() {
    try {
      const payload = {
        nombre: (nombreEl?.value || '').trim(),
        telefono: (telefonoEl?.value || '').trim(),
        email: (emailEl?.value || '').trim(),
      };
      localStorage.setItem(OBSERVER_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage errors
    }
    collapseObserverBtn?.classList.toggle('hidden', !hasCompleteObserver());
  }

  switchObserverBtn?.addEventListener('click', () => {
    setObserverCollapsed(false);
    nombreEl?.focus();
    nombreEl?.select?.();
  });

  collapseObserverBtn?.addEventListener('click', () => {
    if (hasCompleteObserver()) setObserverCollapsed(true);
  });

  [nombreEl, telefonoEl, emailEl].forEach((el) => {
    el?.addEventListener('input', saveObserverDetails);
    el?.addEventListener('change', saveObserverDetails);
  });
  loadSavedObserver();

  const fechaEl = document.getElementById('f-fecha');
  const horaEl = document.getElementById('f-hora');
  const provinciaInput = document.getElementById('f-provincia');
  const provinciaGroup = document.getElementById('f-provincia-group');
  const localidadEl = document.getElementById('f-localidad');
  const playaSelectEl = document.getElementById('f-playa-select');
  const playaEl = document.getElementById('f-playa');
  const tamanoSliderEl = document.getElementById('f-tamano-slider');
  const tamanoHiddenEl = document.getElementById('f-tamano');
  const sizeReadoutEl = document.getElementById('size-readout');
  const gpsBtn = document.getElementById('btn-gps-locate');
  const gpsStatusEl = document.getElementById('gps-status');
  const latInput = document.getElementById('f-latitud');
  const lonInput = document.getElementById('f-longitud');

  const dirVientoEl = document.getElementById('f-dir-viento');
  const intVientoEl = document.getElementById('f-int-viento');
  const claridadEl = document.getElementById('f-claridad');
  const mareaEl = document.getElementById('f-marea');
  const coefEl = document.getElementById('f-coeficiente');
  const calcBtn = document.getElementById('btn-calc-meteo');
  const meteoStatusEl = document.getElementById('meteo-status');
  const tidePreviewEl = document.getElementById('tide-preview');
  const teleWindEl = document.getElementById('tele-wind');
  const teleWindSubEl = document.getElementById('tele-wind-sub');
  const teleTideEl = document.getElementById('tele-tide');
  const teleTideSubEl = document.getElementById('tele-tide-sub');
  const teleCoefEl = document.getElementById('tele-coef');
  const teleCoefSubEl = document.getElementById('tele-coef-sub');
  const stepperEl = document.getElementById('protocol-stepper');
  const successIdEl = document.getElementById('success-expedition-id');
  const successChipsEl = document.getElementById('success-telemetry-chips');

  const tecnicaEl = document.getElementById('f-tecnica');
  const ceboEl = document.getElementById('f-cebo');

  const mediaInput = document.getElementById('f-media');
  const mediaCameraInput = document.getElementById('f-media-camera');
  const mediaVideoInput = document.getElementById('f-media-video');
  const mediaConsentEl = document.getElementById('f-media-consent');
  const mediaConsentBoxEl = mediaConsentEl?.closest('.media-consent-box');
  const dropzone = document.getElementById('media-dropzone');

  function syncMediaConsentUi() {
    if (!mediaConsentEl || !mediaConsentBoxEl) return;
    const accepted = localStorage.getItem(MEDIA_CONSENT_STORAGE_KEY) === '1';
    mediaConsentEl.checked = accepted;
    mediaConsentBoxEl.classList.toggle('hidden', accepted);
  }

  mediaConsentEl?.addEventListener('change', () => {
    if (mediaConsentEl.checked) {
      try {
        localStorage.setItem(MEDIA_CONSENT_STORAGE_KEY, '1');
      } catch {
        // ignore storage errors
      }
      mediaConsentBoxEl?.classList.add('hidden');
    }
  });
  syncMediaConsentUi();
  const previewGrid = document.getElementById('media-preview-grid');

  let pendingFiles = [];
  let autoCalcTimer = null;

  // Poblar selects
  populateSelect(dirVientoEl, DIRECCIONES_VIENTO);
  populateSelect(intVientoEl, INTENSIDADES_VIENTO.map((x) => x.label));
  populateSelect(claridadEl, CLARIDAD_AGUA);
  populateSelect(mareaEl, MOMENTOS_MAREA);
  populateSelect(tecnicaEl, TECNICAS_PESCA);
  populateSelect(ceboEl, CEBOS_USADOS);
  populateLocalidades('');
  resetBeachDropdown();

  // Poblar grupos de botones tipo píldora (rápido con el pulgar en móvil)
  buildPillGroup('f-ejemplares-group', 'f-ejemplares', NUMERO_EJEMPLARES);
  buildPillGroup('f-sexo-group', 'f-sexo', SEXOS);
  buildPillGroup('f-marca-group', 'f-marca', MARCA_VISUAL);
  buildPillGroup('f-devuelto-group', 'f-devuelto', DEVUELTO_AL_MEDIO);

  // Slider de tamaño aproximado (8 rangos de 20 cm hasta > 2,60 m; adulto desde 160 cm)
  const SIZE_STAGES = [
    'Neonato / Cría',
    'Juvenil pequeño',
    'Juvenil',
    'Subadulto',
    'Adulto',
    'Adulto grande',
    'Adulto muy grande',
    'Ejemplar gigante (> 2,60 m)',
  ];
  function syncSizeSlider() {
    if (!tamanoSliderEl) return;
    const idx = Math.max(0, Math.min(TAMANOS_APROXIMADOS.length - 1, Number(tamanoSliderEl.value) || 0));
    const label = TAMANOS_APROXIMADOS[idx];
    const stages = t('sizeStages');
    tamanoHiddenEl.value = label;
    if (sizeReadoutEl) {
      sizeReadoutEl.textContent = `${label} · ${stages[idx] || ''}`;
    }
    document.querySelectorAll('.size-ticks span').forEach((sp, i) => {
      sp.classList.toggle('active', i === idx);
    });
  }
  window.addEventListener('glaucostegus:langchange', syncSizeSlider);
  ['input', 'change', 'touchend', 'pointerup'].forEach((evt) => {
    tamanoSliderEl?.addEventListener(evt, () => {
      syncSizeSlider();
      updateProtocolProgress();
    });
  });
  document.querySelectorAll('.size-ticks span').forEach((sp, i) => {
    sp.addEventListener('click', () => {
      if (!tamanoSliderEl) return;
      tamanoSliderEl.value = String(i);
      syncSizeSlider();
      updateProtocolProgress();
    });
  });
  syncSizeSlider();

  // Modal guía visual para identificar el sexo (aletas pélvicas ventrales)
  const sexHelpBtn = document.getElementById('btn-sex-help');
  const sexModal = document.getElementById('sex-id-modal');
  const closeSexModal = () => sexModal?.classList.add('hidden');
  sexHelpBtn?.addEventListener('click', () => sexModal?.classList.remove('hidden'));
  document.getElementById('sex-modal-close')?.addEventListener('click', closeSexModal);
  document.getElementById('sex-modal-close-btn')?.addEventListener('click', closeSexModal);
  document.getElementById('sex-modal-backdrop')?.addEventListener('click', closeSexModal);
  sexModal?.querySelectorAll('[data-pick-sex]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = btn.dataset.pickSex;
      const sexoHidden = document.getElementById('f-sexo');
      const sexoGroup = document.getElementById('f-sexo-group');
      if (sexoHidden && sexoGroup) {
        sexoHidden.value = val;
        sexoGroup.querySelectorAll('.pill-btn').forEach((b) => {
          b.classList.toggle('selected', b.dataset.value === val);
        });
      }
      closeSexModal();
      updateProtocolProgress();
    });
  });

  // Botón desplegable para ajuste manual de viento y marea (en línea con Claridad del agua)
  const overrideToggleBtn = document.getElementById('btn-toggle-meteo-override');
  const overridePanel = document.getElementById('meteo-override-panel');
  overrideToggleBtn?.addEventListener('click', () => {
    const isHidden = overridePanel?.classList.toggle('hidden');
    overrideToggleBtn.setAttribute('aria-expanded', String(!isHidden));
  });

  // Valores por defecto: hoy y hora actual
  setDefaultDateTime();

  // Provincia <-> Localidad
  provinciaGroup.querySelectorAll('.pill-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = btn.dataset.value;
      const already = provinciaInput.value === val;
      provinciaInput.value = already ? '' : val;
      updateProvinciaPills();
      populateLocalidades(provinciaInput.value);
    });
  });

  localidadEl.addEventListener('change', () => {
    const loc = findLocalidad(localidadEl.value);
    if (loc) {
      provinciaInput.value = loc.provincia;
      updateProvinciaPills();
      updateBeachDropdown(loc);
      scheduleAutoMeteo();
    } else {
      resetBeachDropdown();
    }
  });

  playaSelectEl?.addEventListener('change', () => {
    if (playaSelectEl.value === '__OTHER__') {
      playaEl.classList.remove('hidden');
      playaEl.value = '';
      playaEl.focus();
    } else {
      playaEl.classList.add('hidden');
      playaEl.value = playaSelectEl.value;
    }
    updateProtocolProgress();
  });

  fechaEl.addEventListener('change', scheduleAutoMeteo);
  horaEl.addEventListener('change', scheduleAutoMeteo);
  calcBtn?.addEventListener('click', () => runAutoMeteo(true));
  gpsBtn.addEventListener('click', handleGpsQuickFill);

  // Clic en el stepper para saltar suavemente a cada protocolo
  stepperEl?.querySelectorAll('.step-pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      const card = form.querySelector(`[data-protocol="${pill.dataset.step}"]`);
      card?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  // Actualizar estado visual del stepper y consola al editar campos
  form.addEventListener('input', updateProtocolProgress);
  form.addEventListener('change', updateProtocolProgress);
  form.addEventListener('click', (e) => {
    if (e.target.closest('.pill-btn')) {
      setTimeout(updateProtocolProgress, 0);
    }
  });
  [dirVientoEl, intVientoEl, mareaEl, coefEl].forEach((el) => {
    el.addEventListener('change', syncTelemetryConsoleFromFields);
    el.addEventListener('input', syncTelemetryConsoleFromFields);
  });

  // Subida directa de fotos/vídeos (cámara foto, cámara vídeo, galería y drag & drop)
  [mediaInput, mediaCameraInput, mediaVideoInput].forEach((inp) => {
    inp?.addEventListener('change', () => {
      if (inp.files?.length) {
        addPendingFiles(Array.from(inp.files));
        inp.value = '';
      }
    });
  });

  dropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropzone.classList.add('dragover');
  });
  dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
  dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.classList.remove('dragover');
    if (e.dataTransfer?.files?.length) {
      addPendingFiles(Array.from(e.dataTransfer.files));
    }
  });

  // Envío del formulario
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideError();

    const data = readFormData();
    const isEn = getLang() === 'en';
    const missing = [];
    if (!data.nombre) missing.push(isEn ? 'Name' : 'Nombre');
    if (!data.telefono) missing.push(isEn ? 'Contact phone' : 'Teléfono de contacto');
    if (!data.email) missing.push(isEn ? 'Email address' : 'Correo electrónico');
    if (!data.fecha) missing.push(isEn ? 'Date' : 'Fecha');
    if (!data.localidad) missing.push(isEn ? 'Town / Locality' : 'Localidad');
    if (!data.playa) missing.push(isEn ? 'Beach name' : 'Nombre de la playa');
    if (!data.ejemplares) missing.push(isEn ? 'Number of specimens' : 'Número de ejemplares');
    if (!data.tamano) missing.push(isEn ? 'Approximate length' : 'Tamaño aproximado');

    if (missing.length) {
      showError(
        isEn
          ? `Please complete the required fields: ${missing.join(', ')}.`
          : `Por favor completa los campos obligatorios: ${missing.join(', ')}.`
      );
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
      showError(
        isEn
          ? 'Please enter a valid email address.'
          : 'Por favor introduce un correo electrónico válido.'
      );
      return;
    }

    if (pendingFiles.length > 0 && mediaConsentEl && !mediaConsentEl.checked) {
      showError(
        isEn
          ? 'Please check the photo/video permission box to authorize scientific and public gallery use before submitting.'
          : 'Por favor marca la casilla de cesión de fotos/vídeos para autorizar su uso científico y en la galería pública antes de enviar.'
      );
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = pendingFiles.length ? 'Subiendo fotos y guardando...' : 'Guardando registro...';

    try {
      const savedMedia = await saveMediaFiles(pendingFiles);
      const report = await addReport({
        ...data,
        media: savedMedia,
      });

      form.classList.add('hidden');
      successBox.classList.remove('hidden');
      const expCode = `GLC-${(report.fecha || new Date().toISOString().slice(0, 10)).slice(0, 4)}-${String(Date.now()).slice(-4)}`;
      if (successIdEl) successIdEl.textContent = expCode;
      const mediaMsg = savedMedia.length ? ` con ${savedMedia.length} archivo(s) de evidencia` : '';
      successSummary.textContent = `Registro incorporado para ${report.playa} (${report.localidad}) el ${report.fecha}${mediaMsg}.`;

      if (successChipsEl) {
        const chips = [
          report.localidad ? `📍 ${report.playa}, ${report.localidad}` : '',
          report.tamano ? `📏 ${report.ejemplares || 1} ej. · ${report.tamano}` : '',
          report.direccionViento ? `🌬️ ${report.direccionViento}` : '',
          report.coeficiente ? `🌊 Coef. ${report.coeficiente}${report.momentoMarea ? ` (${report.momentoMarea})` : ''}` : '',
          report.devuelto ? `🛡️ ${report.devuelto}` : '',
        ].filter(Boolean);
        successChipsEl.innerHTML = chips.map((c) => `<span class="success-chip">${escapeHtml(c)}</span>`).join('');
      }

      onReportSaved?.(report);
    } catch (err) {
      showError(`Error al guardar el avistamiento: ${err.message || err}`);
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Enviar avistamiento';
    }
  });

  document.getElementById('btn-new-report').addEventListener('click', () => {
    resetForm();
    successBox.classList.add('hidden');
    form.classList.remove('hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  document.getElementById('btn-go-admin')?.addEventListener('click', () => {
    resetForm();
    successBox.classList.add('hidden');
    form.classList.remove('hidden');
    onOpenAdmin?.();
  });

  // --- Helpers internos ---
  function setDefaultDateTime() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    fechaEl.value = `${y}-${m}-${d}`;
    horaEl.value = `${hh}:${mm}`;
  }

  function updateProvinciaPills() {
    provinciaGroup.querySelectorAll('.pill-btn').forEach((btn) => {
      btn.classList.toggle('selected', btn.dataset.value === provinciaInput.value);
    });
  }

  function populateLocalidades(provinciaFilter) {
    const prev = localidadEl.value;
    localidadEl.innerHTML = '<option value="">Selecciona una localidad...</option>';

    const cadiz = LOCALIDADES.filter((l) => l.provincia === 'CÁDIZ');
    const huelva = LOCALIDADES.filter((l) => l.provincia === 'HUELVA');
    const portugal = LOCALIDADES.filter((l) => l.provincia === 'PORTUGAL');

    const appendGroup = (label, items) => {
      const grp = document.createElement('optgroup');
      grp.label = label;
      items.forEach((loc) => {
        const opt = document.createElement('option');
        opt.value = loc.name;
        opt.textContent = loc.name;
        grp.appendChild(opt);
      });
      localidadEl.appendChild(grp);
    };

    if (!provinciaFilter || provinciaFilter === 'CÁDIZ') appendGroup('Cádiz', cadiz);
    if (!provinciaFilter || provinciaFilter === 'HUELVA') appendGroup('Huelva', huelva);
    if (!provinciaFilter || provinciaFilter === 'PORTUGAL') appendGroup('Portugal', portugal);

    if (prev && Array.from(localidadEl.options).some((o) => o.value === prev)) {
      localidadEl.value = prev;
    }
  }

  function resetBeachDropdown() {
    if (!playaSelectEl) return;
    playaSelectEl.innerHTML = '<option value="">Selecciona primero una localidad...</option>';
    const otherOpt = document.createElement('option');
    otherOpt.value = '__OTHER__';
    otherOpt.textContent = '✏️ Otra playa / escribir manualmente...';
    playaSelectEl.appendChild(otherOpt);
    playaEl.value = '';
    playaEl.classList.add('hidden');
  }

  function updateBeachDropdown(loc, preselectName = '') {
    if (!playaSelectEl) return;
    playaSelectEl.innerHTML = '<option value="">Selecciona una playa...</option>';
    const beaches = loc?.beaches || [];
    beaches.forEach((b) => {
      const opt = document.createElement('option');
      opt.value = b;
      opt.textContent = b;
      playaSelectEl.appendChild(opt);
    });
    const otherOpt = document.createElement('option');
    otherOpt.value = '__OTHER__';
    otherOpt.textContent = '✏️ Otra playa / escribir manualmente...';
    playaSelectEl.appendChild(otherOpt);

    if (preselectName) {
      const matched = beaches.find(
        (b) => b.toLowerCase() === preselectName.toLowerCase() || preselectName.toLowerCase().includes(b.toLowerCase())
      );
      if (matched) {
        playaSelectEl.value = matched;
        playaEl.value = matched;
        playaEl.classList.add('hidden');
      } else {
        playaSelectEl.value = '__OTHER__';
        playaEl.value = preselectName;
        playaEl.classList.remove('hidden');
      }
    } else {
      playaEl.value = '';
      playaEl.classList.add('hidden');
    }
  }

  async function handleGpsQuickFill() {
    if (!navigator.geolocation) {
      showGpsStatus('error', 'Tu navegador no soporta geolocalización GPS.', false);
      return;
    }

    // 1. Actualizar fecha y hora exactas del teléfono al instante
    setDefaultDateTime();

    gpsBtn.disabled = true;
    gpsBtn.innerHTML = '<span>🛰️</span><span>Obteniendo ubicación GPS exacta...</span>';
    showGpsStatus('ok', 'Buscando señal GPS...', false);

    try {
      const pos = await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 12000,
          maximumAge: 30000,
        });
      });

      const lat = pos.coords.latitude;
      const lon = pos.coords.longitude;
      const acc = Math.round(pos.coords.accuracy || 0);

      latInput.value = lat.toFixed(6);
      lonInput.value = lon.toFixed(6);

      // 2. Detectar la localidad costera más cercana (Cádiz / Huelva)
      const nearest = findNearestLocalidad(lat, lon);
      let locNote = '';
      if (nearest && nearest.distanceKm <= 45) {
        const loc = nearest.localidad;
        provinciaInput.value = loc.provincia;
        updateProvinciaPills();
        populateLocalidades(loc.provincia);
        localidadEl.value = loc.name;
        updateBeachDropdown(loc);
        locNote = `${loc.name} (${loc.provincia})`;
      } else if (nearest) {
        locNote = `fuera del litoral Cádiz/Huelva (más cercana: ${nearest.localidad.name} a ${Math.round(nearest.distanceKm)} km)`;
      }

      // 3. Geocodificación inversa ligera (OpenStreetMap Nominatim) para detectar nombre de playa
      let detectedBeach = '';
      try {
        const geoResp = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat.toFixed(6)}&lon=${lon.toFixed(6)}&zoom=16&accept-language=es`
        );
        if (geoResp.ok) {
          const geo = await geoResp.json();
          const addr = geo.address || {};
          // Solo aceptar nombres que de verdad parezcan playa. Antes, si Nominatim
          // devolvía la carretera (p. ej. "Carretera de El Rompido a Punta Umbría"),
          // eso acababa escrito como si fuera el nombre de la playa.
          detectedBeach =
            addr.beach ||
            addr.natural ||
            addr.leisure ||
            (geo.name && /playa|praia|beach/i.test(geo.name) ? geo.name : '') ||
            '';
          if (detectedBeach && !playaEl.value.trim()) {
            const loc = findLocalidad(localidadEl.value);
            if (loc) {
              updateBeachDropdown(loc, detectedBeach);
            } else {
              playaEl.value = detectedBeach;
              playaEl.classList.remove('hidden');
            }
          }
        }
      } catch {
        // Si Nominatim no responde, seguimos igualmente con las coordenadas GPS exactas
      }

      const isOnCoast = nearest && nearest.distanceKm <= 45;
      showGpsStatus(
        isOnCoast ? 'ok' : 'warn',
        `📍 GPS guardado: ${lat.toFixed(5)}, ${lon.toFixed(5)}${acc ? ` (±${acc}m)` : ''} · ${locNote}${detectedBeach ? ` · Playa: ${detectedBeach}` : ''}`,
        true
      );

      // 4. Calcular automáticamente Meteo y Marea con la ubicación GPS exacta y la hora actual
      await runAutoMeteo(false);
    } catch (err) {
      let msg = 'No se pudo obtener la ubicación GPS.';
      if (err?.code === 1) msg = 'Permiso de ubicación denegado. Activa el GPS en el navegador o selecciona la localidad manualmente.';
      else if (err?.code === 2) msg = 'Señal GPS no disponible en este momento.';
      else if (err?.code === 3) msg = 'Tiempo de espera GPS agotado. Inténtalo de nuevo.';
      showGpsStatus('error', msg, false);
    } finally {
      gpsBtn.disabled = false;
      gpsBtn.innerHTML = '<span>📍</span><span>Usar mi ubicación GPS y hora actual</span>';
    }
  }

  function showGpsStatus(type, text, showClear) {
    gpsStatusEl.className = `gps-status ${type}`;
    gpsStatusEl.innerHTML = `<span>${escapeHtml(text)}</span>`;
    if (showClear) {
      const clearBtn = document.createElement('button');
      clearBtn.type = 'button';
      clearBtn.className = 'gps-clear-btn';
      clearBtn.textContent = 'Quitar GPS';
      clearBtn.addEventListener('click', () => {
        latInput.value = '';
        lonInput.value = '';
        gpsStatusEl.classList.add('hidden');
      });
      gpsStatusEl.appendChild(clearBtn);
    }
    gpsStatusEl.classList.remove('hidden');
  }

  function scheduleAutoMeteo() {
    clearTimeout(autoCalcTimer);
    if (!fechaEl.value || (!localidadEl.value && !latInput.value)) return;
    autoCalcTimer = setTimeout(() => runAutoMeteo(false), 260);
  }

  async function runAutoMeteo(explicitClick) {
    if (!fechaEl.value || (!localidadEl.value && !latInput.value)) {
      if (explicitClick) {
        showMeteoStatus('warn', 'Indica primero la Fecha y la Localidad (o pulsa el botón GPS) para calcular viento y marea.');
      }
      return;
    }

    if (calcBtn) {
      calcBtn.disabled = true;
      calcBtn.textContent = 'Calculando...';
    }
    showMeteoStatus('info', 'Consultando viento en Open-Meteo y calculando marea astronómica...');

    try {
      const res = await fetchMeteoAndTide({
        fecha: fechaEl.value,
        hora: horaEl.value,
        localidad: localidadEl.value,
        playa: playaEl.value,
        lat: latInput.value,
        lon: lonInput.value,
      });

      if (res.direccionViento) dirVientoEl.value = res.direccionViento;
      if (res.intensidadViento) intVientoEl.value = res.intensidadViento;
      if (res.momentoMarea) mareaEl.value = res.momentoMarea;
      if (res.coeficiente) coefEl.value = res.coeficiente;

      syncTelemetryConsoleFromFields(res.meta);
      updateProtocolProgress();

      const windModels = res.meta.windModels?.length
        ? `mediana ${res.meta.windModels.join('/')}`
        : 'modelo Open-Meteo';
      const windUncertainty =
        res.meta.windDirectionSpreadDeg !== null &&
        res.meta.windDirectionSpreadDeg > 67
          ? ` · modelos discrepan en dirección (${res.meta.windDirectionSpreadDeg}°), revísalo`
          : '';
      const windSummary =
        res.meta.windKmh !== null
          ? `Viento estimado (${windModels}${res.meta.usedExactGps ? ', GPS exacto' : ''}): ${res.meta.windKmh.toFixed(1)} km/h (${res.meta.windDeg}°)${windUncertainty}`
          : `Marea calculada (viento no disponible: ${res.meta.weatherError || 'sin datos'})`;

      showMeteoStatus(
        res.meta.weatherError ? 'warn' : 'info',
        `${windSummary} · Coef. ${res.coeficiente}${res.momentoMarea ? ` · ${res.momentoMarea}` : ''}`
      );

      renderTidePreview(res.meta.tideInfo);
    } catch (err) {
      showMeteoStatus('warn', err.message || 'No se pudieron calcular los datos meteo.');
    } finally {
      if (calcBtn) {
        calcBtn.disabled = false;
        calcBtn.textContent = '⚡ Recalcular';
      }
    }
  }

  function syncTelemetryConsoleFromFields(meta = null) {
    if (teleWindEl) {
      teleWindEl.textContent = dirVientoEl.value || '—';
      if (meta && meta.windKmh !== null && meta.windKmh !== undefined) {
        teleWindSubEl.textContent = `${meta.windKmh.toFixed(1)} km/h · ${intVientoEl.value || ''}`;
      } else {
        teleWindSubEl.textContent = intVientoEl.value || 'Selecciona ubicación o edita';
      }
    }
    if (teleTideEl) {
      teleTideEl.textContent = mareaEl.value || '—';
      teleTideSubEl.textContent = meta?.tideInfo?.currentHeight
        ? `Altura est. ${meta.tideInfo.currentHeight} m`
        : 'Modelo Golfo de Cádiz';
    }
    if (teleCoefEl) {
      const c = Number(coefEl.value);
      teleCoefEl.textContent = coefEl.value || '—';
      if (!Number.isNaN(c) && c > 0) {
        // Mismos tramos que las gráficas de Admin: viva desde 90, no desde 85.
        teleCoefSubEl.textContent =
          c >= 90
            ? 'Marea viva'
            : c >= 70
              ? 'Marea alta'
              : c >= 45
                ? 'Marea media'
                : 'Marea muerta';
      } else {
        teleCoefSubEl.textContent = 'Escala 20–120';
      }
    }
  }

  function updateProtocolProgress() {
    if (!stepperEl) return;
    const stepDone = {
      1: Boolean(fechaEl.value && localidadEl.value && playaEl.value.trim()),
      2: Boolean(dirVientoEl.value || mareaEl.value || coefEl.value),
      3: Boolean(document.getElementById('f-ejemplares').value && document.getElementById('f-tamano').value),
      4: pendingFiles.length > 0,
      5: Boolean(tecnicaEl.value || ceboEl.value || document.getElementById('f-comentarios').value.trim()),
    };
    stepperEl.querySelectorAll('.step-pill').forEach((pill) => {
      const n = Number(pill.dataset.step);
      pill.classList.toggle('done', Boolean(stepDone[n]));
    });
  }

  function showMeteoStatus(type, text) {
    meteoStatusEl.className = `meteo-status ${type}`;
    meteoStatusEl.textContent = text;
    meteoStatusEl.classList.remove('hidden');
  }

  function renderTidePreview(tideInfo) {
    if (!tideInfo || !tideInfo.daySamples?.length) {
      tidePreviewEl.classList.add('hidden');
      return;
    }

    const w = 520;
    const h = 68;
    const padX = 10;
    const padY = 10;
    const heights = tideInfo.daySamples.map((s) => s.height);
    const minH = Math.min(...heights) - 0.1;
    const maxH = Math.max(...heights) + 0.1;
    const span = Math.max(0.2, maxH - minH);

    const pts = tideInfo.daySamples.map((s) => {
      const x = padX + (s.minute / 1440) * (w - padX * 2);
      const y = h - padY - ((s.height - minH) / span) * (h - padY * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });

    const areaPts = `${padX},${h - padY} ${pts.join(' ')} ${w - padX},${h - padY}`;

    let markerSvg = '';
    if (tideInfo.targetMinuteOfDay !== null && tideInfo.currentHeight !== null) {
      const mx = padX + (tideInfo.targetMinuteOfDay / 1440) * (w - padX * 2);
      const my = h - padY - ((tideInfo.currentHeight - minH) / span) * (h - padY * 2);
      markerSvg = `
        <line x1="${mx.toFixed(1)}" y1="4" x2="${mx.toFixed(1)}" y2="${h - 4}" stroke="#E4BA6E" stroke-dasharray="3,3" stroke-width="1.5" />
        <circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="4.8" fill="#E4BA6E" stroke="#0B1C29" stroke-width="2" />
      `;
    }

    const extremaHtml = tideInfo.dayExtrema
      .map(
        (e) =>
          `<span class="tide-chip">${e.type === 'PLEAMAR' ? '▲ Pleamar' : '▼ Bajamar'} ${e.time} (${e.height}m)</span>`
      )
      .join('');

    tidePreviewEl.innerHTML = `
      <div class="tide-preview-top">
        <strong>Curva de marea astronómica (Coef. ${tideInfo.coeficiente})</strong>
        <div class="tide-extrema-list">${extremaHtml}</div>
      </div>
      <svg class="tide-svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-label="Curva de marea del día">
        <polygon points="${areaPts}" fill="rgba(126, 227, 224, 0.16)" />
        <polyline points="${pts.join(' ')}" fill="none" stroke="#7EE3E0" stroke-width="2.4" stroke-linejoin="round" />
        ${markerSvg}
      </svg>
    `;
    tidePreviewEl.classList.remove('hidden');
  }

  function addPendingFiles(files) {
    const valid = files.filter((f) => f.type.startsWith('image/') || f.type.startsWith('video/'));
    pendingFiles = [...pendingFiles, ...valid];
    renderMediaPreviews();
  }

  function renderMediaPreviews() {
    previewGrid.innerHTML = '';
    pendingFiles.forEach((file, idx) => {
      const url = URL.createObjectURL(file);
      const card = document.createElement('div');
      card.className = 'media-thumb';

      const isVideo = file.type.startsWith('video/');
      card.innerHTML = isVideo
        ? `<video src="${url}" muted playsinline></video><span class="media-badge">Vídeo</span>`
        : `<img src="${url}" alt="${escapeHtml(file.name)}" />`;

      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'media-remove';
      removeBtn.textContent = '✕';
      removeBtn.title = 'Quitar archivo';
      removeBtn.addEventListener('click', () => {
        URL.revokeObjectURL(url);
        pendingFiles.splice(idx, 1);
        renderMediaPreviews();
      });

      card.appendChild(removeBtn);
      previewGrid.appendChild(card);
    });
  }

  function readFormData() {
    const fd = new FormData(form);
    return {
      nombre: (fd.get('nombre') || '').toString().trim(),
      telefono: (fd.get('telefono') || '').toString().trim(),
      email: (fd.get('email') || '').toString().trim(),
      fecha: (fd.get('fecha') || '').toString().trim(),
      hora: (fd.get('hora') || '').toString().trim(),
      provincia: (fd.get('provincia') || '').toString().trim(),
      localidad: (fd.get('localidad') || '').toString().trim(),
      playa: (fd.get('playa') || '').toString().trim(),
      latitud: (fd.get('latitud') || '').toString().trim(),
      longitud: (fd.get('longitud') || '').toString().trim(),
      direccionViento: (fd.get('direccionViento') || '').toString().trim(),
      intensidadViento: (fd.get('intensidadViento') || '').toString().trim(),
      claridadAgua: (fd.get('claridadAgua') || '').toString().trim(),
      momentoMarea: (fd.get('momentoMarea') || '').toString().trim(),
      coeficiente: (fd.get('coeficiente') || '').toString().trim(),
      tecnica: (fd.get('tecnica') || '').toString().trim(),
      cebo: (fd.get('cebo') || '').toString().trim(),
      linea: (fd.get('linea') || '').toString().trim(),
      anzuelo: (fd.get('anzuelo') || '').toString().trim(),
      ejemplares: (fd.get('ejemplares') || '').toString().trim(),
      sexo: (fd.get('sexo') || '').toString().trim(),
      marcaVisual: (fd.get('marcaVisual') || '').toString().trim(),
      tamano: (fd.get('tamano') || '').toString().trim(),
      devuelto: (fd.get('devuelto') || '').toString().trim(),
      comentarios: (fd.get('comentarios') || '').toString().trim(),
    };
  }

  function resetForm() {
    form.reset();
    pendingFiles = [];
    renderMediaPreviews();
    meteoStatusEl.classList.add('hidden');
    tidePreviewEl.classList.add('hidden');
    gpsStatusEl.classList.add('hidden');
    latInput.value = '';
    lonInput.value = '';
    hideError();
    provinciaInput.value = '';
    updateProvinciaPills();
    populateLocalidades('');
  resetBeachDropdown();
    resetBeachDropdown();
    form.querySelectorAll('.pill-btn.selected').forEach((b) => b.classList.remove('selected'));
    ['f-ejemplares', 'f-sexo', 'f-marca', 'f-devuelto'].forEach((id) => {
      document.getElementById(id).value = '';
    });
    if (tamanoSliderEl) {
      tamanoSliderEl.value = '2';
      syncSizeSlider();
    }
    setDefaultDateTime();
    loadSavedObserver();
    syncMediaConsentUi();
    syncTelemetryConsoleFromFields();
    updateProtocolProgress();
  }

  function showError(msg) {
    errorBox.textContent = msg;
    errorBox.classList.remove('hidden');
    errorBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function hideError() {
    errorBox.classList.add('hidden');
  }
}

function populateSelect(selectEl, options) {
  options.forEach((optText) => {
    const opt = document.createElement('option');
    opt.value = optText;
    opt.textContent = optText;
    selectEl.appendChild(opt);
  });
}

function buildPillGroup(containerId, hiddenInputId, options) {
  const container = document.getElementById(containerId);
  const hidden = document.getElementById(hiddenInputId);
  container.innerHTML = '';

  options.forEach((opt) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pill-btn';
    btn.textContent = opt;
    btn.dataset.value = opt;
    btn.addEventListener('click', () => {
      const wasSelected = hidden.value === opt;
      hidden.value = wasSelected ? '' : opt;
      container.querySelectorAll('.pill-btn').forEach((b) => {
        b.classList.toggle('selected', b.dataset.value === hidden.value);
      });
    });
    container.appendChild(btn);
  });
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
