/* =====================================================================
   Happy New Year, Ishqi — Five Interactive Worlds & Celebration Engine
   ===================================================================== */
(() => {
  'use strict';

  const DPR = Math.min(window.devicePixelRatio || 1, 2);
  const REDUCED_MOTION = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const LANDMARKS = window.ISHQI_LANDMARKS || {
    eyeLeft: { x: 0.402, y: 0.232 },
    eyeRight: { x: 0.542, y: 0.211 },
    smileCenter: { x: 0.491, y: 0.356 },
    faceCenter: { x: 0.48, y: 0.275 },
  };

  /* -------------------------------------------------------------------
     Helpers: Visibility Observer, Image Loader, Toast, Soft Audio Chimes
     ------------------------------------------------------------------- */
  const visibleMap = new WeakMap();
  const visObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        visibleMap.set(entry.target, entry.isIntersecting);
        if (entry.isIntersecting && typeof entry.target.__onVisible === 'function') {
          entry.target.__onVisible();
        }
      }
    },
    { threshold: 0.08 }
  );

  function observeSection(el, onVisible) {
    if (!el) return;
    if (onVisible) el.__onVisible = onVisible;
    visibleMap.set(el, true);
    visObserver.observe(el);
  }

  function isVisible(el) {
    return el ? visibleMap.get(el) !== false : false;
  }

  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('wish-toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 4200);
  }

  /* Navigation active pill spy */
  function initNavSpy() {
    const pills = Array.from(document.querySelectorAll('.nav-pill'));
    const sections = pills
      .map((p) => document.getElementById(p.dataset.section))
      .filter(Boolean);

    const spy = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const id = entry.target.id;
            pills.forEach((p) => {
              const active = p.dataset.section === id;
              p.classList.toggle('active', active);
              if (active) {
                p.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
              }
            });
          }
        }
      },
      { rootMargin: '-38% 0px -50% 0px', threshold: 0.01 }
    );
    sections.forEach((s) => spy.observe(s));
  }

  /* Ambient gentle pentatonic chimes (Web Audio API — zero external MP3) */
  function initAmbientAudio() {
    const btn = document.getElementById('audio-toggle');
    if (!btn) return;
    let ctx = null;
    let timer = null;
    let playing = false;
    // Warm F-major / D-minor pentatonic frequencies (music box feel)
    const scale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99];
    const melody = [4, 2, 5, 6, 4, 1, 3, 2, 5, 7, 6, 4, 2, 3, 0, 2];
    let step = 0;

    function playChime() {
      if (!ctx || !playing) return;
      const now = ctx.currentTime;
      const noteFreq = scale[melody[step % melody.length]];
      step++;

      const osc = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(noteFreq, now);
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(noteFreq * 2, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1600, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.045, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.4);

      osc.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc2.start(now);
      osc.stop(now + 3.6);
      osc2.stop(now + 3.6);
    }

    btn.addEventListener('click', () => {
      if (!ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        ctx = new AudioCtx();
      }
      if (ctx.state === 'suspended') ctx.resume();
      playing = !playing;
      btn.classList.toggle('playing', playing);
      btn.setAttribute('aria-pressed', String(playing));
      if (playing) {
        playChime();
        timer = setInterval(playChime, 1350);
      } else {
        clearInterval(timer);
      }
    });
  }

  /* -------------------------------------------------------------------
     Global Petal Shower & Celebration Heart Fireworks Overlay
     ------------------------------------------------------------------- */
  const overlayCanvas = document.getElementById('overlay-confetti');
  const overlayCtx = overlayCanvas ? overlayCanvas.getContext('2d') : null;
  let overlayParticles = [];
  let overlayRaf = null;

  function resizeOverlay() {
    if (!overlayCanvas) return;
    overlayCanvas.width = Math.floor(window.innerWidth * DPR);
    overlayCanvas.height = Math.floor(window.innerHeight * DPR);
    overlayCanvas.style.width = window.innerWidth + 'px';
    overlayCanvas.style.height = window.innerHeight + 'px';
    if (overlayCtx) overlayCtx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  resizeOverlay();
  window.addEventListener('resize', resizeOverlay);

  function triggerPetalShower(count = 75) {
    if (!overlayCtx) return;
    const w = window.innerWidth;
    const colors = ['#f6d38b', '#ffeab3', '#f48fb1', '#e8a2ff', '#ffd1dc'];
    for (let i = 0; i < count; i++) {
      overlayParticles.push({
        kind: 'petal',
        x: Math.random() * w,
        y: -20 - Math.random() * 160,
        vx: (Math.random() - 0.5) * 1.4,
        vy: 1.4 + Math.random() * 2.2,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.08,
        size: 5 + Math.random() * 7,
        alpha: 0.92,
        color: colors[i % colors.length],
        life: 0,
        maxLife: 240 + Math.random() * 160,
      });
    }
    startOverlayLoop();
  }

  function triggerOverlayHeartFireworks(bursts = 3) {
    if (!overlayCtx) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const palettes = [
      ['#ffe5a0', '#f6d38b', '#ff9ec0'],
      ['#f48fb1', '#c084fc', '#fff1f6'],
      ['#ffd98a', '#f9a8d4', '#e0b3ff'],
    ];
    for (let b = 0; b < bursts; b++) {
      const cx = w * (0.24 + 0.52 * (b / Math.max(1, bursts - 1)));
      const cy = h * (0.28 + Math.random() * 0.24);
      const pal = palettes[b % palettes.length];
      const n = 58;
      for (let i = 0; i < n; i++) {
        const t = (i / n) * Math.PI * 2;
        const hx = 16 * Math.pow(Math.sin(t), 3);
        const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
        const speed = 0.22 + Math.random() * 0.06;
        overlayParticles.push({
          kind: 'spark',
          x: cx,
          y: cy,
          vx: hx * speed,
          vy: hy * speed,
          size: 2.2 + Math.random() * 2.2,
          alpha: 1,
          color: pal[i % pal.length],
          life: 0,
          maxLife: 88 + Math.random() * 35,
        });
      }
    }
    startOverlayLoop();
  }

  function startOverlayLoop() {
    if (overlayRaf) return;
    const tick = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      overlayCtx.clearRect(0, 0, w, h);
      for (let i = overlayParticles.length - 1; i >= 0; i--) {
        const p = overlayParticles[i];
        p.life++;
        if (p.life >= p.maxLife || p.y > h + 40) {
          overlayParticles.splice(i, 1);
          continue;
        }
        const fade = 1 - p.life / p.maxLife;
        if (p.kind === 'petal') {
          p.x += p.vx + Math.sin(p.life * 0.04) * 0.7;
          p.y += p.vy;
          p.rot += p.vrot;
          overlayCtx.save();
          overlayCtx.translate(p.x, p.y);
          overlayCtx.rotate(p.rot);
          overlayCtx.globalAlpha = fade * p.alpha;
          overlayCtx.fillStyle = p.color;
          overlayCtx.shadowColor = p.color;
          overlayCtx.shadowBlur = 8;
          overlayCtx.beginPath();
          overlayCtx.ellipse(0, 0, p.size, p.size * 0.52, 0, 0, Math.PI * 2);
          overlayCtx.fill();
          overlayCtx.restore();
        } else {
          p.x += p.vx;
          p.y += p.vy;
          p.vx *= 0.975;
          p.vy = p.vy * 0.975 + 0.045;
          overlayCtx.save();
          overlayCtx.globalAlpha = fade;
          overlayCtx.fillStyle = p.color;
          overlayCtx.shadowColor = p.color;
          overlayCtx.shadowBlur = 12;
          overlayCtx.beginPath();
          overlayCtx.arc(p.x, p.y, p.size * (0.4 + fade * 0.6), 0, Math.PI * 2);
          overlayCtx.fill();
          overlayCtx.restore();
        }
      }
      if (overlayParticles.length > 0) {
        overlayRaf = requestAnimationFrame(tick);
      } else {
        overlayRaf = null;
      }
    };
    overlayRaf = requestAnimationFrame(tick);
  }

  /* -------------------------------------------------------------------
     HERO: Starlight, Sky Lanterns, Heart Fireworks & 2027 Countdown
     ------------------------------------------------------------------- */
  function initHero() {
    const section = document.getElementById('hero');
    const canvas = document.getElementById('hero-canvas');
    if (!section || !canvas) return;
    const ctx = canvas.getContext('2d');
    observeSection(section);

    let w = 0, h = 0;
    const stars = [];
    const lanterns = [];
    const rockets = [];
    const sparks = [];

    function resize() {
      w = canvas.clientWidth || window.innerWidth;
      h = canvas.clientHeight || window.innerHeight;
      canvas.width = Math.floor(w * DPR);
      canvas.height = Math.floor(h * DPR);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

      stars.length = 0;
      const sc = Math.min(200, Math.floor((w * h) / 6200));
      for (let i = 0; i < sc; i++) {
        stars.push({
          x: Math.random() * w,
          y: Math.random() * h * 0.85,
          r: 0.6 + Math.random() * 1.6,
          phase: Math.random() * Math.PI * 2,
          speed: 0.008 + Math.random() * 0.02,
          tint: Math.random() > 0.7 ? '#ffd6e6' : Math.random() > 0.4 ? '#fff3cf' : '#e6d8ff',
        });
      }

      lanterns.length = 0;
      for (let i = 0; i < 16; i++) {
        lanterns.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vy: 0.16 + Math.random() * 0.25,
          drift: Math.random() * Math.PI * 2,
          size: 5 + Math.random() * 7,
          alpha: 0.22 + Math.random() * 0.35,
        });
      }
    }
    resize();
    window.addEventListener('resize', resize);

    const palettes = [
      ['#ffe6a7', '#f6d38b', '#ffb5cc'],
      ['#f48fb1', '#e879f9', '#fff0f6'],
      ['#ffd180', '#ff80ab', '#c084fc'],
      ['#fff5d6', '#fcd34d', '#f9a8d4'],
    ];

    function burst(cx, cy, heartShape = false) {
      const pal = palettes[Math.floor(Math.random() * palettes.length)];
      if (heartShape) {
        const count = 68;
        for (let i = 0; i < count; i++) {
          const t = (i / count) * Math.PI * 2;
          const hx = 16 * Math.pow(Math.sin(t), 3);
          const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
          const spd = 0.2 + Math.random() * 0.07;
          sparks.push({
            x: cx,
            y: cy,
            vx: hx * spd,
            vy: hy * spd,
            life: 0,
            maxLife: 88 + Math.random() * 34,
            size: 1.9 + Math.random() * 1.9,
            color: pal[i % pal.length],
          });
        }
      } else {
        const count = 56;
        for (let i = 0; i < count; i++) {
          const ang = (i / count) * Math.PI * 2 + Math.random() * 0.14;
          const spd = 1.4 + Math.random() * 3.1;
          sparks.push({
            x: cx,
            y: cy,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            life: 0,
            maxLife: 64 + Math.random() * 36,
            size: 1.5 + Math.random() * 1.8,
            color: pal[i % pal.length],
          });
        }
      }
    }

    function launchRocket(tx, ty, heart = Math.random() < 0.45) {
      const x = tx !== undefined ? tx : w * (0.14 + Math.random() * 0.72);
      const targetY = ty !== undefined ? ty : h * (0.16 + Math.random() * 0.34);
      rockets.push({
        x,
        y: h + 12,
        targetY,
        vy: -(5.4 + Math.random() * 2.2),
        heart,
        color: '#ffe6ad',
      });
    }

    function grandFinale() {
      for (let i = 0; i < 6; i++) {
        setTimeout(() => {
          launchRocket(w * (0.15 + i * 0.14), h * (0.18 + (i % 2) * 0.16), i % 2 === 0);
        }, i * 210);
      }
    }

    canvas.addEventListener('pointerdown', (e) => {
      const rect = canvas.getBoundingClientRect();
      const cx = e.clientX - rect.left;
      const cy = e.clientY - rect.top;
      burst(cx, cy, true);
    });

    const btn = document.getElementById('launch-fireworks-btn');
    if (btn) {
      btn.addEventListener('click', () => {
        grandFinale();
        showToast('Every spark in this sky is a wish for your smile, Ishqi ✨');
      });
    }

    // Countdown to 2027-01-01T00:00:00 local time
    const targetDate = new Date(2027, 0, 1, 0, 0, 0);
    const cdLabel = document.getElementById('countdown-label');
    const cdTimer = document.getElementById('countdown-timer');
    let celebrated2027 = false;

    function updateCountdown() {
      if (!cdLabel || !cdTimer) return;
      const now = new Date();
      const diff = targetDate.getTime() - now.getTime();
      if (diff <= 0) {
        cdLabel.textContent = 'Welcome to 2027, My Love — Every second of this new year carries a wish for your smile ✨';
        cdTimer.textContent = '2027 ♥';
        if (!celebrated2027) {
          celebrated2027 = true;
          grandFinale();
        }
      } else {
        const hrs = Math.floor(diff / 3600000);
        const mins = Math.floor((diff % 3600000) / 60000);
        const secs = Math.floor((diff % 60000) / 1000);
        const pad = (n) => String(n).padStart(2, '0');
        cdLabel.textContent = 'Counting down the final moments to 2027 with you…';
        cdTimer.textContent = `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
      }
    }
    updateCountdown();
    setInterval(updateCountdown, 1000);

    // Initial celebratory burst
    setTimeout(() => burst(w * 0.28, h * 0.26, true), 450);
    setTimeout(() => burst(w * 0.72, h * 0.24, false), 950);

    let frame = 0;
    function loop() {
      requestAnimationFrame(loop);
      if (!isVisible(section)) return;
      frame++;

      ctx.fillStyle = 'rgba(4, 3, 10, 0.22)';
      ctx.fillRect(0, 0, w, h);

      // Twinkling stars
      for (const s of stars) {
        s.phase += s.speed;
        const a = 0.28 + 0.65 * (0.5 + 0.5 * Math.sin(s.phase));
        ctx.globalAlpha = a;
        ctx.fillStyle = s.tint;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Floating warm sky lanterns
      for (const l of lanterns) {
        l.y -= l.vy;
        l.drift += 0.01;
        l.x += Math.sin(l.drift) * 0.25;
        if (l.y < -30) {
          l.y = h + 24;
          l.x = Math.random() * w;
        }
        const grad = ctx.createRadialGradient(l.x, l.y, 1, l.x, l.y, l.size * 2.4);
        grad.addColorStop(0, `rgba(255, 226, 155, ${l.alpha})`);
        grad.addColorStop(0.5, `rgba(244, 143, 177, ${l.alpha * 0.35})`);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(l.x, l.y, l.size * 2.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(255, 240, 200, ${l.alpha * 1.4})`;
        ctx.fillRect(l.x - l.size * 0.28, l.y - l.size * 0.36, l.size * 0.56, l.size * 0.72);
      }

      // Auto-launch fireworks gently
      if (!REDUCED_MOTION && frame % 125 === 0) {
        launchRocket();
      }

      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.y += r.vy;
        ctx.fillStyle = r.color;
        ctx.beginPath();
        ctx.arc(r.x, r.y, 2.2, 0, Math.PI * 2);
        ctx.fill();
        if (r.y <= r.targetY) {
          burst(r.x, r.y, r.heart);
          rockets.splice(i, 1);
        }
      }

      for (let i = sparks.length - 1; i >= 0; i--) {
        const p = sparks[i];
        p.life++;
        if (p.life >= p.maxLife) {
          sparks.splice(i, 1);
          continue;
        }
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.978;
        p.vy = p.vy * 0.978 + 0.032;
        const a = 1 - p.life / p.maxLife;
        ctx.globalAlpha = a;
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.4 + a * 0.6), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;
    }
    loop();

    return { grandFinale };
  }

  /* -------------------------------------------------------------------
     CHAPTER I: "A Garden That Never Wilts" (Three.js 3D Meadow)
     ------------------------------------------------------------------- */
  function initGarden() {
    const section = document.getElementById('garden');
    const canvas = document.getElementById('garden-canvas');
    if (!section || !canvas) return;
    observeSection(section);

    const timeButtons = Array.from(document.querySelectorAll('[data-garden-time]'));
    const slider = document.getElementById('garden-slider');
    const clockEl = document.getElementById('garden-clock');
    const phaseEl = document.getElementById('garden-phase');
    const dedEl = document.getElementById('garden-dedication');
    const firefliesBtn = document.getElementById('garden-fireflies-btn');

    let targetT = 0.0;
    let currentT = 0.0;
    let fireflyHeartBoost = 0;
    let manualMode = false;
    let autoDir = 1;

    function updateTimeLabels(t) {
      const totalMins = Math.round(lerp(19 * 60 + 21, 20 * 60 + 45, t));
      const hh = Math.floor(totalMins / 60);
      const mm = totalMins % 60;
      if (clockEl) clockEl.textContent = `${hh}:${String(mm).padStart(2, '0')}`;
      if (phaseEl) {
        phaseEl.textContent = t < 0.34 ? 'Sunset' : t < 0.72 ? 'Moonrise' : 'Starry Night';
      }
      if (dedEl) {
        dedEl.classList.toggle('visible', t > 0.78 || fireflyHeartBoost > 0.4);
      }
      timeButtons.forEach((b) => {
        const bt = parseFloat(b.dataset.gardenTime);
        b.classList.toggle('active', Math.abs(bt - t) < 0.22);
      });
    }

    timeButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        manualMode = true;
        targetT = parseFloat(btn.dataset.gardenTime);
        if (slider) slider.value = String(Math.round(targetT * 100));
        if (targetT < 0.8) fireflyHeartBoost = 0;
        updateTimeLabels(targetT);
      });
    });

    if (slider) {
      slider.addEventListener('input', () => {
        manualMode = true;
        targetT = parseFloat(slider.value) / 100;
        updateTimeLabels(targetT);
      });
    }

    if (firefliesBtn) {
      firefliesBtn.addEventListener('click', () => {
        manualMode = true;
        targetT = 1.0;
        fireflyHeartBoost = 1.0;
        if (slider) slider.value = '100';
        updateTimeLabels(1.0);
        showToast('For you, Ishqi — a garden that never wilts 🌸');
      });
    }

    if (!window.THREE) {
      // Fallback 2D poetic meadow if CDN blocked
      const ctx = canvas.getContext('2d');
      const resize2D = () => {
        canvas.width = Math.floor(canvas.clientWidth * DPR);
        canvas.height = Math.floor(canvas.clientHeight * DPR);
        ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      };
      resize2D();
      window.addEventListener('resize', resize2D);
      const draw = () => {
        requestAnimationFrame(draw);
        if (!isVisible(section)) return;
        const w = canvas.clientWidth, h = canvas.clientHeight;
        currentT = lerp(currentT, targetT, 0.05);
        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, currentT > 0.6 ? '#070a1c' : '#2e1635');
        g.addColorStop(0.6, currentT > 0.6 ? '#151c3c' : '#d9835b');
        g.addColorStop(1, '#0c1f16');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        updateTimeLabels(currentT);
      };
      draw();
      return;
    }

    const THREE = window.THREE;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    const scene = new THREE.Scene();
    const fog = new THREE.FogExp2(0xd88864, 0.022);
    scene.fog = fog;

    const camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 180);
    camera.position.set(0, 3.6, 15);

    // Sky dome gradient shader
    const skyGeo = new THREE.SphereGeometry(95, 24, 16);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: {
        uTop: { value: new THREE.Color('#2c214a') },
        uMid: { value: new THREE.Color('#d97b5d') },
        uBot: { value: new THREE.Color('#ffd391') },
        uNight: { value: 0.0 },
      },
      vertexShader: `
        varying vec3 vPos;
        void main() {
          vPos = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uTop;
        uniform vec3 uMid;
        uniform vec3 uBot;
        varying vec3 vPos;
        void main() {
          float h = clamp(normalize(vPos).y, 0.0, 1.0);
          vec3 col = mix(uBot, uMid, smoothstep(0.0, 0.28, h));
          col = mix(col, uTop, smoothstep(0.24, 0.85, h));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    scene.add(new THREE.Mesh(skyGeo, skyMat));

    // Rolling terrain height function
    function terrainH(x, z) {
      return Math.sin(x * 0.14) * 0.65 + Math.cos(z * 0.16) * 0.55 + Math.sin((x + z) * 0.08) * 0.35;
    }

    const groundGeo = new THREE.PlaneGeometry(86, 86, 48, 48);
    groundGeo.rotateX(-Math.PI / 2);
    const gPos = groundGeo.attributes.position;
    for (let i = 0; i < gPos.count; i++) {
      gPos.setY(i, terrainH(gPos.getX(i), gPos.getZ(i)));
    }
    groundGeo.computeVertexNormals();
    const groundMat = new THREE.MeshStandardMaterial({ color: 0x16311d, roughness: 0.95 });
    scene.add(new THREE.Mesh(groundGeo, groundMat));

    // Lighting
    const ambLight = new THREE.AmbientLight(0xffcf9e, 0.75);
    scene.add(ambLight);
    const dirLight = new THREE.DirectionalLight(0xffbe7b, 1.6);
    dirLight.position.set(-18, 16, -24);
    scene.add(dirLight);
    const moonLight = new THREE.DirectionalLight(0xaec8ff, 0.0);
    moonLight.position.set(16, 22, -26);
    scene.add(moonLight);

    // Moon orb & stars
    const moonGroup = new THREE.Group();
    const moonMesh = new THREE.Mesh(
      new THREE.SphereGeometry(2.6, 24, 24),
      new THREE.MeshBasicMaterial({ color: 0xfff5d8 })
    );
    const moonGlow = new THREE.Mesh(
      new THREE.SphereGeometry(4.4, 24, 24),
      new THREE.MeshBasicMaterial({ color: 0xc9dcff, transparent: true, opacity: 0.18 })
    );
    moonGroup.add(moonMesh, moonGlow);
    moonGroup.position.set(16, 24, -58);
    scene.add(moonGroup);

    const starCount = 700;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.46;
      const rad = 76;
      starPositions[i * 3] = rad * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = rad * Math.cos(phi) + 4;
      starPositions[i * 3 + 2] = rad * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({ color: 0xfff3d8, size: 0.65, transparent: true, opacity: 0.0 });
    scene.add(new THREE.Points(starGeo, starMat));

    // 18,000 swaying grass blades via InstancedMesh
    const grassCount = 18000;
    const bladeGeo = new THREE.BufferGeometry();
    const bladeVerts = new Float32Array([
      -0.045, 0, 0,
       0.045, 0, 0,
       0.0, 0.72, 0,
    ]);
    bladeGeo.setAttribute('position', new THREE.BufferAttribute(bladeVerts, 3));
    bladeGeo.computeVertexNormals();

    const bladeMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uNight: { value: 0 },
      },
      side: THREE.DoubleSide,
      vertexShader: `
        uniform float uTime;
        varying float vH;
        varying float vRand;
        void main() {
          vH = position.y / 0.72;
          vec4 worldBase = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
          vRand = fract(sin(dot(worldBase.xz, vec2(12.9898, 78.233))) * 43758.5453);
          vec3 p = position;
          float sway = sin(uTime * 1.45 + worldBase.x * 0.45 + worldBase.z * 0.35 + vRand * 6.28) * 0.16 * vH * vH;
          p.x += sway;
          p.z += sway * 0.4;
          gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uNight;
        varying float vH;
        varying float vRand;
        void main() {
          vec3 dayBot = vec3(0.06, 0.16, 0.08);
          vec3 dayTop = mix(vec3(0.36, 0.56, 0.22), vec3(0.68, 0.62, 0.25), vRand * 0.6);
          vec3 nightBot = vec3(0.02, 0.06, 0.10);
          vec3 nightTop = mix(vec3(0.10, 0.30, 0.34), vec3(0.24, 0.36, 0.46), vRand);
          vec3 col = mix(mix(dayBot, dayTop, vH), mix(nightBot, nightTop, vH), uNight);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });

    const grassMesh = new THREE.InstancedMesh(bladeGeo, bladeMat, grassCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < grassCount; i++) {
      const r = Math.sqrt(Math.random()) * 28;
      const a = Math.random() * Math.PI * 2;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      dummy.position.set(x, terrainH(x, z), z);
      dummy.rotation.set(0, Math.random() * Math.PI * 2, 0);
      const sc = 0.75 + Math.random() * 1.15;
      dummy.scale.set(sc, sc * (0.85 + Math.random() * 0.6), sc);
      dummy.updateMatrix();
      grassMesh.setMatrixAt(i, dummy.matrix);
    }
    grassMesh.instanceMatrix.needsUpdate = true;
    scene.add(grassMesh);

    // 450 glowing multi-petal flowers (rose, violet, gold, ivory)
    const flowerCount = 450;
    const petalPalette = [
      new THREE.Color('#ff8fb3'),
      new THREE.Color('#d299ff'),
      new THREE.Color('#ffd479'),
      new THREE.Color('#fff2e2'),
      new THREE.Color('#f472b6'),
    ];
    const stemGeo = new THREE.CylinderGeometry(0.025, 0.032, 0.95, 5);
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x265432 });
    const stems = new THREE.InstancedMesh(stemGeo, stemMat, flowerCount);

    const headGeo = new THREE.OctahedronGeometry(0.24, 1);
    headGeo.scale(1.25, 0.55, 1.25);
    const headMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.45,
      emissive: 0x000000,
      emissiveIntensity: 0.25,
    });
    const heads = new THREE.InstancedMesh(headGeo, headMat, flowerCount);

    for (let i = 0; i < flowerCount; i++) {
      const r = 1.5 + Math.sqrt(Math.random()) * 22;
      const a = Math.random() * Math.PI * 2;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const y = terrainH(x, z);
      const sc = 0.72 + Math.random() * 0.8;

      dummy.position.set(x, y + 0.46 * sc, z);
      dummy.rotation.set((Math.random() - 0.5) * 0.16, Math.random() * Math.PI, (Math.random() - 0.5) * 0.16);
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      stems.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x, y + 0.95 * sc, z);
      dummy.scale.set(sc * 1.08, sc, sc * 1.08);
      dummy.updateMatrix();
      heads.setMatrixAt(i, dummy.matrix);
      heads.setColorAt(i, petalPalette[i % petalPalette.length]);
    }
    stems.instanceMatrix.needsUpdate = true;
    heads.instanceMatrix.needsUpdate = true;
    if (heads.instanceColor) heads.instanceColor.needsUpdate = true;
    scene.add(stems, heads);

    // Fireflies that rise into a heart silhouette in Starry Night mode
    const ffCount = 260;
    const ffPos = new Float32Array(ffCount * 3);
    const ffHome = [];
    const ffHeart = [];
    for (let i = 0; i < ffCount; i++) {
      const hx = (Math.random() - 0.5) * 32;
      const hz = (Math.random() - 0.5) * 26;
      const hy = terrainH(hx, hz) + 0.9 + Math.random() * 4.5;
      ffHome.push({ x: hx, y: hy, z: hz, ph: Math.random() * Math.PI * 2 });
      ffPos[i * 3] = hx;
      ffPos[i * 3 + 1] = hy;
      ffPos[i * 3 + 2] = hz;

      const t = (i / ffCount) * Math.PI * 2;
      const sx = 16 * Math.pow(Math.sin(t), 3) * 0.34;
      const sy = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 0.34 + 6.8;
      ffHeart.push({ x: sx, y: sy, z: -2.0 + Math.sin(t * 3) * 0.6 });
    }
    const ffGeo = new THREE.BufferGeometry();
    ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
    const ffMat = new THREE.PointsMaterial({
      color: 0xffdf8e,
      size: 0.38,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    scene.add(new THREE.Points(ffGeo, ffMat));

    // Drag look-around
    let dragActive = false;
    let lastX = 0, lastY = 0;
    let yawOffset = 0, pitchOffset = 0;
    canvas.addEventListener('pointerdown', (e) => {
      dragActive = true;
      lastX = e.clientX;
      lastY = e.clientY;
    });
    window.addEventListener('pointerup', () => { dragActive = false; });
    window.addEventListener('pointermove', (e) => {
      if (!dragActive) return;
      yawOffset -= (e.clientX - lastX) * 0.004;
      pitchOffset = clamp(pitchOffset + (e.clientY - lastY) * 0.003, -0.25, 0.4);
      lastX = e.clientX;
      lastY = e.clientY;
    });

    function resize() {
      const cw = canvas.clientWidth || 640;
      const ch = canvas.clientHeight || 420;
      renderer.setSize(cw, ch, false);
      camera.aspect = cw / ch;
      camera.updateProjectionMatrix();
    }
    resize();
    window.addEventListener('resize', resize);

    const topDay = new THREE.Color('#3b2859');
    const midDay = new THREE.Color('#df7b61');
    const botDay = new THREE.Color('#ffd391');
    const topNight = new THREE.Color('#040718');
    const midNight = new THREE.Color('#131b40');
    const botNight = new THREE.Color('#271c4a');
    const fogDay = new THREE.Color('#d68468');
    const fogNight = new THREE.Color('#0b1128');

    const clock = new THREE.Clock();
    function animate() {
      requestAnimationFrame(animate);
      if (!isVisible(section)) return;

      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;

      if (!manualMode) {
        targetT += dt * 0.045 * autoDir;
        if (targetT >= 1.0) { targetT = 1.0; autoDir = -1; }
        if (targetT <= 0.0) { targetT = 0.0; autoDir = 1; }
        if (slider) slider.value = String(Math.round(targetT * 100));
      }

      currentT = lerp(currentT, targetT, 0.06);
      updateTimeLabels(currentT);

      // Update shaders & lighting
      bladeMat.uniforms.uTime.value = elapsed;
      bladeMat.uniforms.uNight.value = currentT;

      skyMat.uniforms.uTop.value.copy(topDay).lerp(topNight, currentT);
      skyMat.uniforms.uMid.value.copy(midDay).lerp(midNight, currentT);
      skyMat.uniforms.uBot.value.copy(botDay).lerp(botNight, currentT);
      fog.color.copy(fogDay).lerp(fogNight, currentT);

      ambLight.intensity = lerp(0.85, 0.34, currentT);
      dirLight.intensity = lerp(1.65, 0.08, currentT);
      moonLight.intensity = lerp(0.0, 1.15, currentT);

      starMat.opacity = clamp((currentT - 0.35) / 0.55, 0, 0.95);
      moonGroup.position.y = lerp(2, 22, clamp((currentT - 0.18) / 0.72, 0, 1));
      headMat.emissive.setHex(currentT > 0.4 ? 0x6f2d5e : 0x220c14);
      headMat.emissiveIntensity = lerp(0.18, 0.92, currentT);

      // Firefly heart convergence
      const heartMix = clamp(Math.max((currentT - 0.62) / 0.34, fireflyHeartBoost), 0, 1);
      const posAttr = ffGeo.attributes.position;
      for (let i = 0; i < ffCount; i++) {
        const hm = ffHome[i];
        const hr = ffHeart[i];
        const fx = hm.x + Math.sin(elapsed * 0.7 + hm.ph) * 0.8;
        const fy = hm.y + Math.cos(elapsed * 0.9 + hm.ph) * 0.6;
        const fz = hm.z + Math.sin(elapsed * 0.5 + hm.ph) * 0.8;
        posAttr.setXYZ(
          i,
          lerp(fx, hr.x + Math.sin(elapsed * 1.4 + i) * 0.12, heartMix),
          lerp(fy, hr.y + Math.cos(elapsed * 1.2 + i) * 0.12, heartMix),
          lerp(fz, hr.z, heartMix)
        );
      }
      posAttr.needsUpdate = true;
      ffMat.color.setHex(heartMix > 0.5 ? 0xffb3cf : 0xffdf8e);
      ffMat.size = lerp(0.32, 0.52, currentT);

      // Smooth gliding spiral camera
      const orbitAng = elapsed * 0.08 + yawOffset;
      const dist = lerp(15.5, 17.5, Math.sin(elapsed * 0.18) * 0.5 + 0.5);
      camera.position.set(Math.sin(orbitAng) * dist, 4.1 + pitchOffset * 5, Math.cos(orbitAng) * dist);
      camera.lookAt(0, 2.8 + heartMix * 2.2, -1.5);

      renderer.render(scene, camera);
    }
    animate();
  }

  /* -------------------------------------------------------------------
     CHAPTER II: 14,442 "I love you"s in 60 Languages Portrait Mosaic
     ------------------------------------------------------------------- */
  const LOVE_LANGUAGES = [
    ['Hindi', 'मैं तुमसे प्यार करता हूँ', 'Main tumse pyaar karta hoon'],
    ['Urdu', 'میں تم سے پیار کرتا ہوں', 'Main tum se pyaar karta hoon'],
    ['Punjabi', 'ਮੈਂ ਤੈਨੂੰ ਪਿਆਰ ਕਰਦਾ ਹਾਂ', 'Main tainu pyaar karda haan'],
    ['Marathi', 'मी तुझ्यावर प्रेम करतो', 'Mi tujhyavar prem karto'],
    ['Kashmiri', 'بہٕ چھُس تۄہِہ سٟتؠ محبت کران', 'Bi chhus tohi seeth mohabbat karan'],
    ['Bengali', 'আমি তোমায় ভালোবাসি', 'Ami tomay bhalobashi'],
    ['Tamil', 'நான் உன்னை காதலிக்கிறேன்', 'Naan unnai kaadhalikkiren'],
    ['Telugu', 'నేను నిన్ను ప్రేమిస్తున్నాను', 'Nenu ninnu premistunnanu'],
    ['Gujarati', 'હું તને પ્રેમ કરું છું', 'Hu tane prem karu chhu'],
    ['Malayalam', 'ഞാൻ നിന്നെ സ്നേഹിക്കുന്നു', 'Njan ninne snehikkunnu'],
    ['Kannada', 'ನಾನು ನಿನ್ನನ್ನು ಪ್ರೀತಿಸುತ್ತೇನೆ', 'Naanu ninnannu preetisuttene'],
    ['Nepali', 'म तिमीलाई माया गर्छु', 'Ma timilai maya garchhu'],
    ['Persian', 'دوستت دارم', 'Dooset daram'],
    ['Arabic', 'أحبك', 'Uhibbuki'],
    ['French', 'Je t’aime', 'Zhuh tem'],
    ['Spanish', 'Te amo', 'Teh ah-mo'],
    ['Italian', 'Ti amo', 'Tee ah-mo'],
    ['Japanese', '愛してる', 'Aishiteru'],
    ['Korean', '사랑해', 'Saranghae'],
    ['Mandarin', '我爱你', 'Wo ai ni'],
    ['Turkish', 'Seni seviyorum', 'Seh-nee seh-vee-yoh-room'],
    ['Russian', 'Я тебя люблю', 'Ya tebya lyublyu'],
    ['Greek', 'Σ’ αγαπώ', 'S’agapo'],
    ['German', 'Ich liebe dich', 'Ikh lee-buh dikh'],
    ['Portuguese', 'Eu te amo', 'Eh-oo tee ah-mo'],
    ['Swahili', 'Nakupenda', 'Na-koo-pen-da'],
    ['Thai', 'ฉันรักเธอ', 'Chan rak thoe'],
    ['Vietnamese', 'Anh yêu em', 'Ahn yew em'],
    ['Indonesian', 'Aku cinta kamu', 'Ah-koo chin-ta ka-moo'],
    ['Tagalog', 'Mahal kita', 'Ma-hal kee-ta'],
    ['Polish', 'Kocham cię', 'Ko-ham cheh'],
    ['Dutch', 'Ik hou van jou', 'Ik how van yow'],
    ['Swedish', 'Jag älskar dig', 'Yah el-skar dey'],
    ['Norwegian', 'Jeg elsker deg', 'Yay el-sker day'],
    ['Danish', 'Jeg elsker dig', 'Yay el-sker die'],
    ['Finnish', 'Minä rakastan sinua', 'Mee-na ra-kas-tan see-nua'],
    ['Czech', 'Miluji tě', 'Mee-loo-yee tyeh'],
    ['Hungarian', 'Szeretlek', 'Seh-ret-lek'],
    ['Romanian', 'Te iubesc', 'Teh yoo-besk'],
    ['Ukrainian', 'Я тебе кохаю', 'Ya tebe kokhayu'],
    ['Hebrew', 'אני אוהב אותך', 'Ani ohev otach'],
    ['Sinhala', 'මම ඔයාට ආදරෙයි', 'Mama oyata adarei'],
    ['Burmese', 'ချစ်တယ်', 'Chit te'],
    ['Khmer', 'បងស្រលាញ់អូន', 'Bong srolanh oun'],
    ['Amharic', 'እወድሻለሁ', 'Ewedeshalehu'],
    ['Yoruba', 'Mo nifẹ rẹ', 'Mo nee-feh reh'],
    ['Zulu', 'Ngiyakuthanda', 'Ngee-ya-koo-tan-da'],
    ['Irish', 'Taim i’ ngra leat', 'Taw-im in graw lat'],
    ['Welsh', 'Rwy’n dy garu di', 'Roon duh ga-ree dee'],
    ['Scottish Gaelic', 'Tha gaol agam ort', 'Ha geul a-gum orst'],
    ['Hawaiian', 'Aloha wau iā ʻoe', 'Ah-lo-ha vow ee-ah oh-eh'],
    ['Maori', 'Kei te aroha au ki a koe', 'Kay teh ah-ro-ha ow kee ah kweh'],
    ['Icelandic', 'Ég elska þig', 'Yeh el-ska theeg'],
    ['Georgian', 'მიყვარხარ', 'Miqvarkhar'],
    ['Armenian', 'Ես քեզ սիրում եմ', 'Yes kez sirum em'],
    ['Kazakh', 'Мен сені жақсы көремін', 'Men seni zhaksy koremin'],
    ['Uzbek', 'Men seni sevaman', 'Men se-nee se-va-man'],
    ['Azerbaijani', 'Mən səni sevirəm', 'Men se-nee se-vee-rem'],
    ['Catalan', 'T’estimo', 'Tes-tee-mo'],
    ['Basque', 'Maite zaitut', 'My-teh zy-toot'],
  ];

  async function initLanguagesPortrait() {
    const section = document.getElementById('languages');
    const stage = document.getElementById('languages-stage');
    const canvas = document.getElementById('languages-canvas');
    if (!section || !stage || !canvas || !window.ISHQI_PORTRAIT_B64) return;
    observeSection(section);

    const ctx = canvas.getContext('2d');
    const nameEl = document.getElementById('lang-name');
    const nativeEl = document.getElementById('lang-native');
    const romanEl = document.getElementById('lang-roman');
    const spotBtn = document.getElementById('lang-spotlight-btn');

    let autoSpot = true;
    if (spotBtn) {
      spotBtn.addEventListener('click', () => {
        autoSpot = !autoSpot;
        spotBtn.classList.toggle('active', autoSpot);
        spotBtn.setAttribute('aria-pressed', String(autoSpot));
        spotBtn.textContent = autoSpot ? 'Auto Spotlight: On' : 'Auto Spotlight: Off';
      });
    }

    const img = await loadImage(window.ISHQI_PORTRAIT_B64);

    // Sample RGB/luminance grid for 14,442-instance typographic mosaic
    const COLS = 104;
    const ROWS = 138; // ~14,352+ instances
    const sampleCanvas = document.createElement('canvas');
    sampleCanvas.width = COLS;
    sampleCanvas.height = ROWS;
    const sCtx = sampleCanvas.getContext('2d', { willReadFrequently: true });
    sCtx.drawImage(img, 0, 0, COLS, ROWS);
    const data = sCtx.getImageData(0, 0, COLS, ROWS).data;

    // Pre-build high-res base mosaic onto offscreen canvas for blazing 60fps interaction
    const baseCanvas = document.createElement('canvas');
    const bw = 960;
    const bh = 1200; // 4:5 matching portrait
    baseCanvas.width = bw;
    baseCanvas.height = bh;
    const bCtx = baseCanvas.getContext('2d');
    bCtx.fillStyle = '#000000';
    bCtx.fillRect(0, 0, bw, bh);

    const cellW = bw / COLS;
    const cellH = bh / ROWS;
    const langGrid = new Uint8Array(COLS * ROWS);

    bCtx.textAlign = 'center';
    bCtx.textBaseline = 'middle';
    bCtx.font = `600 ${Math.max(7.2, cellH * 0.94)}px "Plus Jakarta Sans", "Noto Sans", sans-serif`;

    for (let ry = 0; ry < ROWS; ry++) {
      for (let cx = 0; cx < COLS; cx++) {
        const idx = (ry * COLS + cx) * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

        const langIdx = (ry * 13 + cx * 7 + Math.floor(cx / 4)) % LOVE_LANGUAGES.length;
        langGrid[ry * COLS + cx] = langIdx;

        if (lum < 0.045) continue;

        const nx = cx / COLS;
        const ny = ry / ROWS;

        // Eye catchlight boost
        const dEyeL = Math.hypot(nx - LANDMARKS.eyeLeft.x, ny - LANDMARKS.eyeLeft.y);
        const dEyeR = Math.hypot(nx - LANDMARKS.eyeRight.x, ny - LANDMARKS.eyeRight.y);
        const dLips = Math.hypot((nx - LANDMARKS.smileCenter.x) * 0.8, (ny - LANDMARKS.smileCenter.y) * 1.6);

        let cr, cg, cb;
        if (dEyeL < 0.055 || dEyeR < 0.055) {
          // Bright diamond-white eye highlights & warm iris glow
          cr = Math.min(255, Math.round(lerp(255, r, 0.25)));
          cg = Math.min(255, Math.round(lerp(248, g, 0.35)));
          cb = Math.min(255, Math.round(lerp(236, b, 0.45)));
        } else if (dLips < 0.055 && r > g + 22) {
          // Soft rose-crimson lips
          cr = Math.min(255, Math.round(r * 1.15 + 32));
          cg = Math.round(g * 0.72 + 20);
          cb = Math.round(b * 0.88 + 38);
        } else if (ny > 0.52 && b > g + 10) {
          // Violet-rose floral dupatta & outfit tribute
          cr = Math.min(255, Math.round(r * 0.95 + 42));
          cg = Math.round(g * 0.65 + 16);
          cb = Math.min(255, Math.round(b * 1.12 + 48));
        } else {
          // Warm glowing amber-gold portrait palette
          cr = Math.min(255, Math.round(255 * Math.pow(lum, 0.72)));
          cg = Math.min(255, Math.round(205 * Math.pow(lum, 0.88)));
          cb = Math.min(255, Math.round(122 * Math.pow(lum, 1.18)));
        }

        const phrase = LOVE_LANGUAGES[langIdx][1];
        const shortWord = phrase.slice(0, Math.min(4, phrase.length));
        const alpha = clamp(Math.pow(lum, 0.78) * 1.05, 0.08, 0.98);
        bCtx.fillStyle = `rgba(${cr},${cg},${cb},${alpha.toFixed(3)})`;
        bCtx.fillText(shortWord, (cx + 0.5) * cellW, (ry + 0.5) * cellH);
      }
    }

    let cw = 0, ch = 0, drawRect = { x: 0, y: 0, w: 0, h: 0 };
    function resize() {
      cw = stage.clientWidth || 640;
      ch = stage.clientHeight || 580;
      canvas.width = Math.floor(cw * DPR);
      canvas.height = Math.floor(ch * DPR);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

      const scale = Math.min(cw / bw, ch / bh) * 0.97;
      const dw = bw * scale;
      const dh = bh * scale;
      drawRect = { x: (cw - dw) / 2, y: (ch - dh) / 2, w: dw, h: dh };
    }
    resize();
    window.addEventListener('resize', resize);

    let pointer = { x: cw * 0.5, y: ch * 0.35, active: false, lastMove: 0 };
    let lens = { x: cw * 0.5, y: ch * 0.32 };
    let lastLangIdx = -1;

    function updatePointer(e) {
      const rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.active = true;
      pointer.lastMove = performance.now();
    }

    canvas.addEventListener('pointermove', updatePointer);
    canvas.addEventListener('pointerdown', updatePointer);
    canvas.addEventListener('pointerleave', () => { pointer.active = false; });

    function loop(ts) {
      requestAnimationFrame(loop);
      if (!isVisible(section)) return;

      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, cw, ch);
      ctx.drawImage(baseCanvas, drawRect.x, drawRect.y, drawRect.w, drawRect.h);

      const idleMs = ts - pointer.lastMove;
      let tx = pointer.x;
      let ty = pointer.y;
      if ((!pointer.active || idleMs > 2500) && autoSpot) {
        const s = ts * 0.00055;
        tx = drawRect.x + drawRect.w * (0.48 + Math.sin(s) * 0.24);
        ty = drawRect.y + drawRect.h * (0.34 + Math.cos(s * 0.77) * 0.20);
      }

      lens.x = lerp(lens.x, tx, 0.14);
      lens.y = lerp(lens.y, ty, 0.14);

      const u = clamp((lens.x - drawRect.x) / Math.max(1, drawRect.w), 0, 0.999);
      const v = clamp((lens.y - drawRect.y) / Math.max(1, drawRect.h), 0, 0.999);
      const gx = Math.floor(u * COLS);
      const gy = Math.floor(v * ROWS);
      const lIdx = langGrid[gy * COLS + gx];

      if (lIdx !== lastLangIdx && LOVE_LANGUAGES[lIdx]) {
        lastLangIdx = lIdx;
        if (nameEl) nameEl.textContent = LOVE_LANGUAGES[lIdx][0];
        if (nativeEl) nativeEl.textContent = LOVE_LANGUAGES[lIdx][1];
        if (romanEl) romanEl.textContent = LOVE_LANGUAGES[lIdx][2];
      }

      // Draw soft glowing magnifier lens showing zoomed native phrase
      const rad = Math.min(drawRect.w, drawRect.h) * 0.14;
      ctx.save();
      ctx.beginPath();
      ctx.arc(lens.x, lens.y, rad, 0, Math.PI * 2);
      ctx.clip();

      const sx = u * bw - (rad / drawRect.w) * bw * 0.52;
      const sy = v * bh - (rad / drawRect.h) * bh * 0.52;
      const sw = (rad / drawRect.w) * bw * 1.04;
      const sh = (rad / drawRect.h) * bh * 1.04;
      ctx.drawImage(baseCanvas, sx, sy, sw, sh, lens.x - rad, lens.y - rad, rad * 2, rad * 2);

      // Warm luminous highlight tint inside lens
      const rg = ctx.createRadialGradient(lens.x, lens.y, 4, lens.x, lens.y, rad);
      rg.addColorStop(0, 'rgba(255, 224, 150, 0.24)');
      rg.addColorStop(0.7, 'rgba(244, 143, 177, 0.10)');
      rg.addColorStop(1, 'rgba(0,0,0,0.22)');
      ctx.fillStyle = rg;
      ctx.fillRect(lens.x - rad, lens.y - rad, rad * 2, rad * 2);
      ctx.restore();

      // Golden rim ring
      ctx.strokeStyle = 'rgba(246, 211, 139, 0.72)';
      ctx.lineWidth = 1.6;
      ctx.shadowColor = 'rgba(246, 211, 139, 0.65)';
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(lens.x, lens.y, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.shadowBlur = 0;
    }
    requestAnimationFrame(loop);
  }

  /* -------------------------------------------------------------------
     CHAPTER III: "Why My Heart Beats" (3D Spider-Lily Anatomical Heart)
     ------------------------------------------------------------------- */
  function initFloralHeart() {
    const section = document.getElementById('heart');
    const canvas = document.getElementById('heart-canvas');
    if (!section || !canvas) return;
    observeSection(section);

    const holdBtn = document.getElementById('heart-hold-btn');
    const bpmVal = document.getElementById('bpm-value');
    const bpmCap = document.getElementById('bpm-caption');
    let holding = false;
    let currentBpm = 72;

    const setHold = (val) => {
      holding = val;
      if (holdBtn) holdBtn.classList.toggle('holding', val);
      if (bpmCap) {
        bpmCap.textContent = val
          ? 'Whenever I think of you, Ishqi…'
          : 'Steady, quiet, always yours';
      }
    };
    if (holdBtn) {
      holdBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); setHold(true); });
      window.addEventListener('pointerup', () => setHold(false));
      window.addEventListener('pointercancel', () => setHold(false));
    }

    if (!window.THREE) return;
    const THREE = window.THREE;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#020105');

    const camera = new THREE.PerspectiveCamera(44, 16 / 9, 0.1, 100);
    camera.position.set(0, 0.25, 11.2);

    const heartGroup = new THREE.Group();
    scene.add(heartGroup);

    // Soft glowing spider-lily petal texture sprite
    const spriteCanvas = document.createElement('canvas');
    spriteCanvas.width = 64;
    spriteCanvas.height = 64;
    const sc = spriteCanvas.getContext('2d');
    sc.translate(32, 32);
    // Radial spider-lily filaments
    const rg = sc.createRadialGradient(0, 0, 1, 0, 0, 28);
    rg.addColorStop(0, 'rgba(255,245,235,1)');
    rg.addColorStop(0.28, 'rgba(255,68,108,0.92)');
    rg.addColorStop(0.7, 'rgba(180,14,48,0.35)');
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    sc.fillStyle = rg;
    sc.beginPath();
    sc.arc(0, 0, 28, 0, Math.PI * 2);
    sc.fill();
    sc.strokeStyle = 'rgba(255,140,165,0.65)';
    sc.lineWidth = 1.6;
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      sc.beginPath();
      sc.moveTo(0, 0);
      sc.quadraticCurveTo(Math.cos(a + 0.35) * 18, Math.sin(a + 0.35) * 18, Math.cos(a) * 28, Math.sin(a) * 28);
      sc.stroke();
    }
    const lilyTex = new THREE.CanvasTexture(spriteCanvas);

    // Parametric anatomical dual-chamber heart surface helper
    function heartPoint(u, v) {
      const sinV = Math.sin(v);
      let x = 16 * Math.pow(Math.sin(u), 3) * sinV;
      let y = (13 * Math.cos(u) - 5 * Math.cos(2 * u) - 2 * Math.cos(3 * u) - Math.cos(4 * u)) * sinV;
      let z = 9.2 * Math.cos(v) * (0.65 + 0.35 * Math.abs(Math.sin(u)));
      // Slight anatomical tilt & asymmetry
      x *= 0.165;
      y = (y + 1.6) * 0.165;
      z *= 0.165;
      if (y > 0.7 && x > 0.2) z += 0.22 * (y - 0.7); // subtle aortic fullness
      return { x, y, z };
    }

    // 5,736 glowing spider lilies forming the skin of the heart
    const LILY_COUNT = 5736;
    const pos = new Float32Array(LILY_COUNT * 3);
    const col = new Float32Array(LILY_COUNT * 3);
    const cCrimson = new THREE.Color('#ff224e');
    const cDeep = new THREE.Color('#8f0625');
    const cGold = new THREE.Color('#ffb482');
    const cBlue = new THREE.Color('#3b82f6');
    const tmp = new THREE.Color();

    for (let i = 0; i < LILY_COUNT; i++) {
      const u = Math.random() * Math.PI * 2;
      const v = Math.acos(2 * Math.random() - 1);
      const p = heartPoint(u, v);
      const jitter = 0.96 + Math.random() * 0.08;
      pos[i * 3] = p.x * jitter;
      pos[i * 3 + 1] = p.y * jitter;
      pos[i * 3 + 2] = p.z * jitter;

      const mix = Math.random();
      if (mix < 0.06 && p.y > 0.4) {
        tmp.copy(cBlue).lerp(cCrimson, Math.random() * 0.35);
      } else if (mix > 0.9) {
        tmp.copy(cGold).lerp(cCrimson, 0.35);
      } else {
        tmp.copy(cDeep).lerp(cCrimson, 0.3 + 0.7 * clamp((p.z + 1.2) / 2.4, 0, 1));
      }
      col[i * 3] = tmp.r;
      col[i * 3 + 1] = tmp.g;
      col[i * 3 + 2] = tmp.b;
    }

    const lilyGeo = new THREE.BufferGeometry();
    lilyGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    lilyGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const lilyMat = new THREE.PointsMaterial({
      size: 0.24,
      map: lilyTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const liliesMesh = new THREE.Points(lilyGeo, lilyMat);
    heartGroup.add(liliesMesh);

    // 188 branching red & electric-blue luminous veins
    const VEIN_COUNT = 188;
    const veinVerts = [];
    const veinCols = [];
    for (let i = 0; i < VEIN_COUNT; i++) {
      let u = Math.random() * Math.PI * 2;
      let v = Math.acos(2 * Math.random() - 1);
      const isBlue = i % 3 === 0;
      const vc = isBlue ? new THREE.Color('#4f8cff') : new THREE.Color('#ff3e64');
      let prev = heartPoint(u, v);
      for (let s = 0; s < 5; s++) {
        u += (Math.random() - 0.5) * 0.28;
        v = clamp(v + 0.14 + Math.random() * 0.12, 0.08, Math.PI - 0.08);
        const next = heartPoint(u, v);
        veinVerts.push(prev.x * 1.03, prev.y * 1.03, prev.z * 1.03);
        veinVerts.push(next.x * 1.03, next.y * 1.03, next.z * 1.03);
        veinCols.push(vc.r, vc.g, vc.b, vc.r * 0.55, vc.g * 0.55, vc.b * 0.75);
        prev = next;
      }
    }
    const veinGeo = new THREE.BufferGeometry();
    veinGeo.setAttribute('position', new THREE.Float32BufferAttribute(veinVerts, 3));
    veinGeo.setAttribute('color', new THREE.Float32BufferAttribute(veinCols, 3));
    const veinMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
    });
    heartGroup.add(new THREE.LineSegments(veinGeo, veinMat));

    // Gentle floating embers
    const emberCount = 120;
    const ePos = new Float32Array(emberCount * 3);
    for (let i = 0; i < emberCount; i++) {
      ePos[i * 3] = (Math.random() - 0.5) * 12;
      ePos[i * 3 + 1] = (Math.random() - 0.5) * 8;
      ePos[i * 3 + 2] = (Math.random() - 0.5) * 8;
    }
    const emberGeo = new THREE.BufferGeometry();
    emberGeo.setAttribute('position', new THREE.BufferAttribute(ePos, 3));
    const emberMat = new THREE.PointsMaterial({
      color: 0xff7597,
      size: 0.09,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    scene.add(new THREE.Points(emberGeo, emberMat));

    // Drag to rotate 360°
    let dragging = false, lx = 0, ly = 0, rotY = -0.25, rotX = 0.08;
    canvas.addEventListener('pointerdown', (e) => {
      dragging = true;
      lx = e.clientX;
      ly = e.clientY;
    });
    window.addEventListener('pointerup', () => { dragging = false; });
    window.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      rotY += (e.clientX - lx) * 0.008;
      rotX = clamp(rotX + (e.clientY - ly) * 0.006, -0.65, 0.65);
      lx = e.clientX;
      ly = e.clientY;
    });

    function resize() {
      const cw = canvas.clientWidth || 640;
      const ch = canvas.clientHeight || 420;
      renderer.setSize(cw, ch, false);
      camera.aspect = cw / ch;
      camera.updateProjectionMatrix();
    }
    resize();
    window.addEventListener('resize', resize);

    let phase = 0;
    const clock = new THREE.Clock();
    function lubDub(p) {
      const beat1 = Math.exp(-Math.pow((p - 0.14) / 0.055, 2));
      const beat2 = 0.65 * Math.exp(-Math.pow((p - 0.31) / 0.065, 2));
      return beat1 + beat2;
    }

    function animate() {
      requestAnimationFrame(animate);
      if (!isVisible(section)) return;
      const dt = Math.min(clock.getDelta(), 0.05);

      const targetBpm = holding ? 118 : 72;
      currentBpm = lerp(currentBpm, targetBpm, dt * 3.0);
      if (bpmVal) bpmVal.textContent = String(Math.round(currentBpm));

      phase = (phase + dt * (currentBpm / 60)) % 1;
      const pulse = lubDub(phase);

      const s = 1 + pulse * (holding ? 0.145 : 0.085);
      heartGroup.scale.set(s, s, s);
      if (!dragging) rotY += dt * (holding ? 0.55 : 0.25);
      heartGroup.rotation.y = rotY;
      heartGroup.rotation.x = rotX + Math.sin(clock.elapsedTime * 0.6) * 0.06;

      lilyMat.size = 0.22 + pulse * 0.09;
      veinMat.opacity = 0.55 + pulse * 0.42;

      const ep = emberGeo.attributes.position;
      for (let i = 0; i < emberCount; i++) {
        let y = ep.getY(i) + dt * (0.28 + pulse * 0.4);
        if (y > 4.2) y = -4.2;
        ep.setY(i, y);
      }
      ep.needsUpdate = true;

      renderer.render(scene, camera);
    }
    animate();
  }

  /* -------------------------------------------------------------------
     CHAPTER IV: "A Bouquet That Never Dies" (3D Micro-ASCII Roses)
     ------------------------------------------------------------------- */
  function initAsciiBouquet() {
    const section = document.getElementById('bouquet');
    const canvas = document.getElementById('bouquet-canvas');
    if (!section || !canvas) return;
    const ctx = canvas.getContext('2d');
    observeSection(section);

    const THEMES = {
      pink: {
        name: 'blush_pink',
        petals: ['#ff6fa1', '#ff9ec2', '#ffd1e3', '#e8437f'],
        stem: '#2f6d4a',
        ribbon: '#f5ebe0',
        glow: '#ff8fb8',
      },
      red: {
        name: 'velvet_red',
        petals: ['#c9184a', '#ff4d6d', '#ff8fa3', '#800f2f'],
        stem: '#235939',
        ribbon: '#ffe5c4',
        glow: '#ff4d6d',
      },
      violet: {
        name: 'violet_dupatta',
        petals: ['#9d4edd', '#c77dff', '#f0a6ff', '#e879f9'],
        stem: '#2d6a4f',
        ribbon: '#fff1e6',
        glow: '#c084fc',
      },
      white: {
        name: 'moonlit_white',
        petals: ['#e2e8f0', '#f8fafc', '#fff6e5', '#cbd5e1'],
        stem: '#3a6b54',
        ribbon: '#f6d38b',
        glow: '#fff3d8',
      },
    };

    let activeTheme = THEMES.pink;
    const themeCodeEl = document.getElementById('bouquet-theme-code');
    document.querySelectorAll('[data-bouquet-theme]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.bouquetTheme;
        if (!THEMES[key]) return;
        activeTheme = THEMES[key];
        document.querySelectorAll('[data-bouquet-theme]').forEach((b) => b.classList.toggle('active', b === btn));
        if (themeCodeEl) themeCodeEl.textContent = `"${activeTheme.name}"`;
      });
    });

    // Typewriter cycling messages
    const twEl = document.getElementById('bouquet-typewriter');
    const msgs = [
      'Real flowers die. These don’t.',
      'Every petal typed for Ishqi. ♥',
      'Yours, across every mile. ♥',
    ];
    let mi = 0, ci = 0, deleting = false;
    function typeTick() {
      if (!twEl) return;
      const cur = msgs[mi];
      if (!deleting) {
        ci++;
        twEl.textContent = cur.slice(0, ci);
        if (ci >= cur.length) {
          deleting = true;
          setTimeout(typeTick, 2100);
          return;
        }
      } else {
        ci--;
        twEl.textContent = cur.slice(0, ci);
        if (ci <= 0) {
          deleting = false;
          mi = (mi + 1) % msgs.length;
        }
      }
      setTimeout(typeTick, deleting ? 32 : 58);
    }
    typeTick();

    // Build 3D ASCII rose points + stems + ribbon bow
    const roseCenters = [
      { x: 0, y: -62, z: 22, r: 46 },
      { x: -56, y: -42, z: 10, r: 42 },
      { x: 56, y: -40, z: 10, r: 42 },
      { x: -34, y: -96, z: -8, r: 40 },
      { x: 34, y: -94, z: -8, r: 40 },
      { x: -84, y: -4, z: -6, r: 36 },
      { x: 84, y: -6, z: -6, r: 36 },
      { x: -34, y: -2, z: 28, r: 38 },
      { x: 34, y: -4, z: 28, r: 38 },
    ];
    const chars = ['@', '%', '#', '*', '+', ':', '·', '✿'];
    const points = [];

    for (const rc of roseCenters) {
      const rings = 5;
      for (let ring = 0; ring < rings; ring++) {
        const rr = (ring + 1) * (rc.r / rings);
        const steps = 10 + ring * 7;
        for (let s = 0; s < steps; s++) {
          const a = (s / steps) * Math.PI * 2 + ring * 0.55;
          const wave = 1 + 0.16 * Math.sin(a * 5 + ring * 1.3);
          const x = rc.x + Math.cos(a) * rr * wave;
          const y = rc.y + Math.sin(a) * rr * 0.78 * wave - ring * 1.8;
          const z = rc.z + Math.cos(a * 2 + ring) * 8 + (rings - ring) * 4.5;
          const ch = ring === 0 ? '✿' : chars[(ring + s) % (chars.length - 1)];
          points.push({ type: 'petal', x, y, z, ch, tone: (ring + (s % 2)) % 4 });
        }
      }
      // Stem down to tie point
      for (let st = 0; st < 22; st++) {
        const f = st / 21;
        const sx = lerp(rc.x, rc.x * 0.1, f);
        const sy = lerp(rc.y + 18, 128, f);
        const sz = lerp(rc.z - 8, 0, f);
        points.push({ type: 'stem', x: sx, y: sy, z: sz, ch: st % 3 === 0 ? '|' : ':', tone: 0 });
      }
      // Flared bottom stems below ribbon tie
      for (let st = 0; st < 9; st++) {
        const f = st / 8;
        points.push({
          type: 'stem',
          x: lerp(rc.x * 0.1, -rc.x * 0.34, f),
          y: lerp(128, 198, f),
          z: lerp(0, rc.z * 0.25, f),
          ch: '|',
          tone: 0,
        });
      }
    }

    // Lush ASCII ribbon bow at tie point (y = 122)
    for (let i = 0; i < 64; i++) {
      const t = (i / 64) * Math.PI * 2;
      const bx = 48 * Math.sin(t);
      const by = 122 + 18 * Math.sin(t * 2);
      const bz = 14 + 8 * Math.cos(t);
      points.push({ type: 'ribbon', x: bx, y: by, z: bz, ch: i % 4 === 0 ? '@' : '#', tone: 0 });
    }
    // Ribbon tails
    for (let i = 0; i < 16; i++) {
      const f = i / 15;
      points.push({ type: 'ribbon', x: -12 - f * 26, y: 128 + f * 58, z: 16, ch: '=', tone: 0 });
      points.push({ type: 'ribbon', x: 12 + f * 24, y: 128 + f * 62, z: 16, ch: '=', tone: 0 });
    }

    // Drifting falling ASCII petals
    const driftPetals = Array.from({ length: 34 }, () => ({
      x: (Math.random() - 0.5) * 420,
      y: -180 + Math.random() * 400,
      vy: 0.45 + Math.random() * 0.75,
      ph: Math.random() * Math.PI * 2,
      ch: Math.random() > 0.4 ? '✿' : '*',
    }));

    let cw = 0, ch = 0;
    function resize() {
      cw = canvas.clientWidth || 640;
      ch = canvas.clientHeight || 480;
      canvas.width = Math.floor(cw * DPR);
      canvas.height = Math.floor(ch * DPR);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    }
    resize();
    window.addEventListener('resize', resize);

    let time = 0;
    function loop() {
      requestAnimationFrame(loop);
      if (!isVisible(section)) return;
      time += 0.016;

      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, cw, ch);

      const scale = Math.min(cw / 390, ch / 450) * 0.96;
      const cx = cw * 0.5;
      const cy = ch * 0.42;
      const rot = Math.sin(time * 0.42) * 0.32;
      const cosR = Math.cos(rot);
      const sinR = Math.sin(rot);

      // Soft ambient aura behind bouquet
      const aura = ctx.createRadialGradient(cx, cy - 20 * scale, 10, cx, cy, 180 * scale);
      aura.addColorStop(0, activeTheme.glow + '2b');
      aura.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = aura;
      ctx.fillRect(0, 0, cw, ch);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // Sort by depth for authentic 3D layering
      const proj = [];
      for (const p of points) {
        const rx = p.x * cosR - p.z * sinR;
        const rz = p.x * sinR + p.z * cosR;
        const persp = 440 / (440 - rz);
        proj.push({
          sx: cx + rx * scale * persp,
          sy: cy + p.y * scale * persp,
          sz: rz,
          persp,
          p,
        });
      }
      proj.sort((a, b) => a.sz - b.sz);

      for (const item of proj) {
        const { sx, sy, sz, persp, p } = item;
        const fSize = Math.max(8, 11.2 * scale * persp);
        ctx.font = `600 ${fSize.toFixed(1)}px "JetBrains Mono", monospace`;
        const alpha = clamp(0.45 + (sz + 70) / 145, 0.25, 1);
        ctx.globalAlpha = alpha;
        if (p.type === 'petal') {
          ctx.fillStyle = activeTheme.petals[p.tone];
        } else if (p.type === 'stem') {
          ctx.fillStyle = activeTheme.stem;
        } else {
          ctx.fillStyle = activeTheme.ribbon;
        }
        ctx.fillText(p.ch, sx, sy);
      }

      // Drifting falling ASCII petals
      ctx.font = `500 ${Math.max(10, 12 * scale)}px "JetBrains Mono", monospace`;
      for (const d of driftPetals) {
        d.y += d.vy;
        d.ph += 0.025;
        if (d.y > 240) {
          d.y = -210;
          d.x = (Math.random() - 0.5) * 420;
        }
        ctx.globalAlpha = 0.55;
        ctx.fillStyle = activeTheme.petals[1];
        ctx.fillText(d.ch, cx + (d.x + Math.sin(d.ph) * 20) * scale, cy + d.y * scale);
      }
      ctx.globalAlpha = 1;

      // Swaying hanging gift tag: "for Ishqi ♥"
      const tagAnchorX = cx + 28 * scale;
      const tagAnchorY = cy + 124 * scale;
      const swing = Math.sin(time * 1.45) * 0.14;
      ctx.save();
      ctx.translate(tagAnchorX, tagAnchorY);
      ctx.rotate(swing);
      ctx.strokeStyle = activeTheme.ribbon;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(10 * scale, 22 * scale);
      ctx.stroke();

      ctx.translate(10 * scale, 22 * scale);
      const tw = 96 * scale;
      const th = 34 * scale;
      ctx.fillStyle = 'rgba(20, 14, 24, 0.92)';
      ctx.strokeStyle = activeTheme.petals[1];
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.roundRect(-tw * 0.25, 0, tw, th, 7 * scale);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fff5f8';
      ctx.font = `${Math.max(13, 18 * scale)}px "Great Vibes", cursive`;
      ctx.fillText('for Ishqi ♥', tw * 0.25, th * 0.55);
      ctx.restore();
    }
    loop();
  }

  /* -------------------------------------------------------------------
     CHAPTER V: "Smile • Digits" — Ishqi's Photo in Animated 0s & 1s
     ------------------------------------------------------------------- */
  async function initDigitsPortrait() {
    const section = document.getElementById('digits');
    const stage = document.getElementById('digits-stage');
    const canvas = document.getElementById('digits-canvas');
    if (!section || !stage || !canvas || !window.ISHQI_PORTRAIT_B64) return;
    const ctx = canvas.getContext('2d');

    const replayBtn = document.getElementById('digits-replay-btn');
    const zoomBtn = document.getElementById('digits-zoom-btn');
    const blendSlider = document.getElementById('digits-blend-slider');
    const blendVal = document.getElementById('digits-blend-val');
    const zoomBadge = document.getElementById('digits-zoom-badge');

    const [portraitImg, origImg] = await Promise.all([
      loadImage(window.ISHQI_PORTRAIT_B64),
      loadImage(window.ISHQI_ORIGINAL_B64 || window.ISHQI_PORTRAIT_B64),
    ]);

    // Sample high-resolution luminance & gradient map
    const COLS = 88;
    const ROWS = 110;
    const sc = document.createElement('canvas');
    sc.width = COLS;
    sc.height = ROWS;
    const sCtx = sc.getContext('2d', { willReadFrequently: true });
    sCtx.drawImage(portraitImg, 0, 0, COLS, ROWS);
    const imgData = sCtx.getImageData(0, 0, COLS, ROWS).data;

    // Build particles for crisp portrait & swirl assembly from left darkness
    const particles = [];
    for (let ry = 0; ry < ROWS; ry++) {
      for (let cx = 0; cx < COLS; cx++) {
        const i = (ry * COLS + cx) * 4;
        const r = imgData[i];
        const g = imgData[i + 1];
        const b = imgData[i + 2];
        const rawLum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

        // Contrast curve tailored to silver-white on obsidian
        const lum = Math.pow(clamp((rawLum - 0.03) / 0.92, 0, 1), 0.9);
        if (lum < 0.055) continue;

        const nx = (cx + 0.5) / COLS;
        const ny = (ry + 0.5) / ROWS;

        // Extra crisp boost near eyes, irises & smile
        const dEyeL = Math.hypot(nx - LANDMARKS.eyeLeft.x, ny - LANDMARKS.eyeLeft.y);
        const dEyeR = Math.hypot(nx - LANDMARKS.eyeRight.x, ny - LANDMARKS.eyeRight.y);
        const dSmile = Math.hypot((nx - LANDMARKS.smileCenter.x) * 0.75, (ny - LANDMARKS.smileCenter.y) * 1.45);
        const isDetail = dEyeL < 0.068 || dEyeR < 0.068 || dSmile < 0.065;

        particles.push({
          nx,
          ny,
          lum,
          isDetail,
          digit: Math.random() > 0.48 ? '1' : '0',
          // Swirl launch position from left edge darkness
          sx: -0.35 - Math.random() * 0.65,
          sy: ny + (Math.random() - 0.5) * 0.75,
          delay: (nx * 0.45 + Math.random() * 0.25) * 0.58,
          arc: (Math.random() - 0.5) * 0.36,
          flickerSeed: Math.random() * 100,
        });
      }
    }

    // Extra fine sub-grid micro-digits specifically for her eyes & smile (drawIrisDetails)
    const finePts = [];
    const subSample = (center, rx, ry, density) => {
      const fW = 240, fH = 300;
      const fc = document.createElement('canvas');
      fc.width = fW; fc.height = fH;
      const fx = fc.getContext('2d', { willReadFrequently: true });
      fx.drawImage(portraitImg, 0, 0, fW, fH);
      const fd = fx.getImageData(0, 0, fW, fH).data;
      for (let dy = -ry; dy <= ry; dy += density) {
        for (let dx = -rx; dx <= rx; dx += density) {
          if ((dx * dx) / (rx * rx) + (dy * dy) / (ry * ry) > 1) continue;
          const u = clamp(center.x + dx, 0, 0.999);
          const v = clamp(center.y + dy, 0, 0.999);
          const px = Math.floor(u * fW);
          const py = Math.floor(v * fH);
          const idx = (py * fW + px) * 4;
          const lum = (0.299 * fd[idx] + 0.587 * fd[idx + 1] + 0.114 * fd[idx + 2]) / 255;
          if (lum > 0.25) {
            finePts.push({
              nx: u,
              ny: v,
              lum,
              digit: Math.random() > 0.5 ? '1' : '0',
            });
          }
        }
      }
    };
    subSample(LANDMARKS.eyeLeft, 0.055, 0.036, 0.0068);
    subSample(LANDMARKS.eyeRight, 0.058, 0.036, 0.0068);
    subSample(LANDMARKS.smileCenter, 0.072, 0.042, 0.0074);

    let cw = 0, ch = 0;
    function resize() {
      cw = stage.clientWidth || 640;
      ch = stage.clientHeight || 580;
      canvas.width = Math.floor(cw * DPR);
      canvas.height = Math.floor(ch * DPR);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    }
    resize();
    window.addEventListener('resize', resize);

    // Camera zoom/pan state
    let zoomed = false;
    let cam = { scale: 1.0, fx: 0.5, fy: 0.5 };
    let targetCam = { scale: 1.0, fx: 0.5, fy: 0.5 };
    let blendAlpha = 0;
    let swirlStart = performance.now();
    let hasAutoPlayed = false;

    function replaySwirl() {
      swirlStart = performance.now();
    }

    if (replayBtn) replayBtn.addEventListener('click', replaySwirl);

    if (zoomBtn) {
      zoomBtn.addEventListener('click', () => {
        zoomed = !zoomed;
        zoomBtn.classList.toggle('active', zoomed);
        zoomBtn.setAttribute('aria-pressed', String(zoomed));
        zoomBtn.textContent = zoomed ? '↩ Zoom Back Out' : '🔍 Zoom Into Her Smile & Eyes';
        if (zoomed) {
          targetCam = { scale: 2.45, fx: LANDMARKS.faceCenter.x, fy: LANDMARKS.faceCenter.y };
          if (zoomBadge) zoomBadge.textContent = 'Close-up: Her Eyes & Smile in 0s and 1s';
        } else {
          targetCam = { scale: 1.0, fx: 0.5, fy: 0.5 };
          if (zoomBadge) zoomBadge.textContent = 'Drag to explore • Scroll or pinch to zoom';
        }
      });
    }

    if (blendSlider) {
      blendSlider.addEventListener('input', () => {
        const v = parseInt(blendSlider.value, 10) || 0;
        blendAlpha = v / 100;
        if (blendVal) blendVal.textContent = `${v}%`;
      });
    }

    // Drag to pan & wheel to zoom
    let panDrag = false, px0 = 0, py0 = 0;
    canvas.addEventListener('pointerdown', (e) => {
      panDrag = true;
      px0 = e.clientX;
      py0 = e.clientY;
    });
    window.addEventListener('pointerup', () => { panDrag = false; });
    window.addEventListener('pointermove', (e) => {
      if (!panDrag || targetCam.scale <= 1.05) return;
      const dx = (e.clientX - px0) / (Math.max(1, cw) * targetCam.scale);
      const dy = (e.clientY - py0) / (Math.max(1, ch) * targetCam.scale);
      targetCam.fx = clamp(targetCam.fx - dx, 0.16, 0.84);
      targetCam.fy = clamp(targetCam.fy - dy, 0.14, 0.86);
      px0 = e.clientX;
      py0 = e.clientY;
    });

    canvas.addEventListener('wheel', (e) => {
      if (!e.ctrlKey && targetCam.scale === 1 && e.deltaY > 0) return;
      e.preventDefault();
      targetCam.scale = clamp(targetCam.scale - e.deltaY * 0.0022, 1.0, 3.2);
      if (targetCam.scale > 1.15 && !zoomed) {
        targetCam.fx = LANDMARKS.faceCenter.x;
        targetCam.fy = LANDMARKS.faceCenter.y;
      }
    }, { passive: false });

    observeSection(section, () => {
      if (!hasAutoPlayed) {
        hasAutoPlayed = true;
        replaySwirl();
      }
    });

    function drawIrisCatchlights(dx, dy, dw, dh, zoomFactor) {
      const eyes = [LANDMARKS.eyeLeft, LANDMARKS.eyeRight];
      for (const eye of eyes) {
        const ex = dx + eye.x * dw;
        const ey = dy + eye.y * dh;
        const rad = dw * 0.022;
        const g = ctx.createRadialGradient(ex, ey, 0, ex, ey, rad);
        g.addColorStop(0, `rgba(255, 255, 255, ${0.42 * clamp(zoomFactor, 0.6, 1.3)})`);
        g.addColorStop(0.35, 'rgba(225, 232, 245, 0.16)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(ex, ey, rad, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function loop(now) {
      requestAnimationFrame(loop);
      if (!isVisible(section)) return;

      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, cw, ch);

      // Smooth camera interpolation
      cam.scale = lerp(cam.scale, targetCam.scale, 0.085);
      cam.fx = lerp(cam.fx, targetCam.fx, 0.085);
      cam.fy = lerp(cam.fy, targetCam.fy, 0.085);

      const baseScale = Math.min(cw / 560, ch / 700) * 0.96;
      const dw = 560 * baseScale;
      const dh = 700 * baseScale;
      const dx = (cw - dw) * 0.5;
      const dy = (ch - dh) * 0.5;

      ctx.save();
      ctx.translate(cw * 0.5, ch * 0.5);
      ctx.scale(cam.scale, cam.scale);
      ctx.translate(-(dx + cam.fx * dw), -(dy + cam.fy * dh));

      // Blended natural photograph layer (slider controlled)
      if (blendAlpha > 0.005) {
        ctx.save();
        ctx.globalAlpha = blendAlpha * 0.92;
        ctx.drawImage(origImg, dx, dy, dw, dh);
        ctx.restore();
      }

      const elapsedSec = (now - swirlStart) / 1000;
      const digitDim = clamp(1 - blendAlpha * 0.72, 0.22, 1);
      const cellPx = Math.max(4.6, (dw / COLS) * 1.18);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `600 ${cellPx.toFixed(2)}px "JetBrains Mono", monospace`;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const rawT = clamp((elapsedSec - p.delay) / 1.35, 0, 1);
        // Smooth easeOutCubic
        const ease = 1 - Math.pow(1 - rawT, 3);

        let nx = p.nx;
        let ny = p.ny;
        let motionGlow = 1;
        if (rawT < 1 && !REDUCED_MOTION) {
          const swirl = Math.sin(ease * Math.PI) * p.arc;
          nx = lerp(p.sx, p.nx, ease) + swirl * 0.35;
          ny = lerp(p.sy, p.ny, ease) + Math.sin(ease * Math.PI * 1.5 + p.flickerSeed) * 0.08 * (1 - ease);
          motionGlow = 0.65 + (1 - ease) * 0.65;
        }

        const x = dx + nx * dw;
        const y = dy + ny * dh;

        const twinkle = 0.92 + 0.08 * Math.sin(now * 0.0028 + p.flickerSeed);
        const alpha = clamp(p.lum * twinkle * digitDim * motionGlow, 0.05, 1);

        // Soft luminous silver-white tint
        const lumByte = Math.round(lerp(150, 255, p.lum));
        ctx.fillStyle = `rgba(${lumByte},${lumByte},${Math.min(255, lumByte + 6)},${alpha.toFixed(3)})`;
        ctx.fillText(p.digit, x, y);

        // Occasional subtle live binary flip
        if (rawT >= 1 && (Math.floor(now * 0.003 + p.flickerSeed) % 37 === 0) && Math.random() < 0.01) {
          p.digit = p.digit === '1' ? '0' : '1';
        }
      }

      // Ultra-fine iris & smile micro-digit layer (especially visible on zoom!)
      if (elapsedSec > 0.95 || REDUCED_MOTION) {
        const fineFade = REDUCED_MOTION ? 1 : clamp((elapsedSec - 0.95) / 0.8, 0, 1);
        const fineSize = Math.max(2.3, cellPx * 0.44);
        ctx.font = `600 ${fineSize.toFixed(2)}px "JetBrains Mono", monospace`;
        for (let i = 0; i < finePts.length; i++) {
          const fp = finePts[i];
          const a = clamp(fp.lum * 0.85 * fineFade * digitDim * (cam.scale > 1.3 ? 1.15 : 0.72), 0.1, 1);
          ctx.fillStyle = `rgba(255,255,255,${a.toFixed(3)})`;
          ctx.fillText(fp.digit, dx + fp.nx * dw, dy + fp.ny * dh);
        }
        drawIrisCatchlights(dx, dy, dw, dh, cam.scale * fineFade * digitDim);
      }

      ctx.restore();
    }
    requestAnimationFrame(loop);
  }

  /* -------------------------------------------------------------------
     FINALE: Wax Seal Petal Shower & Sky Wish Fireworks
     ------------------------------------------------------------------- */
  function initLetterActions(heroApi) {
    const sealBtn = document.getElementById('wax-seal-btn');
    const wishBtn = document.getElementById('wish-sky-btn');

    if (sealBtn) {
      sealBtn.addEventListener('click', () => {
        triggerPetalShower(85);
        showToast('Always yours, Ishqi ♥');
      });
    }

    if (wishBtn) {
      wishBtn.addEventListener('click', () => {
        triggerOverlayHeartFireworks(4);
        triggerPetalShower(60);
        if (heroApi && heroApi.grandFinale) heroApi.grandFinale();
        showToast('Happy New Year, Ishqi ♥ — Wish sent into the sky ✨');
      });
    }
  }

  /* -------------------------------------------------------------------
     Bootstrap all engines on DOM ready
     ------------------------------------------------------------------- */
  document.addEventListener('DOMContentLoaded', () => {
    initNavSpy();
    initAmbientAudio();
    const heroApi = initHero();
    initGarden();
    initLanguagesPortrait();
    initFloralHeart();
    initAsciiBouquet();
    initDigitsPortrait();
    initLetterActions(heroApi);
  });
})();
