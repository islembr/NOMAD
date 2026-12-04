import { createAudio } from "./audio.js";

// The supplied platformer runs entirely inside one expedition workspace.
export function mountPingu(root) {
  const $ = (id) => root.querySelector("#" + id);

  const world = root;
  const abort = new AbortController();
  const listen = (node, type, fn) =>
    node.addEventListener(type, fn, { signal: abort.signal });
  const AudioManager = createAudio();
  const registered = Array.from(
    world.querySelectorAll("[data-pingu-platform]"),
  );
  const original = registered.map((node) => [
    node,
    node.getAttribute("style"),
    node.getAttribute("class"),
  ]);
  function restoreCards() {
    for (const [node, style, cls] of original) {
      if (style === null) node.removeAttribute("style");
      else node.setAttribute("style", style);
      if (cls === null) node.removeAttribute("class");
      else node.setAttribute("class", cls);
      for (const key of Object.keys(node))
        if (key.startsWith("__")) delete node[key];
    }
  }
  let raf = 0;
  const pingu = $("pingu"),
    msg = $("msg"),
    SITE = $("site"),
    hud = $("hud"),
    livesEl = $("lives"),
    dialogEl = $("dialog");
  const keys = {};

  const GRAV = 1800,
    SPEED = 260,
    JUMP = 720;
  let MAXLIVES = 3;
  const BW = 61,
    BH = 64,
    BHIT = 36;

  /* ------------------------------------------------------------------
   Niveaux = différents sites web. Chaque site a ses lignes de plateformes :
   p / li / h = blocs (glace si melt > 0)     M = carrousel mobile
   B = trampoline   C = bouton équilibre (centre)   G = bouton fantôme
   T = bouton turbo (propulsion horizontale)   "!" derrière = un ours dessus
   ------------------------------------------------------------------ */
  const LEVELS = [
    {
      name: "Expedition Journal",
      url: "Expedition Journal",
      theme: "t-blog",
      challenge: "la glace fond sous tes pieds ! Clique les ❄ pour la refaire.",
      nav: ["🐧 Expedition Journal", "Observations · Camp de base"],
      texts: [
        "Cher journal…",
        "Des traces dans la neige",
        "Recette : poisson grillé",
        "Il fait -20° ce matin",
        "Où sont mes poissons ?",
      ],
      rows: "p li p C p! li h B li p li C p li p! h li p li p",
      melt: 0.35,
      flakes: 5,
      flood: 0,
      music: "blog",
      // ton : chaleureux, comme un journal intime au coin du feu
      story: {
        intro: [
          {
            who: "🐧 Pingu",
            text: "Cher journal… ce matin, mon garde-manger était vide. Plus un seul poisson, pas même une arête.",
          },
          {
            who: "🐧 Pingu",
            text: "Il reste des traces dans la neige. Elles montent… tout en haut de ce carnet de terrain, jusqu'à la barre de navigation.",
          },
          {
            who: "📖 Journal",
            text: "Attention : la glace fond vite sous les pattes. Les flocons ❄ la réparent.",
          },
        ],
        outro: [
          {
            who: "🐧 Pingu",
            text: "Un poisson ! Et ces traces de pattes… elles sont immenses. Beaucoup trop grandes pour un pingouin.",
          },
          {
            who: "🐧 Pingu",
            text: "Cher journal, je crois que quelqu'un d'autre a faim, là-bas, sur la banquise…",
          },
        ],
        clue: {
          icon: "🐾",
          title: "Empreinte géante",
          text: "Une patte énorme dans la neige. Trop grande pour un pingouin…",
        },
        bearLines: [
          "Grrr… j'ai tellement faim.",
          "Il fait si froid, ici…",
          "Ces poissons sentent si bon.",
        ],
        over: "Le froid a eu raison de Pingu… Mais le journal continue. Réessaie !",
      },
    },
    {
      name: "Equipment and Supplies",
      url: "Equipment and Supplies",
      theme: "t-shop",
      challenge: "carrousels mobiles et boutons fantômes qui disparaissent.",
      nav: ["🛒 Equipment and Supplies", "Stocks · Ravitaillement"],
      texts: [
        "Rations du camp",
        "Écharpe bleue 14 €",
        "Reçu n°4521 : 1 t de poisson",
        "Igloo XL 199 € !!!",
        "Livraison par ours ?",
      ],
      rows: "p M p G p! li T M p B li G p! li T p M h p! G li M p",
      melt: 0,
      flakes: 0,
      flood: 0,
      music: "shop",
      // ton : humoristique, pub criarde et vendeur-robot toujours enthousiaste
      story: {
        intro: [
          {
            who: "🤖 Bob-Bot 3000",
            text: "Bienvenue chez Equipment and Supplies ! Aujourd'hui : -50 % sur tout, sauf sur les poissons volés !",
          },
          {
            who: "🐧 Pingu",
            text: "Des poissons volés ? C'est justement ce que je cherche !",
          },
          {
            who: "🤖 Bob-Bot 3000",
            text: "Rayon poissons : tout en haut ! Attention, les promos disparaissent vite. Et les carrousels bougent. Bon shopping !",
          },
        ],
        outro: [
          {
            who: "🤖 Bob-Bot 3000",
            text: "Félicitations ! Vous avez gagné : un poisson ET un reçu. Votre satisfaction est notre priorité !",
          },
          {
            who: "🐧 Pingu",
            text: "« 1 tonne de poisson, payée comptant. Signé : O. Polaire. » …Un ours fait ses courses ici ?!",
          },
        ],
        clue: {
          icon: "🧾",
          title: "Reçu n°4521",
          text: "1 tonne de poisson, payée comptant. Signé : O. Polaire.",
        },
        bearLines: [
          "Soldes ! Tout doit disparaître !",
          "Vous avez la carte de fidélité ?",
          "Les poissons ? Jamais vu, promis.",
        ],
        over: "Bob-Bot : Votre panier est vide… et votre pingouin aussi. Merci de votre visite !",
      },
    },
    {
      name: "Emergency Survival Mission",
      url: "Emergency Survival Mission",
      theme: "t-dark",
      challenge: "la crue monte depuis le camp ! Grimpe sans t'arrêter.",
      nav: ["🎮 Emergency Survival Mission", "Balise de secours"],
      texts: [
        "NIVEAU 42",
        "BOSS : OURS.EXE",
        "HIGH SCORE : 9001",
        "BUG DÉTECTÉ",
        "CONTINUE ? 9… 8… 7…",
      ],
      rows: "p G li C p! T B li G p C p! M T li B p G li p! C p",
      melt: 0,
      flakes: 0,
      flood: 24,
      music: "dark",
      // ton : épique et 8-bit, comme un jeu d'arcade
      story: {
        intro: [
          {
            who: "💾 SYSTEM",
            text: "ALERTE AU CAMP. LA CRUE MENACE LA BALISE !",
          },
          {
            who: "🐧 Pingu",
            text: "La crue monte sous nos pieds… Il ne faut surtout pas rester en bas.",
          },
          {
            who: "💾 SYSTEM",
            text: "OBJECTIF : ATTEINDRE LA BARRE DE NAVIGATION. GOOD LUCK, PLAYER 1.",
          },
        ],
        outro: [
          {
            who: "💾 SYSTEM",
            text: "BALISE ATTEINTE. CAMP SECOURU. TOUS LES POISSONS SONT DE RETOUR.",
          },
          {
            who: "🐻 Ours",
            text: "…Pardon, Pingu. J'avais juste très, très faim. Je ne savais pas comment demander.",
          },
          {
            who: "🐧 Pingu",
            text: "La prochaine fois, demande ! Allez, on partage les poissons.",
          },
          { who: "💾 SYSTEM", text: "FIN. THANK YOU FOR PLAYING." },
        ],
        clue: {
          icon: "💿",
          title: "OURS.EXE",
          text: "Le boss ne voulait pas se battre : il avait juste très faim.",
        },
        bearLines: [
          "LOADING… FAIM.EXE",
          "INSERT COIN (POISSON)",
          "GAME OVER, PINGU !",
        ],
        over: "GAME OVER. CONTINUE ? 9… 8… 7…",
      },
    },
  ];

  /* ------------------------------ état ------------------------------ */
  let running = false,
    won = false,
    levelIdx = 0,
    L = LEVELS[0],
    els = [],
    SITEH = 0,
    fishEl = null,
    floodEl = null,
    floodH = 0,
    levelTime = 0,
    bearSpecs = [];
  let P = {
    x: 100,
    y: 20,
    vx: 0,
    vy: 0,
    w: 34,
    h: 53,
    ground: false,
    on: null,
  };
  let throwT = 0,
    runT = 0,
    ballCD = 0,
    lives = MAXLIVES,
    kills = 0,
    invuln = 0,
    kb = 0,
    kbDir = 1,
    dashT = 0,
    dashDir = 1,
    face = 1;
  const balls = [],
    bears = [];

  // frames: 0 idle, 1-4 walk cycle, 5 jump, 6 throw
  function frame() {
    if (throwT > 0) return 6;
    if (!P.ground) return 5;
    if (P.vx !== 0) return 1 + (Math.floor(runT * 10) % 4);
    return 0;
  }

  /* ------------------------- construction d'un site ------------------------- */
  let goal;
  function buildLevel(i) {
    levelIdx = i;
    L = LEVELS[i];
    levelTime = 0;
    floodH = 0;
    balls.forEach((b) => b.el.remove());
    balls.length = 0;
    bears.forEach(removeBear);
    bears.length = 0;
    SITE.replaceChildren();
    restoreCards();
    els = registered;
    const ledges = registered.filter(
      (e) => e.dataset.pinguPlatform === "ledge",
    );
    // The supplied stage mechanics now act on the original field links.
    ledges.forEach((e, n) => {
      e.__melt = 0;
      e.__off = 0;
      if (e.dataset.pinguEffect) e.__k = e.dataset.pinguEffect;
      if (i === 0) e.classList.add("ice");
      if (i === 1 && n === 0) e.__mv = { a: 8, w: 1.1, ph: 0 };
      if (i === 1 && n === 1) e.__ghost = 0;
    });
    goal = ledges.at(-1) ?? els[0];
    fishEl = document.createElement("span");
    fishEl.id = "fish";
    fishEl.textContent = "🐟";
    fishEl.setAttribute("aria-label", "Collect expedition supplies");
    SITE.appendChild(fishEl);
    bearSpecs = ledges.length ? [{ node: ledges[0] }] : [];
    floodEl = null;
    if (i === 2) {
      floodEl = document.createElement("div");
      floodEl.id = "flood";
      SITE.appendChild(floodEl);
    }
    refreshGeometry();
  }
  function refreshGeometry() {
    SITEH = root.clientHeight;
    if (goal) {
      const g = geo(goal);
      fishEl.style.left = g.l + g.w - 42 + "px";
      fishEl.style.top = g.top - 36 + "px";
    }
  }
  function startLevel(i) {
    buildLevel(i);
    MAXLIVES = DIFF[settings.diff].lives;
    lives = MAXLIVES;
    kills = 0;
    invuln = kb = ballCD = dashT = 0;
    won = false;
    hud.textContent =
      L.name +
      " · " +
      (i + 1) +
      "/3 · " +
      ["Ice links melt underfoot", "Moving and ghost links", "Rising flood"][i];
    spawnBears();
    updateLives();
    spawn();
  }

  function spawn() {
    const g = geo(els[0]);
    P.x = g.l + Math.min(32, g.w / 2);
    P.y = g.top - P.h;
    P.vx = P.vy = 0;
    P.on = els[0];
    P.ground = true;
    engaged = false;
    P.lastGround = null;
  }

  function removeBear(b) {
    b.el.remove();
    b.bub.remove();
  }

  function spawnBears() {
    bears.forEach(removeBear);
    bears.length = 0;
    bearSpecs.forEach((s, n) => {
      const el = document.createElement("div");
      el.className = "bear";
      SITE.appendChild(el);
      const bub = document.createElement("div");
      bub.className = "bubble";
      bub.style.transform = "translateX(-50%)";
      SITE.appendChild(bub);
      bears.push({
        el,
        bub,
        said: false,
        bubT: 0,
        x: geo(s.node).l + geo(s.node).w / 2 - BHIT / 2,
        y: geo(s.node).top - BH,
        vy: 0,
        dir: n % 2 ? 1 : -1,
        hp: 3,
        hurt: 0,
        dead: false,
        deadT: 0,
        t: Math.random() * 2,
      });
    });
  }

  function updateLives() {
    livesEl.textContent =
      "❤".repeat(lives) +
      "🖤".repeat(MAXLIVES - lives) +
      (bearSpecs.length ? `  🐻 ${kills}/${bearSpecs.length}` : "");
  }

  /* ------------------ réglages, sauvegarde, état du jeu ------------------ */
  const DIFF = {
    easy: { label: "Facile", lives: 5, melt: 0.6, bear: 0.7, flood: 0.7 },
    normal: { label: "Normal", lives: 3, melt: 1, bear: 1, flood: 1 },
    hard: { label: "Difficile", lives: 2, melt: 1.4, bear: 1.3, flood: 1.3 },
  };
  const store = {
    get(k, def) {
      try {
        return { ...def, ...JSON.parse(localStorage.getItem(k)) };
      } catch {
        return { ...def };
      }
    },
    set(k, v) {
      try {
        localStorage.setItem(k, JSON.stringify(v));
      } catch {
        /* Storage is optional in private sessions. */
      }
    },
  };
  const settings = store.get("expedition.pingu.settings.v1", {
    music: 0.5,
    sfx: 0.7,
    mute: false,
    diff: "normal",
    snow: true,
  });
  const save = store.get("expedition.pingu.save.v1", {
    unlocked: 0,
    clues: [],
    best: {},
  });

  if (!Object.hasOwn(DIFF, settings.diff)) settings.diff = "normal";
  save.unlocked = Math.min(
    LEVELS.length - 1,
    Math.max(0, Math.trunc(Number(save.unlocked)) || 0),
  );
  if (!Array.isArray(save.clues)) save.clues = [];
  save.best = Object.fromEntries(
    Object.entries(save.best ?? {}).filter(([, time]) => Number.isFinite(time)),
  );
  function applySettings() {
    AudioManager.set({
      music: settings.music,
      sfx: settings.sfx,
      mute: settings.mute,
    });

    store.set("expedition.pingu.settings.v1", settings);
  }
  const sfx = (n) => AudioManager.playSfx(n);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];

  // états : menu | playing | paused | dialog | end
  let state = "menu",
    menuBack = null,
    dlg = null;
  function setState(s) {
    state = s;
    running = s === "playing";
    $("pausebtn").textContent = running ? "Pause" : "Resume";

    root.classList.toggle("playing", running);
    Object.keys(keys).forEach((k) => (keys[k] = false));
  }

  /* ------------------------------ menus ------------------------------ */
  function el(tag, cls, html, parent) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html) e.innerHTML = html;
    if (parent) parent.appendChild(e);
    return e;
  }
  function openMenu(build) {
    msg.innerHTML = "";
    msg.style.display = "flex";
    build(msg);
  }
  function closeMenu() {
    msg.style.display = "none";
    msg.innerHTML = "";
    menuBack = null;
  }
  function mbtn(parent, label, fn, alt) {
    const b = el("button", "mbtn" + (alt ? " alt" : ""), label, parent);
    b.onclick = () => {
      sfx("click");
      fn();
    };
    return b;
  }

  function mainMenu() {
    setState("menu");
    menuBack = null;
    AudioManager.playMusic("menu");
    openMenu((m) => {
      el("div", "mtitle", "🐧 Pingu et la fonte des glaces", m);
      el(
        "div",
        "msub",
        "Pingu a perdu ses poissons au camp polaire. Grimpe de étape en étape jusqu'à la barre de navigation pour les retrouver !",
        m,
      );
      mbtn(m, "▶ Nouvelle aventure", () => beginLevel(0, true));
      if (save.unlocked > 0 && save.unlocked < LEVELS.length)
        mbtn(m, `⏩ Continuer (${LEVELS[save.unlocked].name})`, () =>
          beginLevel(save.unlocked, true),
        );
      if (save.unlocked > 0)
        mbtn(m, "🌐 Choisir un site", () => levelsMenu(mainMenu), true);
      mbtn(m, "📜 Journal", () => journalMenu(mainMenu), true);
      mbtn(m, "⚙ Options", () => optionsMenu(mainMenu), true);
      mbtn(m, "❓ Commandes", () => helpMenu(mainMenu), true);
    });
  }

  function levelsMenu(back) {
    openMenu((m) => {
      el("div", "mtitle", "🌐 Choisir un site", m);
      for (let i = 0; i <= Math.min(save.unlocked, LEVELS.length - 1); i++)
        mbtn(
          m,
          `${i + 1}. ${LEVELS[i].name}` +
            (save.best[i] ? ` · ⏱ ${save.best[i]} s` : ""),
          () => beginLevel(i, true),
        );
      mbtn(m, "◀ Retour", back, true);
    });
    menuBack = back;
  }

  function pauseGame() {
    if (state !== "playing") return;
    setState("paused");
    AudioManager.pauseMusic(true);
    pauseMenu();
  }
  function pauseMenu() {
    openMenu((m) => {
      el("div", "mtitle", "⏸ Pause", m);
      el("div", "msub", `${L.name} · ${L.challenge}`, m);
      mbtn(m, "▶ Reprendre", resumeGame);
      mbtn(m, "↻ Recommencer ce site", () => beginLevel(levelIdx, false), true);
      mbtn(m, "📜 Journal", () => journalMenu(pauseMenu), true);
      mbtn(m, "⚙ Options", () => optionsMenu(pauseMenu), true);
      mbtn(m, "❓ Commandes", () => helpMenu(pauseMenu), true);
      mbtn(m, "🏠 Menu principal", mainMenu, true);
    });
    menuBack = resumeGame;
  }
  function resumeGame() {
    closeMenu();
    AudioManager.pauseMusic(false);
    setState("playing");
  }

  function journalMenu(back) {
    openMenu((m) => {
      el("div", "mtitle", "📜 Journal d'enquête", m);
      el("div", "msub", "Qui a volé les poissons de Pingu ?", m);
      LEVELS.forEach((lv, i) => {
        const c = lv.story.clue;
        el(
          "div",
          "clue" + (save.clues[i] ? "" : " locked"),
          save.clues[i]
            ? `${c.icon} <b>${c.title}</b><br />${c.text}`
            : `🔒 <b>${lv.name}</b><br />Indice pas encore trouvé`,
          m,
        );
      });
      mbtn(m, "◀ Retour", back, true);
    });
    menuBack = back;
  }

  function helpMenu(back) {
    openMenu((m) => {
      el("div", "mtitle", "❓ Commandes", m);
      el(
        "div",
        "keys",
        `←/→ ou Q/D : bouger<br />↑ / Espace / Z / W : sauter<br />X / F : lancer une boule de neige<br />Échap / P : pause<br /><br /><b>Boutons spéciaux</b><br />🟠 Trampoline : rebondit très haut<br />⚖ Centre : reste sur la zone verte, sinon tu glisses<br />👻 Fantôme : disparaît quelques secondes<br />🔴 Turbo : propulse dans le sens de la flèche`,
        m,
      );
      mbtn(m, "◀ Retour", back, true);
    });
    menuBack = back;
  }

  function optionsMenu(back) {
    const row = (m, label) => {
      const r = el("div", "mrow", "", m);
      el("span", "", label, r);
      return r;
    };
    const slider = (m, label, key) => {
      const inp = el("input", "", "", row(m, label));
      inp.setAttribute("aria-label", label);
      inp.type = "range";
      inp.min = 0;
      inp.max = 100;
      inp.value = Math.round(settings[key] * 100);
      inp.oninput = () => {
        settings[key] = inp.value / 100;
        applySettings();
      };
      inp.onchange = () => sfx(key === "sfx" ? "bounce" : "click");
    };
    const toggle = (m, label, key) => {
      const c = el("input", "", "", row(m, label));
      c.setAttribute("aria-label", label);
      c.type = "checkbox";
      c.checked = !!settings[key];
      c.onchange = () => {
        settings[key] = c.checked;
        applySettings();
        sfx("click");
      };
    };
    openMenu((m) => {
      el("div", "mtitle", "⚙ Options", m);
      slider(m, "🎵 Musique", "music");
      slider(m, "🔊 Effets sonores", "sfx");
      toggle(m, "🔇 Muet", "mute");
      toggle(m, "❄ Neige décorative", "snow");
      const seg = el("div", "seg", "", row(m, "🎚 Difficulté"));
      Object.entries(DIFF).forEach(([k, d]) => {
        const b = el("button", settings.diff === k ? "on" : "", d.label, seg);
        b.onclick = () => {
          settings.diff = k;
          applySettings();
          [...seg.children].forEach((x) => x.classList.remove("on"));
          b.classList.add("on");
          sfx("click");
        };
      });
      el(
        "div",
        "msub",
        "<small>La difficulté s'applique au prochain démarrage d'un site.</small>",
        m,
      );
      mbtn(
        m,
        "🗑 Effacer la sauvegarde",
        () => {
          if (!confirm("Effacer la progression et le journal ?")) return;
          save.unlocked = 0;
          save.clues = [];
          save.best = {};
          store.set("expedition.pingu.save.v1", save);
          optionsMenu(back);
        },
        true,
      );
      mbtn(m, "◀ Retour", back, true);
    });
    menuBack = back;
  }

  function endMenu(title, sub, buttons) {
    setState("end");
    menuBack = null;
    openMenu((m) => {
      el("div", "mtitle", title, m);
      el("div", "msub", sub, m);
      buttons.forEach(([label, fn, alt]) => mbtn(m, label, fn, alt));
    });
  }

  /* ------------------------------ dialogues ------------------------------ */
  function showDialog(lines, cb) {
    setState("dialog");
    dlg = { lines, i: 0, cb, timer: null, full: "" };
    dialogEl.style.display = "block";
    showLine();
  }
  function showLine() {
    const l = dlg.lines[dlg.i],
      out = $("dlg-text");
    $("dlg-who").textContent = l.who;
    out.textContent = "";
    dlg.full = l.text;
    let n = 0;
    clearInterval(dlg.timer);
    dlg.timer = setInterval(() => {
      out.textContent = dlg.full.slice(0, ++n);
      if (n % 3 === 0) sfx("dialog");
      if (n >= dlg.full.length) {
        clearInterval(dlg.timer);
        dlg.timer = null;
      }
    }, 28);
  }
  function advanceDialog() {
    if (!dlg) return;
    if (dlg.timer) {
      clearInterval(dlg.timer);
      dlg.timer = null;
      $("dlg-text").textContent = dlg.full;
      return;
    }
    if (++dlg.i < dlg.lines.length) showLine();
    else endDialog();
  }
  function endDialog() {
    if (!dlg) return;
    clearInterval(dlg.timer);
    const cb = dlg.cb;
    dlg = null;
    dialogEl.style.display = "none";
    if (cb) cb();
  }
  dialogEl.onclick = advanceDialog;

  /* ------------------------------ déroulé du jeu ------------------------------ */
  function beginLevel(i, intro) {
    closeMenu();
    startLevel(i);
    AudioManager.playMusic(L.music);
    if (intro) showDialog(L.story.intro, () => setState("playing"));
    else setState("playing");
  }
  function gameOver() {
    if (state !== "playing") return;
    sfx("lose");
    endMenu("💀 Game over", L.story.over, [
      ["↻ Réessayer", () => beginLevel(levelIdx, false)],
      ["🏠 Menu principal", mainMenu, true],
    ]);
  }
  function levelComplete() {
    if (!running) return;
    won = true;
    sfx("win");
    save.clues[levelIdx] = true;
    save.unlocked = Math.max(save.unlocked, levelIdx + 1);
    store.set("expedition.pingu.save.v1", save);
    if (levelIdx < 2) beginLevel(levelIdx + 1, false);
    else
      endMenu("Expedition complete", "Three supply caches recovered.", [
        ["Restart expedition", () => beginLevel(0, false)],
      ]);
  }
  function onEscape() {
    if (state === "playing") pauseGame();
    else if (state === "dialog") endDialog();
    else if (menuBack) menuBack();
  }

  const isSolid = (e) =>
    !e.classList.contains("melted") &&
    !e.classList.contains("gone") &&
    !e.classList.contains("slip");
  // Every collider, including the React-owned mission card, uses its rendered border box.
  const geo = (node) => {
    const bounds = node.getBoundingClientRect(),
      origin = world.getBoundingClientRect();
    return {
      l: bounds.left - origin.left,
      top: bounds.top - origin.top,
      w: bounds.width,
    };
  };

  function throwBall() {
    if (!running || ballCD > 0) return;
    sfx("throw");
    ballCD = 0.35;
    throwT = 0.3;
    const el = document.createElement("div");
    el.className = "ball";
    SITE.appendChild(el);
    balls.push({
      el,
      x: P.x + P.w / 2 + face * 22 - 6,
      y: P.y + 18,
      vx: face * 520,
      vy: -140,
      t: 0,
    });
  }
  function hurtPingu(sgn) {
    sfx("hit");
    lives--;
    invuln = 1.5;
    kb = 0.25;
    kbDir = sgn;
    P.vy = -450;
    updateLives();
    if (lives <= 0) gameOver();
  }

  /* ------------------------------ entrées ------------------------------ */
  let engaged = false;
  let dropThrough = null,
    dropTime = 0;
  listen(document, "keydown", (e) => {
    if (
      e.altKey ||
      e.ctrlKey ||
      e.metaKey ||
      e.target.closest(
        "input,select,textarea,[contenteditable],button,a,[role=button],[role=slider]",
      )
    )
      return;
    if (e.target.closest("button,a") && (e.key === " " || e.key === "Enter"))
      return;
    if (e.key === "Escape" || ((e.key === "p" || e.key === "P") && running)) {
      e.preventDefault();
      if (!e.repeat) onEscape();
      return;
    }
    if (state === "dialog") {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        if (!e.repeat) advanceDialog();
      }
      return;
    }
    if (!running) return;
    if (
      [
        "ArrowUp",
        "ArrowDown",
        "ArrowLeft",
        "ArrowRight",
        " ",
        "w",
        "z",
        "s",
        "a",
        "q",
        "d",
        "x",
        "f",
      ].includes(e.key)
    ) {
      const rect = root.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > innerHeight) return;
      engaged = true;
      AudioManager.unlock();
    }
    if ((e.key === "ArrowDown" || e.key === "s") && P.on) {
      dropThrough = P.on;
      dropTime = 0.35;
      P.on = null;
      P.y += 8;
    }
    keys[e.key] = true;
    if ((e.key === "x" || e.key === "f") && !e.repeat) throwBall();
    if (
      ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)
    )
      e.preventDefault();
  });
  listen(document, "keyup", (e) => {
    keys[e.key] = false;
  });
  listen(window, "blur", pauseGame);
  listen(document, "visibilitychange", () => {
    if (document.hidden) pauseGame();
  });
  for (const button of root.querySelectorAll("[data-k]")) {
    const key = button.dataset.k;
    listen(button, "pointerdown", (e) => {
      e.preventDefault();
      button.setPointerCapture(e.pointerId);
      engaged = true;
      AudioManager.unlock();
      keys[key] = true;
      if (key === "x") throwBall();
    });
    listen(button, "lostpointercapture", () => {
      keys[key] = false;
    });
  }
  $("pausebtn").onclick = () => (running ? pauseGame() : resumeGame());
  function updatePlatforms(dt) {
    levelTime += dt;
    for (const e of els) {
      if (e.classList.contains("melted")) {
        e.__restore = (e.__restore ?? 3) - dt;
        if (e.__restore <= 0) {
          e.classList.remove("melted");
          e.style.opacity = "";
          e.__melt = 0;
          e.__restore = 3;
        }
      }
      if (e.__mv) {
        const o = Math.max(
          -e.offsetLeft,
          Math.min(
            SITE.clientWidth - e.offsetLeft - e.offsetWidth,
            e.__mv.a * Math.sin(levelTime * e.__mv.w + e.__mv.ph),
          ),
        );
        e.__ddx = o - e.__off;
        e.__off = o;
        e.style.transform = `translateX(${o}px)`;
      }
      if (e.__ghost !== undefined) {
        // visible 3,5 s (clignote à la fin), cachée 2 s
        e.__ghost = (e.__ghost + dt) % 5.5;
        const g = e.__ghost;
        e.classList.toggle("gone", g >= 3.5);
        e.style.opacity =
          g > 2.7 && g < 3.5 && Math.floor(g * 10) % 2 ? 0.8 : "";
      }
      if (e.__tip !== undefined) {
        if (e.__fall > 0) {
          e.__fall -= dt;
          if (e.__fall <= 0) {
            e.classList.remove("slip");
            e.__tip = 0;
            e.style.transform = "";
          }
        } else {
          if (!e.__stand) e.__tip = Math.max(0, e.__tip - dt * 2);
          e.__stand = false;
          e.style.transform =
            e.__tip > 0
              ? `rotate(${e.__dir * Math.min(1, e.__tip / 0.45) * 12}deg)`
              : "";
        }
      }
    }
  }

  function onLand(e, g, dt) {
    const k = e.__k;
    if (k === "bounce") {
      sfx("bounce");
      P.vy = -1000;
      P.ground = false;
      P.on = null;
    } else if (k === "boost") {
      sfx("boost");
      P.vy = -650;
      P.ground = false;
      P.on = null;
      dashT = 0.35;
      dashDir = e.__bdir;
    } else if (k === "balance") {
      const off = P.x + P.w / 2 - (g.l + g.w / 2);
      e.__stand = true;
      if (Math.abs(off) > g.w * 0.2) {
        e.__tip += dt;
        e.__dir = Math.sign(off) || 1;
        if (e.__tip > 0.45) {
          sfx("slip");
          e.__fall = 0.8;
          e.classList.add("slip");
          P.ground = false;
          P.on = null;
        }
      } else e.__tip = Math.max(0, e.__tip - dt * 2);
    } else if (e.classList.contains("ice")) {
      e.__melt += dt * L.melt * DIFF[settings.diff].melt;
      e.style.opacity = Math.max(0.8, 1 - e.__melt * 0.15);
      if (e.__melt >= 1) e.classList.add("melted");
    }
  }

  function floodHit(floodTop) {
    sfx("hit");
    lives--;
    invuln = 1.5;
    updateLives();
    if (lives <= 0) return gameOver();
    // replace Pingu sur la plus basse plateforme normale bien au-dessus du bug
    let best = null;
    for (const e of els) {
      if (e.__k || e.__mv || e.tagName === "FOOTER" || e.tagName === "NAV")
        continue;
      const g = geo(e);
      if (g.top < floodTop - 90 && (!best || g.top > best.g.top)) best = { g };
    }
    if (!best) best = { g: geo(els[1]) };
    P.x = best.g.l + best.g.w / 2 - P.w / 2;
    P.y = best.g.top - P.h - 2;
    P.vx = P.vy = 0;
  }

  /* ------------------------------ boucle ------------------------------ */
  let last = performance.now();
  function loop(t) {
    const dt = Math.min((t - last) / 1000, 0.033);
    last = t;
    refreshGeometry();
    if (!engaged)
      for (let i = 0; i < bears.length; i++) {
        const g = geo(bearSpecs[i].node);
        bears[i].x = g.l + g.w / 2 - BHIT / 2;
        bears[i].y = g.top - BH;
      }
    // Layout shifts are detected even when content arrives after mounting.
    if (P.on) {
      const g = geo(P.on);
      if (P.lastGround) {
        P.x += g.l - P.lastGround.l;
        P.y += g.top - P.lastGround.top;
      }
      P.lastGround = g;
    }
    if (running && engaged) {
      dropTime = Math.max(0, dropTime - dt);
      updatePlatforms(dt);
      if (P.on && P.on.__mv) P.x += P.on.__ddx; // le carrousel transporte Pingu

      const left = keys.ArrowLeft || keys.a || keys.q,
        right = keys.ArrowRight || keys.d;
      P.vx = ((right ? 1 : 0) - (left ? 1 : 0)) * SPEED;
      if (dashT > 0) {
        P.vx = dashDir * 520;
        dashT -= dt;
      }
      if (kb > 0) {
        P.vx = kbDir * 280;
        kb -= dt;
      }
      if ((keys.ArrowUp || keys[" "] || keys.w || keys.z) && P.ground) {
        sfx("jump");
        P.vy = -JUMP;
        P.ground = false;
      }
      const prevBottom = P.y + P.h;
      P.vy += GRAV * dt;
      P.x += P.vx * dt;
      P.y += P.vy * dt;
      const minX = SITE.offsetLeft + 5,
        maxX = SITE.offsetLeft + SITE.clientWidth - P.w - 5;
      P.x = Math.max(minX, Math.min(maxX, P.x));
      P.ground = false;
      P.on = null;
      P.lastGround = null;
      for (const e of els) {
        if (!isSolid(e) || (e === dropThrough && dropTime > 0)) continue;
        const g = geo(e);
        if (
          P.vy >= 0 &&
          prevBottom <= g.top + 6 &&
          P.y + P.h >= g.top &&
          P.x + P.w > g.l &&
          P.x < g.l + g.w
        ) {
          P.y = g.top - P.h;
          P.vy = 0;
          P.ground = true;
          P.on = e;
          P.lastGround = g;
          onLand(e, g, dt);
        }
      }

      // poisson
      const fr = geo(fishEl);
      if (
        !won &&
        P.x + P.w > fr.l &&
        P.x < fr.l + fr.w &&
        P.y + P.h > fr.top &&
        P.y < fr.top + fishEl.offsetHeight
      )
        levelComplete();

      // bug qui monte
      if (floodEl && running) {
        if (levelTime > 4) floodH += L.flood * DIFF[settings.diff].flood * dt;
        floodEl.style.height = floodH + "px";
        const ft = SITEH - floodH;
        if (invuln <= 0 && P.y + P.h > ft + 8) floodHit(ft);
      }

      // boules de neige
      for (let i = balls.length - 1; i >= 0; i--) {
        const s = balls[i];
        s.vy += 700 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.t += dt;
        let used = s.t > 1.6 || s.y > SITEH;
        for (const b of bears) {
          if (
            used ||
            b.dead ||
            s.x + 12 < b.x ||
            s.x > b.x + BHIT ||
            s.y + 12 < b.y ||
            s.y > b.y + BH
          )
            continue;
          used = true;
          b.hp--;
          b.hurt = 0.25;
          b.x += Math.sign(s.vx) * 8;
          sfx("bearHit");
          if (b.hp <= 0) {
            b.dead = true;
            kills++;
            sfx("bearDie");
            updateLives();
          }
        }
        if (used) {
          s.el.remove();
          balls.splice(i, 1);
        } else s.el.style.transform = `translate(${s.x}px,${s.y}px)`;
      }

      // ours polaires
      for (const b of bears) {
        if (b.dead) {
          b.deadT += dt;
          if (b.deadT > 0.8)
            b.el.style.opacity = Math.max(0, 1 - (b.deadT - 0.8) / 0.6);
          if (b.deadT > 1.4) b.el.style.display = "none";
          continue;
        }
        b.hurt = Math.max(0, b.hurt - dt);
        b.t += dt;
        b.bubT = Math.max(0, b.bubT - dt);
        if (!b.said && Math.hypot(P.x - b.x, P.y - b.y) < 240) {
          b.said = true;
          b.bubT = 2.6;
          b.bub.textContent = pick(L.story.bearLines);
        }
        const bPrev = b.y + BH;
        b.vy += GRAV * dt;
        b.y += b.vy * dt;
        let plat = null;
        for (const e of els) {
          if (!isSolid(e) || e.tagName === "BUTTON") continue;
          const g = geo(e);
          if (
            b.vy >= 0 &&
            bPrev <= g.top + 6 &&
            b.y + BH >= g.top &&
            b.x + BHIT > g.l &&
            b.x < g.l + g.w
          ) {
            b.y = g.top - BH;
            b.vy = 0;
            plat = { l: g.l, r: g.l + g.w };
          }
        }
        if (plat && b.hurt <= 0) {
          const dx = P.x + P.w / 2 - (b.x + BHIT / 2),
            dy = P.y + P.h - (b.y + BH);
          const chase = Math.abs(dy) < 70 && Math.abs(dx) < 300;
          if (chase) b.dir = dx < 0 ? -1 : 1;
          b.x += b.dir * (chase ? 95 : 45) * DIFF[settings.diff].bear * dt;
          if (b.x < plat.l) {
            b.x = plat.l;
            if (!chase) b.dir = 1;
          }
          if (b.x + BHIT > plat.r) {
            b.x = plat.r - BHIT;
            if (!chase) b.dir = -1;
          }
        }
        if (b.y > SITEH) {
          b.dead = true;
          kills++;
          updateLives();
        }
        if (
          running &&
          invuln <= 0 &&
          P.x + P.w > b.x &&
          P.x < b.x + BHIT &&
          P.y + P.h > b.y + 10 &&
          P.y < b.y + BH
        )
          hurtPingu(P.x + P.w / 2 < b.x + BHIT / 2 ? -1 : 1);
      }

      invuln = Math.max(0, invuln - dt);
      ballCD = Math.max(0, ballCD - dt);
      if (P.y > SITEH) spawn();
    }

    throwT = Math.max(0, throwT - dt);
    runT += dt;
    if (P.vx && kb <= 0) face = P.vx < 0 ? -1 : 1;
    for (const b of bears) {
      const f = b.dead ? 4 : b.hurt > 0 ? 0 : 1 + (Math.floor(b.t * 6) % 3);
      b.el.style.backgroundPosition = `${-f * BW}px 0`;
      b.el.style.filter = b.hurt > 0 ? "brightness(2) saturate(.3)" : "";
      b.el.style.transform = `translate(${b.x - (BW - BHIT) / 2}px,${b.y}px) scaleX(${b.dir})`;
      const showBub = !b.dead && b.bubT > 0;
      b.bub.style.display = showBub ? "block" : "none";
      if (showBub) {
        b.bub.style.left = b.x + BHIT / 2 + "px";
        b.bub.style.top = b.y - 30 + "px";
      }
    }
    pingu.style.opacity = invuln > 0 && Math.floor(invuln * 12) % 2 ? 0.35 : 1;
    pingu.style.backgroundPosition = `${-frame() * 44}px 0`;
    const idle = running && !engaged ? Math.sin(t / 450) * 1.5 : 0;
    pingu.style.transform = `translate(${P.x - 5}px,${P.y + idle}px) scaleX(${face})`;
    raf = requestAnimationFrame(loop);
  }

  applySettings();
  listen(root, "keydown", AudioManager.unlock);
  listen(root, "pointerdown", AudioManager.unlock);
  $("restartbtn").onclick = () => beginLevel(0, false);
  $("mutebtn").onclick = () => {
    settings.mute = !settings.mute;
    applySettings();
    $("mutebtn").textContent = settings.mute ? "Unmute" : "Mute";
  };
  beginLevel(0, false);
  let width = root.clientWidth;
  const observer = new ResizeObserver(() => {
    if (Math.abs(root.clientWidth - width) > 1) {
      width = root.clientWidth;
      spawn();
      spawnBears();
    }
  });
  observer.observe(root);
  raf = requestAnimationFrame(loop);
  return () => {
    observer.disconnect();
    cancelAnimationFrame(raf);
    abort.abort();
    clearInterval(dlg?.timer);
    AudioManager.dispose();
    restoreCards();
    SITE.replaceChildren();

    msg.replaceChildren();
    root.classList.remove("t-blog", "t-shop", "t-dark", "playing", "no-snow");
  };
}
