// Fauna marina ambiental y fondo marino del Golfo de Cádiz, Huelva y Portugal en la cabecera superior
// 26 especies (nadadores + fauna de fondo marino), rocas costeras, vegetación ondulante y burbujas de aire.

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
  let rocks = [];
  let seaweeds = [];
  let bubbles = [];

  function buildScenery() {
    rocks = [];
    seaweeds = [];
    // 4-6 afloramientos rocosos bien visibles y agrupados (no dispersos)
    const clusterCount = Math.max(4, Math.min(7, Math.floor(W / 210)));
    for (let i = 0; i < clusterCount; i++) {
      const cx = ((i + 0.18 + Math.random() * 0.64) / clusterCount) * W;
      const mainW = 28 + Math.random() * 24;
      const mainH = 9 + Math.random() * 7;
      rocks.push({
        x: cx,
        w: mainW,
        h: mainH,
        alpha: 0.68 + Math.random() * 0.14,
        leftRock: { dx: -mainW * 0.42, w: mainW * 0.56, h: mainH * 0.68 },
        rightRock: { dx: mainW * 0.44, w: mainW * 0.48, h: mainH * 0.58 },
      });

      // Pradera frondosa de vegetación (7-10 hojas agrupadas) junto a cada grupo de rocas
      const side = i % 2 === 0 ? -1 : 1;
      const wx = clamp(cx + side * (mainW * 0.42), 20, W - 20);
      const bladeCount = 7 + Math.floor(Math.random() * 4);
      seaweeds.push({
        x: wx,
        blades: Array.from({ length: bladeCount }, (_, b) => {
          const spread = (b - (bladeCount - 1) / 2) * 2.5;
          const centerWeight = 1 - Math.abs(b - (bladeCount - 1) / 2) / (bladeCount * 0.65);
          return {
            dx: spread,
            h: 13 + centerWeight * 16 + Math.random() * 5,
            width: 1.8 + centerWeight * 1.4,
            phase: i * 0.9 + b * 0.22,
            sway: 3.2 + centerWeight * 3.8,
            hue:
              b % 3 === 0
                ? 'rgba(54, 174, 138, 0.54)'
                : b % 3 === 1
                  ? 'rgba(84, 206, 168, 0.42)'
                  : 'rgba(38, 138, 114, 0.58)',
          };
        }),
      });
    }
  }

  function resize() {
    const rect = header.getBoundingClientRect();
    W = Math.max(300, rect.width);
    H = Math.max(64, rect.height);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildScenery();
  }
  resize();
  window.addEventListener('resize', resize);

  const BOTTOM_SPECIES = ['crab', 'shrimp', 'sole', 'lobster', 'hermitCrab', 'babyGuitarfish'];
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
    'eel',
    'corvina',
    'manta',
    'needlefish',
    ...BOTTOM_SPECIES,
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
      const speed = 74 + Math.random() * 10;
      const jumpStart = 0.22 + Math.random() * 0.28;
      const members = [];
      for (let i = 0; i < count; i++) {
        const lagX = i * (42 + Math.random() * 14);
        const scale = i === count - 1 && count >= 4 ? 0.72 : 0.88 + Math.random() * 0.18;
        const m = {
          x: dir === 1 ? -46 - lagX : W + 46 + lagX,
          baseY: clamp(baseY + (Math.random() - 0.5) * 14, 24, H - 22),
          speed: speed * (0.97 + Math.random() * 0.06),
          phase: i * 0.85,
          scale,
          alpha: 0.34 + Math.random() * 0.08,
        };
        // Los delfines saltan fuera del borde superior del banner y vuelven a zambullirse con burbujas
        attachBreach(m, dir, clamp(jumpStart + i * 0.06, 0.18, 0.72), 1.3 + Math.random() * 0.2);
        members.push(m);
      }
      actors.push({ type: 'dolphins', dir, members });
      return;
    }

    if (type === 'tunaSchool') {
      const count = 4 + Math.floor(Math.random() * 3); // banco de 4-6 atunes rojos
      const baseY = 24 + Math.random() * (H - 48);
      const speed = 84 + Math.random() * 14;
      const jumpStart = 0.24 + Math.random() * 0.3;
      const members = [];
      for (let i = 0; i < count; i++) {
        const lagX = i * (34 + Math.random() * 14);
        const offsetY = ((i % 2 === 0 ? -1 : 1) * (6 + Math.random() * 12));
        const m = {
          x: dir === 1 ? -38 - lagX : W + 38 + lagX,
          baseY: clamp(baseY + offsetY, 16, H - 16),
          speed: speed * (0.95 + Math.random() * 0.1),
          phase: Math.random() * Math.PI * 2,
          scale: 0.78 + Math.random() * 0.26,
          alpha: 0.30 + Math.random() * 0.1,
        };
        // Varios atunes del banco saltan fuera del agua y reentran más adelante con estela de burbujas
        if (i % 2 === 0 || Math.random() < 0.5) {
          attachBreach(m, dir, clamp(jumpStart + i * 0.05, 0.18, 0.74), 1.15 + Math.random() * 0.2);
        }
        members.push(m);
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

    if (type === 'shrimp') {
      const count = 2 + Math.floor(Math.random() * 2); // 2-3 langostinos caminando despacio por el fondo
      const speed = 11 + Math.random() * 3.5;
      const members = [];
      for (let i = 0; i < count; i++) {
        const lagX = i * (26 + Math.random() * 10);
        members.push({
          x: dir === 1 ? -28 - lagX : W + 28 + lagX,
          baseY: H - 5.5,
          speed: speed * (0.95 + Math.random() * 0.1),
          phase: i * 1.3,
          scale: 0.92 + Math.random() * 0.18,
          alpha: 0.46,
        });
      }
      actors.push({ type: 'shrimp', dir, members });
      return;
    }

    if (type === 'corvina') {
      const count = 2; // pareja de corvinas / doradas
      const baseY = 22 + Math.random() * (H - 46);
      const speed = 52 + Math.random() * 10;
      const members = [];
      for (let i = 0; i < count; i++) {
        const lagX = i * (36 + Math.random() * 12);
        members.push({
          x: dir === 1 ? -36 - lagX : W + 36 + lagX,
          baseY: clamp(baseY + (i === 0 ? -6 : 7), 16, H - 22),
          speed: speed * (0.96 + Math.random() * 0.08),
          phase: i * 0.9,
          scale: i === 0 ? 1.05 : 0.88,
          alpha: 0.32,
        });
      }
      actors.push({ type: 'corvina', dir, members });
      return;
    }

    if (type === 'needlefish') {
      const count = 3 + Math.floor(Math.random() * 2); // 3-4 agujas cerca de superficie
      const baseY = 14 + Math.random() * 14;
      const speed = 78 + Math.random() * 14;
      const jumpStart = 0.24 + Math.random() * 0.32;
      const members = [];
      for (let i = 0; i < count; i++) {
        const lagX = i * (32 + Math.random() * 12);
        const m = {
          x: dir === 1 ? -36 - lagX : W + 36 + lagX,
          baseY: clamp(baseY + (Math.random() - 0.5) * 10, 10, 30),
          speed: speed * (0.95 + Math.random() * 0.1),
          phase: i * 0.7,
          scale: 0.85 + Math.random() * 0.2,
          alpha: 0.32,
        };
        if (i % 2 === 0) {
          attachBreach(m, dir, clamp(jumpStart + i * 0.05, 0.2, 0.74), 0.95 + Math.random() * 0.2);
        }
        members.push(m);
      }
      actors.push({ type: 'needlefish', dir, members });
      return;
    }

    // Especies solitarias (nadadores y fauna de fondo)
    const soloSpeeds = {
      turtle: 32,
      choco: 30,
      octopus: 34,
      sunfish: 24,
      shark: 56,
      swordfish: 88,
      hammerhead: 52,
      spermWhale: 30,
      eel: 40,
      manta: 34,
      crab: 17,
      sole: 24,
      lobster: 16,
      hermitCrab: 13,
      babyGuitarfish: 32,
    };
    const isBottom = BOTTOM_SPECIES.includes(type);
    const startOffset = type === 'spermWhale' ? 76 : type === 'manta' ? 56 : 48;
    const baseY = isBottom
      ? type === 'babyGuitarfish'
        ? H - 14
        : type === 'sole'
          ? H - 9
          : H - 8
      : clamp(20 + Math.random() * (H - 46), 16, H - 24);

    const soloActor = {
      type,
      dir,
      x: dir === 1 ? -startOffset : W + startOffset,
      baseY,
      speed: soloSpeeds[type] || 34,
      phase: Math.random() * Math.PI * 2,
      alpha: type === 'spermWhale' ? 0.26 : isBottom ? 0.42 : 0.34,
    };
    if (type === 'swordfish') {
      attachBreach(soloActor, dir, 0.25 + Math.random() * 0.35, 1.15);
    }
    actors.push(soloActor);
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

  function attachBreach(ent, dir, triggerRatio, dur = 1.35) {
    ent.breachX = dir === 1 ? W * triggerRatio : W * (1 - triggerRatio);
    ent.breachState = 'ready'; // 'ready' -> 'jumping' -> 'done'
    ent.breachT = 0;
    ent.breachDur = dur;
    ent.breachBubbleTimer = 0;
    ent.breachSplashDone = false;
  }

  function updateBreach(ent, dir, dt) {
    if (!ent.breachState || ent.breachState === 'done') {
      ent.renderY = null;
      ent.renderPitch = null;
      return;
    }

    if (ent.breachState === 'ready') {
      const crossed = dir === 1 ? ent.x >= ent.breachX : ent.x <= ent.breachX;
      if (crossed) {
        ent.breachState = 'jumping';
        ent.breachT = 0;
      } else {
        ent.renderY = null;
        ent.renderPitch = null;
        return;
      }
    }

    ent.breachT += dt;
    const u = ent.breachT / ent.breachDur;
    if (u >= 1) {
      ent.breachState = 'done';
      ent.renderY = null;
      ent.renderPitch = null;
      return;
    }

    // Arco suave que sale por encima del borde superior (y < -26) y vuelve a sumergirse más adelante
    const peakHeight = ent.baseY + 34;
    const y = ent.baseY - Math.sin(u * Math.PI) * peakHeight;
    const vy = (-Math.cos(u * Math.PI) * Math.PI * peakHeight) / ent.breachDur;
    ent.renderY = y;
    ent.renderPitch = clamp(Math.atan2(vy, ent.speed) * 0.82, -0.78, 0.78);

    // Pequeña salpicadura al salir del agua
    if (u < 0.35 && y <= 6 && !ent.breachSplashDone) {
      ent.breachSplashDone = true;
      for (let k = 0; k < 4; k++) {
        spawnPlungeBubble(ent.x + (Math.random() - 0.5) * 10, 4 + Math.random() * 5, dir, 0.36);
      }
    }

    // Estela abundante de burbujas al volver a entrar (zambullida) en el banner
    if (u > 0.52 && y >= -2 && y <= H - 8) {
      ent.breachBubbleTimer += dt;
      if (ent.breachBubbleTimer >= 0.032) {
        ent.breachBubbleTimer = 0;
        const tailX = ent.x - dir * 10 + (Math.random() - 0.5) * 8;
        const tailY = Math.max(2, y + (Math.random() - 0.5) * 6);
        spawnPlungeBubble(tailX, tailY, dir, 0.52);
        if (Math.random() < 0.6) {
          spawnPlungeBubble(tailX - dir * 4, tailY + 2, dir, 0.42);
        }
      }
    }
  }

  function drawDolphin(d, dir, t) {
    ctx.save();
    const y = d.renderY !== null && d.renderY !== undefined ? d.renderY : d.baseY + Math.sin(t * 2.3 + d.phase) * 10;
    const dy = Math.cos(t * 2.3 + d.phase) * 10 * 2.3;
    const pitch = d.renderPitch !== null && d.renderPitch !== undefined ? d.renderPitch : Math.atan2(dy, d.speed) * 0.55;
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
    const y = tn.renderY !== null && tn.renderY !== undefined ? tn.renderY : tn.baseY + Math.sin(t * 2.2 + tn.phase) * 2.2;
    const tail = Math.sin(t * 11 + tn.phase) * 0.25;

    ctx.globalAlpha = tn.alpha * edgeFade(tn.x);
    ctx.translate(tn.x, y);
    ctx.scale(dir * tn.scale, tn.scale);
    if (tn.renderPitch !== null && tn.renderPitch !== undefined) {
      ctx.rotate(tn.renderPitch);
    }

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
    const y = m.renderY !== null && m.renderY !== undefined ? m.renderY : m.baseY + bob;
    const tilt = m.renderPitch !== null && m.renderPitch !== undefined ? m.renderPitch : Math.cos(t * 2.1 + m.phase) * 0.14;
    const tail = Math.sin(t * 5.0 + m.phase) * 2.6;

    ctx.globalAlpha = m.alpha * edgeFade(m.x);
    ctx.translate(m.x, y);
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
    const pulse = Math.sin(t * 2.9 + m.phase);
    const y = m.baseY + Math.sin(t * 1.6 + m.phase) * 3.5;

    ctx.globalAlpha = m.alpha * edgeFade(m.x);
    ctx.translate(m.x, y);
    ctx.scale(dir * m.scale, m.scale);
    // Posición vertical erguida con ligera inclinación hacia el avance
    ctx.rotate(0.14 + pulse * 0.04);

    // Campana erguida (cúpula arriba, abertura abajo) que se contrae suavemente
    const bellR = 8.4 + pulse * 1.3;
    const bellH = 7.4 - pulse * 1.0;
    ctx.fillStyle = 'rgba(167, 226, 247, 0.78)';
    ctx.beginPath();
    ctx.ellipse(0, -1, bellR, bellH, 0, Math.PI, Math.PI * 2);
    ctx.quadraticCurveTo(bellR * 0.45, 1.5, 0, 0.4);
    ctx.quadraticCurveTo(-bellR * 0.45, 1.5, -bellR, -1);
    ctx.closePath();
    ctx.fill();

    // Brillo interior en la cúpula
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(0, -1.6, bellR * 0.68, bellH * 0.65, 0, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();

    // Tentáculos cayendo hacia abajo y ondeando hacia atrás (dirección opuesta al avance)
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.8)';
    ctx.lineCap = 'round';
    for (let i = -2; i <= 2; i++) {
      ctx.lineWidth = Math.abs(i) <= 1 ? 1.25 : 0.95;
      const startX = i * 2.4;
      const wv = Math.sin(t * 4.0 + m.phase + i * 0.8) * 2.4;
      const len = 14 + (2 - Math.abs(i)) * 3.2;
      ctx.beginPath();
      ctx.moveTo(startX, 0.5);
      ctx.bezierCurveTo(
        startX - 4.5 + wv * 0.5,
        len * 0.42,
        startX - 9.5 - wv * 0.6,
        len * 0.78,
        startX - 14.5 + wv * 0.7,
        len
      );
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
    const y = a.renderY !== null && a.renderY !== undefined ? a.renderY : a.baseY + Math.sin(t * 2.4 + a.phase) * 2.2;
    const tail = Math.sin(t * 9.0 + a.phase) * 2.4;

    ctx.globalAlpha = a.alpha * edgeFade(a.x);
    ctx.translate(a.x, y);
    ctx.scale(a.dir, 1);
    if (a.renderPitch !== null && a.renderPitch !== undefined) {
      ctx.rotate(a.renderPitch);
    }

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

  // ===== NUEVAS ESPECIES DE FONDO Y NADADORES =====

  function drawCrab(a, t) {
    ctx.save();
    const scuttle = Math.sin(t * 14 + a.phase);
    const y = a.baseY + Math.abs(scuttle) * -1.1;

    ctx.globalAlpha = a.alpha * edgeFade(a.x);
    ctx.translate(a.x, y);

    // Patitas moviéndose a ambos lados
    ctx.strokeStyle = '#e59f71';
    ctx.lineWidth = 1.25;
    ctx.lineCap = 'round';
    for (let side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const legKick = Math.sin(t * 14 + a.phase + i * 1.4 + side) * 1.8;
        ctx.beginPath();
        ctx.moveTo(side * 5, -1 + i * 1.1);
        ctx.lineTo(side * (9 + i * 1.1), 1.5 + legKick);
        ctx.lineTo(side * (11 + i * 1.2), 5.5);
        ctx.stroke();
      }
    }

    // Pinzas levantadas
    ctx.strokeStyle = '#f0b184';
    ctx.lineWidth = 1.6;
    for (let side of [-1, 1]) {
      const pinch = Math.sin(t * 5 + a.phase + side) * 1.2;
      ctx.beginPath();
      ctx.moveTo(side * 5, -2.5);
      ctx.quadraticCurveTo(side * 9.5, -6.5 + pinch, side * 6.5, -8.8 + pinch);
      ctx.stroke();
    }

    // Caparazón ovalado
    ctx.fillStyle = '#e09260';
    ctx.beginPath();
    ctx.ellipse(0, -1, 7.2, 4.4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Ojitos
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath();
    ctx.arc(-2.5, -4.8, 1.0, 0, Math.PI * 2);
    ctx.arc(2.5, -4.8, 1.0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawShrimp(m, dir, t) {
    ctx.save();
    const stepCycle = t * 9.5 + m.phase;
    const microBob = Math.abs(Math.sin(stepCycle)) * -0.5;
    const antWave = Math.sin(t * 3.5 + m.phase) * 1.4;

    ctx.globalAlpha = m.alpha * edgeFade(m.x);
    ctx.translate(m.x, m.baseY + microBob);
    ctx.scale(dir * m.scale, m.scale);

    // 5 pares de patitas caminando sobre la arena
    ctx.strokeStyle = 'rgba(247, 200, 165, 0.85)';
    ctx.lineWidth = 1.05;
    ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const stride = Math.sin(stepCycle + i * 1.35) * 1.6;
      const lift = Math.max(0, Math.cos(stepCycle + i * 1.35)) * -1.1;
      const hipX = 5.5 - i * 2.5;
      ctx.beginPath();
      ctx.moveTo(hipX, -0.4);
      ctx.lineTo(hipX + 1.2 + stride * 0.5, 2.2 + lift * 0.5);
      ctx.lineTo(hipX + 0.5 + stride, 5.2 + lift);
      ctx.stroke();
    }

    // Cuerpo horizontal arqueado de langostino caminando por el fondo
    ctx.fillStyle = '#f2b58b';
    ctx.beginPath();
    ctx.moveTo(10, -2.5); // rostrum / cabeza
    ctx.quadraticCurveTo(3, -5.8, -5, -4.0);
    ctx.quadraticCurveTo(-11, -2.5, -14.5, 0.8);
    ctx.lineTo(-18, -0.6); // abanico caudal
    ctx.lineTo(-17.5, 2.8);
    ctx.quadraticCurveTo(-10, 0.8, -2, -0.4);
    ctx.quadraticCurveTo(5, 0.2, 10, -2.5);
    ctx.closePath();
    ctx.fill();

    // Antenas largas barriendo suavemente por delante y arriba
    ctx.strokeStyle = 'rgba(247, 200, 165, 0.82)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(9, -3.2);
    ctx.quadraticCurveTo(15, -8.5, 1, -10.5 + antWave);
    ctx.moveTo(9.5, -2.2);
    ctx.quadraticCurveTo(16, -4.5, 20, -4.8 - antWave * 0.5);
    ctx.stroke();

    ctx.restore();
  }

  function drawSole(a, t) {
    ctx.save();
    const wave = Math.sin(t * 5.2 + a.phase);
    const y = a.baseY + wave * 1.4;

    ctx.globalAlpha = a.alpha * edgeFade(a.x);
    ctx.translate(a.x, y);
    ctx.scale(a.dir, 1);

    // Lenguado / acedía plano ondulando pegado a la arena
    ctx.fillStyle = '#c9ae79';
    ctx.beginPath();
    ctx.moveTo(15, 0);
    ctx.quadraticCurveTo(5, -4.6 + wave * 0.9, -10, -2.5 - wave * 0.9);
    ctx.lineTo(-16, -3.2 + wave);
    ctx.lineTo(-16, 3.2 + wave);
    ctx.lineTo(-10, 2.5 - wave * 0.6);
    ctx.quadraticCurveTo(5, 4.2 + wave * 0.6, 15, 0);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  function drawLobster(a, t) {
    ctx.save();
    const step = Math.sin(t * 10 + a.phase);
    ctx.globalAlpha = a.alpha * edgeFade(a.x);
    ctx.translate(a.x, a.baseY);
    ctx.scale(a.dir, 1);

    // Antenas largas hacia delante
    ctx.strokeStyle = '#e89d76';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(12, -2.5);
    ctx.quadraticCurveTo(20, -9 + step, 25, -11);
    ctx.moveTo(12, -1.5);
    ctx.quadraticCurveTo(21, -5 - step, 26, -6);
    ctx.stroke();

    // Cuerpo + cola segmentada
    ctx.fillStyle = '#d9845b';
    ctx.beginPath();
    ctx.ellipse(4, -1.5, 9, 3.8, -0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-4, -3.5);
    ctx.lineTo(-15, -1.2);
    ctx.lineTo(-19, -3.5);
    ctx.lineTo(-19, 2.5);
    ctx.lineTo(-15, 1.5);
    ctx.lineTo(-4, 1.8);
    ctx.closePath();
    ctx.fill();

    // Patitas caminando
    ctx.strokeStyle = '#e89d76';
    ctx.lineWidth = 1.15;
    for (let i = 0; i < 4; i++) {
      const k = Math.sin(t * 10 + a.phase + i * 1.3) * 1.4;
      ctx.beginPath();
      ctx.moveTo(8 - i * 3.2, 1.5);
      ctx.lineTo(9 - i * 3.2 + k, 5.5);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawHermitCrab(a, t) {
    ctx.save();
    const bob = Math.abs(Math.sin(t * 9 + a.phase)) * -1.0;
    ctx.globalAlpha = a.alpha * edgeFade(a.x);
    ctx.translate(a.x, a.baseY + bob);
    ctx.scale(a.dir, 1);

    // Concha espiral inclinada
    ctx.fillStyle = '#d7b57d';
    ctx.beginPath();
    ctx.moveTo(-11, -3);
    ctx.quadraticCurveTo(-5, -10.5, 3, -6.5);
    ctx.quadraticCurveTo(5, -1, 1, 1.5);
    ctx.quadraticCurveTo(-6, 2, -11, -3);
    ctx.closePath();
    ctx.fill();

    // Patitas asomando delante
    ctx.strokeStyle = '#e89c6b';
    ctx.lineWidth = 1.25;
    for (let i = 0; i < 3; i++) {
      const k = Math.sin(t * 10 + a.phase + i) * 1.4;
      ctx.beginPath();
      ctx.moveTo(2 + i * 1.4, 0.5);
      ctx.lineTo(5 + i * 1.8 + k, 5);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawBabyGuitarfish(a, t) {
    ctx.save();
    const tail = Math.sin(t * 6.5 + a.phase) * 2.4;
    const y = a.baseY + Math.sin(t * 2.5 + a.phase) * 1.5;

    ctx.globalAlpha = a.alpha * edgeFade(a.x);
    ctx.translate(a.x, y);
    ctx.scale(a.dir, 1);

    // Silueta inconfundible de cría de Glaucostegus cemiculus (hocico en punta + 2 dorsales)
    ctx.fillStyle = '#e4ba6e';
    ctx.beginPath();
    ctx.moveTo(21, 0); // hocico largo en punta
    ctx.quadraticCurveTo(12, -3.8, 3, -4.6);
    ctx.quadraticCurveTo(-4, -4.2, -11, -1.8 + tail * 0.3);
    ctx.lineTo(-22, -0.6 + tail * 0.5);
    ctx.lineTo(-28, -5 + tail);
    ctx.lineTo(-25, 2.5 + tail * 0.6);
    ctx.lineTo(-21, 1.2 + tail * 0.4);
    ctx.quadraticCurveTo(-6, 3.8, 5, 4.4);
    ctx.quadraticCurveTo(13, 3.6, 21, 0);
    ctx.closePath();
    ctx.fill();

    // Dos aletas dorsales en la cola
    ctx.beginPath();
    ctx.moveTo(-7, -2.5);
    ctx.lineTo(-9.5, -7.2);
    ctx.lineTo(-12, -2);
    ctx.moveTo(-14, -1.6);
    ctx.lineTo(-16.5, -5.8);
    ctx.lineTo(-18.5, -1.2);
    ctx.fill();

    ctx.restore();
  }

  function drawEel(a, t) {
    ctx.save();
    ctx.globalAlpha = a.alpha * edgeFade(a.x);
    ctx.translate(a.x, a.baseY);
    ctx.scale(a.dir, 1);

    ctx.strokeStyle = '#7ec9b6';
    ctx.lineCap = 'round';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    for (let i = 0; i <= 14; i++) {
      const px = 16 - i * 3.1;
      const py = Math.sin(t * 6.2 + a.phase - i * 0.55) * (1.8 + i * 0.22);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Aleta dorsal fina a lo largo del lomo
    ctx.strokeStyle = 'rgba(155, 224, 206, 0.5)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 1; i <= 13; i++) {
      const px = 16 - i * 3.1;
      const py = Math.sin(t * 6.2 + a.phase - i * 0.55) * (1.8 + i * 0.22) - 2.6;
      if (i === 1) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawCorvina(m, dir, t) {
    ctx.save();
    const y = m.baseY + Math.sin(t * 2.4 + m.phase) * 2.4;
    const tail = Math.sin(t * 7.2 + m.phase) * 2.2;

    ctx.globalAlpha = m.alpha * edgeFade(m.x);
    ctx.translate(m.x, y);
    ctx.scale(dir * m.scale, m.scale);

    ctx.fillStyle = '#b9dceb';
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.quadraticCurveTo(7, -6.8, -6, -4.8);
    ctx.lineTo(-14, -1.6 + tail * 0.4);
    ctx.lineTo(-20, -6.2 + tail);
    ctx.quadraticCurveTo(-16, tail * 0.4, -20, 6.2 + tail);
    ctx.lineTo(-14, 1.6 + tail * 0.4);
    ctx.quadraticCurveTo(-4, 6.2, 16, 0);
    ctx.closePath();
    ctx.fill();

    // Reflejo dorado lateral (típico de dorada/corvina)
    ctx.strokeStyle = 'rgba(215, 166, 76, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(10, -0.5);
    ctx.quadraticCurveTo(0, -1.5, -10, -0.2);
    ctx.stroke();

    ctx.restore();
  }

  function drawManta(a, t) {
    ctx.save();
    const flap = Math.sin(t * 2.3 + a.phase);
    const y = a.baseY + flap * 3.5;

    ctx.globalAlpha = a.alpha * edgeFade(a.x);
    ctx.translate(a.x, y);
    ctx.scale(a.dir, 1);

    ctx.fillStyle = '#73bfd6';
    // Amplias alas de manta / mobula
    ctx.beginPath();
    ctx.moveTo(17, -2.5);
    ctx.lineTo(14, 0);
    ctx.lineTo(17, 2.5);
    ctx.quadraticCurveTo(6, 7, -3, 18 - flap * 4.5);
    ctx.quadraticCurveTo(-9, 7, -15, 2.2);
    ctx.lineTo(-34, 0.6 + flap * 1.5);
    ctx.lineTo(-15, -2.2);
    ctx.quadraticCurveTo(-9, -7, -3, -18 + flap * 4.5);
    ctx.quadraticCurveTo(6, -7, 17, -2.5);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  function drawNeedlefish(m, dir, t) {
    ctx.save();
    const y = m.renderY !== null && m.renderY !== undefined ? m.renderY : m.baseY + Math.sin(t * 3.2 + m.phase) * 1.4;
    const tail = Math.sin(t * 11 + m.phase) * 1.5;

    ctx.globalAlpha = m.alpha * edgeFade(m.x);
    ctx.translate(m.x, y);
    ctx.scale(dir * m.scale, m.scale);
    if (m.renderPitch !== null && m.renderPitch !== undefined) {
      ctx.rotate(m.renderPitch);
    }

    ctx.fillStyle = '#c5eefc';
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.lineTo(8, -1.4);
    ctx.lineTo(-14, -1.1 + tail * 0.3);
    ctx.lineTo(-20, -4.2 + tail);
    ctx.lineTo(-17, tail * 0.3);
    ctx.lineTo(-20, 4.2 + tail);
    ctx.lineTo(-14, 1.1 + tail * 0.3);
    ctx.lineTo(8, 1.4);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  // ===== FONDO MARINO: ARENA, ROCAS, ALGAS Y BURBUJAS DE AIRE =====

  function drawSeabed(t) {
    ctx.save();
    // Suave línea de arena en la base
    ctx.fillStyle = 'rgba(215, 166, 76, 0.14)';
    ctx.beginPath();
    ctx.moveTo(0, H);
    ctx.lineTo(0, H - 5.5);
    for (let x = 0; x <= W; x += 40) {
      const sy = H - 5 - Math.sin(x * 0.015) * 1.8;
      ctx.lineTo(x, sy);
    }
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();

    // Matas frondosas de Posidonia / vegetación agrupadas junto a las rocas
    for (const clump of seaweeds) {
      for (const b of clump.blades) {
        const sway = Math.sin(t * 1.45 + b.phase) * b.sway;
        const bx = clump.x + b.dx;
        ctx.strokeStyle = b.hue;
        ctx.lineWidth = b.width || 2.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(bx, H - 1);
        ctx.quadraticCurveTo(bx + sway * 0.48, H - b.h * 0.55, bx + sway, H - b.h);
        ctx.stroke();
      }
    }

    // Afloramientos rocosos bien definidos (roca principal + rocas laterales con relieve)
    for (const r of rocks) {
      const drawBoulder = (bx, bw, bh, fillAlpha, rimAlpha) => {
        ctx.fillStyle = `rgba(24, 72, 98, ${fillAlpha})`;
        ctx.beginPath();
        ctx.ellipse(bx, H - 0.5, bw * 0.5, bh, 0, Math.PI, Math.PI * 2);
        ctx.fill();

        // Sombra base para dar volumen
        ctx.fillStyle = `rgba(8, 22, 34, ${fillAlpha * 0.45})`;
        ctx.beginPath();
        ctx.ellipse(bx + bw * 0.08, H - 0.5, bw * 0.44, bh * 0.52, 0, Math.PI, Math.PI * 2);
        ctx.fill();

        // Borde superior iluminado por la luz marina
        ctx.strokeStyle = `rgba(142, 214, 230, ${rimAlpha})`;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.ellipse(bx, H - 0.5, bw * 0.5, bh, 0, Math.PI * 1.08, Math.PI * 1.86);
        ctx.stroke();
      };

      drawBoulder(r.x + r.leftRock.dx, r.leftRock.w, r.leftRock.h, r.alpha * 0.85, 0.24);
      drawBoulder(r.x + r.rightRock.dx, r.rightRock.w, r.rightRock.h, r.alpha * 0.82, 0.22);
      drawBoulder(r.x, r.w, r.h, r.alpha, 0.34);
    }
    ctx.restore();
  }

  function spawnBubble(xOverride = null) {
    const x = xOverride !== null ? xOverride : 24 + Math.random() * (W - 48);
    bubbles.push({
      x,
      y: H - 6 - Math.random() * 8,
      r: 1.2 + Math.random() * 2.2,
      vy: 14 + Math.random() * 16,
      vx: 0,
      phase: Math.random() * Math.PI * 2,
      wobble: 0.4 + Math.random() * 0.8,
      alpha: 0.22 + Math.random() * 0.22,
    });
  }

  function spawnPlungeBubble(x, y, dir, alpha = 0.52) {
    if (bubbles.length > 55) return;
    bubbles.push({
      x,
      y,
      r: 1.1 + Math.random() * 2.4,
      vy: 12 + Math.random() * 14,
      vx: -dir * (6 + Math.random() * 12),
      phase: Math.random() * Math.PI * 2,
      wobble: 0.6 + Math.random() * 0.9,
      alpha,
    });
  }

  function updateAndDrawBubbles(dt, t) {
    if (bubbles.length < 18 && Math.random() < dt * 2.4) {
      spawnBubble();
    }
    ctx.save();
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i];
      b.y -= b.vy * dt;
      if (b.vx) {
        b.x += b.vx * dt;
        b.vx *= 0.94;
      }
      b.x += Math.sin(t * 3.2 + b.phase) * b.wobble * dt * 14;
      if (b.y < -6) {
        bubbles.splice(i, 1);
        continue;
      }
      const fadeTop = Math.min(1, b.y / 14);
      ctx.globalAlpha = b.alpha * fadeTop;
      ctx.strokeStyle = '#c8f1fc';
      ctx.lineWidth = 0.95;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.stroke();

      // Pequeño brillo interior
      ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.beginPath();
      ctx.arc(b.x - b.r * 0.32, b.y - b.r * 0.32, Math.max(0.4, b.r * 0.28), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Sembrar unas pocas burbujas iniciales repartidas
  for (let i = 0; i < 7; i++) {
    spawnBubble();
    bubbles[bubbles.length - 1].y = 14 + Math.random() * (H - 22);
  }

  // Lanzar encuentros iniciales desde ambos lados (incluyendo fauna de fondo) nada más abrir la app
  spawn(pickNextSpecies()); // izquierda -> derecha inmediato
  setTimeout(() => spawn(BOTTOM_SPECIES[Math.floor(Math.random() * BOTTOM_SPECIES.length)]), 280); // fondo derecha -> izquierda
  setTimeout(() => spawn(pickNextSpecies()), 1150); // izquierda -> derecha
  setTimeout(() => spawn(pickNextSpecies()), 2200); // derecha -> izquierda

  let last = performance.now();
  let spawnTimer = 0;
  let nextSpawnGap = 1.6 + Math.random() * 1.4; // 1.6–3.0 s entre apariciones continuas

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
    drawSeabed(t);
    updateAndDrawBubbles(dt, t);

    for (let i = actors.length - 1; i >= 0; i--) {
      const a = actors[i];
      if (a.members) {
        let anyVisible = false;
        for (const m of a.members) {
          m.x += a.dir * m.speed * dt;
          if (m.breachState) updateBreach(m, a.dir, dt);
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
            else if (a.type === 'shrimp') drawShrimp(m, a.dir, t);
            else if (a.type === 'corvina') drawCorvina(m, a.dir, t);
            else if (a.type === 'needlefish') drawNeedlefish(m, a.dir, t);
          }
        }
        if (!anyVisible) actors.splice(i, 1);
      } else {
        a.x += a.dir * a.speed * dt;
        if (a.breachState) updateBreach(a, a.dir, dt);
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
        else if (a.type === 'crab') drawCrab(a, t);
        else if (a.type === 'sole') drawSole(a, t);
        else if (a.type === 'lobster') drawLobster(a, t);
        else if (a.type === 'hermitCrab') drawHermitCrab(a, t);
        else if (a.type === 'babyGuitarfish') drawBabyGuitarfish(a, t);
        else if (a.type === 'eel') drawEel(a, t);
        else if (a.type === 'manta') drawManta(a, t);
      }
    }

    const maxConcurrent = W < 640 ? 4 : 5;
    if (actors.length < maxConcurrent) {
      spawnTimer += dt;
      const gap = actors.length === 0 ? 0.45 : nextSpawnGap;
      if (spawnTimer >= gap) {
        spawnTimer = 0;
        nextSpawnGap = 1.5 + Math.random() * 1.5; // pausa muy corta de 1.5–3.0 s
        spawn(pickNextSpecies());
      }
    } else {
      spawnTimer = 0;
    }

    requestAnimationFrame(loop);
  }

  requestAnimationFrame(loop);
}
