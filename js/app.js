// Punto de entrada de Proyecto Glaucostegus

import { initPublicForm } from './form.js?v=97';
import { initAdminDashboard } from './admin.js?v=97';
import { loadReports, syncReportsFromSupabase } from './storage.js?v=97';
import { normalizeText, LOCALIDADES } from './data.js?v=91';
import { applyTranslations, getLang, setLang } from './i18n.js?v=97';
import { initTopbarMarineLife } from './marine-life.js?v=91';
import { initGallery } from './gallery.js?v=97';
import {
  SUPABASE_CONFIG,
  getAdminSession,
  setAdminSession,
  isAdminSessionValid,
  ensureFreshAdminSession,
} from './supabase-config.js?v=95';

const CURRENT_APP_VERSION = 97;

function isAdminAuthenticated() {
  return isAdminSessionValid();
}

async function supabaseAuthRequest(path, body) {
  const resp = await fetch(`${SUPABASE_CONFIG.url}/auth/v1/${path}`, {
    method: 'POST',
    headers: { apikey: SUPABASE_CONFIG.anonKey, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) throw new Error(data.error_description || data.msg || `Auth HTTP ${resp.status}`);
  return data;
}

async function refreshAdminSessionIfNeeded() {
  await ensureFreshAdminSession();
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
  const townsEl = document.getElementById('mission-towns');
  if (totalEl) totalEl.textContent = String(total);
  if (specEl) specEl.textContent = String(specimens);
  if (relEl) relEl.textContent = total ? `${Math.round((released / total) * 100)}%` : '0%';
  if (townsEl) townsEl.textContent = String(LOCALIDADES.length);
}

document.addEventListener('DOMContentLoaded', () => {
  const navTabs = document.querySelectorAll('.nav-tab');
  const viewForm = document.getElementById('view-form');
  const viewAdmin = document.getElementById('view-admin');
  const countBadge = document.getElementById('nav-count-badge');
  const navAdminIcon = document.getElementById('nav-admin-icon');

  const authGate = document.getElementById('admin-auth-gate');
  const adminContent = document.getElementById('admin-protected-content');
  const loginForm = document.getElementById('admin-login-form');
  const loginError = document.getElementById('admin-login-error');
  const logoutBtn = document.getElementById('btn-admin-logout');
  const adminPassInput = document.getElementById('admin-pass');
  const togglePassBtn = document.getElementById('btn-toggle-admin-pass');

  function setPasswordVisible(visible) {
    if (!adminPassInput || !togglePassBtn) return;
    adminPassInput.type = visible ? 'text' : 'password';
    togglePassBtn.setAttribute('aria-pressed', visible ? 'true' : 'false');
    togglePassBtn.querySelector('.eye-open')?.classList.toggle('hidden', visible);
    togglePassBtn.querySelector('.eye-closed')?.classList.toggle('hidden', !visible);
  }

  togglePassBtn?.addEventListener('click', () => {
    const isCurrentlyHidden = adminPassInput?.type !== 'text';
    setPasswordVisible(isCurrentlyHidden);
    adminPassInput?.focus();
  });

  const admin = initAdminDashboard({
    onCountChange: (count) => {
      countBadge.textContent = String(count);
      updateMissionStrip();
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
    const emailVal = (document.getElementById('admin-user')?.value || '').trim().toLowerCase();
    const passVal = document.getElementById('admin-pass')?.value || '';
    try {
      const data = await supabaseAuthRequest('token?grant_type=password', { email: emailVal, password: passVal });
      setAdminSession({ access_token: data.access_token, refresh_token: data.refresh_token, expires_at: data.expires_at });
      loginForm.reset();
      setPasswordVisible(false);
      applyAuthUi();
    } catch {
      loginError?.classList.remove('hidden');
    }
  });

  logoutBtn?.addEventListener('click', () => {
    const s = getAdminSession();
    setAdminSession(null);
    if (s?.access_token) {
      fetch(`${SUPABASE_CONFIG.url}/auth/v1/logout`, {
        method: 'POST',
        headers: { apikey: SUPABASE_CONFIG.anonKey, Authorization: `Bearer ${s.access_token}` },
      }).catch(() => {});
    }
    applyAuthUi();
    switchView('form');
  });

  function switchView(target) {
    const isAdmin = target === 'admin';
    viewForm.classList.toggle('active', !isAdmin);
    viewAdmin.classList.toggle('active', isAdmin);

    navTabs.forEach((tab) => {
      tab.classList.toggle('active', tab.dataset.view === target);
    });

    if (isAdmin) {
      applyAuthUi();
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  refreshAdminSessionIfNeeded().then(applyAuthUi);

  navTabs.forEach((tab) => {
    tab.addEventListener('click', () => switchView(tab.dataset.view));
  });

  let gallery = null;

  initPublicForm({
    onReportSaved: () => {
      admin.refreshFromStorage();
      gallery?.refresh();
    },
    onOpenAdmin: () => {
      switchView('admin');
    },
  });

  // Aplicar traducciones tras poblar dinámicamente las píldoras y selects del formulario
  applyTranslations();

  // Fauna marina del Golfo de Cádiz y Huelva nadando ocasionalmente en la cabecera
  initTopbarMarineLife('topbar-marine-canvas');

  // Modal informativo sobre la especie (botón al final de la app)
  const speciesModal = document.getElementById('species-info-modal');
  const closeSpeciesModal = () => speciesModal?.classList.add('hidden');
  document.getElementById('btn-open-species-info')?.addEventListener('click', () => {
    speciesModal?.classList.remove('hidden');
  });
  document.getElementById('species-modal-close')?.addEventListener('click', closeSpeciesModal);
  document.getElementById('species-modal-close-btn')?.addEventListener('click', closeSpeciesModal);
  document.getElementById('species-modal-backdrop')?.addEventListener('click', closeSpeciesModal);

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

  // Galería pública de fotos + gestor de subida en Admin
  gallery = initGallery();
  window.addEventListener('glaucostegus:reportschanged', () => {
    gallery?.refresh();
  });
  let lastCloudErrAt = 0;
  window.addEventListener('glaucostegus:clouderror', (e) => {
    const now = Date.now();
    if (now - lastCloudErrAt < 4000) return;
    lastCloudErrAt = now;
    alert(`⚠️ ${e.detail || 'Error al sincronizar con Supabase.'}`);
  });

  // Sincronizar en segundo plano con Supabase (si está configurado) para mostrar datos en vivo
  syncReportsFromSupabase().then((remote) => {
    if (remote) {
      admin.refreshFromStorage();
      updateMissionStrip();
      gallery?.refresh();
    }
  });

  // Auto-actualización para accesos directos en pantalla de inicio (iPhone / Android PWA):
  // Safari en modo pantalla de inicio cachea agresivamente index.html; comprobamos si hay una versión más nueva.
  let checkingUpdate = false;
  async function checkForAppUpdate() {
    if (checkingUpdate || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') return;
    checkingUpdate = true;
    try {
      const resp = await fetch(`./index.html?nocache=${Date.now()}`, { cache: 'no-store' });
      if (!resp.ok) return;
      const html = await resp.text();
      const match = html.match(/app\.js\?v=(\d+)/);
      const remoteVer = match ? Number(match[1]) : 0;
      if (remoteVer > CURRENT_APP_VERSION && sessionStorage.getItem('glc_reloaded_v') !== String(remoteVer)) {
        sessionStorage.setItem('glc_reloaded_v', String(remoteVer));
        const nextUrl = `${window.location.origin}${window.location.pathname}?v=${remoteVer}${window.location.hash || ''}`;
        window.location.replace(nextUrl);
      }
    } catch {
      // Sin conexión: seguir usando la versión local normalmente
    } finally {
      checkingUpdate = false;
    }
  }
  setTimeout(checkForAppUpdate, 1500);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      checkForAppUpdate();
      refreshAdminSessionIfNeeded().then(applyAuthUi);
    }
  });
  setInterval(() => {
    if (getAdminSession()?.refresh_token) {
      refreshAdminSessionIfNeeded().then(applyAuthUi);
    }
  }, 10 * 60 * 1000);

  // Permitir abrir directamente el panel con #admin
  if (window.location.hash === '#admin') {
    switchView('admin');
  }
});
