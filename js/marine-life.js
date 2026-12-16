// Fauna marina ambiental del Golfo de Cádiz, Huelva y Portugal en la cabecera superior
// 16 especies: cardumen de bogas/lisas, tortuga boba, manada de delfines, águilas marinas,
// choco (sepia), banco de atunes rojos, manada de orcas, pulpo, pez luna (mola mola),
// medusas (aguamalas), tiburón azul (tintorera), pez espada, caballitos de mar,
// tiburón martillo, calamares y cachalote.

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

  const SPECIES = [
    'school',
    'turtle',
    'dolphins',
    'rays',
    'choco',
    'tunaSchool',
    'orcas',
    'octopus',
    'sunfish',
    'jellyfish',
    'shark',
    'swordfish',
    'seahorses',
    'hammerhead',
    'squids',
    'spermWhale',
  ];
  let actors = [];
  let nextDir = 1;
  let lastSpecies = '';
  let speciesBag = [];

  function pickNextSpecies() {
    if (!speciesBag.length) {
      speciesBag = [...SPECIES];
      // Fisher-Yates shuffle para ver gran variedad antes de repetir
      for (let i = speciesBag.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [speciesBag[i], speciesBag[j]] = [speciesBag[j], speciesBag[i]];
      }
      if (speciesBag[0] === lastSpecies && speciesBag.length > 1) {
        [speciesBag[0], speciesBag[1]] = [speciesBag[1], speciesBag[0]];
      }
    }
    const chosen = speciesBag.shift();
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

    if (type === 'orcas') {
      const count = 2 + Math.floor(Math.random() * 2); // manada de 2-3 orcas
      const baseY = H * 0.56;
      const speed = 58 + Math.random() * 10;
      const members = [];
      for (let i = 0; i < count; i++) {
        const lagX = i * (58 + Math.random() * 18);
        const scale = i === count - 1 && count === 3 ? 0.72 : 0.92 + Math.random() * 0.16;
        members.push({
          x: dir === 1 ? -60 - lagX : W + 60 + lagX,
          baseY: clamp(baseY + (Math.random() - 0.5) * 14, 28, H - 18),
          speed: speed * (0.97 + Math.random() * 0.06),
          phase: i * 1.1,
          scale,
          alpha: 0.34 + Math.random() * 0.08,
        });
      }
      actors.push({ type: 'orcas', dir, members });
      return;
    }

    if (type === 'jellyfish') {
      const count = 2 + Math.floor(Math.random() * 2); // 2-3 medusas aguamalas
      const baseY = 24 + Math.random() * (H - 48);
      const speed = 18 + Math.random() * 6;
      const members = [];
      for (let i = 0; i < count; i++) {
        const lagX = i * (34 + Math.random() * 20);
        members.push({
          x: dir === 1 ? -30 - lagX : W + 30 + lagX,
          baseY: clamp(baseY + (Math.random() - 0.5) * 28, 18, H - 20),
          speed: speed * (0.9 + Math.random() * 0.2),
          phase: Math.random() * Math.PI * 2,
          scale: 0.78 + Math.random() * 0.35,
          alpha: 0.28 + Math.random() * 0.12,
        });
      }
      actors.push({ type: 'jellyfish', dir, members });
      return;
    }

    if (type === 'seahorses') {
      const count = 2; // pareja de caballitos de mar
      const baseY = 26 + Math.random() * (H - 52);
      const speed = 16 + Math.random() * 5;
      const members = [];
      for (let i = 0; i < count; i++) {
        const lagX = i * (26 + Math.random() * 10);
        members.push({
          x: dir === 1 ? -24 - lagX : W + 24 + lagX,
          baseY: clamp(baseY + (i === 0 ? -7 : 7), 20, H - 20),
          speed,
          phase: i * 1.4,
          scale: i === 0 ? 1.0 : 0.84,
          alpha: 0.34,
        });
      }
      actors.push({ type: 'seahorses', dir, members });
      return;
    }

    if (type === 'squids') {
      const count = 3 + Math.floor(Math.random() * 2); // 3-4 calamares
      const baseY = 22 + Math.random() * (H - 44);
      const speed = 52 + Math.random() * 14;
      const members = [];
      for (let i = 0; i < count; i++) {
        const lagX = i * (28 + Math.random() * 12);
        members.push({
          x: dir === 1 ? -32 - lagX : W + 32 + lagX,
          baseY: clamp(baseY + (Math.random() - 0.5) * 24, 15, H - 15),
          speed: speed * (0.94 + Math.random() * 0.12),
          phase: i * 0.7,
          scale: 0.8 + Math.random() * 0.26,
          alpha: 0.28 + Math.random() * 0.1,
        });
      }
      actors.push({ type: 'squids', dir, members });
      return;
    }

    // Especies solitarias: tortuga boba, choco, pulpo, pez luna, tiburón, pez espada, martillo, cachalote
    const soloSpeeds = {
      turtle: 32,
      choco: 30,
      octopus: 34,
      sunfish: 24,
      shark: 56,
      swordfish: 88,
      hammerhead: 52,
      spermWhale: 30,
    };
    const startOffset = type === 'spermWhale' ? 76 : 48;
    actors.push({
      type,
      dir,
      x: dir === 1 ? -startOffset : W + startOffset,
      baseY: clamp(22 + Math.random() * (H - 44), 20, H - 20),
      speed: soloSpeeds[type] || 34,
      phase: Math.random() * Math.PI * 2,
      alpha: type === 'spermWhale' ? 0.26 : 0.33,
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

  function drawOrca(m, dir, t) {
    ctx.save();
    const bob = Math.sin(t * 2.1 + m.phase) * 5.2;
    const tilt = Math.cos(t * 2.1 + m.phase) * 0.14;
    const tail = Math.sin(t * 5.0 + m.phase) * 2.6;

    ctx.globalAlpha = m.alpha * edgeFade(m.x);
    ctx.translate(m.x, m.baseY + bob);
    ctx.scale(dir * m.scale, m.scale);
    ctx.rotate(tilt);

    // Cuerpo robusto de orca
    ctx.fillStyle = '#7ec8e3';
    ctx.beginPath();
    ctx.moveTo(26, 1);
    ctx.quadraticCurveTo(22, -7.5, 4, -8.5);
    ctx.quadraticCurveTo(-12, -8, -24, -2 + tail * 0.4);
    ctx.lineTo(-32, -8 + tail);
    ctx.quadraticCurveTo(-27, tail * 0.5, -31, 6 + tail);
    ctx.lineTo(-23, 2 + tail * 0.4);
    ctx.quadraticCurveTo(-8, 8.5, 10, 7.5);
    ctx.quadraticCurveTo(22, 6.5, 26, 1);
    ctx.closePath();
    ctx.fill();

    // Aleta dorsal alta inconfundible
    ctx.beginPath();
    ctx.moveTo(3, -8);
    ctx.quadraticCurveTo(1, -22, -4, -21);
    ctx.quadraticCurveTo(-4, -13, -7, -7);
    ctx.closePath();
    ctx.fill();

    // Aleta pectoral redondeada
    ctx.beginPath();
    ctx.ellipse(9, 7, 5.5, 3, 0.45, 0, Math.PI * 2);
    ctx.fill();

    // Mancha ocular blanca y silla dorsal característica
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.beginPath();
    ctx.ellipse(16, -2.5, 3.6, 1.5, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(-7, -4.5, 4.5, 1.8, 0.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawOctopus(a, t) {
    ctx.save();
    const pulse = Math.sin(t * 3.8 + a.phase);
    const y = a.baseY + Math.sin(t * 2.0 + a.phase) * 3.5;

    ctx.globalAlpha = a.alpha * edgeFade(a.x);
    ctx.translate(a.x, y);
    ctx.scale(a.dir, 1);

    // Cabeza / manto bulboso propulsado
    ctx.fillStyle = '#e5a96b';
    ctx.beginPath();
    ctx.ellipse(8, 0, 9.5 + pulse * 1.1, 6.4 - pulse * 0.6, -0.1, 0, Math.PI * 2);
    ctx.fill();

    // Ojo sutil
    ctx.fillStyle = 'rgba(11, 28, 41, 0.65)';
    ctx.beginPath();
    ctx.arc(3, -2, 1.3, 0, Math.PI * 2);
    ctx.fill();

    // 6 tentáculos ondulantes arrastrados detrás
    ctx.strokeStyle = '#e8b57d';
    ctx.lineCap = 'round';
    for (let i = -2.5; i <= 2.5; i += 1) {
      ctx.lineWidth = Math.abs(i) < 1 ? 1.8 : 1.35;
      const spread = i * 2.2;
      const wave1 = Math.sin(t * 5.2 + a.phase + i * 0.6) * 3.2;
      const wave2 = Math.cos(t * 5.2 + a.phase + i * 0.6) * 3.6;
      ctx.beginPath();
      ctx.moveTo(0, i * 1.3);
      ctx.bezierCurveTo(-9, spread + wave1, -18, spread * 1.15 - wave2, -27, spread * 0.9 + wave1);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawSunfish(a, t) {
    ctx.save();
    const y = a.baseY + Math.sin(t * 1.5 + a.phase) * 3;
    const flap = Math.sin(t * 3.2 + a.phase) * 3.4;

    ctx.globalAlpha = a.alpha * edgeFade(a.x);
    ctx.translate(a.x, y);
    ctx.scale(a.dir, 1);

    ctx.fillStyle = '#9fd7e6';
    // Cuerpo disco ovalado con clavus ondulado atrás
    ctx.beginPath();
    ctx.ellipse(0, 0, 12.5, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    // Aleta dorsal alta
    ctx.beginPath();
    ctx.moveTo(-2, -10);
    ctx.quadraticCurveTo(-5 + flap * 0.4, -25, -8 + flap * 0.5, -24);
    ctx.quadraticCurveTo(-8, -15, -9, -8);
    ctx.closePath();
    ctx.fill();

    // Aleta anal baja simétrica
    ctx.beginPath();
    ctx.moveTo(-2, 10);
    ctx.quadraticCurveTo(-5 - flap * 0.4, 25, -8 - flap * 0.5, 24);
    ctx.quadraticCurveTo(-8, 15, -9, 8);
    ctx.closePath();
    ctx.fill();

    // Aleta pectoral pequeña
    ctx.fillStyle = 'rgba(215, 166, 76, 0.6)';
    ctx.beginPath();
    ctx.ellipse(3, 1, 3.2, 1.8, -0.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawJellyfish(m, dir, t) {
    ctx.save();
    const pulse = Math.sin(t * 3.1 + m.phase);
    const y = m.baseY + Math.sin(t * 1.7 + m.phase) * 4;

    ctx.globalAlpha = m.alpha * edgeFade(m.x);
    ctx.translate(m.x, y);
    ctx.scale(dir * m.scale, m.scale);

    // Campana translúcida que se contrae
    const bellW = 8.5 + pulse * 1.4;
    const bellH = 7.2 - pulse * 1.1;
    ctx.fillStyle = 'rgba(167, 226, 247, 0.72)';
    ctx.beginPath();
    ctx.arc(4, 0, bellH, -Math.PI * 0.5, Math.PI * 0.5, false);
    ctx.quadraticCurveTo(4 - bellW * 0.4, bellH * 0.4, 4, -bellH);
    ctx.closePath();
    ctx.fill();

    // Borde interior brillante
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(4, 0, bellH * 0.72, -Math.PI * 0.42, Math.PI * 0.42, false);
    ctx.stroke();

    // Filamentos / brazos orales ondulando
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.75)';
    ctx.lineWidth = 1.1;
    for (let i = -2; i <= 2; i++) {
      const wv = Math.sin(t * 4.2 + m.phase + i) * 2.2;
      ctx.beginPath();
      ctx.moveTo(2, i * 2.1);
      ctx.quadraticCurveTo(-7, i * 2.4 + wv, -16, i * 1.9 - wv);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawShark(a, t) {
    ctx.save();
    const y = a.baseY + Math.sin(t * 1.9 + a.phase) * 2.6;
    const tail = Math.sin(t * 5.4 + a.phase) * 3.6;

    ctx.globalAlpha = a.alpha * edgeFade(a.x);
    ctx.translate(a.x, y);
    ctx.scale(a.dir, 1);

    ctx.fillStyle = '#7fc2d9';
    // Cuerpo fusiforme de tintorera / tiburón azul
    ctx.beginPath();
    ctx.moveTo(27, 0);
    ctx.quadraticCurveTo(15, -5.5, -2, -4.8);
    ctx.quadraticCurveTo(-15, -3.5, -24, -1 + tail * 0.45);
    // Aleta caudal asimétrica (lóbulo superior más largo)
    ctx.lineTo(-34, -10.5 + tail);
    ctx.quadraticCurveTo(-27, -2 + tail * 0.5, -30, 6.5 + tail * 0.8);
    ctx.lineTo(-23, 1.5 + tail * 0.4);
    ctx.quadraticCurveTo(-10, 4.8, 8, 4.6);
    ctx.quadraticCurveTo(20, 4, 27, 0);
    ctx.closePath();
    ctx.fill();

    // Aleta dorsal triangular curvada
    ctx.beginPath();
    ctx.moveTo(4, -4.5);
    ctx.quadraticCurveTo(1, -14.5, -4, -13.5);
    ctx.quadraticCurveTo(-3, -7.5, -6, -4.2);
    ctx.closePath();
    ctx.fill();

    // Aleta pectoral larga
    ctx.beginPath();
    ctx.moveTo(10, 3.8);
    ctx.quadraticCurveTo(5, 13, -1, 11.5);
    ctx.quadraticCurveTo(2, 6.5, 4, 3.8);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  function drawSwordfish(a, t) {
    ctx.save();
    const y = a.baseY + Math.sin(t * 2.4 + a.phase) * 2.2;
    const tail = Math.sin(t * 9.0 + a.phase) * 2.4;

    ctx.globalAlpha = a.alpha * edgeFade(a.x);
    ctx.translate(a.x, y);
    ctx.scale(a.dir, 1);

    ctx.fillStyle = '#a4e1f5';
    // Espada larga + cuerpo estilizado
    ctx.beginPath();
    ctx.moveTo(38, -0.5);
    ctx.lineTo(18, -2.2);
    ctx.quadraticCurveTo(6, -6.5, -8, -4.2);
    ctx.lineTo(-20, -1.2 + tail * 0.4);
    // Cola en media luna
    ctx.lineTo(-29, -9.5 + tail);
    ctx.quadraticCurveTo(-23, tail * 0.4, -29, 9.5 + tail);
    ctx.lineTo(-20, 1.2 + tail * 0.4);
    ctx.quadraticCurveTo(-6, 5.2, 12, 3.8);
    ctx.lineTo(18, 1.2);
    ctx.lineTo(38, 0.3);
    ctx.closePath();
    ctx.fill();

    // Aleta dorsal alta en forma de vela/hoz
    ctx.beginPath();
    ctx.moveTo(11, -5.2);
    ctx.quadraticCurveTo(8, -17, 1, -15);
    ctx.quadraticCurveTo(3, -8, -1, -4.8);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  function drawSeahorse(m, dir, t) {
    ctx.save();
    const y = m.baseY + Math.sin(t * 2.6 + m.phase) * 3.2;
    const sway = Math.sin(t * 2.2 + m.phase) * 0.08;

    ctx.globalAlpha = m.alpha * edgeFade(m.x);
    ctx.translate(m.x, y);
    ctx.scale(dir * m.scale, m.scale);
    ctx.rotate(sway);

    ctx.fillStyle = '#e4ba6e';
    // Cabeza + hocico tubular
    ctx.beginPath();
    ctx.arc(1, -8, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(3, -8.8);
    ctx.lineTo(9, -7.2);
    ctx.lineTo(8.5, -5.8);
    ctx.lineTo(3, -6.6);
    ctx.closePath();
    ctx.fill();

    // Pecho curvado + cola prensil enroscada
    ctx.beginPath();
    ctx.moveTo(1, -5);
    ctx.quadraticCurveTo(6, 0, 2, 5);
    ctx.quadraticCurveTo(-1, 9, -2, 12);
    ctx.quadraticCurveTo(-3, 5, -3, 0);
    ctx.quadraticCurveTo(-3, -4, 1, -5);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#e4ba6e';
    ctx.lineWidth = 2.1;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 7);
    ctx.bezierCurveTo(-1, 13, 5, 14, 3.5, 10.5);
    ctx.stroke();

    // Aleta dorsal diminuta vibrando
    ctx.fillStyle = 'rgba(255, 232, 179, 0.7)';
    ctx.beginPath();
    ctx.ellipse(-4.2, -1 + Math.sin(t * 14 + m.phase) * 0.7, 2.2, 1.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawHammerhead(a, t) {
    ctx.save();
    const y = a.baseY + Math.sin(t * 2.2 + a.phase) * 2.8;
    const sweep = Math.sin(t * 4.5 + a.phase);
    const tail = sweep * 3.4;

    ctx.globalAlpha = a.alpha * edgeFade(a.x);
    ctx.translate(a.x, y);
    ctx.scale(a.dir, 1);

    ctx.fillStyle = '#8ccbe0';
    // Cabeza en T (cefalofoil) oscilando suavemente
    ctx.beginPath();
    ctx.roundRect(17, -9 + sweep * 1.4, 5.5, 18, 2.5);
    ctx.fill();

    // Cuerpo estilizado
    ctx.beginPath();
    ctx.moveTo(20, -3);
    ctx.quadraticCurveTo(4, -5.5, -14, -2.8 + tail * 0.35);
    ctx.lineTo(-24, -1 + tail * 0.45);
    ctx.lineTo(-33, -9.5 + tail);
    ctx.quadraticCurveTo(-26, -1 + tail * 0.4, -29, 6 + tail * 0.75);
    ctx.lineTo(-22, 1.5 + tail * 0.4);
    ctx.quadraticCurveTo(-6, 4.8, 20, 3);
    ctx.closePath();
    ctx.fill();

    // Dorsal alta
    ctx.beginPath();
    ctx.moveTo(3, -4.5);
    ctx.quadraticCurveTo(0, -14, -4, -13);
    ctx.quadraticCurveTo(-3, -7, -6, -4);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  function drawSquid(m, dir, t) {
    ctx.save();
    const y = m.baseY + Math.sin(t * 2.8 + m.phase) * 2.2;
    const wave = Math.sin(t * 7.5 + m.phase) * 1.8;

    ctx.globalAlpha = m.alpha * edgeFade(m.x);
    ctx.translate(m.x, y);
    ctx.scale(dir * m.scale, m.scale);

    // Manto en torpedo + aletas en rombo
    ctx.fillStyle = '#c8ecf7';
    ctx.beginPath();
    ctx.moveTo(15, 0);
    ctx.quadraticCurveTo(8, -4.5, -4, -3.5);
    ctx.lineTo(-4, 3.5);
    ctx.quadraticCurveTo(8, 4.5, 15, 0);
    ctx.closePath();
    ctx.fill();

    // Aleta trasera en punta de flecha
    ctx.beginPath();
    ctx.moveTo(15, 0);
    ctx.lineTo(7, -6.5);
    ctx.lineTo(4, 0);
    ctx.lineTo(7, 6.5);
    ctx.closePath();
    ctx.fill();

    // Tentáculos hacia atrás
    ctx.strokeStyle = 'rgba(200, 236, 247, 0.8)';
    ctx.lineWidth = 1.1;
    for (let i = -1.5; i <= 1.5; i += 1) {
      ctx.beginPath();
      ctx.moveTo(-4, i * 1.4);
      ctx.quadraticCurveTo(-11, i * 1.8 + wave, -18, i * 1.2 - wave);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawSpermWhale(a, t) {
    ctx.save();
    const y = a.baseY + Math.sin(t * 1.1 + a.phase) * 2.5;
    const fluke = Math.sin(t * 2.6 + a.phase) * 3.8;

    ctx.globalAlpha = a.alpha * edgeFade(a.x);
    ctx.translate(a.x, y);
    ctx.scale(a.dir, 1);

    ctx.fillStyle = '#73b4cc';
    // Cabeza cuadrada masiva característica del cachalote + cuerpo largo
    ctx.beginPath();
    ctx.moveTo(34, -8);
    ctx.quadraticCurveTo(37, -1, 34, 6);
    ctx.lineTo(22, 6.5); // mandíbula inferior estrecha
    ctx.quadraticCurveTo(6, 8, -16, 4.2 + fluke * 0.25);
    ctx.lineTo(-34, 1.8 + fluke * 0.45);
    // Aleta caudal amplia
    ctx.lineTo(-44, -8 + fluke);
    ctx.quadraticCurveTo(-39, fluke * 0.45, -44, 9 + fluke);
    ctx.lineTo(-34, -1.5 + fluke * 0.4);
    ctx.quadraticCurveTo(-18, -5.5, -10, -7.2); // pequeña joroba dorsal
    ctx.quadraticCurveTo(10, -10.5, 34, -8);
    ctx.closePath();
    ctx.fill();

    // Aleta pectoral corta
    ctx.beginPath();
    ctx.ellipse(10, 7.2, 5.2, 2.6, 0.35, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // Lanzar varios encuentros iniciales desde ambos lados nada más abrir la app
  spawn(pickNextSpecies()); // izquierda -> derecha inmediato
  setTimeout(() => spawn(pickNextSpecies()), 350);  // derecha -> izquierda
  setTimeout(() => spawn(pickNextSpecies()), 1400); // izquierda -> derecha
  setTimeout(() => spawn(pickNextSpecies()), 2600); // derecha -> izquierda

  let last = performance.now();
  let spawnTimer = 0;
  let nextSpawnGap = 1.8 + Math.random() * 1.4; // 1.8–3.2 s entre apariciones continuas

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
          if ((a.dir === 1 && m.x < W + 85) || (a.dir === -1 && m.x > -85)) {
            anyVisible = true;
            if (a.type === 'school') drawSmallFish(m, a.dir, t);
            else if (a.type === 'dolphins') drawDolphin(m, a.dir, t);
            else if (a.type === 'tunaSchool') drawTuna(m, a.dir, t);
            else if (a.type === 'rays') drawEagleRay(m, a.dir, t);
            else if (a.type === 'orcas') drawOrca(m, a.dir, t);
            else if (a.type === 'jellyfish') drawJellyfish(m, a.dir, t);
            else if (a.type === 'seahorses') drawSeahorse(m, a.dir, t);
            else if (a.type === 'squids') drawSquid(m, a.dir, t);
          }
        }
        if (!anyVisible) actors.splice(i, 1);
      } else {
        a.x += a.dir * a.speed * dt;
        const limit = a.type === 'spermWhale' ? 95 : 70;
        if ((a.dir === 1 && a.x > W + limit) || (a.dir === -1 && a.x < -limit)) {
          actors.splice(i, 1);
          continue;
        }
        if (a.type === 'turtle') drawTurtle(a, t);
        else if (a.type === 'choco') drawChoco(a, t);
        else if (a.type === 'octopus') drawOctopus(a, t);
        else if (a.type === 'sunfish') drawSunfish(a, t);
        else if (a.type === 'shark') drawShark(a, t);
        else if (a.type === 'swordfish') drawSwordfish(a, t);
        else if (a.type === 'hammerhead') drawHammerhead(a, t);
        else if (a.type === 'spermWhale') drawSpermWhale(a, t);
      }
    }

    const maxConcurrent = W < 640 ? 3 : 4;
    if (actors.length < maxConcurrent) {
      spawnTimer += dt;
      const gap = actors.length === 0 ? 0.5 : nextSpawnGap;
      if (spawnTimer >= gap) {
        spawnTimer = 0;
        nextSpawnGap = 1.6 + Math.random() * 1.6; // pausa muy corta de 1.6–3.2 s
        spawn(pickNextSpecies());
      }
    } else {
      spawnTimer = 0;
    }

    requestAnimationFrame(loop);
  }

  requestAnimationFrame(loop);
}
