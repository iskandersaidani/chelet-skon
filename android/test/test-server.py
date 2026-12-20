#!/usr/bin/env python3
"""Partie complète simulée contre le serveur Java intégré (mode plusieurs téléphones)."""
import http.client
import json

BASE = ("127.0.0.1", 18765)


def req(method, path, body=None):
    conn = http.client.HTTPConnection(*BASE, timeout=10)
    payload = json.dumps(body).encode() if body is not None else None
    headers = {"Content-Type": "application/json"} if payload else {}
    conn.request(method, path, payload, headers)
    r = conn.getresponse()
    data = r.read()
    conn.close()
    return r.status, data


TOKENS = {}
party_code = None


def post(path, body):
    global party_code
    body = dict(body)
    pid = body.get("player_id")
    if pid in TOKENS and "player_token" not in body:
        body["player_token"] = TOKENS[pid]
    code, data = req("POST", path, body)
    j = json.loads(data.decode("utf-8"))
    if isinstance(j, dict) and j.get("player_token"):
        TOKENS[j["player_id"]] = j["player_token"]
    if isinstance(j, dict) and isinstance(j.get("state"), dict) \
            and j["state"].get("party_code"):
        party_code = j["state"]["party_code"]  # aussi suivi par post()
    return code, j


def state(pid):
    code, data = req(
        "GET", f"/api/state?player_id={pid}&player_token={TOKENS.get(pid, '')}")
    assert code == 200, data
    return json.loads(data.decode("utf-8"))


# Page du jeu servie, avec les deux modes et le mot-clé.
code, html = req("GET", "/")
assert code == 200
text = html.decode("utf-8")
assert "Chelet Skon" in text and "Un seul appareil" in text
assert "Plusieurs téléphones" in text and "chelet-skon" in text
assert "العربية" in text and "Français" in text, "choix de langue dès le début"
code, js = req("GET", "/solo-engine.js")
assert code == 200 and b"SoloEngine" in js
code, js = req("GET", "/qr.js")
assert code == 200 and b"CheletQR" in js
for asset in ("/logo.webp", "/home-hero.webp"):
    code, img = req("GET", asset)
    assert code == 200 and img[:4] == b"RIFF" and img[8:12] == b"WEBP", asset
print("OK logo et hero officiels servis hors ligne")
code, info = req("GET", "/api/hostinfo")
assert code == 200 and json.loads(info)["port"] == 8765
print("OK page, moteur solo et hostinfo servis")

# L'hôte crée la partie (sans code), les amis rejoignent avec le code.
code, j = post("/api/join", {"name": "Skon", "color": "#c0392b", "lang": "fr"})
assert code == 200 and j["host"] is True, j
ids = [j["player_id"]]
host = ids[0]
party_code = j["state"]["party_code"]  # aussi suivi par post()
assert len(party_code) == 4, party_code
# Mauvais code : refus clair. Couleur déjà prise : refus clair.
code, j = post("/api/join", {"name": "Amina", "party_code": "XXXX"})
assert code == 403 and "Code de partie faux" in j["error"], j
code, j = post("/api/join", {"name": "Amina", "party_code": party_code,
                             "color": "#c0392b"})
assert code == 400 and "couleur est déjà prise" in j["error"], j
# Le code n'est montré qu'à l'hôte.
for name, color in [("Amina", "#1b6ca8"), ("Yassine", "#5b7f3c"),
                    ("Lina", "#d98e2b")]:
    code, j = post("/api/join", {"name": name, "party_code": party_code,
                                 "color": color})
    assert code == 200, j
    ids.append(j["player_id"])
    assert "party_code" not in j["state"], "code caché aux invités"
assert state(host)["host_id"] == host
assert len(state(host)["players"]) == 4
colors = {p["id"]: p["color"] for p in state(host)["players"]}
assert colors[host] == "#c0392b" and colors[ids[1]] == "#1b6ca8"
print(f"OK création hôte, code de partie {party_code}, couleurs au choix")

# Seul l'hôte lance.
code, j = post("/api/start", {"player_id": ids[1]})
assert code == 403, j
code, j = post("/api/start", {"player_id": host})
assert code == 200 and j["state"]["phase"] == "reveal"

# Secrets : l'intrus ne reçoit jamais le mot.
secrets = {pid: state(pid)["secret"] for pid in ids}
intruders = [pid for pid, s in secrets.items() if s["intruder"]]
assert len(intruders) == 1
intruder = intruders[0]
assert "word" not in secrets[intruder]
word = next(s["word"] for s in secrets.values() if not s["intruder"])
category = secrets[intruder]["category"]
print(f"OK secrets (mot caché à l'intrus, catégorie {category})")
# Usurpation (audit S1) : identifiant public sans jeton, ou avec le
# jeton d'un autre, ne donne ni secret ni pouvoir.
code, data = req("GET", f"/api/state?player_id={ids[1]}")
assert "secret" not in json.loads(data), "secret sans jeton"
code, data = req("GET", f"/api/state?player_id={ids[1]}"
                         f"&player_token={TOKENS[intruder]}")
assert "secret" not in json.loads(data), "secret avec jeton d'un autre"
code, j = post("/api/start", {"player_id": host,
                              "player_token": TOKENS[ids[1]]})
assert code == 403, j
print("OK usurpation refusée : jeton secret par joueur")

# Tout le monde prêt -> dessin.
for pid in ids:
    code, j = post("/api/ack", {"player_id": pid})
    assert code == 200
assert state(host)["phase"] == "drawing"
assert state(host)["current_id"] == ids[0], "manche 1 : hôte commence"

# Dessin hors tour refusé.
cur = state(host)["current_id"]
other = next(p for p in ids if p != cur)
code, j = post("/api/stroke", {"player_id": other, "points": [[0.1, 0.1], [0.2, 0.2]]})
assert code == 403, j

# 8 tours (4 joueurs x 2 rotations), trait + fin de tour.
for turn in range(8):
    st = state(host)
    assert st["phase"] == "drawing" and st["turn_index"] == turn, st["phase"]
    cur = st["current_id"]
    code, j = post("/api/stroke", {"player_id": cur,
                                   "points": [[0.1, 0.1], [0.25, 0.3], [0.4, 0.2]]})
    assert code == 200, j
    assert j["state"]["ink_remaining"] < j["state"]["ink_max"]
    code, j = post("/api/end_turn", {"player_id": cur})
    assert code == 200
st = state(host)
assert st["phase"] == "discussion" and len(st["strokes"]) == 8, st["phase"]
assert 0 < st["discussion_seconds_left"] <= 60, st["discussion_seconds_left"]
# Seul l'hôte passe au vote avant la fin du minuteur.
code, j = post("/api/discussion_done", {"player_id": ids[1]})
assert code == 403, j
code, j = post("/api/discussion_done", {"player_id": host})
assert code == 200 and j["state"]["phase"] == "vote"
print("OK dessin synchronisé, discussion 60 s, passage au vote par l'hôte")

# Vote : tout le monde désigne l'intrus (l'intrus vote un innocent).
innocent = next(p for p in ids if p != intruder)
for pid in ids:
    target = innocent if pid == intruder else intruder
    code, j = post("/api/vote", {"player_id": pid, "target_id": target})
    assert code == 200, j
assert state(host)["phase"] == "guess"
assert len(state(host)["strokes"]) == 8, "dessin visible à la devinette"
# Les options ne sont visibles que par l'intrus.
assert "guess_options" in state(intruder)
assert "guess_options" not in state(innocent)
options = state(intruder)["guess_options"]
assert len(options) == 4 and word in options

# Devinette fausse -> groupe gagne, +1 sauf intrus.
code, j = post("/api/guess", {"player_id": intruder, "guess": "réponse fausse"})
assert code == 200
st = state(host)
assert st["phase"] == "result" and st["result"]["intruder_wins"] is False
assert st["result"]["word"] == word
assert len(st["strokes"]) == 8, "dessin visible jusqu'au résultat"
scores = {p["id"]: p["score"] for p in st["players"]}
assert scores[intruder] == 0
assert all(scores[p] == 1 for p in ids if p != intruder)
print("OK vote, devinette, résultat et scores")

# Nouvelle manche puis réinitialisation des scores par l'hôte.
code, j = post("/api/start", {"player_id": host})
assert code == 200 and j["state"]["phase"] == "reveal" and j["state"]["round"] == 2
for pid in ids:
    post("/api/ack", {"player_id": pid})
assert state(host)["current_id"] == ids[1], "premier dessinateur qui tourne"
code, j = post("/api/reset", {"player_id": host})
assert code == 200 and j["state"]["phase"] == "lobby"
assert all(p["score"] == 0 for p in j["state"]["players"])
print("OK nouvelle manche et réinitialisation")

# Menu : options de l'hôte, pause du dessin, recommencer en pleine manche.
code, j = post("/api/start", {"player_id": host})
assert code == 200 and j["state"]["phase"] == "reveal"
code, j = post("/api/options", {"player_id": ids[1], "turn_seconds": 10})
assert code == 403, j
code, j = post("/api/options", {"player_id": host, "turn_seconds": 10, "ink_unlimited": True})
assert code == 200 and j["state"]["turn_seconds"] == 10
assert j["state"]["ink_unlimited"] is True and j["state"]["ink_max"] == -1
for pid in ids:
    post("/api/ack", {"player_id": pid})
st = state(host)
# Minuteur au premier trait : pas encore démarré après les cartes.
assert st["phase"] == "drawing" and st["awaiting_first_stroke"] is True
assert st["seconds_left"] is None
cur = st["current_id"]
# Premier trait : le minuteur de 10 s démarre maintenant.
code, j = post("/api/stroke", {"player_id": cur, "points": [[0.1, 0.1], [0.2, 0.2]]})
assert code == 200 and j["state"]["awaiting_first_stroke"] is False
assert j["state"]["seconds_left"] <= 10
# Pause par l'hôte : dessin refusé, minuteur gelé.
code, j = post("/api/pause", {"player_id": ids[1], "paused": True})
assert code == 403, j
code, j = post("/api/pause", {"player_id": host, "paused": True})
assert code == 200 and j["state"]["paused"] is True
frozen = j["state"]["seconds_left"]
code, j = post("/api/stroke", {"player_id": cur, "points": [[0.1, 0.1], [0.2, 0.2]]})
assert code == 400, j
assert state(host)["seconds_left"] == frozen
code, j = post("/api/pause", {"player_id": host, "paused": False})
assert code == 200 and j["state"]["paused"] is False
# Encre illimitée : un énorme trait ne termine pas le tour.
pts = [[i % 2, i % 2] for i in range(61)]
code, j = post("/api/stroke", {"player_id": cur, "points": pts})
assert code == 200 and j["state"]["current_id"] == cur, j
# Recommencer en pleine manche : hôte seulement, nouvelle distribution.
code, j = post("/api/restart", {"player_id": ids[1]})
assert code == 403, j
code, j = post("/api/restart", {"player_id": host})
assert code == 200 and j["state"]["phase"] == "reveal" and j["state"]["paused"] is False
assert j["state"]["strokes"] == []
# Retour aux options par défaut puis reset propre.
post("/api/options", {"player_id": host, "turn_seconds": 20, "ink_unlimited": False})
code, j = post("/api/reset", {"player_id": host})
assert code == 200 and j["state"]["phase"] == "lobby"
assert j["state"]["turn_seconds"] == 20 and j["state"]["ink_unlimited"] is False
print("OK menu serveur : options, pause, restart en pleine manche")

# Nouveautés : catégories cochées, mode facile, mots personnalisés de l'hôte.
# Un invité ne peut régler ni catégories ni mode facile ni mots.
code, j = post("/api/options", {"player_id": ids[1],
                                "categories": ["Cuisine tunisienne"],
                                "easy_mode": True,
                                "custom_words": [{"word": "Mot invité",
                                                  "category": "Mes mots"}]})
assert code == 403, j
# Aucune catégorie cochée : refus clair.
code, j = post("/api/options", {"player_id": host, "categories": []})
assert code == 400 and "au moins une catégorie" in j["error"], j
# Hôte : seulement Cuisine + mode facile.
code, j = post("/api/options", {"player_id": host,
                                "categories": ["Cuisine tunisienne"],
                                "easy_mode": True})
assert code == 200 and j["state"]["easy_mode"] is True
assert j["state"]["categories"] == ["Cuisine tunisienne"]
code, j = post("/api/start", {"player_id": host})
assert code == 200 and j["state"]["phase"] == "reveal"
secrets = {pid: state(pid)["secret"] for pid in ids}
intruder = next(pid for pid, s in secrets.items() if s["intruder"])
assert "word" not in secrets[intruder], "le mot reste caché à l'intrus"
assert secrets[intruder]["category"] == "Cuisine tunisienne"
word = next(s["word"] for s in secrets.values() if not s["intruder"])
# Première lettre utile : article enlevé, majuscule.
expected = word
for art in ["Un ", "Une ", "Le ", "La ", "Les ", "Des "]:
    if expected.startswith(art):
        expected = expected[len(art):]
        break
assert secrets[intruder]["first_letter"] == expected[0].upper(), secrets[intruder]
print(f"OK catégories filtrées + mode facile (lettre {expected[0].upper()})")
# Mot personnalisé de l'hôte, seule catégorie cochée : il doit sortir.
code, j = post("/api/options", {"player_id": host,
                                "categories": ["Mes mots"],
                                "easy_mode": False,
                                "custom_words": [{"word": "Zlabia de skon",
                                                  "category": "Mes mots"},
                                                 {"word": "Zlabia de skon",
                                                  "category": "Mes mots"},
                                                 {"word": "x",
                                                  "category": "Mes mots"}]})
assert code == 200 and j["state"]["custom_words_count"] == 1, j["state"]
code, j = post("/api/restart", {"player_id": host})
assert code == 200 and j["state"]["phase"] == "reveal"
secrets = {pid: state(pid)["secret"] for pid in ids}
intruder = next(pid for pid, s in secrets.items() if s["intruder"])
assert secrets[intruder]["category"] == "Mes mots"
assert "first_letter" not in secrets[intruder], "mode facile désactivé"
word = next(s["word"] for s in secrets.values() if not s["intruder"])
assert word == "Zlabia de skon", word
# Partie complète avec le mot personnalisé : devinette à 4 propositions.
for pid in ids:
    post("/api/ack", {"player_id": pid})
for turn in range(8):
    st = state(host)
    cur = st["current_id"]
    post("/api/stroke", {"player_id": cur, "points": [[0.1, 0.1], [0.3, 0.3]]})
    post("/api/end_turn", {"player_id": cur})
assert state(host)["phase"] == "discussion"
post("/api/discussion_done", {"player_id": host})
assert state(host)["phase"] == "vote"
# L'intrus passe en arabe sur son téléphone : propositions en arabe,
# mot personnalisé inchangé.
post("/api/lang", {"player_id": intruder, "lang": "ar"})
innocent = next(p for p in ids if p != intruder)
for pid in ids:
    post("/api/vote", {"player_id": pid,
                       "target_id": innocent if pid == intruder else intruder})
assert state(host)["phase"] == "guess"
options = state(intruder)["guess_options"]
assert len(options) == 4 and "Zlabia de skon" in options, options
assert any(any("\u0600" <= ch <= "\u06ff" for ch in w) for w in options), options
code, j = post("/api/guess", {"player_id": intruder, "guess": "zlabia de skon"})
assert code == 200 and j["state"]["result"]["intruder_wins"] is True
post("/api/lang", {"player_id": intruder, "lang": "fr"})
print("OK mot personnalisé inchangé, propositions en arabe pour l'intrus")
# Retour aux réglages par défaut.
post("/api/options", {"player_id": host, "categories": None,
                      "easy_mode": False, "custom_words": []})
code, j = post("/api/reset", {"player_id": host})
assert code == 200 and j["state"]["phase"] == "lobby"
assert j["state"]["categories"] is None and j["state"]["easy_mode"] is False
assert j["state"]["custom_words_count"] == 0
print("OK retour aux réglages par défaut")

# Gomme et annuler pendant son tour seulement.
code, j = post("/api/start", {"player_id": host})
assert code == 200
for pid in ids:
    post("/api/ack", {"player_id": pid})
cur = state(host)["current_id"]
other = next(p for p in ids if p != cur)
post("/api/stroke", {"player_id": cur, "points": [[0.1, 0.1], [0.3, 0.3]]})
post("/api/stroke", {"player_id": cur, "points": [[0.8, 0.8], [0.9, 0.9]]})
assert len(state(host)["strokes"]) == 2
code, j = post("/api/erase", {"player_id": other, "x": 0.2, "y": 0.2})
assert code == 403, j
code, j = post("/api/erase", {"player_id": cur, "x": 0.2, "y": 0.2})
assert code == 200 and len(j["state"]["strokes"]) == 1, j["state"]["strokes"]
code, j = post("/api/undo", {"player_id": cur})
assert code == 200 and len(j["state"]["strokes"]) == 0
post("/api/reset", {"player_id": host})
print("OK gomme et annuler, tour du joueur seulement")

# Deux intrus + difficulté difficile + arabe par téléphone (6 joueurs).
for name in ["Omar", "Nour"]:
    code, j = post("/api/join", {"name": name, "party_code": party_code})
    assert code == 200, j
    ids.append(j["player_id"])
assert len(state(host)["players"]) == 6
code, j = post("/api/options", {"player_id": ids[1], "two_intruders": True})
assert code == 403, j
code, j = post("/api/options", {"player_id": host, "two_intruders": True,
                                "difficulty": "difficile",
                                "discussion_seconds": 30})
assert code == 200 and j["state"]["two_intruders"] is True
assert j["state"]["difficulty"] == "difficile"
assert j["state"]["discussion_seconds"] == 30
code, j = post("/api/start", {"player_id": host})
assert code == 200 and j["state"]["phase"] == "reveal"
secrets = {pid: state(pid)["secret"] for pid in ids}
intruder_ids = [pid for pid, sec in secrets.items() if sec["intruder"]]
assert len(intruder_ids) == 2, intruder_ids
for pid in intruder_ids:
    assert secrets[pid]["category"] is None, "catégorie secrète en difficile"
    assert secrets[pid]["two_intruders"] is True
    assert "word" not in secrets[pid]
# Un joueur innocent passe en arabe : même mot, affiché en arabe.
ar_player = next(p for p in ids if p not in intruder_ids)
post("/api/lang", {"player_id": ar_player, "lang": "ar"})
ar_secret = state(ar_player)["secret"]
assert any("\u0600" <= ch <= "\u06ff" for ch in ar_secret["word"]), ar_secret
assert any("\u0600" <= ch <= "\u06ff" for ch in ar_secret["category"]), ar_secret
fr_word = next(sec["word"] for pid, sec in secrets.items()
               if not sec["intruder"] and pid != ar_player)
assert ar_secret["word"] != fr_word
post("/api/lang", {"player_id": ar_player, "lang": "fr"})
for pid in ids:
    post("/api/ack", {"player_id": pid})
for turn in range(12):
    st = state(host)
    cur = st["current_id"]
    post("/api/stroke", {"player_id": cur, "points": [[0.1, 0.1], [0.3, 0.3]]})
    post("/api/end_turn", {"player_id": cur})
st = state(host)
assert st["phase"] == "discussion" and st["discussion_seconds_left"] <= 30
post("/api/discussion_done", {"player_id": host})
innocent = next(p for p in ids if p not in intruder_ids)
other_innocent = next(p for p in ids if p not in intruder_ids and p != innocent)
for pid in ids:
    post("/api/vote", {"player_id": pid,
                       "target_id": other_innocent if pid == innocent else innocent})
st = state(host)
assert st["phase"] == "result" and st["result"]["intruder_wins"] is True
assert sorted(st["result"]["intruder_ids"]) == sorted(intruder_ids)
scores = {p["id"]: p["score"] for p in st["players"]}
# Scores : manche précédente déjà comptée, on vérifie l'écart relatif.
assert all(scores[p] >= 2 for p in intruder_ids), scores
print("OK deux intrus, difficile, arabe par téléphone, discussion 30 s")
post("/api/options", {"player_id": host, "two_intruders": False,
                      "difficulty": "normal", "discussion_seconds": 60})
code, j = post("/api/reset", {"player_id": host})
assert code == 200 and j["state"]["two_intruders"] is False
assert j["state"]["difficulty"] == "normal"
# Vote débloqué si des joueurs sont partis : l'hôte continue sans eux.
code, j = post("/api/start", {"player_id": host})
assert code == 200
for pid in ids:
    post("/api/ack", {"player_id": pid})
for turn in range(12):
    cur = state(host)["current_id"]
    post("/api/end_turn", {"player_id": cur})
assert state(host)["phase"] == "discussion"
post("/api/discussion_done", {"player_id": host})
assert state(host)["phase"] == "vote"
target = next(p for p in ids if p != host)
post("/api/vote", {"player_id": host, "target_id": target})
code, j = post("/api/skip_absent", {"player_id": ids[1]})
assert code == 403, j
code, j = post("/api/skip_absent", {"player_id": host})
assert code == 200 and j["state"]["phase"] in ("guess", "result"), j
assert j["state"]["votes_cast"] == len(ids)
print("OK vote débloqué sans les absents (hôte)")
post("/api/reset", {"player_id": host})

print("TOUS LES TESTS SERVEUR JAVA PASSENT")
