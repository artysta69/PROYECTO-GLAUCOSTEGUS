// Punto de entrada de Proyecto Glaucostegus

import { initPublicForm } from './form.js';
import { initAdminDashboard } from './admin.js';

document.addEventListener('DOMContentLoaded', () => {
  const navTabs = document.querySelectorAll('.nav-tab');
  const viewForm = document.getElementById('view-form');
  const viewAdmin = document.getElementById('view-admin');
  const countBadge = document.getElementById('nav-count-badge');

  const admin = initAdminDashboard({
    onCountChange: (count) => {
      countBadge.textContent = String(count);
    },
  });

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
