// Punto de entrada de Proyecto Glaucostegus

import { initPublicForm } from './form.js?v=36';
import { initAdminDashboard } from './admin.js?v=36';
import { loadReports, syncReportsFromSupabase } from './storage.js?v=36';
import { normalizeText } from './data.js?v=36';
import { SightingsMap } from './map.js?v=37';
import { applyTranslations, getLang, setLang } from './i18n.js?v=37';
import { initTopbarMarineLife } from './marine-life.js?v=37';

const ADMIN_USER = 'admin';
const ADMIN_PASS_SHA256 = '7185627537490203f65af3d3dc04c712efd1dc669d8454183e0bfe033c5e7c8a';
const ADMIN_SESSION_KEY = 'glaucostegus_admin_auth_v1';

async function sha256Hex(text) {
  const bytes = new TextEncoder().encode(text);
  const hashBuf = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(hashBuf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function isAdminAuthenticated() {
  return sessionStorage.getItem(ADMIN_SESSION_KEY) === '1';
}

function updateMissionStrip() {
  const reports = loadReports();
  const total = reports.length;
  const specimens = reports.reduce((acc, r) => {
    const n = parseInt(r.ejemplares, 10);
    return acc + (Number.isNaN(n) ? 1 : n);
  }, 0);
  const released = reports.filter((r) => {
    const d = normalizeText(r.devuelto);
    return d === 'SI' || d.includes('VIVO');
  }).length;

  const totalEl = document.getElementById('mission-total');
  const specEl = document.getElementById('mission-specimens');
  const relEl = document.getElementById('mission-released');
  if (totalEl) totalEl.textContent = String(total);
  if (specEl) specEl.textContent = String(specimens);
  if (relEl) relEl.textContent = total ? `${Math.round((released / total) * 100)}%` : '0%';
}

document.addEventListener('DOMContentLoaded', () => {
  const navTabs = document.querySelectorAll('.nav-tab');
  const viewForm = document.getElementById('view-form');
  const viewMap = document.getElementById('view-map');
  const viewAdmin = document.getElementById('view-admin');
  const countBadge = document.getElementById('nav-count-badge');
  const navAdminIcon = document.getElementById('nav-admin-icon');

  const authGate = document.getElementById('admin-auth-gate');
  const adminContent = document.getElementById('admin-protected-content');
  const loginForm = document.getElementById('admin-login-form');
  const loginError = document.getElementById('admin-login-error');
  const logoutBtn = document.getElementById('btn-admin-logout');

  // Mapa público de avistamientos (sin datos privados)
  const publicMap = new SightingsMap('public-sightings-map', null, { publicMode: true });
  const pubProvEl = document.getElementById('pub-map-provincia');
  const pubDevEl = document.getElementById('pub-map-devuelto');
  const pubCountEl = document.getElementById('pub-map-count');

  function renderPublicMap() {
    const prov = pubProvEl?.value || '';
    const dev = pubDevEl?.value || '';
    const list = loadReports().filter((r) => {
      if (prov && normalizeText(r.provincia) !== normalizeText(prov)) return false;
      if (dev && normalizeText(r.devuelto) !== normalizeText(dev)) return false;
      return true;
    });
    if (pubCountEl) {
      pubCountEl.textContent = `${list.length} avistamiento${list.length === 1 ? '' : 's'}`;
    }
    publicMap.renderReports(list);
  }

  pubProvEl?.addEventListener('change', renderPublicMap);
  pubDevEl?.addEventListener('change', renderPublicMap);
  document.getElementById('btn-map-to-report')?.addEventListener('click', () => switchView('form'));

  const admin = initAdminDashboard({
    onCountChange: (count) => {
      countBadge.textContent = String(count);
      updateMissionStrip();
      if (viewMap?.classList.contains('active')) {
        renderPublicMap();
      }
    },
  });
  updateMissionStrip();

  function applyAuthUi() {
    const authed = isAdminAuthenticated();
    authGate?.classList.toggle('hidden', authed);
    adminContent?.classList.toggle('hidden', !authed);
    countBadge?.classList.toggle('hidden', !authed);
    if (navAdminIcon) navAdminIcon.textContent = authed ? '📊' : '🔒';
    if (authed && viewAdmin.classList.contains('active')) {
      admin.onViewShown();
    }
  }

  loginForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    loginError?.classList.add('hidden');
    const userVal = (document.getElementById('admin-user')?.value || '').trim().toLowerCase();
    const passVal = document.getElementById('admin-pass')?.value || '';

    let passOk = false;
    try {
      const digest = await sha256Hex(passVal);
      passOk = digest === ADMIN_PASS_SHA256;
    } catch {
      passOk = false;
    }

    if (userVal === ADMIN_USER && passOk) {
      sessionStorage.setItem(ADMIN_SESSION_KEY, '1');
      loginForm.reset();
      applyAuthUi();
    } else {
      loginError?.classList.remove('hidden');
    }
  });

  logoutBtn?.addEventListener('click', () => {
    sessionStorage.removeItem(ADMIN_SESSION_KEY);
    applyAuthUi();
    switchView('form');
  });

  function switchView(target) {
    viewForm.classList.toggle('active', target === 'form');
    viewMap?.classList.toggle('active', target === 'map');
    viewAdmin.classList.toggle('active', target === 'admin');

    navTabs.forEach((tab) => {
      tab.classList.toggle('active', tab.dataset.view === target);
    });

    if (target === 'map') {
      publicMap.refreshSize();
      renderPublicMap();
    } else if (target === 'admin') {
      applyAuthUi();
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  applyAuthUi();

  navTabs.forEach((tab) => {
    tab.addEventListener('click', () => switchView(tab.dataset.view));
  });

  initPublicForm({
    onReportSaved: () => {
      admin.refreshFromStorage();
    },
    onOpenAdmin: () => {
      switchView('admin');
    },
  });

  // Fauna marina del Golfo de Cádiz y Huelva nadando ocasionalmente en la cabecera
  initTopbarMarineLife('topbar-marine-canvas');

  // Interruptor de idioma ES / EN (EE.UU.)
  const langToggleBtn = document.getElementById('lang-toggle');
  applyTranslations();
  langToggleBtn?.addEventListener('click', () => {
    setLang(getLang() === 'es' ? 'en' : 'es');
  });

  // Permitir volver a ver la animación del pez guitarra al tocar el logo
  const logoStage = document.getElementById('brand-logo-stage');
  if (logoStage) {
    logoStage.addEventListener('click', () => {
      const animatedNodes = logoStage.querySelectorAll(
        '.fish-swim-track, .fish-swim-body, .fish-seg'
      );
      animatedNodes.forEach((el) => {
        el.style.animation = 'none';
      });
      void logoStage.offsetWidth;
      animatedNodes.forEach((el) => {
        el.style.animation = '';
      });
    });
  }

  // Sincronizar en segundo plano con Supabase (si está configurado) para mostrar datos en vivo
  syncReportsFromSupabase().then((remote) => {
    if (remote) {
      admin.refreshFromStorage();
      updateMissionStrip();
      if (viewMap?.classList.contains('active')) {
        renderPublicMap();
      }
    }
  });

  // Permitir abrir directamente el panel con #admin o el mapa con #mapa
  if (window.location.hash === '#admin') {
    switchView('admin');
  } else if (window.location.hash === '#mapa') {
    switchView('map');
  }
});
