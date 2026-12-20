"use strict";
// Interface : parité FR/AR, démo guidée jusqu'au bout (logique pure),
// aide + e-mail, boutons courts, zoom et contraste.
const assert = require("assert");
const fs = require("fs");
const vm = require("vm");
const html = fs.readFileSync(__dirname + "/../assets/index.html", "utf8");

// Syntaxe de tous les scripts inline.
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
scripts.forEach((s, i) => new vm.Script(s, {filename: "inline" + i + ".js"}));

// Parité des textes français / arabe.
const start = html.indexOf("const STR = {");
const end = html.indexOf("\n}};", start) + 4;
const ctx = {}; vm.createContext(ctx);
vm.runInContext(html.slice(start, end) + ";this.STR=STR;", ctx);
assert.deepStrictEqual(Object.keys(ctx.STR.fr).sort(),
  Object.keys(ctx.STR.ar).sort(), "parité FR/AR");
assert.ok(ctx.STR.fr.helpHtml.includes("919kander") === false);
assert.ok(ctx.STR.fr.emailHint.includes("919kander@gmail.com"));
assert.strictEqual(ctx.STR.fr.emailSubject, "Chelet Skon — aide");
assert.ok(ctx.STR.ar.demoS7Note.length > 10, "démo en arabe");
console.log("OK parité FR/AR (" + Object.keys(ctx.STR.fr).length + " clés), aide, e-mail");

// Démo guidée jusqu'au bout : logique pure extraite de la page.
const dStart = html.indexOf("// DEMO-LOGIC-START");
const dEnd = html.indexOf("// DEMO-LOGIC-END");
const dctx = {}; vm.createContext(dctx);
vm.runInContext(html.slice(dStart, dEnd)
  + ";this.DEMO_TOTAL=DEMO_TOTAL;this.demoValidate=demoValidate;"
  + "this.demoVoteRight=demoVoteRight;this.demoGuessRight=demoGuessRight;", dctx);
assert.strictEqual(dctx.DEMO_TOTAL, 8);
let state = {cardOpen:false, drew:false, vote:null, guess:null};
assert.strictEqual(dctx.demoValidate(1, state), "card");
state.cardOpen = true;
assert.strictEqual(dctx.demoValidate(1, state), null);
assert.strictEqual(dctx.demoValidate(2, state), null);
assert.strictEqual(dctx.demoValidate(3, state), "demoDrawFirst");
state.drew = true;
assert.strictEqual(dctx.demoValidate(3, state), null);
assert.strictEqual(dctx.demoValidate(4, state), null);
assert.strictEqual(dctx.demoValidate(5, state), "demoPickFirst");
state.vote = "Yassine";
assert.strictEqual(dctx.demoValidate(5, state), null);
assert.ok(dctx.demoVoteRight(state.vote));
assert.strictEqual(dctx.demoValidate(6, state), "demoPickFirst");
state.guess = "Couscous";
assert.strictEqual(dctx.demoValidate(6, state), null);
assert.ok(dctx.demoGuessRight(state.guess));
assert.strictEqual(dctx.demoValidate(7, state), null);
assert.ok(html.includes("Aucun point ne sera compté")
  || html.includes("aucun score"), "démo sans score");
assert.ok(!html.includes("soloShowResult();\n};\n$(\"demo"), "démo hors historique");
console.log("OK démo guidée jusqu'au bout, sans score");

// Boutons courts et placés : primaire sticky, pas de long texte statique.
assert.ok(html.includes("button.primary{position:sticky"), "primaire visible");
assert.ok(html.includes('id="helpDemoBtn"') && html.includes('id="menuHelpBtn"'));
const longBtns = [...html.matchAll(/<button[^>]*>([^<]{23,})<\/button>/g)]
  .map(m => m[1].trim()).filter(t => !t.includes("${"));
assert.deepStrictEqual(longBtns, [], "boutons longs : " + longBtns);
// Design system officiel (skon, 20 déc. 2026) : palette exacte,
// logo et hero officiels, accueil modèle 2, boutons courts.
for (const hex of ["#0879D9","#07366E","#FFC629","#FFF9EF",
                   "#E94B43","#853CE8","#40B978"])
  assert.ok(html.includes(hex), "palette officielle " + hex);
assert.ok(html.includes('src="/home-hero.webp"'), "hero officiel accueil");
assert.ok(html.includes('src="/logo.webp"'), "logo officiel dans le jeu");
assert.ok(html.includes('id="homeSettingsBtn"'), "engrenage accueil");
assert.ok(html.includes('id="homeLangBtn"'), "pilule langue accueil");
assert.ok(html.includes('id="homeHistoryBtn"'), "carte Classement");
assert.ok(html.includes('id="homeAboutBtn"'), "carte À propos");
assert.ok(html.includes('id="homeRulesBtn"'), "carte Règles");
assert.ok(html.includes('id="menuAbout"'), "vue À propos");
assert.ok(html.includes('id="helpDemoBtn"'), "Apprendre dans Règles/aide");
assert.ok(html.includes('id="aboutEmailBtn"'), "aide e-mail dans À propos");
assert.strictEqual(ctx.STR.fr.modeMultiSmall, "Jouez ensemble !");
assert.strictEqual(ctx.STR.fr.modeSoloSmall, "Jouez à tour de rôle !");
assert.ok(ctx.STR.ar.modeMultiSmall.length > 3, "ligne courte multi en arabe");
assert.ok(ctx.STR.ar.modeSoloSmall.length > 3, "ligne courte solo en arabe");
assert.ok(ctx.STR.fr.aboutHtml.includes("Version 3.0"), "à propos version");
assert.ok(ctx.STR.ar.aboutHtml.length > 40, "à propos en arabe");
// Seules les deux lignes courtes du modèle officiel vivent dans les
// boutons de mode ; aucun autre détail dans un bouton.
const smalls = [...html.matchAll(/<button[^>]*>(?:(?!<\/button>)[\s\S])*?<small[^>]*>([^<]*)<\/small>/g)]
  .map(m => m[1].trim());
assert.deepStrictEqual(smalls, ["Jouez ensemble !", "Jouez à tour de rôle !"],
  "détails dans les boutons : " + smalls);
assert.ok(html.includes("border-radius:20px"), "boutons arrondis design system");
assert.ok(html.includes("body.compact .hero-img"), "hero compact pendant le jeu");
assert.ok(html.includes("white-space:nowrap"), "titre Chelet Skon non coupé");
const buttonKeys = ["unlock","modeMulti","modeSolo","demoBtn","helpBtn","resume",
  "restart","newGame","options","history","inviteQr","quit","createBtn","joinBtn",
  "startRound","ackReady","endTurn","discussDone","validateVote","newRound",
  "startSolo","readyBtn","ackPass","passVote","demoNext","demoQuit","homeBtn"];
for (const lang of ["fr","ar"]) for (const k of buttonKeys)
  assert.ok(ctx.STR[lang][k].length <= 24, `bouton trop long ${lang}.${k}`);
assert.ok(!html.includes("user-scalable=no"), "zoom autorisé");
assert.ok(!html.includes("maximum-scale"), "zoom autorisé");
assert.ok(html.includes("--yellow:#FFC629"), "jaune officiel");
assert.ok(html.includes("color:var(--deep)"), "texte deep sur jaune, contraste");
assert.ok(html.includes('aria-live="polite"'), "aria-live");
assert.ok(html.includes("mailto:919kander@gmail.com"), "e-mail aide");
assert.ok(html.includes("player_token"), "jeton secret côté client");
console.log("OK design officiel, boutons courts, zoom, e-mail, jeton");
console.log("TOUS LES TESTS UI PASSENT");
