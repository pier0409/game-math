/**
 * ============================================================
 * canvas.js — Canvas Animation Engine
 * Math Space Adventure
 * ============================================================
 * Renders the animated space background:
 *   • Twinkling stars
 *   • Floating background planets
 *   • Moving meteors
 *   • Nebula glow layers
 * ============================================================
 */

const CanvasEngine = (() => {

  let canvas, ctx;
  let stars   = [];
  let meteors = [];
  let bgPlanets = [];
  let rafId   = null;
  let lastMeteorTime = 0;
  let time = 0;

  /* ────────────────────────────────────────────
     INIT
  ──────────────────────────────────────────── */
  function init(canvasEl) {
    canvas = canvasEl;
    ctx    = canvas.getContext('2d');

    resize();
    window.addEventListener('resize', resize);

    initStars();
    initBgPlanets();

    start();
  }

  function resize() {
    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;
    initStars();
    initBgPlanets();
  }

  function start() {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(loop);
  }

  function stop() {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
  }

  /* ────────────────────────────────────────────
     STARS
  ──────────────────────────────────────────── */
  function initStars() {
    stars = [];
    const density = Math.floor((canvas.width * canvas.height) / 3800);
    for (let i = 0; i < density; i++) {
      stars.push({
        x:     Math.random() * canvas.width,
        y:     Math.random() * canvas.height,
        r:     Math.random() * 1.8 + 0.2,
        alpha: Math.random(),
        speed: Math.random() * 0.025 + 0.005,
        phase: Math.random() * Math.PI * 2,
        color: pickStarColor(),
      });
    }
  }

  function pickStarColor() {
    const palette = [
      'rgba(255,255,255,',
      'rgba(180,220,255,',
      'rgba(255,240,200,',
      'rgba(200,180,255,',
    ];
    return palette[Math.floor(Math.random() * palette.length)];
  }

  function drawStars(t) {
    stars.forEach(s => {
      const a = 0.25 + 0.75 * Math.abs(Math.sin(t * s.speed + s.phase));
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = s.color + a + ')';
      ctx.fill();
    });
  }

  /* ────────────────────────────────────────────
     BACKGROUND PLANETS
  ──────────────────────────────────────────── */
  function initBgPlanets() {
    bgPlanets = [
      {
        x: canvas.width * 0.12,
        y: canvas.height * 0.18,
        r: 28, baseY: canvas.height * 0.18,
        color: '#9e9e9e', glow: '#bdbdbd',
        floatAmp: 10, floatSpeed: 0.0004, floatOff: 0,
      },
      {
        x: canvas.width * 0.88,
        y: canvas.height * 0.72,
        r: 36, baseY: canvas.height * 0.72,
        color: '#c8966b', glow: '#e0aa70',
        floatAmp: 8, floatSpeed: 0.0003, floatOff: 1.2,
      },
      {
        x: canvas.width * 0.5,
        y: canvas.height * 0.9,
        r: 22, baseY: canvas.height * 0.9,
        color: '#1a6e91', glow: '#4fc3f7',
        floatAmp: 6, floatSpeed: 0.0005, floatOff: 2.5,
      },
    ];
  }

  function drawBgPlanets(t) {
    bgPlanets.forEach(p => {
      const fy = p.baseY + Math.sin(t * p.floatSpeed * 1000 + p.floatOff) * p.floatAmp;

      // Outer glow
      const grd = ctx.createRadialGradient(p.x, fy, 0, p.x, fy, p.r * 2.8);
      grd.addColorStop(0, hexToRgba(p.glow, 0.18));
      grd.addColorStop(1, 'transparent');
      ctx.fillStyle = grd;
      ctx.beginPath();
      ctx.arc(p.x, fy, p.r * 2.8, 0, Math.PI * 2);
      ctx.fill();

      // Planet body
      const bodyGrd = ctx.createRadialGradient(
        p.x - p.r * 0.3, fy - p.r * 0.3, p.r * 0.05,
        p.x, fy, p.r
      );
      bodyGrd.addColorStop(0, lightenHex(p.color, 50));
      bodyGrd.addColorStop(0.6, p.color);
      bodyGrd.addColorStop(1, darkenHex(p.color, 40));
      ctx.beginPath();
      ctx.arc(p.x, fy, p.r, 0, Math.PI * 2);
      ctx.fillStyle = bodyGrd;
      ctx.fill();
    });
  }

  /* ────────────────────────────────────────────
     METEORS
  ──────────────────────────────────────────── */
  function spawnMeteor() {
    meteors.push({
      x:     Math.random() * canvas.width * 0.8 + canvas.width * 0.1,
      y:     -15,
      vx:    (Math.random() - 0.4) * 2.5,
      vy:    2.5 + Math.random() * 3,
      len:   40 + Math.random() * 70,
      alpha: 0.9,
      r:     Math.random() * 1.5 + 0.5,
    });
  }

  function drawMeteors() {
    meteors = meteors.filter(m => m.y < canvas.height + 30 && m.alpha > 0.04);
    meteors.forEach(m => {
      ctx.save();
      const grad = ctx.createLinearGradient(
        m.x, m.y,
        m.x - m.vx * m.len * 0.4, m.y - m.vy * m.len * 0.4
      );
      grad.addColorStop(0,   `rgba(220,240,255,${m.alpha})`);
      grad.addColorStop(0.5, `rgba(180,210,255,${m.alpha * 0.5})`);
      grad.addColorStop(1,   'transparent');
      ctx.strokeStyle = grad;
      ctx.lineWidth   = m.r;
      ctx.lineCap     = 'round';
      ctx.beginPath();
      ctx.moveTo(m.x, m.y);
      ctx.lineTo(m.x - m.vx * m.len * 0.4, m.y - m.vy * m.len * 0.4);
      ctx.stroke();
      ctx.restore();

      m.x     += m.vx;
      m.y     += m.vy;
      m.alpha -= 0.012;
    });
  }

  /* ────────────────────────────────────────────
     NEBULA BACKGROUND
  ──────────────────────────────────────────── */
  function drawNebula() {
    // Deep space base
    ctx.fillStyle = '#020818';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Nebula blobs
    const nebulaPoints = [
      { x: canvas.width * 0.25, y: canvas.height * 0.35, r: canvas.width * 0.45, c: 'rgba(15,0,50,0.55)'  },
      { x: canvas.width * 0.78, y: canvas.height * 0.60, r: canvas.width * 0.38, c: 'rgba(0,20,45,0.50)'  },
      { x: canvas.width * 0.50, y: canvas.height * 0.80, r: canvas.width * 0.30, c: 'rgba(5,15,40,0.40)'  },
    ];
    nebulaPoints.forEach(n => {
      const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
      g.addColorStop(0, n.c);
      g.addColorStop(1, 'transparent');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    });
  }

  /* ────────────────────────────────────────────
     MAIN LOOP
  ──────────────────────────────────────────── */
  function loop(timestamp) {
    time = timestamp;

    drawNebula();
    drawBgPlanets(timestamp);
    drawStars(timestamp / 1000);
    drawMeteors();

    // Spawn meteor every 2–5 seconds
    if (timestamp - lastMeteorTime > 2000 + Math.random() * 3000) {
      spawnMeteor();
      lastMeteorTime = timestamp;
    }

    rafId = requestAnimationFrame(loop);
  }

  /* ────────────────────────────────────────────
     COLOR HELPERS
  ──────────────────────────────────────────── */
  function hexToRgba(hex, alpha) {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r},${g},${b},${alpha})`;
  }

  function lightenHex(hex, amt) {
    const r = Math.min(255, parseInt(hex.slice(1,3),16) + amt);
    const g = Math.min(255, parseInt(hex.slice(3,5),16) + amt);
    const b = Math.min(255, parseInt(hex.slice(5,7),16) + amt);
    return `rgb(${r},${g},${b})`;
  }

  function darkenHex(hex, amt) {
    const r = Math.max(0, parseInt(hex.slice(1,3),16) - amt);
    const g = Math.max(0, parseInt(hex.slice(3,5),16) - amt);
    const b = Math.max(0, parseInt(hex.slice(5,7),16) - amt);
    return `rgb(${r},${g},${b})`;
  }

  /* ────────────────────────────────────────────
     ROCKET TRANSITION CANVAS EFFECT
     Draws a brief rocket streaking across screen
  ──────────────────────────────────────────── */
  function rocketTrail(onDone) {
    let progress = 0;
    const DURATION = 1400;
    let start = null;

    function frame(ts) {
      if (!start) start = ts;
      progress = (ts - start) / DURATION;

      // Rocket position (ease in-out)
      const ease = progress < 0.5
        ? 2 * progress * progress
        : -1 + (4 - 2 * progress) * progress;

      const rx = -80 + ease * (canvas.width + 160);
      const ry = canvas.height * 0.5;

      // Draw trail
      ctx.save();
      const trailLen = 80;
      const trailGrd = ctx.createLinearGradient(rx - trailLen, ry, rx, ry);
      trailGrd.addColorStop(0, 'transparent');
      trailGrd.addColorStop(1, 'rgba(255,120,30,0.7)');
      ctx.strokeStyle = trailGrd;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(rx - trailLen, ry);
      ctx.lineTo(rx, ry);
      ctx.stroke();

      // Rocket emoji via fillText
      ctx.font = '2.4rem serif';
      ctx.fillText('🚀', rx - 20, ry + 12);
      ctx.restore();

      if (progress < 1) {
        requestAnimationFrame(frame);
      } else {
        if (onDone) onDone();
      }
    }
    requestAnimationFrame(frame);
  }

  /* ────────────────────────────────────────────
     PUBLIC API
  ──────────────────────────────────────────── */
  return { init, resize, start, stop, rocketTrail };

})();