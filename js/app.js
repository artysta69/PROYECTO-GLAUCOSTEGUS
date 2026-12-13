// Punto de entrada de Proyecto Glaucostegus

import { initPublicForm } from './form.js?v=9';
import { initAdminDashboard } from './admin.js?v=9';
import { loadReports } from './storage.js?v=9';
import { normalizeText } from './data.js?v=9';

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
  const viewAdmin = document.getElementById('view-admin');
  const countBadge = document.getElementById('nav-count-badge');

  const admin = initAdminDashboard({
    onCountChange: (count) => {
      countBadge.textContent = String(count);
      updateMissionStrip();
    },
  });
  updateMissionStrip();

  function switchView(target) {
    const isAdmin = target === 'admin';
    viewForm.classList.toggle('active', !isAdmin);
    viewAdmin.classList.toggle('active', isAdmin);

    navTabs.forEach((tab) => {
      tab.classList.toggle('active', tab.dataset.view === target);
    });

    if (isAdmin) {
      admin.onViewShown();
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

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

  // Permitir abrir directamente el panel con #admin
  if (window.location.hash === '#admin') {
    switchView('admin');
  }
});
