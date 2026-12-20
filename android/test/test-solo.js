"use strict";
// Test du moteur « un seul appareil » : parties complètes simulées.
const assert = require("assert");
const Solo = require("../assets/solo-engine.js");

function seeded(seed) {
  let s = seed;
  return function () { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
}
function playDrawing(g) {
  // Tous les tours : petit trait + fin de tour.
  let guard = 0;
  while ((g.phase === "drawing" || g.phase === "reveal") && guard++ < 50) {
    g.beginTurn(Date.now());
    const r = g.addStroke([[0.1, 0.1], [0.2, 0.2], [0.3, 0.15]]);
    if (!r.turnAdvanced) g.endTurn();
  }
  assert.strictEqual(g.phase, "vote", "après le dessin : vote");
}

// 1) Intrus démasqué, devinette fausse -> groupe gagne, +1 chacun sauf intrus.
{
  const g = Solo.createGame(["Skon", "Amina", "Yassine", "Lina"], seeded(42));
  g.startRound();
  assert.strictEqual(g.phase, "reveal");
  assert.strictEqual(g.totalTurns, 8, "4 joueurs x 2 rotations");
  const intruder = g.intruderId;
  assert.ok(!("word" in g.secretFor(intruder)), "l'intrus ne voit pas le mot");
  assert.ok(g.secretFor(intruder).category, "l'intrus voit la catégorie");
  const other = g.players.find(p => p.id !== intruder);
  assert.strictEqual(g.secretFor(other.id).word, g.word);
  playDrawing(g);
  g.players.forEach(p => {
    const target = p.id === intruder
      ? g.players.find(x => x.id !== intruder).id : intruder;
    g.castVote(p.id, target);
  });
  assert.strictEqual(g.phase, "guess", "intrus démasqué -> devinette");
  assert.strictEqual(g.guessOptions.length, 4);
  assert.ok(g.guessOptions.includes(g.word));
  g.guess("réponse fausse");
  assert.strictEqual(g.phase, "result");
  assert.strictEqual(g.result.intruder_wins, false);
  g.players.forEach(p => assert.strictEqual(p.score, p.id === intruder ? 0 : 1));
  // Rejouer : nouveau mot différent, scores conservés.
  const w1 = g.word;
  g.startRound();
  assert.notStrictEqual(g.word, w1);
  assert.strictEqual(g.round, 2);
  console.log("OK 1 intrus démasqué, groupe gagne, rejouer");
}

// 2) Intrus démasqué mais devine juste (accents/casse ignorés) -> intrus +2.
{
  const g = Solo.createGame(["A", "B", "C"], seeded(7));
  g.startRound();
  playDrawing(g);
  const intruder = g.intruderId;
  g.players.forEach(p => g.castVote(p.id,
    p.id === intruder ? g.players.find(x => x.id !== intruder).id : intruder));
  assert.strictEqual(g.phase, "guess");
  g.guess(g.word.toUpperCase());
  assert.strictEqual(g.result.intruder_wins, true);
  assert.strictEqual(g.player(intruder).score, 2);
  console.log("OK 2 devinette juste, intrus gagne");
}

// 3) Vote contre un innocent -> intrus gagne immédiatement.
{
  const g = Solo.createGame(["A", "B", "C", "D"], seeded(99));
  g.startRound();
  playDrawing(g);
  const innocent = g.players.find(p => p.id !== g.intruderId);
  g.players.forEach(p => g.castVote(p.id,
    p.id === innocent.id ? g.players.find(x => x.id !== innocent.id && x.id !== g.intruderId).id
                         : innocent.id));
  assert.strictEqual(g.phase, "result");
  assert.strictEqual(g.result.intruder_wins, true);
  assert.strictEqual(g.player(g.intruderId).score, 2);
  console.log("OK 3 innocent accusé, intrus gagne");
}

// 4) Égalité, revote, égalité encore -> intrus s'échappe.
{
  const g = Solo.createGame(["A", "B", "C", "D"], seeded(5));
  g.startRound();
  playDrawing(g);
  const [a, b, c, d] = g.players;
  const tie = () => { g.castVote(a.id, b.id); g.castVote(b.id, a.id);
                      g.castVote(c.id, d.id); g.castVote(d.id, c.id); };
  tie();
  assert.strictEqual(g.phase, "vote");
  assert.strictEqual(g.voteRound, 2);
  tie();
  assert.strictEqual(g.phase, "result");
  assert.strictEqual(g.result.intruder_wins, true);
  console.log("OK 4 double égalité, intrus s'échappe");
}

// 5) Encre limitée : un trait énorme est tronqué et termine le tour.
{
  const g = Solo.createGame(["A", "B", "C"], seeded(3));
  g.startRound();
  g.phase = "drawing";
  g.beginTurn(Date.now());
  const pts = [];
  for (let i = 0; i <= 100; i++) pts.push([i % 2 ? 1 : 0, i % 2 ? 1 : 0]);
  const r1 = g.addStroke(pts);
  assert.ok(!r1.turnAdvanced, "trait tronqué, il reste un peu d'encre");
  const r = g.addStroke(pts);
  assert.ok(r.turnAdvanced, "encre épuisée -> tour suivant");
  assert.strictEqual(g.turnIndex, 1);
  const totalLen = g.strokes.reduce((acc, st) => {
    let l = 0;
    for (let i = 1; i < st.points.length; i++) {
      const dx = st.points[i][0] - st.points[i-1][0];
      const dy = st.points[i][1] - st.points[i-1][1];
      l += Math.sqrt(dx*dx + dy*dy);
    }
    return acc + l;
  }, 0);
  assert.ok(totalLen <= Solo.INK_MAX + 1e-6, "encre respectée: " + totalLen);
  console.log("OK 5 encre limitée et tronquée");
}

// 6) Minuteur : expiration après 20 s passe au tour suivant.
{
  const g = Solo.createGame(["A", "B", "C"], seeded(11));
  g.startRound();
  const t0 = 1000000;
  g.beginTurn(t0);
  assert.strictEqual(g.phase, "drawing");
  assert.strictEqual(g.secondsLeft(t0), 20);
  assert.strictEqual(g.checkTimeout(t0 + 19000), false);
  assert.strictEqual(g.checkTimeout(t0 + 21000), true);
  assert.strictEqual(g.turnIndex, 1);
  assert.strictEqual(g.deadline, null, "le suivant démarre son minuteur en main");
  console.log("OK 6 minuteur 20 secondes");
}

// 7) Validations : joueurs, doublons, vote pour soi.
{
  assert.throws(() => Solo.createGame(["A", "B"]), /au moins 3/);
  assert.throws(() => Solo.createGame(["A","B","C","D","E","F","G","H","I"]), /maximum/);
  assert.throws(() => Solo.createGame(["Skon", "skon", "Lina"]), /même prénom/);
  const g = Solo.createGame(["A", "B", "C"], seeded(1));
  g.startRound(); playDrawing(g);
  assert.throws(() => g.castVote(g.players[0].id, g.players[0].id),
    /autre joueur/);
  assert.strictEqual(Solo.WORDS.length, 48, "48 mots");
  assert.strictEqual(new Set(Solo.WORDS.map(w => w[1])).size, 8, "8 catégories");
  console.log("OK 7 validations, 48 mots, 8 catégories");
}


// 8) Vote complet un par un (flux de l'écran : chaque joueur vote une fois,
//    égalité -> revote -> résultat), comme après la discussion.
{
  const g = Solo.createGame(["Skon", "Amina", "Yassine", "Lina"], seeded(2026));
  g.startRound();
  playDrawing(g);
  assert.strictEqual(g.phase, "vote");
  // Premier vote : égalité 2-2 entre deux innocents/intrus mélangés.
  const [a, b, c, d] = g.players;
  g.castVote(a.id, b.id); g.castVote(b.id, a.id);
  g.castVote(c.id, b.id); g.castVote(d.id, a.id);
  assert.strictEqual(g.phase, "vote", "égalité -> on revote");
  assert.strictEqual(g.voteRound, 2);
  assert.strictEqual(Object.keys(g.votes).length, 0, "votes remis à zéro");
  // Revote : tout le monde désigne l'intrus.
  g.players.forEach(p => g.castVote(p.id,
    p.id === g.intruderId ? g.players.find(x => x.id !== g.intruderId).id : g.intruderId));
  assert.strictEqual(g.phase, "guess");
  g.guess("faux");
  assert.strictEqual(g.phase, "result");
  console.log("OK 8 vote complet, égalité puis revote");
}

// 9) Options du menu : durée 10/30 s, encre illimitée, setOptions en cours.
{
  const g = Solo.createGame(["A", "B", "C"], seeded(4), {turnSeconds: 10, inkUnlimited: true});
  assert.strictEqual(g.turnSeconds, 10);
  assert.strictEqual(g.inkMax, Infinity);
  g.startRound();
  const t0 = 2000000;
  g.beginTurn(t0);
  assert.strictEqual(g.secondsLeft(t0), 10);
  const pts = [];
  for (let i = 0; i <= 60; i++) pts.push([i % 2 ? 1 : 0, i % 2 ? 1 : 0]);
  const r = g.addStroke(pts);
  assert.ok(!r.turnAdvanced, "encre illimitée : le tour continue");
  assert.strictEqual(g.inkRemaining(), Infinity);
  g.setOptions({turnSeconds: 30, inkUnlimited: false});
  assert.strictEqual(g.turnSeconds, 30);
  assert.strictEqual(g.inkMax, Solo.INK_MAX);
  g.setOptions({turnSeconds: 99});
  assert.strictEqual(g.turnSeconds, 30, "durée invalide ignorée");
  const g2 = Solo.createGame(["A", "B", "C"], seeded(4));
  assert.strictEqual(g2.turnSeconds, 20, "défaut 20 s");
  assert.strictEqual(g2.inkMax, Solo.INK_MAX, "défaut encre limitée");
  console.log("OK 9 options durée et encre");
}

// 10) Catégories cochées : seuls les mots de ces catégories sortent.
{
  const g = Solo.createGame(["A", "B", "C"], seeded(21),
    {categories: ["Cuisine tunisienne", "Animaux"]});
  for (let i = 0; i < 12; i++) {
    g.startRound();
    assert.ok(["Cuisine tunisienne", "Animaux"].includes(g.category),
      "catégorie filtrée : " + g.category);
  }
  g.setOptions({categories: ["Villes et lieux"]});
  g.startRound();
  assert.strictEqual(g.category, "Villes et lieux");
  // Aucune catégorie avec des mots : message clair, pas de manche.
  const g2 = Solo.createGame(["A", "B", "C"], seeded(21), {categories: []});
  assert.throws(() => g2.startRound(), /au moins une catégorie/);
  const g3 = Solo.createGame(["A", "B", "C"], seeded(21),
    {categories: ["Mes mots"]});
  assert.throws(() => g3.startRound(), /au moins une catégorie/,
    "Mes mots sans mot personnalisé : refus clair");
  console.log("OK 10 catégories à cocher");
}

// 11) Mots personnalisés : mélangés, tirés, devinette à 4 propositions.
{
  const g = Solo.createGame(["A", "B", "C", "D"], seeded(31), {
    categories: ["Mes mots"],
    customWords: [{word: "Zlabia de skon", category: "Mes mots"},
                  {word: "Zlabia de skon", category: "Mes mots"}, // doublon
                  {word: "x", category: "Mes mots"}]              // trop court
  });
  assert.strictEqual(g.customWords.length, 1, "nettoyage des mots");
  g.startRound();
  assert.strictEqual(g.word, "Zlabia de skon");
  assert.strictEqual(g.category, "Mes mots");
  playDrawing(g);
  g.players.forEach(p => g.castVote(p.id,
    p.id === g.intruderId ? g.players.find(x => x.id !== g.intruderId).id
                          : g.intruderId));
  assert.strictEqual(g.phase, "guess");
  assert.strictEqual(g.guessOptions.length, 4, "4 propositions malgré 1 mot");
  assert.ok(g.guessOptions.includes("Zlabia de skon"));
  g.guess("zlabia de skon");
  assert.strictEqual(g.result.intruder_wins, true);
  // Mot personnalisé dans une catégorie existante.
  const g2 = Solo.createGame(["A", "B", "C"], seeded(31), {
    categories: ["Cuisine tunisienne"],
    customWords: [{word: "Ojja de skon", category: "Cuisine tunisienne"}]
  });
  assert.strictEqual(g2.wordPool().length, 7, "6 mots + 1 personnalisé");
  console.log("OK 11 mots personnalisés");
}

// 12) Mode facile : première lettre pour l'intrus, désactivé par défaut.
{
  assert.strictEqual(Solo.firstLetter("Couscous"), "C");
  assert.strictEqual(Solo.firstLetter("Un chameau"), "C");
  assert.strictEqual(Solo.firstLetter("La médina"), "M");
  assert.strictEqual(Solo.firstLetter("Une île (Djerba)"), "Î");
  const off = Solo.createGame(["A", "B", "C"], seeded(41));
  off.startRound();
  assert.ok(!("firstLetter" in off.secretFor(off.intruderId)),
    "désactivé par défaut");
  const g = Solo.createGame(["A", "B", "C"], seeded(41), {easyMode: true});
  g.startRound();
  const sec = g.secretFor(g.intruderId);
  assert.ok(!("word" in sec), "le mot reste caché");
  assert.strictEqual(sec.firstLetter, Solo.firstLetter(g.word));
  g.setOptions({easyMode: false});
  assert.ok(!("firstLetter" in g.secretFor(g.intruderId)));
  console.log("OK 12 mode facile première lettre");
}

// 13) Historique des soirées : cumul par prénom, classement, remise à zéro.
{
  let h = {};
  h = Solo.History.add(h, [{name: "Skon", points: 2},
                           {name: "Amina", points: 1},
                           {name: "Yassine", points: 0}]);
  h = Solo.History.add(h, [{name: "skon", points: 2},   // même prénom, casse
                           {name: "Amina", points: 2}]);
  const rows = Solo.History.sorted(h);
  assert.strictEqual(rows.length, 3);
  assert.strictEqual(rows[0].name, "skon", "prénom cumulé malgré la casse");
  assert.strictEqual(rows[0].points, 4);
  assert.strictEqual(rows[0].rounds, 2);
  assert.strictEqual(rows[1].name, "Amina");
  assert.strictEqual(rows[1].points, 3);
  assert.strictEqual(rows[2].points, 0);
  h = Solo.History.reset();
  assert.deepStrictEqual(Solo.History.sorted(h), []);
  // Points de manche exposés par le moteur pour l'historique.
  const g = Solo.createGame(["Skon", "Amina", "Yassine"], seeded(51));
  g.startRound(); playDrawing(g);
  const innocent = g.players.find(p => p.id !== g.intruderId);
  g.players.forEach(p => g.castVote(p.id,
    p.id === innocent.id ? g.players.find(x => x.id !== innocent.id
                                              && x.id !== g.intruderId).id
                         : innocent.id));
  assert.strictEqual(g.phase, "result");
  assert.strictEqual(g.result.points[g.intruderId], 2);
  assert.strictEqual(Object.values(g.result.points).reduce((a, b) => a + b, 0), 2);
  console.log("OK 13 historique des soirées");
}

// 14) Dessin : minuteur au premier trait, pas avant.
{
  const g = Solo.createGame(["A", "B", "C"], seeded(61));
  g.startRound();
  g.beginTurnOnFirstStroke();
  assert.strictEqual(g.phase, "drawing");
  assert.strictEqual(g.awaitingFirstStroke, true);
  assert.strictEqual(g.secondsLeft(1000000), null, "minuteur pas démarré");
  assert.strictEqual(g.checkTimeout(1000000 + 3600000), false,
    "aucune expiration avant le premier trait");
  assert.strictEqual(g.startTimerIfNeeded(1000000), true);
  assert.strictEqual(g.secondsLeft(1000000), 20);
  assert.strictEqual(g.startTimerIfNeeded(1005000), false,
    "le minuteur ne redémarre pas au deuxième trait");
  const r = g.addStroke([[0.1, 0.1], [0.3, 0.3]]);
  assert.ok(!r.turnAdvanced);
  assert.strictEqual(g.strokes.length, 1, "trait enregistré");
  g.endTurn();
  assert.strictEqual(g.awaitingFirstStroke, false);
  g.beginTurnOnFirstStroke();
  assert.strictEqual(g.currentPlayer().name, "B", "tour au bon joueur");
  console.log("OK 14 minuteur au premier trait");
}

// 15) Parcours EXACT de skon sur l'OPPO (20 déc. 2026, captures 17 h 26) :
//     4 joueurs Skon, Ahmed, Hamdi, Wassim ; distribution un par un, puis
//     l'écran appelle soloDrawPass() qui lit G.currentPlayer() AVANT
//     beginTurnOnFirstStroke(). Régression : phase encore "reveal" ->
//     currentPlayer() null -> Discussion directe, dessin vide, puis
//     castVote() -> « Pas de vote en cours ».
{
  const g = Solo.createGame(["Skon", "Ahmed", "Hamdi", "Wassim"], seeded(20261220));
  g.startRound();
  // Distribution secrète un par un (soloRevealPass / soloAckBtn).
  g.players.forEach(p => { assert.ok(g.secretFor(p.id)); });
  assert.strictEqual(g.phase, "reveal");
  // soloDrawPass() : le premier dessinateur doit exister dès la fin de
  // la distribution, sinon l'écran saute à la Discussion.
  const first = g.currentPlayer();
  assert.ok(first, "premier dessinateur après la distribution");
  assert.strictEqual(first.name, "Skon");
  // Deux rotations complètes, comme l'écran : passe, premier trait
  // (minuteur), trait, « J'ai fini mon tour ». Un tour sans trait aussi.
  let guard = 0;
  while (g.phase !== "vote" && guard++ < 20) {
    const cur = g.currentPlayer();
    assert.ok(cur, "dessinateur du tour " + (g.turnIndex + 1));
    g.beginTurnOnFirstStroke();
    assert.strictEqual(g.phase, "drawing");
    if (g.turnIndex !== 3) { // un tour sans dessiner ne bloque rien
      assert.strictEqual(g.startTimerIfNeeded(Date.now()), true);
      const r = g.addStroke([[0.15, 0.2], [0.35, 0.45], [0.55, 0.3]]);
      assert.ok(!r.turnAdvanced);
    }
    g.endTurn();
  }
  assert.strictEqual(g.turnIndex, 8, "4 joueurs x 2 rotations");
  assert.strictEqual(g.phase, "vote", "après le dessin : discussion puis vote");
  assert.strictEqual(g.strokes.length, 7, "traits conservés pour la Discussion");
  // Discussion -> « Passer au vote secret » -> Vote de Skon, 1 sur 4,
  // Hamdi sélectionné, « Valider mon vote » (capture de skon).
  const [skon, ahmed, hamdi, wassim] = g.players;
  assert.doesNotThrow(() => g.castVote(skon.id, hamdi.id),
    "le premier vote ne doit pas dire « Pas de vote en cours »");
  g.castVote(ahmed.id, hamdi.id);
  g.castVote(hamdi.id, skon.id);
  g.castVote(wassim.id, hamdi.id);
  assert.ok(["guess", "result"].includes(g.phase),
    "vote complet -> devinette ou résultat, phase=" + g.phase);
  assert.strictEqual(g.strokes.length, 7, "dessin toujours là après le vote");
  if (g.phase === "guess") g.guess("réponse fausse");
  assert.strictEqual(g.phase, "result");
  assert.strictEqual(g.strokes.length, 7, "dessin toujours là au résultat");
  console.log("OK 15 parcours exact de skon : dessin, discussion, vote 1 sur 4");
}


// 16) Deux intrus (6 joueurs) : ils ne se connaissent pas, scores adaptés.
{
  const names = ["A","B","C","D","E","F"];
  const g = Solo.createGame(names, seeded(71), {twoIntruders:true});
  g.startRound();
  assert.strictEqual(g.intruderIds.length, 2, "deux intrus");
  assert.notStrictEqual(g.intruderIds[0], g.intruderIds[1]);
  g.intruderIds.forEach(id => {
    const sec = g.secretFor(id);
    assert.ok(sec.intruder && sec.twoIntruders);
    assert.ok(!("word" in sec), "mot caché aux deux intrus");
  });
  playDrawing(g);
  // Vote contre un innocent : les deux intrus gagnent +2 chacun.
  const innocent = g.players.find(p => !g.isIntruder(p.id));
  g.players.forEach(p => g.castVote(p.id,
    p.id === innocent.id
      ? g.players.find(x => x.id !== innocent.id && !g.isIntruder(x.id)).id
      : innocent.id));
  assert.strictEqual(g.phase, "result");
  assert.strictEqual(g.result.intruder_wins, true);
  assert.deepStrictEqual(g.result.intruder_ids.slice().sort(),
    g.intruderIds.slice().sort());
  g.players.forEach(p => assert.strictEqual(p.score, g.isIntruder(p.id) ? 2 : 0));
  // Manche suivante : un intrus démasqué, devinette fausse, groupe +1.
  g.startRound();
  playDrawing(g);
  const caught = g.intruderIds[0];
  g.players.forEach(p => g.castVote(p.id,
    p.id === caught ? innocent.id : caught));
  assert.strictEqual(g.phase, "guess");
  assert.strictEqual(g.guesserId, caught, "c'est l'intrus accusé qui devine");
  g.guess("faux");
  assert.strictEqual(g.result.intruder_wins, false);
  // Moins de 6 joueurs : refus clair.
  const small = Solo.createGame(["A","B","C","D"], seeded(71),
    {twoIntruders:true});
  assert.throws(() => small.startRound(), /au moins 6 joueurs/);
  console.log("OK 16 deux intrus, scores et refus si moins de 6");
}

// 17) Gomme, annuler, couleurs au choix sans doublon.
{
  const g = Solo.createGame(["A","B","C"], seeded(81),
    {colors:["#c0392b", "#c0392b", "#5b7f3c"]});
  assert.strictEqual(g.players[0].color, "#c0392b", "couleur choisie");
  assert.notStrictEqual(g.players[1].color, "#c0392b", "doublon remplacé");
  assert.strictEqual(g.players[2].color, "#5b7f3c");
  assert.strictEqual(new Set(g.players.map(p => p.color)).size, 3);
  g.startRound();
  g.beginTurnOnFirstStroke();
  g.addStroke([[0.1,0.1],[0.3,0.3]]);
  g.addStroke([[0.8,0.8],[0.9,0.9]]);
  assert.strictEqual(g.strokes.length, 2);
  // Gomme sur le premier trait seulement.
  assert.strictEqual(g.eraseAt(0.2, 0.2), 1, "un trait effacé");
  assert.strictEqual(g.strokes.length, 1);
  // Annuler le dernier trait du joueur du tour.
  assert.strictEqual(g.undoLastStroke(), true);
  assert.strictEqual(g.strokes.length, 0);
  assert.strictEqual(g.undoLastStroke(), false, "rien à annuler");
  // On ne peut pas gommer les traits des autres.
  g.addStroke([[0.1,0.1],[0.3,0.3]]);
  g.endTurn();
  g.beginTurnOnFirstStroke();
  assert.strictEqual(g.eraseAt(0.2, 0.2), 0, "trait d'un autre joueur protégé");
  assert.strictEqual(g.undoLastStroke(), false);
  assert.strictEqual(g.strokes.length, 1);
  console.log("OK 17 gomme, annuler, couleurs au choix");
}

// 18) Difficulté et minuteur de discussion.
{
  const hard = Solo.createGame(["A","B","C"], seeded(91),
    {difficulty:"difficile"});
  hard.startRound();
  const sec = hard.secretFor(hard.intruderId);
  assert.ok(sec.intruder);
  assert.strictEqual(sec.category, null, "catégorie secrète en difficile");
  assert.ok(!("firstLetter" in sec));
  const easy = Solo.createGame(["A","B","C"], seeded(91),
    {difficulty:"facile"});
  easy.startRound();
  assert.ok(easy.secretFor(easy.intruderId).firstLetter, "facile : lettre");
  const g = Solo.createGame(["A","B","C"], seeded(91),
    {discussionSeconds:30});
  assert.strictEqual(g.discussionSeconds, 30);
  g.startRound(); playDrawing(g);
  const t0 = 3000000;
  g.beginDiscussion(t0);
  assert.strictEqual(g.discussionSecondsLeft(t0), 30);
  assert.strictEqual(g.discussionExpired(t0 + 29000), false);
  assert.strictEqual(g.discussionExpired(t0 + 31000), true);
  const off = Solo.createGame(["A","B","C"], seeded(91),
    {discussionSeconds:0});
  off.beginDiscussion(t0);
  assert.strictEqual(off.discussionSecondsLeft(t0), null, "sans minuteur");
  assert.strictEqual(off.discussionExpired(t0 + 999999), false);
  const def = Solo.createGame(["A","B","C"], seeded(91));
  assert.strictEqual(def.discussionSeconds, 60, "défaut 60 s");
  assert.strictEqual(def.difficulty, "normal");
  assert.strictEqual(def.twoIntruders, false);
  console.log("OK 18 difficulté et minuteur de discussion");
}

// 19) Arabe : 48 mots traduits, partie complète, devinette FR ou AR.
{
  assert.strictEqual(Solo.WORDS_AR.length, 48);
  assert.strictEqual(Object.keys(Solo.CATEGORIES_AR).length, 9);
  Solo.WORDS.forEach((w, i) => {
    assert.ok(/[\u0600-\u06FF]/.test(Solo.WORDS_AR[i]),
      "mot arabe " + i + " : " + Solo.WORDS_AR[i]);
    assert.ok(Solo.CATEGORIES_AR[w[1]], "catégorie traduite " + w[1]);
  });
  const g = Solo.createGame(["Skon","Amina","Yassine","Lina"], seeded(101),
    {lang:"ar", categories:["Cuisine tunisienne"],
     customWords:[{word:"Zlabia de skon", category:"Mes mots"}]});
  g.startRound();
  assert.ok(/[\u0600-\u06FF]/.test(g.word), "mot en arabe : " + g.word);
  assert.strictEqual(g.category, "المطبخ التونسي");
  const sec = g.secretFor(g.intruderId);
  assert.strictEqual(sec.category, "المطبخ التونسي");
  assert.ok(!("word" in sec));
  playDrawing(g);
  g.players.forEach(p => g.castVote(p.id,
    p.id === g.intruderId ? g.players.find(x => x.id !== g.intruderId).id
                          : g.intruderId));
  assert.strictEqual(g.phase, "guess");
  assert.strictEqual(g.guessOptions.length, 4);
  g.guessOptions.forEach(w =>
    assert.ok(/[\u0600-\u06FF]/.test(w), "proposition en arabe : " + w));
  // Devinette acceptée en français aussi.
  g.guess(Solo.wordLabel(g.word, "fr"));
  assert.strictEqual(g.result.intruder_wins, true);
  // Mot personnalisé inchangé même en arabe.
  const g2 = Solo.createGame(["A","B","C"], seeded(101),
    {lang:"ar", categories:["Mes mots"],
     customWords:[{word:"Zlabia de skon", category:"Mes mots"}]});
  g2.startRound();
  assert.strictEqual(g2.word, "Zlabia de skon");
  assert.strictEqual(g2.category, "كلماتي");
  console.log("OK 19 arabe : mots, catégories, partie complète");
}

// 20) Sauvegarde du dessin : nom de fichier propre.
{
  assert.strictEqual(Solo.drawingFileName("Brik à l'œuf", "2026-12-20"),
    "chelet-skon-brik-a-l-uf-2026-12-20.png");
  assert.ok(Solo.drawingFileName("كسكسي", "2026-12-20")
    .startsWith("chelet-skon-"));
  console.log("OK 20 nom du dessin sauvegardé");
}

// 21) Corrections d'audit portées du MVP PC : rotation du premier
// dessinateur, vote sans absent, mots déjà joués, mots concrets, plafond.
{
  const names = ["Skon", "Ahmed", "Hamdi", "Wassim"];
  const g = Solo.createGame(names, seeded(2026));
  const firsts = [], words = [];
  for (let round = 0; round < 4; round++) {
    g.startRound();
    firsts.push(g.currentPlayer().name);
    words.push(g.word);
    playDrawing(g);
    if (round === 0) {
      // Un absent au vote ne bloque pas la manche.
      g.skipVote(g.players[0].id);
      g.players.slice(1).forEach(pl => g.castVote(pl.id,
        pl.id === g.intruderId
          ? g.players.find(x => x.id !== g.intruderId).id : g.intruderId));
    } else {
      g.players.forEach(pl => g.castVote(pl.id,
        pl.id === g.intruderId
          ? g.players.find(x => x.id !== g.intruderId).id : g.intruderId));
    }
    if (g.phase === "guess") g.guess("réponse fausse");
    assert.strictEqual(g.phase, "result");
  }
  assert.deepStrictEqual(firsts, names, "premier dessinateur qui tourne");
  assert.strictEqual(new Set(words).size, 4, "pas de répétition de mot");
  const abstract = ["Un mariage tunisien", "Le ramadan", "La mer Méditerranée",
    "Des feux d'artifice", "Une fête de l'Aïd"];
  abstract.forEach(w => assert.ok(!Solo.WORDS.some(x => x[0] === w), w));
  // Tous absents au vote : résultat sans blocage.
  const g2 = Solo.createGame(["A", "B", "C"], seeded(5));
  g2.startRound(); playDrawing(g2);
  g2.players.forEach(pl => g2.skipVote(pl.id));
  assert.strictEqual(g2.phase, "result");
  assert.strictEqual(g2.result.intruder_wins, true);
  // Plafond de traits par tour.
  const g3 = Solo.createGame(["A", "B", "C"], seeded(6),
    {inkUnlimited: true});
  g3.startRound(); g3.beginTurn(Date.now());
  for (let i = 0; i < 65; i++) g3.addStroke([[0.1, 0.1], [0.11, 0.1]]);
  assert.strictEqual(g3.strokes.length, 60, "plafond 60 traits");
  console.log("OK 21 audit : rotation, absent, mots, plafond");
}

console.log("TOUS LES TESTS SOLO PASSENT");
