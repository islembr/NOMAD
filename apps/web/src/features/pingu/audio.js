/* ------------------------------------------------------------------
   AUDIO — emplacement des sources sonores
   ------------------------------------------------------------------
   Dépose tes fichiers dans le dossier  audio/  puis renseigne leur chemin
   ci-dessous (ex. "audio/music-blog.mp3"). Tant qu'une source vaut null :
     - musique : silence
     - effets  : petit son synthétisé (WebAudio) pour que le jeu ne soit pas muet
   ------------------------------------------------------------------ */
const AUDIO_SOURCES = {
  music: {
    menu: null, // "audio/music-menu.mp3"
    blog: null, // "audio/music-blog.mp3"
    shop: null, // "audio/music-shop.mp3"
    dark: null, // "audio/music-games.mp3"
  },
  sfx: {
    click: null, // clic de menu
    dialog: null, // bip de dialogue
    jump: null,
    bounce: null, // trampoline
    boost: null, // bouton turbo
    slip: null, // bouton équilibre : Pingu glisse
    throw: null, // lancer de boule de neige
    bearHit: null, // ours touché
    bearDie: null, // ours éliminé
    hit: null, // Pingu blessé
    win: null, // niveau terminé
    lose: null, // game over
  },
};

/* Sons synthétisés de secours : notes = [fréquence début, fréquence fin, durée en s] */
const SYNTH = {
  click: { type: "square", vol: 0.15, notes: [[660, 660, 0.05]] },
  dialog: { type: "square", vol: 0.08, notes: [[880, 880, 0.03]] },
  jump: { type: "square", vol: 0.15, notes: [[300, 600, 0.12]] },
  bounce: { type: "sine", vol: 0.3, notes: [[200, 800, 0.25]] },
  boost: { type: "sawtooth", vol: 0.15, notes: [[200, 900, 0.3]] },
  slip: { type: "triangle", vol: 0.25, notes: [[400, 100, 0.3]] },
  throw: { type: "triangle", vol: 0.2, notes: [[500, 250, 0.1]] },
  bearHit: { type: "triangle", vol: 0.3, notes: [[180, 120, 0.1]] },
  bearDie: { type: "sawtooth", vol: 0.2, notes: [[300, 60, 0.5]] },
  hit: { type: "square", vol: 0.2, notes: [[200, 80, 0.25]] },
  win: {
    type: "square",
    vol: 0.15,
    notes: [
      [523, 523, 0.12],
      [659, 659, 0.12],
      [784, 784, 0.12],
      [1047, 1047, 0.3],
    ],
  },
  lose: {
    type: "triangle",
    vol: 0.25,
    notes: [
      [392, 392, 0.2],
      [330, 330, 0.2],
      [262, 262, 0.2],
      [196, 196, 0.45],
    ],
  },
};

export function createAudio() {
  let ctx = null,
    unlocked = false,
    musicEl = null,
    wantedKey = null,
    musicVol = 0.5,
    sfxVol = 0.7,
    muted = false,
    fadeTimer = null;
  const sfxCache = {};

  const musicLevel = () => (muted ? 0 : musicVol);

  function unlock() {
    if (unlocked) {
      if (ctx?.state === "suspended") void ctx.resume().catch(() => {});
      return;
    }
    unlocked = true;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      ctx = null;
    }
    if (ctx && ctx.state === "suspended") void ctx.resume().catch(() => {});
    if (wantedKey) playMusic(wantedKey);
  }

  function synth(name) {
    const def = SYNTH[name];
    if (!ctx || !def || muted || sfxVol <= 0) return;
    let t = ctx.currentTime;
    for (const [f0, f1, d] of def.notes) {
      const osc = ctx.createOscillator(),
        gain = ctx.createGain();
      osc.type = def.type;
      osc.frequency.setValueAtTime(f0, t);
      osc.frequency.linearRampToValueAtTime(f1, t + d);
      gain.gain.setValueAtTime(def.vol * sfxVol, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + d);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + d);
      t += d;
    }
  }

  function playSfx(name) {
    if (!unlocked) return;
    const src = AUDIO_SOURCES.sfx[name];
    if (!src) return synth(name);
    if (muted || sfxVol <= 0) return;
    const a = (sfxCache[name] ||= new Audio(src)).cloneNode();
    a.volume = sfxVol;
    a.play().catch(() => {});
  }

  function fadeTo(el, target, ms, done) {
    clearInterval(fadeTimer);
    const start = el.volume,
      t0 = performance.now();
    fadeTimer = setInterval(() => {
      const k = Math.min(1, (performance.now() - t0) / ms);
      el.volume = start + (target - start) * k;
      if (k >= 1) {
        clearInterval(fadeTimer);
        if (done) done();
      }
    }, 40);
  }

  function playMusic(key) {
    wantedKey = key;
    if (!unlocked) return;
    const src = AUDIO_SOURCES.music[key];
    if (musicEl && musicEl.__key === key && !musicEl.paused) return;
    const old = musicEl;
    musicEl = null;
    if (old) {
      fadeTo(old, 0, 400, () => old.pause());
    }
    if (!src) return;
    const a = new Audio(src);
    a.loop = true;
    a.volume = 0;
    a.__key = key;
    musicEl = a;
    a.play()
      .then(() => fadeTo(a, musicLevel(), 600))
      .catch(() => {});
  }

  function stopMusic() {
    wantedKey = null;
    if (musicEl) {
      const old = musicEl;
      musicEl = null;
      fadeTo(old, 0, 400, () => old.pause());
    }
  }

  return {
    dispose() {
      clearInterval(fadeTimer);
      musicEl?.pause();
      if (ctx && ctx.state !== "closed") void ctx.close().catch(() => {});
    },
    unlock,
    playSfx,
    playMusic,
    stopMusic,
    set(opts) {
      if (opts.music !== undefined) musicVol = opts.music;
      if (opts.sfx !== undefined) sfxVol = opts.sfx;
      if (opts.mute !== undefined) muted = opts.mute;
      if (musicEl) {
        clearInterval(fadeTimer);
        musicEl.volume = musicLevel();
      }
    },
    pauseMusic(p) {
      if (!musicEl) return;
      if (p) musicEl.pause();
      else musicEl.play().catch(() => {});
    },
  };
}
