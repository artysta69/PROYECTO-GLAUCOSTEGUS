// Fauna marina ambiental del Golfo de Cádiz y Huelva en la cabecera superior
// Especies: cardumen de bogas/lisas, tortuga boba, manada de delfines, grupo de águilas marinas,
// choco (sepia) y banco de atunes rojos de almadraba.

export function initTopbarMarineLife(canvasId = 'topbar-marine-canvas') {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

  const canvas = document.getElementById(canvasId);
  const header = canvas?.closest('.topbar');
  if (!canvas || !header) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  let W = 600;
  let H = 88;

  function resize() {
    const rect = header.getBoundingClientRect();
    W = Math.max(300, rect.width);
    H = Math.max(64, rect.height);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  const SPECIES = ['school', 'turtle', 'dolphins', 'rays', 'choco', 'tunaSchool'];
  let actors = [];
  let nextDir = 1;
  let lastSpecies = '';

  function pickNextSpecies() {
    const pool = SPECIES.filter((s) => s !== lastSpecies);
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    lastSpecies = chosen;
    return chosen;
  }

  function spawn(type) {
    const dir = nextDir;
    nextDir *= -1;

    if (type === 'school') {
      const count = 6 + Math.floor(Math.random() * 3); // 6-8 peces pequeños
      const baseY = 20 + Math.random() * (H - 40);
      const speed = 48 + Math.random() * 14;
      const members = [];
      for (let i = 0; i < count; i++) {
        const lagX = i * (15 + Math.random() * 9);
        const y0 = clamp(baseY + (Math.random() - 0.5) * 28, 12, H - 12);
        members.push({
          x: dir === 1 ? -24 - lagX : W + 24 + lagX,
          baseY: y0,
          size: 8.5 + Math.random() * 4.5,
          speed: speed * (0.94 + Math.random() * 0.12),
          phase: Math.random() * Math.PI * 2,
          alpha: 0.22 + Math.random() * 0.16,
        });
      }
      actors.push({ type: 'school', dir, members });
      return;
    }

    if (type === 'dolphins') {
      const count = 3 + Math.floor(Math.random() * 2); // manada de 3-4 delfines
      const baseY = H * 0.54;
      const speed = 72 + Math.random() * 10;
      const members = [];
      for (let i = 0; i < count; i++) {
        const lagX = i * (42 + Math.random() * 14);
        const scale = i === count - 1 && count >= 4 ? 0.72 : 0.88 + Math.random() * 0.18; // cría opcional detrás
        members.push({
          x: dir === 1 ? -46 - lagX : W + 46 + lagX,
          baseY: clamp(baseY + (Math.random() - 0.5) * 14, 24, H - 22),
          speed: speed * (0.97 + Math.random() * 0.06),
          phase: i * 0.85,
          scale,
          alpha: 0.30 + Math.random() * 0.08,
        });
      }
      actors.push({ type: 'dolphins', dir, members });
      return;
    }

    if (type === 'tunaSchool') {
      const count = 4 + Math.floor(Math.random() * 3); // banco de 4-6 atunes rojos
      const baseY = 24 + Math.random() * (H - 48);
      const speed = 84 + Math.random() * 14;
      const members = [];
      for (let i = 0; i < count; i++) {
        const lagX = i * (34 + Math.random() * 14);
        const offsetY = ((i % 2 === 0 ? -1 : 1) * (6 + Math.random() * 12));
        members.push({
          x: dir === 1 ? -38 - lagX : W + 38 + lagX,
          baseY: clamp(baseY + offsetY, 16, H - 16),
          speed: speed * (0.95 + Math.random() * 0.1),
          phase: Math.random() * Math.PI * 2,
          scale: 0.78 + Math.random() * 0.26,
          alpha: 0.28 + Math.random() * 0.1,
        });
      }
      actors.push({ type: 'tunaSchool', dir, members });
      return;
    }

    if (type === 'rays') {
      const count = 3 + Math.floor(Math.random() * 2); // grupo de 3-4 águilas marinas
      const baseY = 24 + Math.random() * (H - 48);
      const speed = 40 + Math.random() * 8;
      const members = [];
      for (let i = 0; i < count; i++) {
        const lagX = i * (36 + Math.random() * 14);
        const offsetY = (i - (count - 1) / 2) * 14 + (Math.random() - 0.5) * 6;
        members.push({
          x: dir === 1 ? -46 - lagX : W + 46 + lagX,
          baseY: clamp(baseY + offsetY, 18, H - 18),
          speed: speed * (0.95 + Math.random() * 0.1),
          phase: i * 0.9,
          scale: 0.78 + Math.random() * 0.24,
          alpha: 0.28 + Math.random() * 0.08,
        });
      }
      actors.push({ type: 'rays', dir, members });
      return;
    }

    // Tortuga boba o Choco (sepia)
    actors.push({
      type,
      dir,
      x: dir === 1 ? -44 : W + 44,
      baseY: clamp(22 + Math.random() * (H - 44), 18, H - 18),
      speed: type === 'turtle' ? 30 : 28,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.32,
    });
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function edgeFade(x) {
    return Math.min(1, Math.max(0, Math.min(x + 30, W - x + 30) / 65));
  }

  function drawSmallFish(f, dir, t) {
    ctx.save();
    const y = f.baseY + Math.sin(t * 2.5 + f.phase) * 2.1;
    const tail = Math.sin(t * 8.5 + f.phase) * 0.24;
    ctx.globalAlpha = f.alpha * edgeFade(f.x);
    ctx.translate(f.x, y);
    ctx.scale(dir, 1);
    const s = f.size;
    ctx.fillStyle = '#8ed6e6';
    ctx.beginPath();
    ctx.moveTo(s * 0.65, 0);
    ctx.quadraticCurveTo(s * 0.15, -s * 0.36, -s * 0.52, 0);
    ctx.quadraticCurveTo(s * 0.15, s * 0.36, s * 0.65, 0);
    ctx.fill();
    ctx.save();
    ctx.translate(-s * 0.48, 0);
    ctx.rotate(tail);
    ctx.fillStyle = '#bcebf5';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-s * 0.42, -s * 0.28);
    ctx.lineTo(-s * 0.28, 0);
    ctx.lineTo(-s * 0.42, s * 0.28);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.restore();
  }

  function drawDolphin(d, dir, t) {
    ctx.save();
    const y = d.baseY + Math.sin(t * 2.3 + d.phase) * 12;
    const dy = Math.cos(t * 2.3 + d.phase) * 12 * 2.3;
    const pitch = Math.atan2(dy, d.speed) * 0.6;
    const fluke = Math.sin(t * 6.5 + d.phase) * 0.22;

    ctx.globalAlpha = d.alpha * edgeFade(d.x);
    ctx.translate(d.x, y);
    ctx.scale(dir * d.scale, d.scale);
    ctx.rotate(pitch);

    ctx.fillStyle = '#99d8eb';
    ctx.beginPath();
    ctx.moveTo(22, 1);
    ctx.quadraticCurveTo(17, -1.5, 13, -4);
    ctx.quadraticCurveTo(4, -9, -9, -4);
    ctx.quadraticCurveTo(-18, -1, -24, 0);
    ctx.quadraticCurveTo(-15, 4, -4, 5.5);
    ctx.quadraticCurveTo(9, 6, 17, 3);
    ctx.quadraticCurveTo(21, 2.5, 22, 1);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(2, -6.5);
    ctx.quadraticCurveTo(-1, -14, -6, -12.5);
    ctx.quadraticCurveTo(-3, -8.5, -4, -5.2);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(5, 4.5);
    ctx.quadraticCurveTo(2, 11, -3, 10);
    ctx.quadraticCurveTo(0, 6.5, 1, 4.5);
    ctx.closePath();
    ctx.fill();

    ctx.save();
    ctx.translate(-22, 0);
    ctx.rotate(fluke);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-7, -5.5);
    ctx.lineTo(-4.5, 0);
    ctx.lineTo(-7, 5.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.restore();
  }

  function drawTuna(tn, dir, t) {
    ctx.save();
    const y = tn.baseY + Math.sin(t * 2.2 + tn.phase) * 2.2;
    const tail = Math.sin(t * 11 + tn.phase) * 0.25;

    ctx.globalAlpha = tn.alpha * edgeFade(tn.x);
    ctx.translate(tn.x, y);
    ctx.scale(dir * tn.scale, tn.scale);

    ctx.fillStyle = '#8ccde0';
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.quadraticCurveTo(10, -8.5, -6, -5.5);
    ctx.quadraticCurveTo(-15, -2.5, -20, 0);
    ctx.quadraticCurveTo(-15, 2.5, -6, 5.5);
    ctx.quadraticCurveTo(10, 8.5, 22, 0);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(4, -6.5);
    ctx.lineTo(-1, -11);
    ctx.lineTo(-3, -5.8);
    ctx.closePath();
    ctx.fill();

    ctx.save();
    ctx.translate(-19, 0);
    ctx.rotate(tail);
    ctx.fillStyle = '#c2ebf7';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-5, -4, -9, -9);
    ctx.quadraticCurveTo(-5.5, 0, -9, 9);
    ctx.quadraticCurveTo(-5, 4, 0, 0);
    ctx.fill();
    ctx.restore();
    ctx.restore();
  }

  function drawEagleRay(r, dir, t) {
    ctx.save();
    const y = r.baseY + Math.sin(t * 1.9 + r.phase) * 4.5;
    const flap = Math.sin(t * 3.4 + r.phase);

    ctx.globalAlpha = r.alpha * edgeFade(r.x);
    ctx.translate(r.x, y);
    ctx.scale(dir * r.scale, r.scale);

    ctx.strokeStyle = '#94d5e3';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.quadraticCurveTo(-22, flap * 4, -34, -flap * 3);
    ctx.stroke();

    ctx.fillStyle = '#89cfe0';
    const wingSpan = 14 + flap * 3.8;
    ctx.beginPath();
    ctx.moveTo(13, 0);
    ctx.quadraticCurveTo(4, -wingSpan * 0.75, -2, -wingSpan);
    ctx.quadraticCurveTo(-7, -wingSpan * 0.45, -11, 0);
    ctx.quadraticCurveTo(-7, wingSpan * 0.45, -2, wingSpan);
    ctx.quadraticCurveTo(4, wingSpan * 0.75, 13, 0);
    ctx.fill();
    ctx.restore();
  }

  function drawTurtle(a, t) {
    ctx.save();
    const y = a.baseY + Math.sin(t * 1.8 + a.phase) * 3.2;
    const stroke = Math.sin(t * 2.8 + a.phase);
    ctx.globalAlpha = a.alpha * edgeFade(a.x);
    ctx.translate(a.x, y);
    ctx.scale(a.dir, 1);

    ctx.fillStyle = '#9dd9c8';
    ctx.save();
    ctx.translate(4, -5);
    ctx.rotate(-0.45 + stroke * 0.38);
    ctx.beginPath();
    ctx.ellipse(2, -7, 3.6, 9, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(4, 5);
    ctx.rotate(0.45 - stroke * 0.38);
    ctx.beginPath();
    ctx.ellipse(2, 7, 3.6, 9, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.beginPath();
    ctx.ellipse(-11, -5, 4.5, 2.2, -0.4, 0, Math.PI * 2);
    ctx.ellipse(-11, 5, 4.5, 2.2, 0.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(15, 0, 4.8, 3.3, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#7ec8b6';
    ctx.beginPath();
    ctx.ellipse(0, 0, 12.5, 8.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(215, 166, 76, 0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(0, 0, 9.5, 6.2, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawChoco(a, t) {
    ctx.save();
    const y = a.baseY + Math.sin(t * 2.2 + a.phase) * 3;
    const ripple = Math.sin(t * 8 + a.phase);

    ctx.globalAlpha = a.alpha * edgeFade(a.x);
    ctx.translate(a.x, y);
    ctx.scale(a.dir, 1);

    ctx.fillStyle = 'rgba(215, 166, 76, 0.52)';
    ctx.beginPath();
    ctx.ellipse(-2, 0, 12, 7.2 + ripple * 0.9, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#d7b26d';
    ctx.beginPath();
    ctx.ellipse(-2, 0, 10.5, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(9, 0, 4, 3.8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#e5c689';
    ctx.lineWidth = 1.3;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(12, i * 1.2);
      ctx.quadraticCurveTo(17, i * 1.5 + ripple * 1.4, 21, i * 1.1 - ripple * 1.2);
      ctx.stroke();
    }
    ctx.restore();
  }

  let last = performance.now();
  let idleTimer = 0;
  let nextDelay = 6.5; // primer avistamiento tras la entrada del pez guitarra del logo

  function loop(now) {
    if (document.hidden) {
      last = now;
      requestAnimationFrame(loop);
      return;
    }

    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const t = now / 1000;

    ctx.clearRect(0, 0, W, H);

    for (let i = actors.length - 1; i >= 0; i--) {
      const a = actors[i];
      if (a.members) {
        let anyVisible = false;
        for (const m of a.members) {
          m.x += a.dir * m.speed * dt;
          if ((a.dir === 1 && m.x < W + 70) || (a.dir === -1 && m.x > -70)) {
            anyVisible = true;
            if (a.type === 'school') drawSmallFish(m, a.dir, t);
            else if (a.type === 'dolphins') drawDolphin(m, a.dir, t);
            else if (a.type === 'tunaSchool') drawTuna(m, a.dir, t);
            else if (a.type === 'rays') drawEagleRay(m, a.dir, t);
          }
        }
        if (!anyVisible) actors.splice(i, 1);
      } else {
        a.x += a.dir * a.speed * dt;
        if ((a.dir === 1 && a.x > W + 65) || (a.dir === -1 && a.x < -65)) {
          actors.splice(i, 1);
          continue;
        }
        if (a.type === 'turtle') drawTurtle(a, t);
        else if (a.type === 'choco') drawChoco(a, t);
      }
    }

    if (actors.length === 0) {
      idleTimer += dt;
      if (idleTimer >= nextDelay) {
        idleTimer = 0;
        nextDelay = 12 + Math.random() * 9; // pausa natural de 12-21 s entre encuentros
        spawn(pickNextSpecies());
      }
    } else {
      idleTimer = 0;
    }

    requestAnimationFrame(loop);
  }

  requestAnimationFrame(loop);
}
