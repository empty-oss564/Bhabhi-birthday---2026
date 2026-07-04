/* ==================================================================
   HAPPY BIRTHDAY, BHABHI — SCRIPT
   Everything below is organised into small, commented sections:
     1. Canvas particle engine (stars, fireworks, confetti, dust)
     2. DOM particle spawners (hearts/sparkles, petals, balloons)
     3. The cinematic timeline (curtain -> gift -> celebration)
     4. Music + mute control
     5. Gentle parallax on pointer / device tilt
   ================================================================== */

(() => {
  'use strict';

  /* ---------------------------------------------------------------
     0. SHARED HELPERS
     --------------------------------------------------------------- */
  const rand = (min, max) => Math.random() * (max - min) + min;
  const choice = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* =================================================================
     1. CANVAS PARTICLE ENGINE
     A single canvas renders four kinds of particles: ambient stars,
     firework bursts, confetti rain, and drifting gold "magic dust".
     Kept in one place so we only run one requestAnimationFrame loop.
     ================================================================= */
  const canvas = document.getElementById('fx-canvas');
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, DPR = Math.min(window.devicePixelRatio || 1, 2);

  function resizeCanvas(){
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = W * DPR; canvas.height = H * DPR;
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  // ---- particle stores ----
  const stars = [];
  const fireworks = [];   // rocket + explosion particles
  const confetti = [];
  const dust = [];

  const STAR_COUNT = window.innerWidth < 600 ? 70 : 140;

  function seedStars(){
    for (let i = 0; i < STAR_COUNT; i++){
      stars.push({
        x: rand(0, W),
        y: rand(0, H),
        r: rand(0.5, 1.8),
        baseAlpha: rand(0.25, 1),
        twinkleSpeed: rand(0.4, 1.6),
        phase: rand(0, Math.PI * 2),
        bornAt: performance.now() + rand(0, 4000), // stagger the "slow appear"
      });
    }
  }
  seedStars();

  function seedDust(){
    const count = window.innerWidth < 600 ? 18 : 32;
    for (let i = 0; i < count; i++){
      dust.push({
        x: rand(0, W), y: rand(0, H),
        vx: rand(-0.15, 0.15), vy: rand(-0.25, -0.05),
        r: rand(1, 2.6),
        hue: choice(['gold','rose']),
        phase: rand(0, Math.PI * 2),
      });
    }
  }
  seedDust();

  // ---- fireworks ----
  function launchFirework(x, y, paletteOverride){
    const palette = paletteOverride || choice([
      ['#ffe6ad', '#f2c675'],
      ['#ff85a8', '#c23a63'],
      ['#c9b6ff', '#8a5cff'],
      ['#ffffff', '#f2c675'],
    ]);
    const count = 42;
    for (let i = 0; i < count; i++){
      const angle = (Math.PI * 2 * i) / count + rand(-0.06, 0.06);
      const speed = rand(1.6, 4.6);
      fireworks.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1,
        decay: rand(0.010, 0.018),
        color: choice(palette),
        size: rand(1.5, 3),
        gravity: 0.045,
      });
    }
  }

  function fireworksShow(originYFactor = 0.4, bursts = 6, spread = true){
    let i = 0;
    const timer = setInterval(() => {
      const x = spread ? rand(W * 0.15, W * 0.85) : W / 2;
      const y = rand(H * (originYFactor - 0.12), H * (originYFactor + 0.1));
      launchFirework(x, y);
      i++;
      if (i >= bursts) clearInterval(timer);
    }, 260);
  }

  // ---- confetti ----
  const CONFETTI_COLORS = ['#f2c675', '#ff85a8', '#8a5cff', '#ffe6ad', '#fbf0e0', '#c23a63'];
  function spawnConfettiBurst(amount = 140){
    for (let i = 0; i < amount; i++){
      confetti.push({
        x: rand(0, W), y: rand(-40, -4),
        w: rand(6, 10), h: rand(8, 14),
        vx: rand(-0.6, 0.6), vy: rand(1.4, 3.2),
        rot: rand(0, Math.PI * 2), vr: rand(-0.12, 0.12),
        color: choice(CONFETTI_COLORS),
        life: rand(220, 420),
      });
    }
  }

  /* ---- main render loop ---- */
  let showStars = false;
  let showDust = false;
  let lastTime = performance.now();

  function tick(now){
    const dt = Math.min(now - lastTime, 40); // clamp for tab-switch jumps
    lastTime = now;
    ctx.clearRect(0, 0, W, H);

    // ---- stars ----
    if (showStars){
      for (const s of stars){
        if (now < s.bornAt) continue;
        const age = Math.min((now - s.bornAt) / 900, 1); // fade-in duration
        s.phase += 0.001 * s.twinkleSpeed * dt;
        const twinkle = 0.55 + 0.45 * Math.sin(s.phase);
        const alpha = s.baseAlpha * twinkle * age;
        ctx.beginPath();
        ctx.fillStyle = `rgba(255,250,235,${alpha.toFixed(3)})`;
        ctx.shadowColor = 'rgba(255,240,200,0.9)';
        ctx.shadowBlur = 4;
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.shadowBlur = 0;
    }

    // ---- magic dust ----
    if (showDust){
      for (const d of dust){
        d.x += d.vx * (dt / 16); d.y += d.vy * (dt / 16);
        d.phase += 0.02 * (dt / 16);
        if (d.y < -10) { d.y = H + 10; d.x = rand(0, W); }
        if (d.x < -10) d.x = W + 10;
        if (d.x > W + 10) d.x = -10;
        const glow = 0.5 + 0.5 * Math.sin(d.phase);
        const color = d.hue === 'gold' ? `242,198,117` : `255,133,168`;
        ctx.beginPath();
        ctx.fillStyle = `rgba(${color},${(0.35 + glow * 0.45).toFixed(2)})`;
        ctx.shadowColor = `rgba(${color},0.9)`;
        ctx.shadowBlur = 8;
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.shadowBlur = 0;
    }

    // ---- fireworks ----
    for (let i = fireworks.length - 1; i >= 0; i--){
      const p = fireworks[i];
      p.vy += p.gravity * (dt / 16);
      p.x += p.vx * (dt / 16);
      p.y += p.vy * (dt / 16);
      p.life -= p.decay * (dt / 16);
      if (p.life <= 0){ fireworks.splice(i, 1); continue; }
      ctx.beginPath();
      ctx.fillStyle = p.color;
      ctx.globalAlpha = Math.max(p.life, 0);
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 10;
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;
    }

    // ---- confetti ----
    for (let i = confetti.length - 1; i >= 0; i--){
      const c = confetti[i];
      c.x += c.vx * (dt / 16);
      c.y += c.vy * (dt / 16);
      c.rot += c.vr * (dt / 16);
      c.life -= dt / 16;
      if (c.life <= 0 || c.y > H + 20){ confetti.splice(i, 1); continue; }
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.fillStyle = c.color;
      ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
      ctx.restore();
    }

    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  /* =================================================================
     2. DOM PARTICLE SPAWNERS — hearts, gold sparkles, petals, balloons
     These loop forever once their stage is unlocked, using cheap CSS
     animations so the canvas isn't overloaded.
     ================================================================= */
  const floatersEl = document.getElementById('floaters');
  const petalsEl = document.getElementById('petals');
  const balloonsEl = document.getElementById('balloons');

  function spawnFloater(){
    const el = document.createElement('span');
    const isHeart = Math.random() > 0.45;
    el.className = 'floater' + (isHeart ? '' : ' spark');
    el.textContent = isHeart ? '💗' : '✦';
    el.style.left = rand(2, 96) + 'vw';
    el.style.fontSize = rand(0.7, 1.6) + 'rem';
    el.style.setProperty('--s', rand(0.7, 1.3).toFixed(2));
    el.style.setProperty('--drift', rand(-40, 40) + 'px');
    el.style.animationDuration = rand(7, 13) + 's';
    floatersEl.appendChild(el);
    setTimeout(() => el.remove(), 14000);
  }

  function spawnPetal(){
    const el = document.createElement('span');
    el.className = 'petal';
    el.style.left = rand(0, 100) + 'vw';
    el.style.setProperty('--drift', rand(-60, 60) + 'px');
    el.style.animationDuration = rand(6, 11) + 's';
    el.style.opacity = rand(0.6, 1).toFixed(2);
    const scale = rand(0.6, 1.3);
    el.style.transform = `scale(${scale})`;
    petalsEl.appendChild(el);
    setTimeout(() => el.remove(), 12000);
  }

  const BALLOON_COLORS = [
    ['#ff85a8', '#c23a63'], ['#f2c675', '#b5843a'],
    ['#8a5cff', '#5b34c9'], ['#fbf0e0', '#d8c6a5'],
  ];
  function spawnBalloon(){
    const wrap = document.createElement('div');
    wrap.className = 'balloon';
    wrap.style.left = rand(4, 90) + 'vw';
    wrap.style.animationDuration = rand(10, 16) + 's';
    const [c1, c2] = choice(BALLOON_COLORS);
    wrap.innerHTML = `<div class="string"></div><div class="body" style="background:linear-gradient(160deg, ${c1}, ${c2});"></div>`;
    balloonsEl.appendChild(wrap);
    setTimeout(() => wrap.remove(), 17000);
  }

  let floaterInterval, petalInterval, balloonInterval;
  function startAmbientLoops(){
    document.body.classList.add('show-floaters', 'show-petals', 'show-balloons');
    floaterInterval = setInterval(spawnFloater, 550);
    petalInterval = setInterval(spawnPetal, 700);
    balloonInterval = setInterval(spawnBalloon, 1200);
    // a first eager wave so the screen doesn't feel empty
    for (let i = 0; i < 10; i++) setTimeout(spawnFloater, i * 120);
    for (let i = 0; i < 8; i++) setTimeout(spawnPetal, i * 150);
    for (let i = 0; i < 6; i++) setTimeout(spawnBalloon, i * 260);
  }
  // taper balloons after a while so they don't dominate forever
  function taperBalloons(){
    setTimeout(() => clearInterval(balloonInterval), 9000);
  }

  /* =================================================================
     3. THE CINEMATIC TIMELINE
     ================================================================= */
  const body = document.body;
  const beginBtn = document.getElementById('beginBtn');
  const giftStage = document.getElementById('giftStage');
  const giftHint = document.getElementById('giftHint');
  const gift = document.getElementById('giftBox');
  const celebrateStage = document.getElementById('celebrateStage');
  const cakeWrap = document.getElementById('cakeWrap');
  const candles = Array.from(document.querySelectorAll('.candle'));
  const birthdayTitle = document.getElementById('birthdayTitle');
  const birthdayDate = document.getElementById('birthdayDate');
  const birthdaySub = document.querySelector('.birthday-sub');
  const photoFrames = document.getElementById('photoFrames');

  function beginShow(){
    body.classList.add('curtain-open');
    unlockAudio();

    // stars slowly appear over the dark sky
    showStars = true;
    body.classList.add('show-rays');

    // reveal the gift stage shortly after the curtain lifts
    setTimeout(() => {
      giftStage.classList.add('is-active');
      setTimeout(() => giftHint.style.opacity = '', 800);
    }, 900);

    // start the ambient gold dust once things are calm
    setTimeout(() => { showDust = true; }, 1400);
  }

  function openGift(){
    if (gift.classList.contains('opened')) return;
    gift.classList.add('opened');
    giftHint.style.opacity = '0';

    // fireworks + confetti celebrate the reveal
    const rect = gift.getBoundingClientRect();
    launchFirework(rect.left + rect.width / 2, rect.top);
    fireworksShow(0.35, 7, true);
    spawnConfettiBurst(160);
    setTimeout(() => spawnConfettiBurst(90), 900);

    startAmbientLoops();
    taperBalloons();

    // zoom out of the gift stage, then bring in the celebration
    setTimeout(() => {
      giftStage.classList.add('done');
      setTimeout(() => {
        giftStage.classList.remove('is-active');
        celebrateStage.classList.add('is-active');
        runCelebrationSequence();
      }, 900);
    }, 1300);
  }

  function runCelebrationSequence(){
    // cake rises in
    setTimeout(() => cakeWrap.classList.add('reveal'), 150);

    // candles light one by one, left to right
    candles.forEach((c, i) => {
      setTimeout(() => c.classList.add('lit'), 1100 + i * 380);
    });

    // title glows in premium-style, then date, then subtitle, then photos
    const candlesDone = 1100 + candles.length * 380;
    setTimeout(() => birthdayTitle.classList.add('reveal'), candlesDone + 300);
    setTimeout(() => birthdayDate.classList.add('reveal'), candlesDone + 1300);
    setTimeout(() => birthdaySub.classList.add('reveal'), candlesDone + 2000);
    setTimeout(() => photoFrames.classList.add('reveal'), candlesDone + 2400);

    // a little firework flourish once the title has landed
    setTimeout(() => fireworksShow(0.3, 3, true), candlesDone + 400);
  }

  beginBtn.addEventListener('click', beginShow);
  gift.addEventListener('click', openGift);
  gift.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openGift(); }
  });
  gift.setAttribute('tabindex', '0');
  gift.setAttribute('role', 'button');
  gift.setAttribute('aria-label', 'Open your gift');

  /* =================================================================
     4. MUSIC + MUTE CONTROL
     Autoplay is blocked by browsers until a user gesture happens —
     "Begin the Magic" is that gesture, so we try to play right there.
     ================================================================= */
  const bgMusic = document.getElementById('bgMusic');
  const muteBtn = document.getElementById('muteBtn');
  bgMusic.volume = 0.55;

  function unlockAudio(){
    const playPromise = bgMusic.play();
    if (playPromise && playPromise.catch){
      playPromise.catch(() => {
        // No audio file supplied yet, or autoplay blocked — that's fine,
        // the visuals still run. Replace music/birthday-song-placeholder.mp3
        // with a real file to hear it.
      });
    }
  }

  muteBtn.addEventListener('click', () => {
    bgMusic.muted = !bgMusic.muted;
    muteBtn.textContent = bgMusic.muted ? '🔇' : '🔈';
  });

  /* =================================================================
     5. GENTLE PARALLAX
     The whole stage drifts very slightly toward the pointer / device
     tilt. We nudge the *stage wrapper* rather than the gift/cake
     elements themselves, since those already own their own transform
     animations (appear, bob, reveal) — layering another transform
     directly on them would fight the CSS and break the reveal.
     ================================================================= */
  if (!prefersReducedMotion){
    let targetX = 0, targetY = 0, curX = 0, curY = 0;

    window.addEventListener('pointermove', (e) => {
      targetX = (e.clientX / window.innerWidth - 0.5) * 2;
      targetY = (e.clientY / window.innerHeight - 0.5) * 2;
    });

    window.addEventListener('deviceorientation', (e) => {
      if (e.gamma == null) return;
      targetX = Math.max(-1, Math.min(1, e.gamma / 30));
      targetY = Math.max(-1, Math.min(1, (e.beta - 45) / 30));
    });

    function parallaxLoop(){
      curX += (targetX - curX) * 0.05;
      curY += (targetY - curY) * 0.05;
      giftStage.style.backgroundPosition = `${curX * 10}px ${curY * 10}px`;
      celebrateStage.style.transform = `translate(${curX * 5}px, ${curY * 5}px)`;
      requestAnimationFrame(parallaxLoop);
    }
    requestAnimationFrame(parallaxLoop);
  }

})();
