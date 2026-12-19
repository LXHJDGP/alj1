(() => {
  'use strict';

  const { Engine, World, Bodies, Body, Events, Vertices } = window.Matter;

  const W = 440;
  const H = 620;
  const WALL_PAD = 14;
  const FLOOR_Y = H - 16;
  const DANGER_Y = 122;
  const SPAWN_Y = 64;
  const DROP_COOLDOWN = 0.44;
  const SHAKE_COOLDOWN_SEC = 18;
  const MODE_KEY = 'alq_merge_mode_v3';

  // Exact convex hulls computed from each cutout PNG silhouette (normalized [-0.5, 0.5])
  const HULLS = {
    0: [{x:-0.5,y:-0.321},{x:-0.188,y:-0.464},{x:-0.085,y:-0.464},{x:0.442,y:-0.375},{x:0.496,y:-0.286},{x:0.496,y:0.482},{x:-0.482,y:0.482},{x:-0.5,y:0.321}],
    1: [{x:-0.375,y:-0.036},{x:-0.366,y:-0.054},{x:-0.161,y:-0.393},{x:-0.125,y:-0.429},{x:-0.098,y:-0.446},{x:0.103,y:-0.464},{x:0.326,y:-0.304},{x:0.353,y:-0.268},{x:0.371,y:0.196},{x:0.371,y:0.25},{x:0.192,y:0.446},{x:0.013,y:0.482},{x:-0.036,y:0.482},{x:-0.348,y:0.411}],
    2: [{x:-0.5,y:-0.12},{x:-0.446,y:-0.247},{x:-0.339,y:-0.391},{x:-0.232,y:-0.464},{x:0.201,y:-0.482},{x:0.335,y:-0.391},{x:0.46,y:-0.229},{x:0.487,y:0.17},{x:0.362,y:0.369},{x:0.272,y:0.441},{x:0.156,y:0.495},{x:-0.268,y:0.441},{x:-0.357,y:0.369},{x:-0.429,y:0.278}],
    3: [{x:-0.5,y:0},{x:-0.473,y:-0.071},{x:-0.455,y:-0.107},{x:-0.402,y:-0.161},{x:-0.384,y:-0.179},{x:0,y:-0.446},{x:0.054,y:-0.482},{x:0.174,y:-0.482},{x:0.433,y:-0.286},{x:0.487,y:-0.232},{x:0.496,y:-0.214},{x:0.496,y:0.482},{x:-0.241,y:0.482},{x:-0.446,y:0.232}],
    4: [{x:-0.5,y:0},{x:-0.163,y:-0.411},{x:0.005,y:-0.482},{x:0.109,y:-0.482},{x:0.228,y:-0.411},{x:0.495,y:-0.071},{x:0.495,y:0.482},{x:-0.5,y:0.482}],
    8: [{x:-0.444,y:0.464},{x:-0.294,y:-0.125},{x:-0.266,y:-0.214},{x:-0.201,y:-0.411},{x:-0.192,y:-0.429},{x:-0.154,y:-0.464},{x:-0.093,y:-0.464},{x:0.374,y:-0.357},{x:0.467,y:0.196},{x:0.467,y:0.25},{x:0.458,y:0.268},{x:0.421,y:0.304},{x:0.402,y:0.321},{x:0.187,y:0.482}],
  };

  // User's selected 11-tier lineup including pixel AHU checkmark & golden mountain eagle finale!
  const TIERS = [
    { name: '卡了',           shape: 'hull',   r: 20, w: 46,  h: 46,  chamfer: 0,  score: 2,    ring: '#38bdf8', circleSrc: './assets/circle_0.jpg',  cutoutSrc: './assets/cutout_0.png' },
    { name: '乐了',           shape: 'hull',   r: 25, w: 60,  h: 60,  chamfer: 0,  score: 4,    ring: '#f472b6', circleSrc: './assets/circle_1.jpg',  cutoutSrc: './assets/cutout_1.png' },
    { name: '看了',           shape: 'hull',   r: 31, w: 66,  h: 65,  chamfer: 0,  score: 8,    ring: '#06b6d4', circleSrc: './assets/circle_2.jpg',  cutoutSrc: './assets/cutout_2.png' },
    { name: '赢了',           shape: 'hull',   r: 37, w: 80,  h: 80,  chamfer: 0,  score: 16,   ring: '#22c55e', circleSrc: './assets/circle_3.jpg',  cutoutSrc: './assets/cutout_3.png' },
    { name: '老吴！',         shape: 'hull',   r: 43, w: 86,  h: 95,  chamfer: 0,  score: 32,   ring: '#fb7185', circleSrc: './assets/circle_4.jpg',  cutoutSrc: './assets/cutout_4.png' },
    { name: '有点黄',         shape: 'hex',    r: 50, w: 100, h: 100, chamfer: 0,  score: 64,   ring: '#eab308', circleSrc: './assets/circle_5.jpg',  cutoutSrc: './assets/cutout_5.png' },
    { name: '有点绿',         shape: 'oct',    r: 57, w: 114, h: 114, chamfer: 0,  score: 128,  ring: '#16a34a', circleSrc: './assets/circle_6.jpg',  cutoutSrc: './assets/cutout_6.png' },
    { name: '有点红',         shape: 'round',  r: 64, w: 114, h: 114, chamfer: 18, score: 256,  ring: '#e11d48', circleSrc: './assets/circle_7.jpg',  cutoutSrc: './assets/cutout_7.png' },
    { name: '1.7可乐',        shape: 'hull',   r: 72, w: 138, h: 145, chamfer: 0,  score: 512,  ring: '#dc2626', circleSrc: './assets/circle_8.jpg',  cutoutSrc: './assets/cutout_8.png' },
    { name: '吉祥话',         shape: 'round',  r: 82, w: 146, h: 146, chamfer: 16, score: 1024, ring: '#9333ea', circleSrc: './assets/circle_9.jpg',  cutoutSrc: './assets/cutout_9.png' },
    { name: '鹰！击！长！空！', shape: 'banner', r: 94, w: 186, h: 158, chamfer: 18, score: 2048, ring: '#0284c7', circleSrc: './assets/circle_10.jpg', cutoutSrc: './assets/cutout_10.png' },
  ];

  // Preload both sprite sets + build crisp white die-cut sticker outlines for cutout PNGs
  const circleImages = TIERS.map((t) => {
    const img = new Image();
    img.src = t.circleSrc;
    return img;
  });

  const cutoutImages = [];
  const cutoutStickers = [];
  TIERS.forEach((t, idx) => {
    const img = new Image();
    img.src = t.cutoutSrc;
    cutoutImages.push(img);
    cutoutStickers.push(null);

    if (t.shape === 'hull') {
      img.onload = () => {
        const pad = 10;
        const c = document.createElement('canvas');
        c.width = img.naturalWidth + pad * 2;
        c.height = img.naturalHeight + pad * 2;
        const cx = c.getContext('2d');
        // Offscreen white silhouette stamp for vinyl sticker border
        const sil = document.createElement('canvas');
        sil.width = img.naturalWidth;
        sil.height = img.naturalHeight;
        const sx = sil.getContext('2d');
        sx.drawImage(img, 0, 0);
        sx.globalCompositeOperation = 'source-in';
        sx.fillStyle = '#ffffff';
        sx.fillRect(0, 0, sil.width, sil.height);

        const outline = 4.5;
        for (let a = 0; a < 12; a++) {
          const ang = (a / 12) * Math.PI * 2;
          cx.drawImage(sil, pad + Math.cos(ang) * outline, pad + Math.sin(ang) * outline);
        }
        cx.drawImage(img, pad, pad);
        cutoutStickers[idx] = { canvas: c, pad, natW: img.naturalWidth, natH: img.naturalHeight };
      };
    }
  });

  // DOM references
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const scoreEl = document.getElementById('score');
  const bestEl = document.getElementById('best');
  const nextImgEl = document.getElementById('next-img');
  const shakeBtn = document.getElementById('shake-btn');
  const shakeCdEl = document.getElementById('shake-cd');
  const soundBtn = document.getElementById('sound-btn');
  const restartBtn = document.getElementById('restart-btn');
  const retryBtn = document.getElementById('retry-btn');
  const modeCutoutBtn = document.getElementById('mode-cutout');
  const modeCircleBtn = document.getElementById('mode-circle');
  const bgToggleBtn = document.getElementById('bg-toggle');
  const bgImgs = Array.from(document.querySelectorAll('img[data-bg-slot]'));
  const BG_MODE_KEY = 'alq_merge_bg_mode_v2';
  const BG_SETS = {
    illust: [
      './assets/bg_0.jpg',
      './assets/bg_3.jpg',
      './assets/bg_6.jpg',
      './assets/bg_7.jpg',
      './assets/bg_1.jpg',
      './assets/bg_5.jpg',
      './assets/bg_2.jpg',
      './assets/bg_8.jpg',
      './assets/bg_9.jpg',
      './assets/bg_4.jpg',
    ],
    safe: [
      './assets/bg_safe_0.jpg',
      './assets/bg_safe_1.jpg',
      './assets/bg_safe_5.jpg',
      './assets/bg_safe_6.jpg',
      './assets/bg_safe_2.jpg',
      './assets/bg_safe_3.jpg',
      './assets/bg_safe_4.jpg',
      './assets/bg_safe_7.jpg',
      './assets/bg_safe_8.jpg',
      './assets/bg_safe_9.jpg',
    ],
  };
  let bgMode = localStorage.getItem(BG_MODE_KEY) === 'illust' ? 'illust' : 'safe';
  function applyBgMode() {
    const set = BG_SETS[bgMode];
    bgImgs.forEach((img, idx) => {
      if (set[idx]) img.src = set[idx];
    });
    if (bgToggleBtn) {
      bgToggleBtn.textContent = bgMode === 'safe' ? '背景：无AIGC' : '背景：插画（含AIGC内容）';
      bgToggleBtn.classList.toggle('safe', bgMode === 'safe');
    }
  }
  const overlayEl = document.getElementById('gameover-overlay');
  const finalScoreEl = document.getElementById('final-score');
  const modalRecordEl = document.getElementById('modal-record');
  const modalTitleEl = document.getElementById('modal-title');
  const evoListEl = document.getElementById('evo-list');

  // HiDPI canvas scaling
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // Edition mode: 'cutout' (real die-cut silhouettes) | 'circle' (all circles)
  let mode = localStorage.getItem(MODE_KEY) === 'circle' ? 'circle' : 'cutout';
  function bestKey() {
    return mode === 'cutout' ? 'alq_merge_best_cutout_v3' : 'alq_merge_best_circle_v3';
  }

  function renderEvoBar() {
    evoListEl.replaceChildren();
    TIERS.forEach((t, idx) => {
      const item = document.createElement('div');
      item.className = 'evo-item';
      const img = document.createElement('img');
      img.alt = t.name;
      const base = 20 + idx * 1.15;
      if (mode === 'circle') {
        img.src = t.circleSrc;
        img.style.width = `${Math.round(base)}px`;
        img.style.height = `${Math.round(base)}px`;
        img.style.borderRadius = '50%';
        img.style.border = `2px solid ${t.ring}`;
        img.style.background = '#fff';
      } else {
        img.src = t.cutoutSrc;
        const aspect = t.w / t.h;
        img.style.width = `${Math.round(aspect >= 1 ? base * aspect : base)}px`;
        img.style.height = `${Math.round(aspect >= 1 ? base : base / aspect)}px`;
        img.style.background = 'transparent';
        if (t.shape === 'hull') {
          img.style.border = 'none';
          img.style.objectFit = 'contain';
        } else if (t.shape === 'hex') {
          img.style.border = `2px solid ${t.ring}`;
          img.style.clipPath = 'polygon(50% 0%, 93% 25%, 93% 75%, 50% 100%, 7% 75%, 7% 25%)';
        } else if (t.shape === 'oct') {
          img.style.border = `2px solid ${t.ring}`;
          img.style.clipPath = 'polygon(30% 0%, 70% 0%, 100% 30%, 100% 70%, 70% 100%, 30% 100%, 0% 70%, 0% 30%)';
        } else {
          img.style.border = `2px solid ${t.ring}`;
          img.style.borderRadius = '6px';
        }
      }
      const lbl = document.createElement('span');
      lbl.textContent = t.name;
      item.append(img, lbl);
      evoListEl.append(item);
    });
  }

  // Lightweight Web Audio SFX
  let audioCtx = null;
  let soundOn = true;
  function ensureAudio() {
    if (!soundOn) return null;
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
    }
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    return audioCtx;
  }

  function playDropSound() {
    const ac = ensureAudio();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(300, now);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.08);
    g.gain.setValueAtTime(0.08, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  function playMergeSound(tier, combo) {
    const ac = ensureAudio();
    if (!ac) return;
    const now = ac.currentTime;
    const scale = [261.6, 293.7, 329.6, 392.0, 440.0, 523.3, 587.3, 659.3, 784.0, 880.0, 1046.5];
    const base = scale[Math.min(tier, scale.length - 1)] * Math.min(1.35, 1 + (combo - 1) * 0.06);

    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = tier >= 9 ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.26, now + 0.11);
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + (tier >= 10 ? 0.55 : 0.22));
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(now);
    osc.stop(now + (tier >= 10 ? 0.6 : 0.24));

    if (tier >= 10) {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        const o = ac.createOscillator();
        const gg = ac.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(f, now + i * 0.07);
        gg.gain.setValueAtTime(0.001, now + i * 0.07);
        gg.gain.exponentialRampToValueAtTime(0.09, now + i * 0.07 + 0.03);
        gg.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.65);
        o.connect(gg);
        gg.connect(ac.destination);
        o.start(now + i * 0.07);
        o.stop(now + i * 0.07 + 0.7);
      });
    }
  }

  // Matter.js setup
  const engine = Engine.create({
    positionIterations: 8,
    velocityIterations: 6,
  });
  engine.gravity.y = 1.65;

  const wallOpts = { isStatic: true, friction: 0.45, restitution: 0.12 };
  const floorBody = Bodies.rectangle(W / 2, FLOOR_Y + 40, W + 80, 80, wallOpts);
  const leftWall = Bodies.rectangle(WALL_PAD - 40, H / 2, 80, H * 2, wallOpts);
  const rightWall = Bodies.rectangle(W - WALL_PAD + 40, H / 2, 80, H * 2, wallOpts);
  World.add(engine.world, [floorBody, leftWall, rightWall]);

  // Game state
  let pieces = [];
  let pendingMerges = [];
  let particles = [];
  let floaters = [];
  let score = 0;
  let best = Number(localStorage.getItem(bestKey()) || 0);
  let currentTier = 0;
  let nextTier = 1;
  let aimX = W / 2;
  let dropCooldown = 0;
  let gameOver = false;
  let dangerTimer = 0;
  let comboCount = 0;
  let comboTimer = 0;
  let screenShake = 0;
  let shakeCd = 0;
  let wonCrown = false;
  let lastTime = performance.now();

  function randomStarterTier() {
    const r = Math.random();
    if (r < 0.28) return 0;
    if (r < 0.54) return 1;
    if (r < 0.76) return 2;
    if (r < 0.92) return 3;
    return 4;
  }

  function halfWidthOf(tier) {
    const t = TIERS[tier];
    if (mode === 'circle') return t.r;
    return t.shape === 'hex' || t.shape === 'oct' ? t.r : t.w * 0.5;
  }

  function clampAimX(x, tier) {
    const hw = halfWidthOf(tier);
    return Math.max(WALL_PAD + hw + 3, Math.min(W - WALL_PAD - hw - 3, x));
  }

  function createPhysicsBody(x, y, tier) {
    const t = TIERS[tier];
    const common = {
      restitution: mode === 'circle' ? 0.2 : 0.14,
      friction: mode === 'circle' ? 0.22 : 0.44,
      frictionAir: 0.008,
      density: 0.0018,
    };
    let body;
    let offsetX = 0;
    let offsetY = 0;

    if (mode === 'circle') {
      body = Bodies.circle(x, y, t.r, common);
    } else if (t.shape === 'hull' && HULLS[tier]) {
      const scaled = HULLS[tier].map((p) => ({ x: p.x * t.w, y: p.y * t.h }));
      const centre = Vertices.centre(scaled);
      body = Bodies.fromVertices(x, y, [scaled], common, true);
      // Align drawn sprite center with Matter's shifted center-of-mass
      offsetX = -centre.x;
      offsetY = -centre.y;
    } else if (t.shape === 'hex') {
      body = Bodies.polygon(x, y, 6, t.r, { ...common, chamfer: { radius: 4 } });
    } else if (t.shape === 'oct') {
      body = Bodies.polygon(x, y, 8, t.r, { ...common, chamfer: { radius: 5 } });
    } else {
      body = Bodies.rectangle(x, y, t.w, t.h, { ...common, chamfer: { radius: t.chamfer || 14 } });
    }
    return { body, offsetX, offsetY };
  }

  function spawnPiece(x, y, tier, vx = 0, vy = 0, age = 0, scale = 0.78) {
    const { body, offsetX, offsetY } = createPhysicsBody(x, y, tier);
    Body.setAngle(body, (Math.random() - 0.5) * 0.2);
    Body.setVelocity(body, { x: vx, y: vy });
    World.add(engine.world, body);
    const piece = { body, tier, scale, age, merged: false, offsetX, offsetY };
    body.plugin = { piece };
    if (body.parts && body.parts.length > 1) {
      for (const part of body.parts) {
        part.plugin = { piece };
      }
    }
    pieces.push(piece);
    return piece;
  }

  function checkPairsForMerge(pairs) {
    for (const pair of pairs) {
      const pa = pair.bodyA.plugin && pair.bodyA.plugin.piece;
      const pb = pair.bodyB.plugin && pair.bodyB.plugin.piece;
      if (!pa || !pb || pa === pb) continue;
      if (pa.merged || pb.merged) continue;
      if (pa.tier !== pb.tier) continue;
      if (pa.tier >= TIERS.length - 1) continue;
      pa.merged = true;
      pb.merged = true;
      pendingMerges.push([pa, pb]);
    }
  }

  Events.on(engine, 'collisionStart', (e) => checkPairsForMerge(e.pairs));
  Events.on(engine, 'collisionActive', (e) => checkPairsForMerge(e.pairs));

  function updateHud() {
    scoreEl.textContent = String(score);
    if (score > best) {
      best = score;
      try {
        localStorage.setItem(bestKey(), String(best));
      } catch {}
    }
    bestEl.textContent = String(best);

    const nt = TIERS[nextTier];
    nextImgEl.src = mode === 'circle' ? nt.circleSrc : nt.cutoutSrc;
    nextImgEl.style.borderColor = mode === 'cutout' && nt.shape === 'hull' ? 'transparent' : nt.ring;
    nextImgEl.style.background = mode === 'cutout' && nt.shape === 'hull' ? 'transparent' : '#fff';
    nextImgEl.style.borderRadius = mode === 'circle' ? '50%' : nt.shape === 'hull' ? '0' : '7px';
    nextImgEl.style.objectFit = mode === 'cutout' && nt.shape === 'hull' ? 'contain' : 'cover';

    if (shakeCd <= 0) {
      shakeCdEl.textContent = '就绪';
      shakeBtn.disabled = gameOver;
    } else {
      shakeCdEl.textContent = `${Math.ceil(shakeCd)}s`;
      shakeBtn.disabled = true;
    }
  }

  function resetGame() {
    for (const p of pieces) {
      World.remove(engine.world, p.body);
    }
    pieces = [];
    pendingMerges = [];
    particles = [];
    floaters = [];
    score = 0;
    best = Number(localStorage.getItem(bestKey()) || 0);
    dangerTimer = 0;
    comboCount = 0;
    comboTimer = 0;
    screenShake = 0;
    dropCooldown = 0;
    shakeCd = 0;
    gameOver = false;
    wonCrown = false;
    currentTier = randomStarterTier();
    nextTier = randomStarterTier();
    aimX = W / 2;
    overlayEl.hidden = true;
    modeCutoutBtn.classList.toggle('active', mode === 'cutout');
    modeCircleBtn.classList.toggle('active', mode === 'circle');
    renderEvoBar();
    updateHud();
  }

  function setMode(nextMode) {
    if (nextMode === mode) return;
    mode = nextMode;
    try {
      localStorage.setItem(MODE_KEY, mode);
    } catch {}
    resetGame();
  }

  function dropCurrent() {
    if (gameOver || dropCooldown > 0) return;
    const x = clampAimX(aimX, currentTier);
    spawnPiece(x, SPAWN_Y, currentTier, (Math.random() - 0.5) * 0.4, 0.9, 0, 0.96);
    playDropSound();
    dropCooldown = DROP_COOLDOWN;
    currentTier = nextTier;
    nextTier = randomStarterTier();
    aimX = clampAimX(aimX, currentTier);
    updateHud();
  }

  function emitMergeBurst(x, y, tier, color) {
    const count = tier >= 10 ? 38 : 12 + tier * 2;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 75 + Math.random() * (tier >= 10 ? 310 : 190);
      particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 45,
        r: 3 + Math.random() * 5,
        color: i % 3 === 0 ? '#ffffff' : i % 2 === 0 ? color : '#fde047',
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
      });
    }
  }

  function addFloater(x, y, text, color, size = 18) {
    floaters.push({ x, y, text, color, size, life: 0.85, maxLife: 0.85 });
  }

  function triggerShake() {
    if (gameOver || shakeCd > 0) return;
    shakeCd = SHAKE_COOLDOWN_SEC;
    screenShake = 11;
    for (const p of pieces) {
      Body.setVelocity(p.body, {
        x: p.body.velocity.x + (Math.random() - 0.5) * 10,
        y: p.body.velocity.y - (5 + Math.random() * 5),
      });
      Body.setAngularVelocity(p.body, p.body.angularVelocity + (Math.random() - 0.5) * 0.25);
    }
    addFloater(W / 2, H / 2 - 40, '摇一摇！6767', '#2f80d8', 22);
    updateHud();
  }

  function processPendingMerges() {
    if (pendingMerges.length === 0) return;
    const batch = pendingMerges;
    pendingMerges = [];

    for (const [a, b] of batch) {
      World.remove(engine.world, a.body);
      World.remove(engine.world, b.body);
      const next = a.tier + 1;
      const mx = clampAimX((a.body.position.x + b.body.position.x) / 2, next);
      const halfH = mode === 'circle' ? TIERS[next].r : TIERS[next].h * 0.5;
      const my = Math.min(FLOOR_Y - halfH, (a.body.position.y + b.body.position.y) / 2);
      const np = spawnPiece(mx, my, next, 0, -2.8, 0.25, 1.24);
      Body.setAngularVelocity(np.body, (Math.random() - 0.5) * 0.08);

      comboCount = comboTimer > 0 ? comboCount + 1 : 1;
      comboTimer = 1.35;
      const gained = TIERS[next].score * (comboCount >= 2 ? comboCount : 1);
      score += gained;

      emitMergeBurst(mx, my, next, TIERS[next].ring);
      const tag =
        next === TIERS.length - 1
          ? '鹰！击！长！空！'
          : comboCount >= 2
            ? `+${gained}  ${comboCount}连!`
            : `+${gained}`;
      addFloater(
        mx,
        my - halfH * 0.7,
        tag,
        next >= 10 ? '#0284c7' : '#0284c7',
        next >= 10 ? 26 : comboCount >= 2 ? 21 : 17,
      );
      if (next >= 7) screenShake = Math.max(screenShake, next >= 10 ? 12 : 5);
      if (next === TIERS.length - 1 && !wonCrown) wonCrown = true;
      playMergeSound(next, comboCount);
    }
    pieces = pieces.filter((p) => !p.merged);
    updateHud();
  }

  function update(dt) {
    if (dropCooldown > 0) dropCooldown = Math.max(0, dropCooldown - dt);
    if (comboTimer > 0) comboTimer = Math.max(0, comboTimer - dt);
    if (shakeCd > 0) {
      shakeCd = Math.max(0, shakeCd - dt);
      if (Math.ceil(shakeCd * 2) % 2 === 0 || shakeCd === 0) updateHud();
    }
    screenShake *= Math.exp(-dt * 12);

    if (!gameOver) {
      const stepMs = (dt * 1000) / 2;
      Engine.update(engine, stepMs);
      processPendingMerges();
      Engine.update(engine, stepMs);
      processPendingMerges();
    }

    for (const p of pieces) {
      p.age += dt;
      p.scale += (1 - p.scale) * (1 - Math.exp(-dt * 16));
    }

    for (const pt of particles) {
      pt.life -= dt;
      pt.vy += 420 * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
    }
    particles = particles.filter((pt) => pt.life > 0);

    for (const f of floaters) {
      f.life -= dt;
      f.y -= 48 * dt;
    }
    floaters = floaters.filter((f) => f.life > 0);

    if (!gameOver) {
      let over = false;
      for (const p of pieces) {
        if (p.age > 1.35 && p.body.bounds.min.y < DANGER_Y) {
          over = true;
          break;
        }
      }
      if (over) {
        dangerTimer += dt;
        if (dangerTimer >= 2.3) {
          gameOver = true;
          finalScoreEl.textContent = String(score);
          modalRecordEl.textContent = `最高纪录 ${best}`;
          modalTitleEl.textContent = wonCrown ? '鹰！击！长！空！' : '装不下了，绷不住';
          overlayEl.hidden = false;
          updateHud();
        }
      } else {
        dangerTimer = Math.max(0, dangerTimer - dt * 1.8);
      }
    }
  }

  function traceRoundedRect(w, h, rad) {
    const x = -w / 2;
    const y = -h / 2;
    const r = Math.min(rad, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function tracePolygon(sides, radius) {
    ctx.beginPath();
    for (let i = 0; i < sides; i++) {
      const a = ((i + 0.5) / sides) * Math.PI * 2;
      const px = Math.cos(a) * radius;
      const py = Math.sin(a) * radius;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function drawPiece(x, y, tier, angle, scale = 1, alpha = 1, offsetX = 0, offsetY = 0) {
    const t = TIERS[tier];

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(angle);

    if (mode === 'circle') {
      const rr = t.r * scale;
      const img = circleImages[tier];

      ctx.beginPath();
      ctx.arc(0, 3, rr, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
      ctx.fill();

      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, rr, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = '#fff';
      ctx.fillRect(-rr, -rr, rr * 2, rr * 2);
      if (img && img.complete && img.naturalWidth > 0) {
        ctx.drawImage(img, -rr, -rr, rr * 2, rr * 2);
      }
      const sheen = ctx.createRadialGradient(-rr * 0.35, -rr * 0.38, rr * 0.08, 0, 0, rr);
      sheen.addColorStop(0, 'rgba(255,255,255,0.28)');
      sheen.addColorStop(0.55, 'rgba(255,255,255,0)');
      sheen.addColorStop(1, 'rgba(15,23,42,0.08)');
      ctx.fillStyle = sheen;
      ctx.fillRect(-rr, -rr, rr * 2, rr * 2);
      ctx.restore();

      ctx.beginPath();
      ctx.arc(0, 0, rr - 1.2, 0, Math.PI * 2);
      ctx.lineWidth = tier >= 9 ? 4 : 3;
      ctx.strokeStyle = t.ring;
      ctx.stroke();
      ctx.restore();
      return;
    }

    // Cutout / shaped sticker edition
    if (t.shape === 'hull') {
      const dw = t.w * scale;
      const dh = t.h * scale;
      const sticker = cutoutStickers[tier];
      const img = cutoutImages[tier];

      ctx.save();
      ctx.shadowColor = 'rgba(15, 23, 42, 0.22)';
      ctx.shadowBlur = 7;
      ctx.shadowOffsetY = 3;
      if (sticker) {
        const sx = dw / sticker.natW;
        const sy = dh / sticker.natH;
        ctx.drawImage(
          sticker.canvas,
          (-dw / 2) + offsetX * scale - sticker.pad * sx,
          (-dh / 2) + offsetY * scale - sticker.pad * sy,
          dw + sticker.pad * 2 * sx,
          dh + sticker.pad * 2 * sy,
        );
      } else if (img && img.complete && img.naturalWidth > 0) {
        ctx.drawImage(img, -dw / 2 + offsetX * scale, -dh / 2 + offsetY * scale, dw, dh);
      }
      ctx.restore();
      ctx.restore();
      return;
    }

    // Shaped badge cards (hex / oct / round / banner)
    const img = cutoutImages[tier];
    const dw = (t.shape === 'hex' || t.shape === 'oct' ? t.r * 2 : t.w) * scale;
    const dh = (t.shape === 'hex' || t.shape === 'oct' ? t.r * 2 : t.h) * scale;

    const trace = () => {
      if (t.shape === 'hex') tracePolygon(6, t.r * scale);
      else if (t.shape === 'oct') tracePolygon(8, t.r * scale);
      else traceRoundedRect(t.w * scale, t.h * scale, (t.chamfer || 14) * scale);
    };

    ctx.save();
    ctx.translate(0, 3);
    trace();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
    ctx.fill();
    ctx.restore();

    ctx.save();
    trace();
    ctx.clip();
    ctx.fillStyle = '#fff';
    ctx.fillRect(-dw / 2, -dh / 2, dw, dh);
    if (img && img.complete && img.naturalWidth > 0) {
      ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
    }
    ctx.restore();

    trace();
    ctx.lineWidth = tier >= 10 ? 4 : 3;
    ctx.strokeStyle = t.ring;
    ctx.stroke();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.stroke();

    ctx.restore();
  }

  function render() {
    ctx.save();
    ctx.clearRect(0, 0, W, H);

    if (screenShake > 0.2) {
      ctx.translate((Math.random() - 0.5) * screenShake, (Math.random() - 0.5) * screenShake);
    }

    // Clean soft porcelain-blue glass tank
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#fbfdff');
    bg.addColorStop(1, '#eaf2fa');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle frosted glass tank walls & floor
    ctx.fillStyle = 'rgba(186, 216, 245, 0.38)';
    ctx.fillRect(0, 0, WALL_PAD, H);
    ctx.fillRect(W - WALL_PAD, 0, WALL_PAD, H);
    ctx.fillRect(0, FLOOR_Y, W, H - FLOOR_Y);

    ctx.strokeStyle = 'rgba(28, 47, 74, 0.2)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(WALL_PAD, 0);
    ctx.lineTo(WALL_PAD, FLOOR_Y);
    ctx.lineTo(W - WALL_PAD, FLOOR_Y);
    ctx.lineTo(W - WALL_PAD, 0);
    ctx.stroke();

    const dangerRatio = Math.min(1, dangerTimer / 2.3);
    ctx.save();
    ctx.setLineDash([8, 6]);
    ctx.lineWidth = dangerRatio > 0 ? 2.5 : 1.5;
    ctx.strokeStyle =
      dangerRatio > 0
        ? `rgba(239, 68, 68, ${0.45 + Math.sin(performance.now() * 0.02) * 0.35})`
        : 'rgba(148, 163, 184, 0.42)';
    ctx.beginPath();
    ctx.moveTo(WALL_PAD + 2, DANGER_Y);
    ctx.lineTo(W - WALL_PAD - 2, DANGER_Y);
    ctx.stroke();
    ctx.restore();

    if (!gameOver && dropCooldown <= 0) {
      const px = clampAimX(aimX, currentTier);
      const t = TIERS[currentTier];
      let ox = 0;
      let oy = 0;
      if (mode === 'cutout' && t.shape === 'hull' && HULLS[currentTier]) {
        const c = Vertices.centre(HULLS[currentTier].map((p) => ({ x: p.x * t.w, y: p.y * t.h })));
        ox = -c.x;
        oy = -c.y;
      }
      ctx.save();
      ctx.setLineDash([4, 6]);
      ctx.strokeStyle = 'rgba(2, 132, 199, 0.32)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(px, SPAWN_Y + (mode === 'circle' ? t.r : t.h * 0.42));
      ctx.lineTo(px, FLOOR_Y);
      ctx.stroke();
      ctx.restore();

      drawPiece(px, SPAWN_Y, currentTier, 0, 1, 0.96, ox, oy);
    }

    for (const p of pieces) {
      drawPiece(p.body.position.x, p.body.position.y, p.tier, p.body.angle, p.scale, 1, p.offsetX, p.offsetY);
    }

    for (const pt of particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (const f of floaters) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
      ctx.font = `800 ${f.size}px "Segoe UI", "Microsoft YaHei", sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }

    ctx.restore();
  }

  function loop(now) {
    const dt = Math.min((now - lastTime) / 1000, 0.04);
    lastTime = now;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  function clientToX(clientX) {
    const rect = canvas.getBoundingClientRect();
    return ((clientX - rect.left) / rect.width) * W;
  }

  let pointerActive = false;
  canvas.addEventListener('pointerdown', (e) => {
    pointerActive = true;
    aimX = clampAimX(clientToX(e.clientX), currentTier);
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    aimX = clampAimX(clientToX(e.clientX), currentTier);
  });
  canvas.addEventListener('pointerup', (e) => {
    if (!pointerActive) return;
    pointerActive = false;
    aimX = clampAimX(clientToX(e.clientX), currentTier);
    dropCurrent();
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
      aimX = clampAimX(aimX - 20, currentTier);
    } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
      aimX = clampAimX(aimX + 20, currentTier);
    } else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      dropCurrent();
    }
  });

  modeCutoutBtn.addEventListener('click', () => setMode('cutout'));
  modeCircleBtn.addEventListener('click', () => setMode('circle'));
  if (bgToggleBtn) {
    bgToggleBtn.addEventListener('click', () => {
      bgMode = bgMode === 'safe' ? 'illust' : 'safe';
      try {
        localStorage.setItem(BG_MODE_KEY, bgMode);
      } catch {}
      applyBgMode();
    });
  }
  applyBgMode();
  shakeBtn.addEventListener('click', triggerShake);
  soundBtn.addEventListener('click', () => {
    soundOn = !soundOn;
    soundBtn.textContent = soundOn ? '音效：开' : '音效：关';
  });
  restartBtn.addEventListener('click', resetGame);
  retryBtn.addEventListener('click', resetGame);

  resetGame();
  requestAnimationFrame(loop);
})();
