"use strict";
/*
 * Chelet Skon — moteur du mode « un seul appareil » (on se passe le téléphone).
 * Logique pure, sans DOM : testable sous Node, utilisée par index.html.
 * Mêmes règles que le mode plusieurs téléphones : 3 à 8 joueurs, mot secret
 * tunisien, intrus qui ne voit que la catégorie, dessin à tour de rôle,
 * encre limitée, 20 secondes par tour, deux rotations, vote secret,
 * dernière chance de l'intrus, scores cumulés.
 */
(function (global) {
  var TURN_SECONDS = 20;
  var INK_MAX = 2.2;
  var ROTATIONS = 2;
  var MIN_PLAYERS = 3;
  var MAX_PLAYERS = 8;

  var WORDS = [
    ["Couscous", "Cuisine tunisienne"], ["Brik à l'œuf", "Cuisine tunisienne"],
    ["Harissa", "Cuisine tunisienne"], ["Thé à la menthe", "Cuisine tunisienne"],
    ["Makroudh", "Cuisine tunisienne"], ["Lablabi", "Cuisine tunisienne"],
    ["Sidi Bou Saïd", "Villes et lieux"], ["La médina", "Villes et lieux"],
    ["Le Colisée d'El Jem", "Villes et lieux"], ["Le désert de Douz", "Villes et lieux"],
    ["Le port de Bizerte", "Villes et lieux"], ["La Grande Mosquée de Kairouan", "Villes et lieux"],
    ["Une robe de mariée tunisienne", "Traditions"], ["Une lanterne du ramadan", "Traditions"],
    ["Une chéchia", "Traditions"], ["Le henné", "Traditions"],
    ["Un tapis de Kairouan", "Traditions"], ["La poterie de Nabeul", "Traditions"],
    ["Un chameau", "Animaux"], ["Un chat de médina", "Animaux"],
    ["Un âne", "Animaux"], ["Un flamant rose", "Animaux"],
    ["Une cigogne", "Animaux"], ["Un poisson", "Animaux"],
    ["Un potier", "Métiers"], ["Un pêcheur", "Métiers"],
    ["Un vendeur de jasmin", "Métiers"], ["Un boulanger", "Métiers"],
    ["Un tisserand", "Métiers"], ["Un chauffeur de louage", "Métiers"],
    ["Une darbouka", "Objets du quotidien"], ["Un narguilé", "Objets du quotidien"],
    ["Une porte bleue cloutée", "Objets du quotidien"], ["Un couffin", "Objets du quotidien"],
    ["Une théière", "Objets du quotidien"], ["Un vélo", "Objets du quotidien"],
    ["Un olivier", "Mer et nature"], ["Un palmier dattier", "Mer et nature"],
    ["Une barque de pêche", "Mer et nature"], ["Une île (Djerba)", "Mer et nature"],
    ["Un jasmin", "Mer et nature"], ["Une figue de Barbarie", "Mer et nature"],
    ["Un joueur de mezoued", "Fête et musique"], ["Un joueur d'oud", "Fête et musique"],
    ["Une danseuse", "Fête et musique"], ["Une guirlande de fête", "Fête et musique"],
    ["Un drapeau tunisien", "Fête et musique"], ["Des habits neufs de l'Aïd", "Fête et musique"]
  ];

  // Les mêmes 48 mots et 8 catégories en arabe simple (même ordre).
  var WORDS_AR = [
    "كسكسي", "بريك بالعظمة", "هريسة", "تاي بالنعناع", "مقروض", "لبلابي",
    "سيدي بوسعيد", "المدينة العتيقة", "قصر الجم", "صحراء دوز",
    "ميناء بنزرت", "جامع القيروان الكبير",
    "كسوة عروسة تونسية", "فانوس رمضان", "شاشية", "الحنّة", "زربية القيروان", "فخار نابل",
    "جمل", "قطوس المدينة العتيقة", "حمار", "نحام وردي", "لقلق", "حوتة",
    "فخّاري", "صيّاد حوت", "بائع ياسمين", "خبّاز", "نسّاج", "سائق لواج",
    "دربوكة", "شيشة", "باب أزرق بالمسامير", "قفّة", "برّاد", "بسكلات",
    "زيتونة", "نخلة تمر", "فلوكة صيد", "جزيرة جربة",
    "ياسمين", "هندي",
    "عازف مزود", "عازف عود", "رقّاصة", "زينة الحفلة", "علم تونس", "حوايج العيد الجدد"
  ];
  var CATEGORIES_AR = {
    "Cuisine tunisienne": "المطبخ التونسي",
    "Villes et lieux": "مدن وأماكن",
    "Traditions": "تقاليد",
    "Animaux": "حيوانات",
    "Métiers": "مهن",
    "Objets du quotidien": "حاجات يومية",
    "Mer et nature": "البحر والطبيعة",
    "Fête et musique": "حفلات وموسيقى",
    "Mes mots": "كلماتي"
  };
  function categoryLabel(cat, lang) {
    return lang === "ar" && CATEGORIES_AR[cat] ? CATEGORIES_AR[cat] : cat;
  }
  // Mot affiche selon la langue (les mots personnalises restent tels quels).
  function wordLabel(word, lang) {
    for (var i = 0; i < WORDS.length; i++) {
      if (WORDS[i][0] === word) return lang === "ar" ? WORDS_AR[i] : word;
      if (WORDS_AR[i] === word) return lang === "ar" ? word : WORDS[i][0];
    }
    return word;
  }

  // Palette proposée aux joueurs (couleurs au choix, sans doublon).
  var PLAYER_COLORS = ["#1b6ca8", "#c0392b", "#5b7f3c", "#d98e2b",
                       "#7d4fa6", "#0e7c7b", "#b5446e", "#555555",
                       "#8a5a2b", "#2e8b57", "#d35400", "#34495e"];
  var DIFFICULTIES = ["facile", "normal", "difficile"];
  var DISCUSSION_CHOICES = [0, 30, 60, 90];

  var CATEGORIES = [];
  WORDS.forEach(function (w) {
    if (CATEGORIES.indexOf(w[1]) < 0) CATEGORIES.push(w[1]);
  });
  var CUSTOM_CATEGORY = "Mes mots";

  // Première lettre utile du mot (mode facile) : on enlève l'article
  // (« Un chameau » -> C, « La médina » -> M, « Couscous » -> C).
  function firstLetter(word) {
    var raw = String(word || "").trim();
    if (/[\u0600-\u06FF]/.test(raw)) {
      // Arabe : on enleve l'article « ال » au debut.
      var ar = raw.replace(/^ال/, "");
      return ar.charAt(0) || "?";
    }
    var w = raw
      .replace(/^(un|une|le|la|les|des|du|de|d'|l')\s+/i, "")
      .replace(/^l'/i, "");
    var ch = w.charAt(0).toUpperCase();
    return ch || "?";
  }

  // Nom de fichier propre pour le dessin sauvegardé (sans accents).
  function drawingFileName(word, dateStr) {
    var slug = normalize(word || "dessin").replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "dessin";
    var d = String(dateStr || "").replace(/[^0-9-]/g, "");
    return "chelet-skon-" + slug + (d ? "-" + d : "") + ".png";
  }

  // Distance d'un point à un segment (gomme).
  function pointSegDist(p, a, b) {
    var dx = b[0] - a[0], dy = b[1] - a[1];
    var len2 = dx * dx + dy * dy;
    var t = len2 ? Math.max(0, Math.min(1,
      ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len2)) : 0;
    return dist(p, [a[0] + t * dx, a[1] + t * dy]);
  }

  // Nettoie une liste de mots personnalisés [{word, category}].
  function cleanCustomWords(list) {
    var out = [], seen = {};
    (list || []).forEach(function (item) {
      if (!item) return;
      var word = String(item.word || "").trim().slice(0, 40);
      var cat = String(item.category || CUSTOM_CATEGORY).trim().slice(0, 40)
        || CUSTOM_CATEGORY;
      if (word.length < 2 || out.length >= 100) return;
      var key = normalize(word);
      if (seen[key]) return;
      seen[key] = true;
      out.push({ word: word, category: cat });
    });
    return out;
  }

  // Historique des scores entre soirées (logique pure, l'écran le
  // mémorise dans localStorage). history = {clé: {name, points, rounds}}.
  var History = {
    add: function (history, entries) {
      history = history || {};
      (entries || []).forEach(function (e) {
        if (!e || !e.name) return;
        var key = String(e.name).trim().toLowerCase();
        if (!key) return;
        if (!history[key]) history[key] = { name: e.name, points: 0, rounds: 0 };
        history[key].name = e.name;
        history[key].points += (+e.points || 0);
        history[key].rounds += 1;
      });
      return history;
    },
    sorted: function (history) {
      return Object.keys(history || {}).map(function (k) { return history[k]; })
        .sort(function (a, b) {
          return b.points - a.points || b.rounds - a.rounds
            || a.name.localeCompare(b.name);
        });
    },
    reset: function () { return {}; }
  };

  function normalize(text) {
    return String(text || "").trim().toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }

  function dist(a, b) {
    var dx = a[0] - b[0], dy = a[1] - b[1];
    return Math.sqrt(dx * dx + dy * dy);
  }
  function strokeLength(pts) {
    var len = 0;
    for (var i = 1; i < pts.length; i++) len += dist(pts[i], pts[i - 1]);
    return len;
  }

  function createGame(names, rng, options) {
    rng = rng || Math.random;
    options = options || {};
    var clean = (names || []).map(function (n) { return String(n || "").trim().slice(0, 20); })
      .filter(function (n) { return n.length > 0; });
    if (clean.length < MIN_PLAYERS) throw new Error("Il faut au moins 3 joueurs");
    if (clean.length > MAX_PLAYERS) throw new Error("8 joueurs maximum");
    var seen = {};
    clean.forEach(function (n) {
      var k = n.toLowerCase();
      if (seen[k]) throw new Error("Deux joueurs ont le même prénom : " + n);
      seen[k] = true;
    });

    // Couleurs choisies par les joueurs (options.colors, alignées sur les
    // prénoms) : palette connue, pas de doublon, sinon couleur par défaut.
    var chosenColors = [];
    clean.forEach(function (name, i) {
      var c = options.colors && options.colors[i];
      if (PLAYER_COLORS.indexOf(c) < 0 || chosenColors.indexOf(c) >= 0) {
        c = PLAYER_COLORS.filter(function (x) {
          return chosenColors.indexOf(x) < 0;
        })[0] || PLAYER_COLORS[i % PLAYER_COLORS.length];
      }
      chosenColors.push(c);
    });

    var g = {
      phase: "setup", // setup | reveal | drawing | vote | guess | result
      players: clean.map(function (name, i) {
        return { id: "p" + i, name: name, color: chosenColors[i], score: 0 };
      }),
      word: null, category: null, intruderId: null, intruderIds: [],
      guesserId: null, lastWord: null,
      strokes: [], turnIndex: 0, totalTurns: 0, inkUsed: 0,
      deadline: null, // ms epoch, posé par beginTurn(now)
      votes: {}, voteRound: 1, guessOptions: [], result: null, round: 0, firstIndex: 0,
      playedWords: Array.isArray(options.playedWords) ? options.playedWords.slice() : [],
      lastIntruderIds: [], skippedVoters: {}, turnStrokes: 0,
      // Options du menu ☰ (défauts = règles d'origine).
      turnSeconds: [10, 20, 30].indexOf(options.turnSeconds) >= 0
        ? options.turnSeconds : TURN_SECONDS,
      inkMax: options.inkUnlimited ? Infinity : INK_MAX,
      // Catégories cochées (null = toutes), mots personnalisés, mode facile.
      categories: Array.isArray(options.categories) ? options.categories.slice() : null,
      customWords: cleanCustomWords(options.customWords),
      // Difficulté : facile = première lettre, normal = catégorie,
      // difficile = catégorie secrète aussi. easyMode reste accepté.
      difficulty: DIFFICULTIES.indexOf(options.difficulty) >= 0
        ? options.difficulty : (options.easyMode ? "facile" : "normal"),
      easyMode: false,
      twoIntruders: !!options.twoIntruders,
      discussionSeconds: DISCUSSION_CHOICES.indexOf(options.discussionSeconds) >= 0
        ? options.discussionSeconds : 60,
      lang: options.lang === "ar" ? "ar" : "fr",
      discussionDeadline: null,
      awaitingFirstStroke: false
    };
    g.easyMode = g.difficulty === "facile";

    // Applique les options du menu ☰ : durée dès le prochain tour,
    // encre dès le prochain trait (illimitée = Infinity), catégories,
    // mots personnalisés et mode facile dès la prochaine manche.
    g.setOptions = function (opts) {
      opts = opts || {};
      if ([10, 20, 30].indexOf(opts.turnSeconds) >= 0) g.turnSeconds = opts.turnSeconds;
      if (typeof opts.inkUnlimited === "boolean") {
        g.inkMax = opts.inkUnlimited ? Infinity : INK_MAX;
      }
      if (Array.isArray(opts.categories)) g.categories = opts.categories.slice();
      if (opts.categories === null) g.categories = null;
      if (Array.isArray(opts.customWords)) g.customWords = cleanCustomWords(opts.customWords);
      if (DIFFICULTIES.indexOf(opts.difficulty) >= 0) g.difficulty = opts.difficulty;
      else if (typeof opts.easyMode === "boolean") {
        g.difficulty = opts.easyMode ? "facile" : "normal";
      }
      g.easyMode = g.difficulty === "facile";
      if (typeof opts.twoIntruders === "boolean") g.twoIntruders = opts.twoIntruders;
      if (DISCUSSION_CHOICES.indexOf(opts.discussionSeconds) >= 0) {
        g.discussionSeconds = opts.discussionSeconds;
      }
      if (opts.lang === "ar" || opts.lang === "fr") g.lang = opts.lang;
      if (Array.isArray(opts.playedWords)) g.playedWords = opts.playedWords.slice();
      return g;
    };

    // Tous les mots possibles : les 48 tunisiens + les mots personnalisés.
    // En arabe, mots et catégories sont affichés en arabe ; les mots
    // personnalisés restent tels que skon les a écrits.
    g.allWords = function () {
      var base = WORDS.map(function (w, i) {
        return g.lang === "ar" ? [WORDS_AR[i], CATEGORIES_AR[w[1]] || w[1]] : w;
      });
      return base.concat(g.customWords.map(function (c) {
        return [c.word, categoryLabel(c.category, g.lang)];
      }));
    };
    // Mots des catégories cochées seulement (catégories canoniques en
    // français dans les réglages, affichées selon la langue).
    g.wordPool = function () {
      var all = g.allWords();
      if (!g.categories) return all;
      var wanted = g.categories.map(function (c) {
        return categoryLabel(c, g.lang);
      });
      return all.filter(function (w) { return wanted.indexOf(w[1]) >= 0; });
    };

    function player(id) {
      for (var i = 0; i < g.players.length; i++) if (g.players[i].id === id) return g.players[i];
      return null;
    }
    g.player = player;

    g.isIntruder = function (id) { return g.intruderIds.indexOf(id) >= 0; };

    g.secretFor = function (id) {
      if (g.isIntruder(id)) {
        // Les intrus ne se connaissent pas : chacun voit seulement sa carte.
        var sec = { intruder: true, twoIntruders: g.intruderIds.length > 1 };
        if (g.difficulty === "difficile") {
          sec.category = null; // catégorie secrète aussi
        } else {
          sec.category = g.category;
          if (g.difficulty === "facile") sec.firstLetter = firstLetter(g.word);
        }
        return sec;
      }
      return { intruder: false, word: g.word, category: g.category };
    };

    g.startRound = function () {
      var filtered = g.wordPool();
      if (!filtered.length) {
        throw new Error("Choisis au moins une catégorie avec des mots "
          + "(menu ☰ → Options → Catégories).");
      }
      var pool = filtered.filter(function (w) {
        return w[0] !== g.lastWord && g.playedWords.indexOf(w[0]) < 0;
      });
      if (!pool.length) { // tous vus : nouvelle memoire, sauf le dernier mot
        g.playedWords = g.lastWord ? [g.lastWord] : [];
        pool = filtered.filter(function (w) { return w[0] !== g.lastWord; });
        if (!pool.length) pool = filtered;
      }
      if (g.twoIntruders && g.players.length < 6) {
        throw new Error("Deux intrus : il faut au moins 6 joueurs. "
          + "Ajoute des joueurs ou désactive l'option dans le menu.");
      }
      var pick = pool[Math.floor(rng() * pool.length)];
      g.word = pick[0]; g.category = pick[1]; g.lastWord = g.word;
      g.playedWords.push(g.word);
      g.firstIndex = g.round % g.players.length; // le premier dessinateur tourne
      var ids = g.players.map(function (pl) { return pl.id; });
      for (var si = ids.length - 1; si > 0; si--) {
        var sj = Math.floor(rng() * (si + 1));
        var st = ids[si]; ids[si] = ids[sj]; ids[sj] = st;
      }
      g.intruderIds = ids.slice(0, g.twoIntruders ? 2 : 1);
      // Eviter le meme intrus deux manches de suite (audit, 4+ joueurs).
      for (var attempt = 0; attempt < 12 && g.players.length >= 4
           && g.intruderIds.some(function (id) {
                return g.lastIntruderIds.indexOf(id) >= 0; }); attempt++) {
        for (var ri = ids.length - 1; ri > 0; ri--) {
          var rj = Math.floor(rng() * (ri + 1));
          var rt = ids[ri]; ids[ri] = ids[rj]; ids[rj] = rt;
        }
        g.intruderIds = ids.slice(0, g.twoIntruders ? 2 : 1);
      }
      g.lastIntruderIds = g.intruderIds.slice();
      g.intruderId = g.intruderIds[0];
      g.guesserId = null;
      g.strokes = [];
      g.turnIndex = 0;
      g.totalTurns = g.players.length * ROTATIONS;
      g.inkUsed = 0;
      g.deadline = null;
      g.votes = {};
      g.skippedVoters = {};
      g.turnStrokes = 0;
      g.voteRound = 1;
      g.guessOptions = [];
      g.result = null;
      g.discussionDeadline = null;
      g.awaitingFirstStroke = false;
      g.round++;
      g.phase = "reveal";
      return g;
    };

    // Joueur dont c'est le tour de dessiner. Valable dès la fin de la
    // distribution (phase "reveal") : l'écran lit currentPlayer() pour
    // afficher « passe le téléphone à… » AVANT beginTurnOnFirstStroke().
    // Avant la correction du 20 déc. 2026, "reveal" donnait null, l'écran
    // sautait directement à la Discussion (dessin vide) puis au vote,
    // alors que la phase "vote" n'existait pas encore.
    g.currentPlayer = function () {
      if (g.phase !== "drawing" && g.phase !== "reveal") return null;
      if (g.turnIndex >= g.totalTurns) return null;
      return g.players[(g.firstIndex + g.turnIndex) % g.players.length];
    };

    // À appeler quand le joueur du tour a l'appareil en main et est prêt :
    // le minuteur de 20 secondes démarre à ce moment-là.
    g.beginTurn = function (now) {
      if (g.phase === "reveal") g.phase = "drawing";
      if (g.phase !== "drawing") return;
      g.awaitingFirstStroke = false;
      g.deadline = (now || Date.now()) + g.turnSeconds * 1000;
    };

    // Variante « dessin bloqué » corrigée : le minuteur ne démarre qu'au
    // premier trait du joueur, pour ne pas expirer pendant qu'on se passe
    // le téléphone ou qu'on cherche le canvas.
    g.beginTurnOnFirstStroke = function () {
      if (g.phase === "reveal") g.phase = "drawing";
      if (g.phase !== "drawing") return;
      g.deadline = null;
      g.awaitingFirstStroke = true;
    };
    // À appeler au premier toucher du canvas : démarre le minuteur.
    // Retourne true si le minuteur vient de démarrer.
    g.startTimerIfNeeded = function (now) {
      if (g.phase === "drawing" && g.awaitingFirstStroke) {
        g.awaitingFirstStroke = false;
        g.deadline = (now || Date.now()) + g.turnSeconds * 1000;
        return true;
      }
      return false;
    };

    g.secondsLeft = function (now) {
      if (!g.deadline) return null;
      return Math.max(0, Math.round((g.deadline - (now || Date.now())) / 1000));
    };

    // Minuteur de discussion (optionnel) : démarre à l'écran Discussion,
    // à zéro l'écran passe au vote. 0 = pas de minuteur.
    g.beginDiscussion = function (now) {
      g.discussionDeadline = g.discussionSeconds > 0
        ? (now || Date.now()) + g.discussionSeconds * 1000 : null;
      return g.discussionDeadline;
    };
    g.discussionSecondsLeft = function (now) {
      if (!g.discussionDeadline) return null;
      return Math.max(0, Math.round((g.discussionDeadline - (now || Date.now())) / 1000));
    };
    g.discussionExpired = function (now) {
      return !!g.discussionDeadline && (now || Date.now()) >= g.discussionDeadline;
    };

    function advanceTurn() {
      g.turnIndex++;
      g.inkUsed = 0;
      g.turnStrokes = 0;
      g.deadline = null; // le suivant appuiera sur « À moi de dessiner »
      g.awaitingFirstStroke = false;
      if (g.turnIndex >= g.totalTurns) {
        g.phase = "vote";
        g.votes = {};
        g.skippedVoters = {};
      }
    }
    g.advanceTurn = advanceTurn;

    // Retourne true si le temps du tour est écoulé (et passe au suivant).
    g.checkTimeout = function (now) {
      if (g.phase === "drawing" && g.deadline && (now || Date.now()) > g.deadline) {
        advanceTurn();
        return true;
      }
      return false;
    };

    // Ajoute un trait du joueur courant. Encre limitée, tronquée comme en
    // mode plusieurs téléphones. Retourne {inkEmpty, turnAdvanced}.
    g.addStroke = function (points) {
      // On ne dessine que pendant la phase dessin (pas pendant la
      // distribution, même si currentPlayer() connaît déjà le joueur).
      if (g.phase !== "drawing") return { inkEmpty: false, turnAdvanced: false };
      var cur = g.currentPlayer();
      if (!cur) return { inkEmpty: false, turnAdvanced: false };
      if (g.turnStrokes >= 60) return { inkEmpty: false, turnAdvanced: false, strokeCap: true };
      var clean = (points || []).slice(0, 400).map(function (pt) {
        return [Math.round(Math.min(1, Math.max(0, +pt[0] || 0)) * 10000) / 10000,
                Math.round(Math.min(1, Math.max(0, +pt[1] || 0)) * 10000) / 10000];
      });
      if (clean.length < 2) return { inkEmpty: false, turnAdvanced: false };
      var length = strokeLength(clean);
      if (g.inkUsed + length > g.inkMax) {
        var allowed = g.inkMax - g.inkUsed, kept = [clean[0]], acc = 0;
        for (var i = 1; i < clean.length; i++) {
          var seg = dist(clean[i], clean[i - 1]);
          if (acc + seg > allowed) break;
          acc += seg; kept.push(clean[i]);
        }
        clean = kept; length = acc;
        if (clean.length < 2) {
          advanceTurn();
          return { inkEmpty: true, turnAdvanced: true };
        }
      }
      g.inkUsed += length;
      g.strokes.push({ player_id: cur.id, color: cur.color, points: clean });
      g.turnStrokes++;
      if (g.inkUsed >= g.inkMax - 1e-9) {
        advanceTurn();
        return { inkEmpty: true, turnAdvanced: true };
      }
      return { inkEmpty: false, turnAdvanced: false };
    };

    // Gomme : pendant son tour seulement, efface SES PROPRES traits qui
    // passent près du point touché. L'encre utilisée n'est pas rendue.
    g.eraseAt = function (x, y, radius) {
      if (g.phase !== "drawing") return 0;
      var cur = g.currentPlayer();
      if (!cur) return 0;
      var r = radius || 0.035, before = g.strokes.length;
      g.strokes = g.strokes.filter(function (st) {
        if (st.player_id !== cur.id) return true;
        for (var i = 1; i < st.points.length; i++) {
          if (pointSegDist([x, y], st.points[i - 1], st.points[i]) <= r) {
            return false;
          }
        }
        return !(st.points.length === 1 && dist([x, y], st.points[0]) <= r);
      });
      return before - g.strokes.length;
    };

    // Annuler le dernier trait du joueur du tour (encre non rendue).
    g.undoLastStroke = function () {
      if (g.phase !== "drawing") return false;
      var cur = g.currentPlayer();
      if (!cur) return false;
      for (var i = g.strokes.length - 1; i >= 0; i--) {
        if (g.strokes[i].player_id === cur.id) {
          g.strokes.splice(i, 1);
          return true;
        }
      }
      return false;
    };

    g.endTurn = function () {
      if (g.phase === "drawing") advanceTurn();
    };

    function finish(intruderWins, reason) {
      g.phase = "result";
      g.deadline = null;
      g.awaitingFirstStroke = false;
      var points = {};
      g.players.forEach(function (pl) { points[pl.id] = 0; });
      if (intruderWins) {
        g.intruderIds.forEach(function (id) {
          var p = player(id);
          if (p) { p.score += 2; points[p.id] = 2; }
        });
      } else {
        g.players.forEach(function (pl) {
          if (!g.isIntruder(pl.id)) { pl.score += 1; points[pl.id] = 1; }
        });
      }
      g.result = {
        intruder_wins: intruderWins, reason: reason,
        intruder_id: g.intruderId, intruder_ids: g.intruderIds.slice(),
        word: g.word, category: g.category,
        points: points // points gagnés cette manche (historique des soirées)
      };
    }

    function resolveVotes() {
      var counts = {};
      Object.keys(g.votes).forEach(function (k) {
        counts[g.votes[k]] = (counts[g.votes[k]] || 0) + 1;
      });
      var ids = Object.keys(counts);
      if (!ids.length) {
        finish(true, "Aucun vote : le groupe n'a pas tranché, l'intrus s'échappe !");
        return;
      }
      var top = Math.max.apply(null, ids.map(function (id) { return counts[id]; }));
      var leaders = ids.filter(function (id) { return counts[id] === top; });
      if (leaders.length > 1) {
        if (g.voteRound === 1) {
          g.voteRound = 2;
          g.votes = {};
          g.skippedVoters = {};
          return;
        }
        finish(true, g.intruderIds.length > 1
          ? "Égalité au second vote : le groupe n'a démasqué aucun intrus, ils s'échappent !"
          : "Égalité au second vote : le groupe n'a pas démasqué l'intrus, il s'échappe !");
        return;
      }
      if (!g.isIntruder(leaders[0])) {
        finish(true, g.intruderIds.length > 1
          ? "Le groupe a voté contre un innocent : les deux intrus gagnent immédiatement !"
          : "Le groupe a voté contre un innocent : l'intrus gagne immédiatement !");
        return;
      }
      g.guesserId = leaders[0];
      var all = g.allWords();
      var sameCat = all.filter(function (w) { return w[1] === g.category && w[0] !== g.word; })
        .map(function (w) { return w[0]; });
      // Catégorie pauvre (ex. un seul mot personnalisé) : compléter avec
      // d'autres mots pour garder 4 propositions.
      if (sameCat.length < 3) {
        var others = all.filter(function (w) {
          return w[0] !== g.word && sameCat.indexOf(w[0]) < 0;
        }).map(function (w) { return w[0]; });
        for (var oi = others.length - 1; oi > 0; oi--) {
          var oj = Math.floor(rng() * (oi + 1));
          var ot = others[oi]; others[oi] = others[oj]; others[oj] = ot;
        }
        sameCat = sameCat.concat(others);
      }
      // Mélange Fisher-Yates avec le rng injecté (tests déterministes).
      for (var i = sameCat.length - 1; i > 0; i--) {
        var j = Math.floor(rng() * (i + 1));
        var t = sameCat[i]; sameCat[i] = sameCat[j]; sameCat[j] = t;
      }
      g.guessOptions = sameCat.slice(0, 3).concat([g.word]);
      for (var a = g.guessOptions.length - 1; a > 0; a--) {
        var b = Math.floor(rng() * (a + 1));
        var u = g.guessOptions[a]; g.guessOptions[a] = g.guessOptions[b]; g.guessOptions[b] = u;
      }
      g.phase = "guess";
    }

    // Vote secret d'un joueur. Résout quand tout le monde a voté.
    g.castVote = function (voterId, targetId) {
      if (g.phase !== "vote") {
        throw new Error("Le vote n'est pas encore ouvert : terminez d'abord "
          + "le dessin. Si l'écran reste bloqué, recommencez la manche "
          + "depuis le menu ☰.");
      }
      if (!player(voterId) || !player(targetId) || voterId === targetId) {
        throw new Error("Choisis le prénom d'un autre joueur, puis valide ton vote.");
      }
      g.votes[voterId] = targetId;
      delete g.skippedVoters[voterId];
      if (g.voteDoneCount() >= g.players.length) resolveVotes();
      return g.phase;
    };

    // Joueur absent au moment de voter : on le passe, le vote continue
    // sans lui (audit F2). Son absence ne bloque jamais la manche.
    g.voteDoneCount = function () {
      return Object.keys(g.votes).length + Object.keys(g.skippedVoters).length;
    };
    g.skipVote = function (voterId) {
      if (g.phase !== "vote") {
        throw new Error("Le vote n'est pas encore ouvert : terminez d'abord le dessin.");
      }
      if (!player(voterId)) throw new Error("Joueur inconnu.");
      if (!g.votes[voterId]) g.skippedVoters[voterId] = true;
      if (g.voteDoneCount() >= g.players.length) resolveVotes();
      return g.phase;
    };

    g.guess = function (text) {
      if (g.phase !== "guess") {
        throw new Error("La devinette n'est pas encore ouverte. Si l'écran "
          + "reste bloqué, recommencez la manche depuis le menu ☰.");
      }
      var guess = normalize(text);
      var okGuess = guess && (guess === normalize(g.word)
        || guess === normalize(wordLabel(g.word, "ar"))
        || guess === normalize(wordLabel(g.word, "fr")));
      if (okGuess) {
        finish(true, g.intruderIds.length > 1
          ? "Démasqué, un intrus a deviné le mot secret : les deux intrus gagnent !"
          : "Démasqué, l'intrus a deviné le mot secret : il gagne !");
      } else {
        finish(false, g.intruderIds.length > 1
          ? "L'intrus démasqué n'a pas trouvé le mot : le groupe gagne, l'autre intrus aussi est révélé !"
          : "L'intrus démasqué n'a pas trouvé le mot : le groupe gagne !");
      }
      return g.result;
    };

    g.resetScores = function () {
      g.players.forEach(function (p) { p.score = 0; });
    };

    g.inkRemaining = function () {
      return isFinite(g.inkMax) ? Math.max(0, g.inkMax - g.inkUsed) : Infinity;
    };

    return g;
  }

  var api = {
    createGame: createGame,
    WORDS: WORDS,
    CATEGORIES: CATEGORIES,
    CUSTOM_CATEGORY: CUSTOM_CATEGORY,
    PLAYER_COLORS: PLAYER_COLORS,
    TURN_SECONDS: TURN_SECONDS,
    INK_MAX: INK_MAX,
    MIN_PLAYERS: MIN_PLAYERS,
    MAX_PLAYERS: MAX_PLAYERS,
    normalize: normalize,
    firstLetter: firstLetter,
    drawingFileName: drawingFileName,
    WORDS_AR: WORDS_AR,
    CATEGORIES_AR: CATEGORIES_AR,
    categoryLabel: categoryLabel,
    wordLabel: wordLabel,
    DIFFICULTIES: DIFFICULTIES,
    DISCUSSION_CHOICES: DISCUSSION_CHOICES,
    cleanCustomWords: cleanCustomWords,
    History: History
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  global.SoloEngine = api;
})(typeof window !== "undefined" ? window : globalThis);

