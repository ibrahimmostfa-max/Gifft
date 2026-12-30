/* =========================================================
   CONFIG — عدّل بياناتكم الشخصية هنا بسهولة
   ========================================================= */
const CONFIG = {
  // الرمز السري المكوّن من 8 أرقام (يوم/شهر/سنة بصيغة DDMMYYYY)
  passcode: '08092025',

  // تاريخ بداية العلاقة (YYYY-MM-DD)
  startDate: '2025-09-08',

  // التاريخ المعروض في العنوان الرئيسي
  heroDate: '01 Jan 2027',

  // اسم خطيبتك أو لقبها
  fianceeName: 'حبيبتي',

  // العبارة القصيرة تحت الترحيب
  heroTagline: 'سنة جديدة تبدأ... وأنتِ أجمل أقداري',

  // فقرات رسالتك الرومانسية في رأس السنة
  letterParagraphs: [
   "النهاردة بداية سنه جديده 2027 ومع بدايتها كدا هي احسن سنه في كل السنين اللي فاتت دي علشان السنه دي انا داخلها معاكي انتي مع البنت الوحيده اللي حبيتها واتمنيت انها تكون معايا ونكمل العمر سوا والحمدلله ربنا حققلي دا وداخل السنه الجديده دي وانتي معايا وان شاء الله نفضل مع بعض طول العمر ومنتفرقش أبداً وعايز اقولك اني بحبك اوي اوي اوي وربنا يخليكي ليا ي حبيبتي وميحرمناش من بعض أبداً"
  ],

  // التوقيع وتاريخ الرسالة أسفل البطاقة
  letterSignature:"بحبك اوي ❤️",
  letterDateSeal: '1 يناير 2027',

  // جمل كوكبة القلب التفاعلية (8-10 جمل قصيرة)
  constellationPhrases: [
    'انتي احلى حاجه حصلتلي',
    'بحب أشوفك دايماً مبسوطة',
    'وجودك هو أجمل حاجه في حياتي',
    'تعرفي اني أحبك اوي؟',
    'ضحكتك تردّ لي روحي',
    'انتي اللي بتهوني كل همومي',
    'بحبك كل يوم اكتر من اللي قبله',
    'ربنا يخلينا لبعض دايمًا',
    'أوعدك أبقى سندك دايمًا',
    'كل عام وأنتِ نجمتي الوحيدة'
  ],

  // إعدادات مشغل الأغنية (اسم الملف النسبي داخل مجلد المشروع)
  songTitle: 'I Will Always Love You',
  songSubtitle: 'مختارة لكِ خصيصًا',
  audioSrc: 'audio.mp3'
};

/* =========================================================
   STATE
   ========================================================= */
const state = {
  unlocked: false,
  muted: false,
  isPlaying: false,
  audioReady: false,
  enteredCode: '',
  lockBusy: false,
  constellationStep: 0,
  constellationComplete: false,
  selectedStarIndex: -1
};

/* =========================================================
   DOM REFERENCES
   ========================================================= */
const body = document.body;
const mainContent = document.getElementById('main-content');
const soundToggle = document.getElementById('sound-toggle');
const bgAudio = document.getElementById('bg-audio');

// Lock screen
const lockScreen = document.getElementById('lock-screen');
const lockContainer = document.getElementById('lock-container');
const codeSlots = Array.from(document.querySelectorAll('.code-slot'));
const lockFeedback = document.getElementById('lock-feedback');
const clearBtn = document.getElementById('clear-btn');
const backspaceBtn = document.getElementById('backspace-btn');

// Counter
const countDays = document.getElementById('count-days');
const countHours = document.getElementById('count-hours');
const countMinutes = document.getElementById('count-minutes');
const countSeconds = document.getElementById('count-seconds');
const counterSummary = document.getElementById('counter-summary');

// Player
const vinylStage = document.querySelector('.vinyl-stage');
const playPauseBtn = document.getElementById('play-pause-btn');
const seekBar = document.getElementById('seek-bar');
const progressFill = document.getElementById('progress-fill');
const currentTimeEl = document.getElementById('current-time');
const totalDurationEl = document.getElementById('total-duration');
const moonImg = document.getElementById('moon-img');

/* =========================================================
   1. APPLY PERSONALIZED CONFIG TEXT
   ========================================================= */
function applyConfig() {
  document.getElementById('hero-date').textContent = CONFIG.heroDate;
  document.getElementById('hero-greeting').textContent = `كل عام وأنتِ بخير يا ${CONFIG.fianceeName}`;
  document.getElementById('hero-tagline').textContent = CONFIG.heroTagline;

  const [y, m, d] = CONFIG.startDate.split('-').map(Number);
  document.getElementById('counter-subtitle').textContent = `سوا من ${d}-${m}-${y}`;

  const letterBody = document.getElementById('letter-body');
  letterBody.innerHTML = '';
  CONFIG.letterParagraphs.forEach((text) => {
    const p = document.createElement('p');
    p.textContent = text;
    letterBody.appendChild(p);
  });
  document.getElementById('letter-signature').textContent = CONFIG.letterSignature;
  document.getElementById('letter-date-seal').textContent = CONFIG.letterDateSeal;

  document.getElementById('song-title').textContent = CONFIG.songTitle;
  document.getElementById('song-artist').textContent = CONFIG.songSubtitle;
  if (!bgAudio) {
    console.error('[Audio Player] <audio id="bg-audio"> element not found in index.html.');
  } else {
    if (bgAudio.getAttribute('src') !== CONFIG.audioSrc) {
      bgAudio.setAttribute('src', CONFIG.audioSrc);
      bgAudio.load();
    }
    bgAudio.volume = 1;
    bgAudio.muted = state.muted;
    if (bgAudio.readyState >= 1 && Number.isFinite(bgAudio.duration)) {
      state.audioReady = true;
      totalDurationEl.textContent = formatTime(bgAudio.duration);
      console.info(
        `[Audio Player] loadedmetadata (cached): "${bgAudio.currentSrc || CONFIG.audioSrc}" — duration ${formatTime(bgAudio.duration)} (readyState=${bgAudio.readyState}).`
      );
    }
  }

  // Graceful moon image fallback if moon.png is absent
  moonImg.addEventListener('error', () => {
    moonImg.style.display = 'none';
  });
}

/* =========================================================
   2. WEB AUDIO UI CHIMES (NO BACKGROUND MUSIC FALLBACK)
   ========================================================= */
let audioCtx = null;
let masterGain = null;

function ensureAudioContext() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    audioCtx = new Ctx();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = state.muted ? 0 : 0.7;
    masterGain.connect(audioCtx.destination);
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq, duration = 0.25, volume = 0.08, type = 'sine', delay = 0) {
  if (state.muted) return;
  const ctx = ensureAudioContext();
  if (!ctx || !masterGain) return;

  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(masterGain);
  osc.start(now);
  osc.stop(now + duration + 0.04);
}

function playKeyClick() {
  playTone(580, 0.09, 0.035, 'triangle');
}

function playErrorTone() {
  playTone(230, 0.22, 0.06, 'sine', 0);
  playTone(190, 0.28, 0.06, 'sine', 0.11);
}

function playStarChime(stepIndex) {
  // Ascending dreamy pentatonic sparkle
  const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5, 1567.98, 1760];
  const f = scale[stepIndex % scale.length];
  playTone(f, 0.9, 0.06, 'sine', 0);
  playTone(f * 2, 0.55, 0.022, 'triangle', 0.04);
}

/* =========================================================
   3. MUSIC PLAYER & GLOBAL MUTE TOGGLE
   ========================================================= */
function formatTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function syncPlayingUI() {
  const activeVisual = state.isPlaying && !state.muted;
  playPauseBtn.classList.toggle('is-playing', state.isPlaying);
  playPauseBtn.setAttribute('aria-pressed', String(state.isPlaying));
  playPauseBtn.setAttribute('aria-label', state.isPlaying ? 'إيقاف الأغنية' : 'تشغيل الأغنية');
  vinylStage.classList.toggle('is-playing', state.isPlaying);

  soundToggle.classList.toggle('is-playing', activeVisual || (!state.muted && state.unlocked));
  soundToggle.setAttribute('aria-pressed', String(state.muted));
}

const MEDIA_ERROR_NAMES = {
  1: 'MEDIA_ERR_ABORTED',
  2: 'MEDIA_ERR_NETWORK',
  3: 'MEDIA_ERR_DECODE',
  4: 'MEDIA_ERR_SRC_NOT_SUPPORTED'
};

function logAudioError(context, err = null) {
  const mediaErr = bgAudio ? bgAudio.error : null;
  const code = mediaErr ? mediaErr.code : null;
  console.error(`[Audio Player] ${context}`, {
    configuredSrc: CONFIG.audioSrc,
    currentSrc: bgAudio ? bgAudio.currentSrc : null,
    errorCode: code,
    errorName: code ? MEDIA_ERROR_NAMES[code] || 'UNKNOWN' : err ? err.name : 'NONE',
    errorMessage: mediaErr ? mediaErr.message : err ? err.message : '',
    networkState: bgAudio ? bgAudio.networkState : -1,
    readyState: bgAudio ? bgAudio.readyState : -1,
    paused: bgAudio ? bgAudio.paused : null,
    muted: bgAudio ? bgAudio.muted : null,
    volume: bgAudio ? bgAudio.volume : null
  });
}

async function startPlayback(trigger = 'play-button') {
  if (!bgAudio) {
    logAudioError('Cannot play because #bg-audio element is missing.');
    return;
  }

  if (state.muted) {
    state.muted = false;
    if (masterGain) masterGain.gain.value = 0.7;
  }
  bgAudio.muted = false;
  bgAudio.volume = 1;

  // Retry loading if a previous transient error left the media element in an error state
  if (bgAudio.error) {
    console.warn(`[Audio Player] Reloading "${CONFIG.audioSrc}" after previous error (trigger=${trigger}).`);
    bgAudio.load();
  }

  try {
    const playPromise = bgAudio.play();
    if (playPromise !== undefined) {
      await playPromise;
    }
    state.isPlaying = true;
    state.audioReady = true;
  } catch (err) {
    state.isPlaying = false;
    if (err && err.name === 'NotAllowedError') {
      console.warn(
        `[Audio Player] Autoplay was blocked by browser policy (trigger=${trigger}). Click the play button to start "${CONFIG.audioSrc}".`,
        err
      );
    } else {
      logAudioError(`Failed to play "${CONFIG.audioSrc}" (trigger=${trigger}).`, err);
    }
  }
  syncPlayingUI();
}

function pausePlayback() {
  if (!bgAudio) return;
  bgAudio.pause();
  state.isPlaying = false;
  syncPlayingUI();
}

function togglePlayback() {
  if (bgAudio && !bgAudio.paused && state.isPlaying) {
    pausePlayback();
  } else {
    startPlayback('play-button');
  }
}

function toggleMute() {
  state.muted = !state.muted;
  if (bgAudio) {
    bgAudio.muted = state.muted;
  }
  if (masterGain) {
    masterGain.gain.value = state.muted ? 0 : 0.7;
  }
  syncPlayingUI();
}

bgAudio.addEventListener('loadedmetadata', () => {
  state.audioReady = true;
  totalDurationEl.textContent = formatTime(bgAudio.duration);
  console.info(
    `[Audio Player] loadedmetadata: "${bgAudio.currentSrc || CONFIG.audioSrc}" — duration ${formatTime(bgAudio.duration)} (${bgAudio.duration.toFixed(2)}s).`
  );
});

bgAudio.addEventListener('canplay', () => {
  state.audioReady = true;
  console.info(
    `[Audio Player] canplay: "${bgAudio.currentSrc || CONFIG.audioSrc}" (readyState=${bgAudio.readyState}, networkState=${bgAudio.networkState}).`
  );
});

bgAudio.addEventListener('play', () => {
  state.isPlaying = true;
  syncPlayingUI();
  console.info(
    `[Audio Player] play: "${bgAudio.currentSrc || CONFIG.audioSrc}" at ${formatTime(bgAudio.currentTime)}.`
  );
});

bgAudio.addEventListener('pause', () => {
  state.isPlaying = false;
  syncPlayingUI();
});

bgAudio.addEventListener('ended', () => {
  console.info(`[Audio Player] ended: "${bgAudio.currentSrc || CONFIG.audioSrc}" (loop=${bgAudio.loop}).`);
  if (!bgAudio.loop) {
    state.isPlaying = false;
    syncPlayingUI();
  }
});

bgAudio.addEventListener('error', () => {
  state.audioReady = false;
  state.isPlaying = false;
  logAudioError(`Failed to load "${CONFIG.audioSrc}".`);
  syncPlayingUI();
});

bgAudio.addEventListener('timeupdate', () => {
  if (!bgAudio.duration) return;
  const pct = (bgAudio.currentTime / bgAudio.duration) * 100;
  seekBar.value = pct.toFixed(2);
  progressFill.style.width = `${pct}%`;
  currentTimeEl.textContent = formatTime(bgAudio.currentTime);
});

seekBar.addEventListener('input', () => {
  const pct = Number(seekBar.value);
  progressFill.style.width = `${pct}%`;
  if (bgAudio.duration) {
    bgAudio.currentTime = (pct / 100) * bgAudio.duration;
    currentTimeEl.textContent = formatTime(bgAudio.currentTime);
  }
});

playPauseBtn.addEventListener('click', togglePlayback);
soundToggle.addEventListener('click', toggleMute);

/* =========================================================
   4. SECTION 1: PASSCODE LOCK SCREEN
   ========================================================= */
function updateCodeDisplay(statusClass = '') {
  const len = state.enteredCode.length;
  codeSlots.forEach((slot, i) => {
    const span = slot.querySelector('span');
    const char = state.enteredCode[i] || '';
    span.textContent = char;
    slot.classList.toggle('filled', Boolean(char));
    slot.classList.toggle('active', !statusClass && i === len);
    slot.classList.toggle('error', statusClass === 'error');
    slot.classList.toggle('success', statusClass === 'success');
  });
}

function handleDigitInput(digit) {
  if (state.unlocked || state.lockBusy) return;
  if (state.enteredCode.length >= CONFIG.passcode.length) return;

  playKeyClick();
  state.enteredCode += digit;
  lockFeedback.textContent = '';
  lockFeedback.classList.remove('is-success');
  updateCodeDisplay();

  if (state.enteredCode.length === CONFIG.passcode.length) {
    verifyPasscode();
  }
}

function handleBackspace() {
  if (state.unlocked || state.lockBusy || state.enteredCode.length === 0) return;
  playKeyClick();
  state.enteredCode = state.enteredCode.slice(0, -1);
  lockFeedback.textContent = '';
  updateCodeDisplay();
}

function handleClear() {
  if (state.unlocked || state.lockBusy || state.enteredCode.length === 0) return;
  playKeyClick();
  state.enteredCode = '';
  lockFeedback.textContent = '';
  updateCodeDisplay();
}

function verifyPasscode() {
  state.lockBusy = true;
  if (state.enteredCode === CONFIG.passcode) {
    updateCodeDisplay('success');
    lockFeedback.textContent = 'أهلاً بكِ يا نجمتي ✨';
    lockFeedback.classList.add('is-success');
    // Call startPlayback directly inside the user gesture so browsers allow audio.mp3
    startPlayback('unlock');

    setTimeout(() => {
      state.unlocked = true;
      lockScreen.classList.add('is-unlocked');
      body.classList.remove('locked');
      mainContent.setAttribute('aria-hidden', 'false');
      startFireworks();
      launchHeroSalvo();
      syncPlayingUI();
      observeReveals();
    }, 480);
  } else {
    updateCodeDisplay('error');
    lockFeedback.textContent = 'الرمز غير صحيح، جرّبي مرة ثانية';
    lockContainer.classList.remove('shake');
    void lockContainer.offsetWidth; // trigger reflow for shake replay
    lockContainer.classList.add('shake');
    playErrorTone();

    setTimeout(() => {
      state.enteredCode = '';
      state.lockBusy = false;
      updateCodeDisplay();
    }, 620);
  }
}

document.querySelectorAll('.key-btn[data-digit]').forEach((btn) => {
  btn.addEventListener('click', () => {
    btn.classList.add('pressed');
    setTimeout(() => btn.classList.remove('pressed'), 130);
    handleDigitInput(btn.dataset.digit);
  });
});

backspaceBtn.addEventListener('click', handleBackspace);
clearBtn.addEventListener('click', handleClear);

window.addEventListener('keydown', (e) => {
  if (state.unlocked) return;
  if (/^\d$/.test(e.key)) {
    handleDigitInput(e.key);
  } else if (e.key === 'Backspace') {
    handleBackspace();
  } else if (e.key === 'Escape') {
    handleClear();
  }
});

/* =========================================================
   5. GLOBAL GOLDEN SPIRAL GALAXY NEBULA & STARFIELD CANVAS
   ========================================================= */
function initGalaxyBackdrop() {
  const canvas = document.getElementById('galaxy-canvas');
  const ctx = canvas.getContext('2d');
  let width = 0;
  let height = 0;
  let dpr = 1;
  let stars = [];
  let nebulaParticles = [];
  let shootingStars = [];
  let time = 0;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildScene();
  }

  function buildScene() {
    const starCount = Math.min(260, Math.max(120, Math.floor((width * height) / 4800)));
    stars = Array.from({ length: starCount }, () => {
      const tint = Math.random();
      let color = '#fffaf0';
      if (tint > 0.72) color = '#f3e5ab';
      else if (tint > 0.9) color = '#e6b84d';
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() < 0.1 ? Math.random() * 1.6 + 1.1 : Math.random() * 1.1 + 0.35,
        alpha: Math.random() * 0.65 + 0.2,
        speed: Math.random() * 0.02 + 0.008,
        phase: Math.random() * Math.PI * 2,
        color
      };
    });

    // Golden / amber spiral galaxy dust particles
    const armCount = 3;
    const dustCount = Math.min(340, Math.max(180, Math.floor(width * 0.35)));
    const maxR = Math.min(width, height) * 0.56;
    nebulaParticles = Array.from({ length: dustCount }, (_, i) => {
      const arm = i % armCount;
      const distNorm = Math.pow(Math.random(), 0.78);
      const r = distNorm * maxR;
      const baseAngle = (arm / armCount) * Math.PI * 2;
      const spiralTwist = distNorm * 3.8;
      const scatter = (Math.random() - 0.5) * (0.48 + distNorm * 0.75);
      return {
        r,
        distNorm,
        angle: baseAngle + spiralTwist + scatter,
        size: (1 - distNorm * 0.55) * (Math.random() * 2.1 + 0.7),
        alpha: (1 - distNorm * 0.78) * (Math.random() * 0.34 + 0.08),
        warmth: Math.random()
      };
    });
  }

  function spawnShootingStar() {
    shootingStars.push({
      x: Math.random() * width * 0.8 + width * 0.1,
      y: Math.random() * height * 0.35,
      vx: -(Math.random() * 4.5 + 4),
      vy: Math.random() * 2.2 + 1.6,
      life: 0,
      maxLife: Math.random() * 34 + 30
    });
  }

  function render() {
    time += 0.0014;
    const scrollShift = Math.min(window.scrollY || 0, 1200) * 0.06;

    // Deep space background
    ctx.fillStyle = '#050505';
    ctx.fillRect(0, 0, width, height);

    // Subtle cosmic galaxy core positioned softly at center/top
    const cx = width * 0.5;
    const cy = Math.min(height * 0.34, 340) - scrollShift * 0.6;
    const coreR = Math.min(width, height) * 0.52;

    const coreGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, coreR);
    coreGrad.addColorStop(0, 'rgba(243, 229, 171, 0.22)');
    coreGrad.addColorStop(0.18, 'rgba(212, 175, 55, 0.14)');
    coreGrad.addColorStop(0.42, 'rgba(154, 102, 22, 0.07)');
    coreGrad.addColorStop(0.75, 'rgba(65, 38, 10, 0.025)');
    coreGrad.addColorStop(1, 'rgba(5, 5, 5, 0)');
    ctx.fillStyle = coreGrad;
    ctx.fillRect(0, 0, width, height);

    // Rotating tilted spiral nebula clouds
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.22);
    ctx.scale(1.18, 0.58);

    // Soft spiral glow ribbons
    const ribGrad = ctx.createRadialGradient(0, 0, 6, 0, 0, coreR * 0.68);
    ribGrad.addColorStop(0, 'rgba(255, 244, 198, 0.24)');
    ribGrad.addColorStop(0.32, 'rgba(212, 175, 55, 0.1)');
    ribGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = ribGrad;
    ctx.beginPath();
    ctx.arc(0, 0, coreR * 0.68, 0, Math.PI * 2);
    ctx.fill();

    // Dust particles spiraling gently
    nebulaParticles.forEach((p) => {
      const a = p.angle + time * (1.15 - p.distNorm * 0.35);
      const px = Math.cos(a) * p.r;
      const py = Math.sin(a) * p.r;
      ctx.beginPath();
      ctx.arc(px, py, p.size, 0, Math.PI * 2);
      if (p.warmth > 0.6) {
        ctx.fillStyle = `rgba(243, 229, 171, ${p.alpha})`;
      } else if (p.warmth > 0.25) {
        ctx.fillStyle = `rgba(212, 175, 55, ${p.alpha})`;
      } else {
        ctx.fillStyle = `rgba(196, 128, 36, ${p.alpha * 0.9})`;
      }
      ctx.fill();
    });
    ctx.restore();

    // Twinkling starfield across screen
    stars.forEach((s) => {
      const twinkle = 0.55 + 0.45 * Math.sin(time * 28 * s.speed * 4 + s.phase);
      const a = s.alpha * twinkle;
      const sy = (s.y - scrollShift * (s.r * 0.35) + height * 2) % height;
      ctx.globalAlpha = a;
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, sy, s.r, 0, Math.PI * 2);
      ctx.fill();

      // Tiny cross sparkle on the brightest stars
      if (s.r > 1.75 && twinkle > 0.86) {
        ctx.strokeStyle = s.color;
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(s.x - 4.5, sy);
        ctx.lineTo(s.x + 4.5, sy);
        ctx.moveTo(s.x, sy - 4.5);
        ctx.lineTo(s.x, sy + 4.5);
        ctx.stroke();
      }
    });
    ctx.globalAlpha = 1;

    // Occasional delicate shooting star
    if (Math.random() < 0.0028 && shootingStars.length < 2) {
      spawnShootingStar();
    }
    shootingStars = shootingStars.filter((st) => st.life < st.maxLife);
    shootingStars.forEach((st) => {
      st.life += 1;
      st.x += st.vx;
      st.y += st.vy;
      const progress = st.life / st.maxLife;
      const fade = Math.sin(progress * Math.PI);
      const grad = ctx.createLinearGradient(st.x, st.y, st.x - st.vx * 14, st.y - st.vy * 14);
      grad.addColorStop(0, `rgba(255, 246, 206, ${fade * 0.85})`);
      grad.addColorStop(1, 'rgba(212, 175, 55, 0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(st.x, st.y);
      ctx.lineTo(st.x - st.vx * 14, st.y - st.vy * 14);
      ctx.stroke();
    });

    requestAnimationFrame(render);
  }

  resize();
  window.addEventListener('resize', resize);
  render();
}

/* =========================================================
   6. SECTION 2: GOLDEN CANVAS FIREWORKS
   ========================================================= */
let fireworksRunning = false;
let fireworksLaunchFn = null;

function initFireworks() {
  const canvas = document.getElementById('fireworks-canvas');
  const ctx = canvas.getContext('2d');
  let width = 0;
  let height = 0;
  let dpr = 1;
  let rockets = [];
  let particles = [];
  let autoTimer = null;

  const goldPalette = ['#FFFDF0', '#F3E5AB', '#E8C95F', '#D4AF37', '#F4B956', '#FFDF91'];

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = canvas.clientWidth || window.innerWidth;
    height = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function launchRocket(targetX, targetY) {
    const startX = targetX !== undefined ? targetX : width * (0.14 + Math.random() * 0.72);
    const goalY = targetY !== undefined ? targetY : height * (0.12 + Math.random() * 0.38);
    rockets.push({
      x: startX,
      y: height + 10,
      vx: (Math.random() - 0.5) * 1.1,
      vy: -(Math.random() * 2.2 + Math.sqrt(Math.max(height - goalY, 120)) * 0.34),
      goalY,
      trail: []
    });
  }

  function explode(x, y) {
    const style = Math.random();
    const count = Math.floor(Math.random() * 26 + 52);
    const ringBoost = style > 0.65;

    for (let i = 0; i < count; i++) {
      const angle = ringBoost ? (i / count) * Math.PI * 2 : Math.random() * Math.PI * 2;
      const speed = ringBoost
        ? (Math.random() * 0.6 + 2.8) * (width < 500 ? 0.85 : 1.1)
        : (Math.random() * 3.8 + 0.8) * (width < 500 ? 0.82 : 1.08);
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        alpha: 1,
        decay: Math.random() * 0.012 + 0.008,
        gravity: 0.036,
        drag: 0.983,
        size: Math.random() * 1.8 + 0.9,
        color: goldPalette[Math.floor(Math.random() * goldPalette.length)],
        twinkle: Math.random() > 0.45
      });
    }

    // Soft golden flash halo
    particles.push({
      x,
      y,
      isFlash: true,
      alpha: 0.55,
      decay: 0.055,
      size: 62
    });
  }

  function loop() {
    if (!fireworksRunning) return;

    // Fade previous frame transparently so galaxy canvas shines right through!
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
    ctx.fillRect(0, 0, width, height);
    ctx.globalCompositeOperation = 'lighter';

    // Rockets rising
    rockets = rockets.filter((r) => {
      r.trail.push({ x: r.x, y: r.y });
      if (r.trail.length > 9) r.trail.shift();

      r.x += r.vx;
      r.y += r.vy;
      r.vy += 0.06;

      if (r.trail.length > 1) {
        const g = ctx.createLinearGradient(
          r.x, r.y,
          r.trail[0].x, r.trail[0].y
        );
        g.addColorStop(0, 'rgba(255, 244, 198, 0.9)');
        g.addColorStop(1, 'rgba(212, 175, 55, 0)');
        ctx.strokeStyle = g;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(r.x, r.y);
        ctx.lineTo(r.trail[0].x, r.trail[0].y);
        ctx.stroke();
      }

      if (r.vy >= -0.6 || r.y <= r.goalY) {
        explode(r.x, r.y);
        return false;
      }
      return true;
    });

    // Sparks bursting
    particles = particles.filter((p) => {
      p.alpha -= p.decay;
      if (p.alpha <= 0.01) return false;

      if (p.isFlash) {
        const fg = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size);
        fg.addColorStop(0, `rgba(255, 243, 190, ${p.alpha})`);
        fg.addColorStop(1, 'rgba(212, 175, 55, 0)');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        return true;
      }

      p.vx *= p.drag;
      p.vy *= p.drag;
      p.vy += p.gravity;
      p.x += p.vx;
      p.y += p.vy;

      const flicker = p.twinkle ? 0.65 + Math.random() * 0.35 : 1;
      ctx.globalAlpha = Math.max(0, p.alpha * flicker);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      return true;
    });

    ctx.globalAlpha = 1;
    requestAnimationFrame(loop);
  }

  resize();
  window.addEventListener('resize', resize);

  fireworksLaunchFn = () => {
    launchRocket(width * 0.25, height * 0.28);
    setTimeout(() => launchRocket(width * 0.74, height * 0.24), 240);
    setTimeout(() => launchRocket(width * 0.5, height * 0.18), 520);
  };

  window.startFireworks = () => {
    if (fireworksRunning) return;
    fireworksRunning = true;
    resize();
    loop();
    autoTimer = setInterval(() => {
      if (window.scrollY < window.innerHeight * 1.15 && document.visibilityState === 'visible') {
        launchRocket();
        if (Math.random() > 0.55) {
          setTimeout(() => launchRocket(), 280);
        }
      }
    }, 1500);
  };

  // Keep reference clean if user clicks hero for an extra spark burst
  document.getElementById('hero').addEventListener('click', (e) => {
    if (!fireworksRunning) return;
    if (e.target.closest('a, button')) return;
    const rect = canvas.getBoundingClientRect();
    explode(e.clientX - rect.left, e.clientY - rect.top);
    playTone(880 + Math.random() * 240, 0.28, 0.025, 'sine');
  });

  // Cleanup unused var warning guard
  void autoTimer;
}

function launchHeroSalvo() {
  if (fireworksLaunchFn) fireworksLaunchFn();
}

/* =========================================================
   7. SECTION 3: LIVE RELATIONSHIP COUNTER
   ========================================================= */
function formatArabicYears(n) {
  if (n === 1) return 'سنة';
  if (n === 2) return 'سنتين';
  if (n >= 3 && n <= 10) return `${n} سنوات`;
  return `${n} سنة`;
}

function formatArabicMonths(n) {
  if (n === 1) return 'شهر';
  if (n === 2) return 'شهرين';
  if (n >= 3 && n <= 10) return `${n} شهور`;
  return `${n} شهر`;
}

function formatArabicDays(n) {
  if (n === 1) return 'يوم';
  if (n === 2) return 'يومين';
  if (n >= 3 && n <= 10) return `${n} أيام`;
  return `${n} يوم`;
}

function getCalendarDiff(start, now) {
  let years = now.getFullYear() - start.getFullYear();
  let months = now.getMonth() - start.getMonth();
  let days = now.getDate() - start.getDate();

  if (days < 0) {
    months -= 1;
    const prevMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);
    days += prevMonthEnd.getDate();
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  return {
    years: Math.max(0, years),
    months: Math.max(0, months),
    days: Math.max(0, days)
  };
}

function initCounter() {
  const [sy, sm, sd] = CONFIG.startDate.split('-').map(Number);
  const startLocal = new Date(sy, sm - 1, sd, 0, 0, 0, 0);

  function update() {
    const now = new Date();
    const diffMs = Math.max(0, now.getTime() - startLocal.getTime());

    const totalSeconds = Math.floor(diffMs / 1000);
    const totalDays = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    countDays.textContent = totalDays.toLocaleString('en-US');
    countHours.textContent = String(hours).padStart(2, '0');
    countMinutes.textContent = String(minutes).padStart(2, '0');
    countSeconds.textContent = String(seconds).padStart(2, '0');

    const { years, months, days } = getCalendarDiff(startLocal, now);
    const parts = [];
    if (years > 0) parts.push(formatArabicYears(years));
    if (months > 0) parts.push(formatArabicMonths(months));
    if (days > 0 || parts.length === 0) parts.push(formatArabicDays(days));
    counterSummary.textContent = parts.join(' و ');
  }

  update();
  setInterval(update, 1000);
}

/* =========================================================
   8. SECTION 5: INTERACTIVE HEART STAR CONSTELLATION
   ========================================================= */
function buildHeartPoints(numPoints) {
  // Sample classic parametric heart densely to distribute stars evenly by arc length
  const samples = 800;
  const cx = 180;
  const cy = 152;
  const scale = 8.7;
  const raw = [];
  let totalLen = 0;

  for (let i = 0; i <= samples; i++) {
    // Start at bottom tip (PI) and sweep clockwise around the heart back to PI
    const t = Math.PI + (i / samples) * Math.PI * 2;
    const x = cx + scale * (16 * Math.pow(Math.sin(t), 3));
    const y = cy - scale * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
    if (i > 0) {
      const prev = raw[i - 1];
      totalLen += Math.hypot(x - prev.x, y - prev.y);
    }
    raw.push({ x, y, len: totalLen });
  }

  const stars = [];
  for (let k = 0; k < numPoints; k++) {
    const targetLen = (k / numPoints) * totalLen;
    let found = raw[0];
    for (let j = 1; j < raw.length; j++) {
      if (raw[j].len >= targetLen) {
        found = raw[j];
        break;
      }
    }
    stars.push({ x: Number(found.x.toFixed(1)), y: Number(found.y.toFixed(1)) });
  }
  return stars;
}

function initConstellation() {
  const svgNS = 'http://www.w3.org/2000/svg';
  const stage = document.querySelector('.constellation-stage');
  const guidePath = document.getElementById('heart-guide-path');
  const auraPath = document.getElementById('heart-aura-path');
  const linesGroup = document.getElementById('constellation-lines');
  const starsGroup = document.getElementById('constellation-stars');
  const subtitle = document.getElementById('constellation-subtitle');
  const phraseEl = document.getElementById('constellation-phrase');
  const dotsWrap = document.getElementById('constellation-dots');
  const countEl = document.getElementById('constellation-count');
  const sparkleCanvas = document.getElementById('sparkle-canvas');
  const spCtx = sparkleCanvas.getContext('2d');

  const phrases = CONFIG.constellationPhrases;
  const total = phrases.length;
  const pts = buildHeartPoints(total);

  // Build exact SVG path string for guide & aura fill
  const dStr = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ') + ' Z';
  guidePath.setAttribute('d', dStr);
  auraPath.setAttribute('d', dStr);

  // Progress dots
  dotsWrap.innerHTML = '';
  const dotEls = phrases.map(() => {
    const d = document.createElement('span');
    d.className = 'c-dot';
    dotsWrap.appendChild(d);
    return d;
  });
  countEl.textContent = `0 / ${total}`;

  // Mini sparkle bursts on star tap
  let sparkles = [];
  let sparkleRaf = null;
  let spWidth = 0;
  let spHeight = 0;

  function resizeSparkleCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = sparkleCanvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    if (Math.abs(rect.width - spWidth) < 1 && Math.abs(rect.height - spHeight) < 1) return;
    spWidth = rect.width;
    spHeight = rect.height;
    sparkleCanvas.width = Math.floor(spWidth * dpr);
    sparkleCanvas.height = Math.floor(spHeight * dpr);
    spCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  window.addEventListener('resize', () => {
    spWidth = 0;
    resizeSparkleCanvas();
  });

  function spawnSparkles(svgX, svgY, amount = 18) {
    resizeSparkleCanvas();
    if (!spWidth || !spHeight) return;

    const sx = (svgX / 360) * spWidth;
    const sy = (svgY / 330) * spHeight;

    for (let i = 0; i < amount; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = Math.random() * 2.5 + 0.7;
      sparkles.push({
        x: sx,
        y: sy,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        alpha: 1,
        decay: Math.random() * 0.025 + 0.018,
        r: Math.random() * 2.1 + 0.8
      });
    }

    if (!sparkleRaf) {
      const animate = () => {
        spCtx.clearRect(0, 0, spWidth, spHeight);
        sparkles = sparkles.filter((sp) => {
          sp.alpha -= sp.decay;
          if (sp.alpha <= 0) return false;
          sp.x += sp.vx;
          sp.y += sp.vy;
          sp.vx *= 0.96;
          sp.vy *= 0.96;
          spCtx.globalAlpha = sp.alpha;
          spCtx.fillStyle = '#fff5cf';
          spCtx.beginPath();
          spCtx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
          spCtx.fill();
          return true;
        });
        spCtx.globalAlpha = 1;
        if (sparkles.length > 0) {
          sparkleRaf = requestAnimationFrame(animate);
        } else {
          sparkleRaf = null;
        }
      };
      sparkleRaf = requestAnimationFrame(animate);
    }
  }

  function showPhrase(text) {
    phraseEl.classList.remove('is-visible');
    setTimeout(() => {
      phraseEl.textContent = text;
      phraseEl.classList.add('is-visible');
    }, 120);
  }

  function drawLine(fromIdx, toIdx) {
    const a = pts[fromIdx];
    const b = pts[toIdx];
    const line = document.createElementNS(svgNS, 'line');
    line.setAttribute('x1', a.x);
    line.setAttribute('y1', a.y);
    line.setAttribute('x2', b.x);
    line.setAttribute('y2', b.y);
    line.classList.add('constellation-line');
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    line.style.strokeDasharray = `${length}`;
    line.style.strokeDashoffset = `${length}`;
    linesGroup.appendChild(line);
    // Trigger smooth draw transition
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        line.style.strokeDashoffset = '0';
      });
    });
  }

  const starEls = pts.map((pt, idx) => {
    const g = document.createElementNS(svgNS, 'g');
    g.classList.add('star-node');
    g.setAttribute('transform', `translate(${pt.x}, ${pt.y})`);
    g.setAttribute('tabindex', '0');
    g.setAttribute('role', 'button');
    g.setAttribute('aria-label', `نجمة رقم ${idx + 1}`);
    if (idx === 0) g.classList.add('is-active');

    const pulseRing = document.createElementNS(svgNS, 'circle');
    pulseRing.setAttribute('r', '10');
    pulseRing.classList.add('star-pulse-ring');

    const halo = document.createElementNS(svgNS, 'circle');
    halo.setAttribute('r', '9.5');
    halo.classList.add('star-halo');

    // Crisp 4-point star polygon
    const starShape = document.createElementNS(svgNS, 'path');
    starShape.setAttribute('d', 'M0,-6.8 L1.8,-1.8 L6.8,0 L1.8,1.8 L0,6.8 L-1.8,1.8 L-6.8,0 L-1.8,-1.8 Z');
    starShape.classList.add('star-core');

    // Large mobile-friendly invisible tap target
    const hit = document.createElementNS(svgNS, 'circle');
    hit.setAttribute('r', '22');
    hit.classList.add('star-hit');

    g.appendChild(pulseRing);
    g.appendChild(halo);
    g.appendChild(starShape);
    g.appendChild(hit);

    const onTap = () => {
      if (state.constellationComplete) {
        starEls.forEach((el) => el.classList.remove('is-selected'));
        void g.offsetWidth;
        g.classList.add('is-selected');
        playStarChime(idx);
        spawnSparkles(pt.x, pt.y, 16);
        showPhrase(phrases[idx]);
        return;
      }

      if (idx !== state.constellationStep) {
        // Gentle nudge toward the currently glowing star
        const targetEl = starEls[state.constellationStep];
        targetEl.classList.remove('is-selected');
        void targetEl.offsetWidth;
        targetEl.classList.add('is-selected');
        return;
      }

      // Activate current star and draw glowing line to the next
      g.classList.remove('is-active');
      g.classList.add('is-visited');
      dotEls[idx].classList.add('is-lit');
      playStarChime(idx);
      spawnSparkles(pt.x, pt.y, 22);
      showPhrase(phrases[idx]);

      const nextIdx = (idx + 1) % total;
      drawLine(idx, nextIdx);

      state.constellationStep += 1;
      countEl.textContent = `${state.constellationStep} / ${total}`;

      if (state.constellationStep >= total) {
        state.constellationComplete = true;
        stage.classList.add('is-complete');
        subtitle.style.opacity = '0';
        setTimeout(() => {
          subtitle.textContent = 'المس أي نجمة وترجع لك كلمتها';
          subtitle.style.opacity = '1';
        }, 320);

        // Celebration sparkle wave along the full heart
        pts.forEach((p, i) => {
          setTimeout(() => spawnSparkles(p.x, p.y, 8), i * 80);
        });
      } else {
        starEls[nextIdx].classList.add('is-active');
      }
    };

    g.addEventListener('click', onTap);
    g.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onTap();
      }
    });

    starsGroup.appendChild(g);
    return g;
  });
}

/* =========================================================
   9. SCROLL REVEAL OBSERVER
   ========================================================= */
function observeReveals() {
  const els = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) {
    els.forEach((el) => el.classList.add('is-visible'));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.16 }
  );
  els.forEach((el) => io.observe(el));
}

/* =========================================================
   BOOT
   ========================================================= */
document.addEventListener('DOMContentLoaded', () => {
  applyConfig();
  initGalaxyBackdrop();
  initFireworks();
  initCounter();
  initConstellation();
  updateCodeDisplay();
  syncPlayingUI();
});
