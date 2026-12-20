# Chelet Skon — Le Dessinateur intrus (application Android)

Le jeu de soirée de skon, en **application Android (APK) version 3.0** : pas de Termux.
Tout fonctionne **hors ligne**, aucun compte, aucun paiement, aucune donnée
personnelle envoyée quelque part.

> « Dessine clairement et tu révèles le mot ; dessine trop peu et tu te révèles toi-même. »

## Installer sur le téléphone (OPPO)

1. Télécharge le fichier **Chelet-Skon.apk** sur ton téléphone.
2. Ouvre le fichier téléchargé (navigateur ou gestionnaire de fichiers).
3. Android peut demander d'autoriser l'installation depuis cette source :
   touche **Paramètres**, active **Autoriser depuis cette source**, reviens.
4. Touche **Installer**, puis **Ouvrir**. La nouvelle version s'installe
   par-dessus l'ancienne, tes réglages et ton classement restent.

Android 7.0 ou plus récent. Application signée avec une clé locale
(auto-signée, faite maison) : normal qu'elle ne vienne pas du Play Store.

## D'abord la langue : Français ou العربية

Au premier lancement, le jeu demande la langue avant tout le reste :
deux gros boutons, **Français** et **العربية**. Le choix est mémorisé sur
le téléphone et se change à tout moment dans le menu ☰ → Options.

En arabe, toute l'interface passe en arabe avec lecture de droite à
gauche, et les **48 mots et les 8 catégories sont en arabe** aussi.
Tes mots personnalisés restent tels que tu les as écrits.
En mode plusieurs téléphones, **chaque ami choisit sa langue sur son
propre téléphone** : même manche, même mot, affiché dans sa langue.

Ensuite, le **mot-clé de la soirée** : **chelet-skon**. Il s'écrit en
lettres latines, dans les deux langues. Mot-clé faux, le jeu ne s'ouvre pas.

## Nouveau en 3.0 : design system officiel de skon

- **Logo et icône officiels** : l'image de skon (intrus au chapeau,
  carnet, crayon jaune, porte bleue, drapeau tunisien, zellige) devient
  l'icône de l'application sur le téléphone, sans déformation.
- **Accueil modèle officiel** : engrenage des réglages en haut à gauche,
  pilule **Français / العربية** en haut à droite, illustration et logo
  Chelet Skon au centre, parchemin avec le slogan, bouton jaune
  **Plusieurs téléphones — Jouez ensemble !**, bouton bleu
  **Un seul appareil — Jouez à tour de rôle !**, puis trois cartes crème :
  **Classement**, **À propos**, **Règles**.
- **Apprendre** (démo guidée 8 étapes) est dans **Règles** ; **Aide** et
  le bouton **Écrire à skon** (919kander@gmail.com, rien envoyé
  automatiquement) sont dans **À propos**, et toujours dans le menu ☰.
- **Palette officielle partout** : bleu #0879D9, bleu foncé #07366E,
  jaune #FFC629, crème #FFF9EF, rouge #E94B43, violet #853CE8,
  vert #40B978. Coins arrondis, bordures douces, ombres légères,
  dégradés subtils, boutons courts et grands, fond tunisien discret
  sur les écrans de jeu, mode sombre adapté.
- **Aucune règle du jeu changée** : dessin, vote, deux intrus, gomme,
  couleurs, catégories, difficulté, minuteurs, QR et code de partie,
  jeton secret multi, historique et sauvegarde du dessin restent
  exactement comme avant. Permissions : INTERNET et VIBRATE seulement.
- Images optimisées et embarquées : le jeu reste hors ligne, sans
  aucun asset externe.

## Mode 1 — Plusieurs téléphones

Chacun sur son téléphone, le serveur du jeu tourne dans l'application.

1. **Active ton point d'accès** : Settings → Network & internet →
   Hotspot & tethering → Wi-Fi hotspot. Note le nom et le mot de passe.
2. Ouvre l'application, choisis la langue, tape le mot-clé, choisis
   **Plusieurs téléphones** : tu arrives sur **Créer la partie**.
   Écris ton prénom, choisis ta couleur, puis **Réglages** si tu veux changer quelque chose avant d'inviter.
3. Touche **Créer** : la salle d'attente affiche un
   **code de partie à 4 lettres** et un bouton **QR code d'invitation**.
4. **Tes amis** se connectent à ton point d'accès, puis scannent le QR code
   (le code de partie se remplit tout seul) ou ouvrent l'adresse affichée
   et tapent le code. Ils choisissent leur langue, leur prénom, leur couleur.
5. Quand tout le monde est là (3 à 8 joueurs), **Commencer**.

Garde l'application ouverte et l'écran éveillé : le serveur vit dans ton
téléphone. Si un ami voit « pas d'internet », dis-lui de choisir
« Rester connecté » / "Stay connected".

## Mode 2 — Un seul appareil

Tout le monde sur **ton téléphone**, on se le passe. Aucun Wi-Fi nécessaire.

1. Langue, mot-clé, puis **Un seul appareil**.
2. Prénoms des joueurs (3 à 8). Touche le **rond coloré** pour changer
   la couleur de dessin de chaque joueur, sans doublon.
3. **Cartes secrètes** un par un : mot secret sur carte jaune, ou carte
   violette « ? » pour l'intrus. Les autres regardent ailleurs.
4. **Dessin** à tour de rôle : le minuteur démarre au **premier trait**.
   Encre limitée, deux rotations. **Gomme** pour effacer tes propres
   traits, **Annuler** si tu te trompes (l'encre n'est pas rendue).
5. **Discussion** avec minuteur (60 secondes par défaut, réglable ou sans),
   dessin affiché, puis **vote secret un par un** : toucher un prénom,
   puis **Valider**. On ne vote pas pour soi-même.
6. Intrus démasqué : dernière chance de deviner le mot. Scores cumulés.
   Égalité au vote : on revote une fois ; égalité encore, l'intrus gagne.

## Le menu ☰ (en haut, même en pleine partie)

Le menu ne montre jamais le mot secret ni l'intrus.

- **Reprendre** : ferme le menu, le minuteur repart où il s'était arrêté.
- **Recommencer la manche** / **Nouvelle partie** : avec confirmation
  en pleine manche. En plusieurs téléphones, hôte seulement.
- **Options** :
  - **Langue** : Français / العربية, pour ce téléphone seulement.
  - **Durée d'un tour** : 10, 20 ou 30 secondes, minuteur au premier trait.
  - **Encre** : limitée ou illimitée.
  - **Catégories** à cocher (au moins une), avant la manche.
  - **Difficulté** : facile (catégorie + première lettre pour l'intrus),
    normal (catégorie seulement), difficile (catégorie secrète aussi).
  - **Deux intrus** : à partir de 6 joueurs, ils ne se connaissent pas.
    Innocent accusé : les deux gagnent (+2 chacun). Un intrus démasqué
    qui ne devine pas : le groupe gagne et l'autre intrus est révélé.
  - **Minuteur de discussion** : sans, 30, 60 ou 90 secondes.
  - **Mode sombre** pour les soirées, clair ou sombre.
  - **Mes mots personnalisés** : ajout, suppression, catégorie au choix,
    mémorisés sur ce téléphone, mélangés aux 48 mots.
  - **Vibration** oui/non, **changer le mot-clé** de ce téléphone.
  - En plusieurs téléphones, ces réglages sont ceux de l'hôte pour toute
    la partie ; la langue, la couleur, le mode sombre et la vibration
    restent personnels à chaque téléphone.
- **Classement** : points cumulés en mode un seul appareil,
  remise à zéro avec confirmation.
- **Inviter (QR)** : QR hors ligne vers ton point d'accès,
  code de partie déjà rempli pour les amis.
- **Quitter** : ferme l'application chez l'hôte ; chez un ami, retour
  à l'écran du mot-clé.

## Le dessin final

Sur l'écran résultat, **Enregistrer** sauvegarde une image PNG
avec le mot secret et la date, dans la galerie, dossier
**Pictures/CheletSkon**. **Partager** l'enregistre puis ouvre
le partage Android (WhatsApp, etc.). Dans le navigateur d'un ami,
l'image se télécharge en PNG.

## Les règles

- 3 à 8 joueurs, 48 mots tunisiens en 8 catégories, en français ou en arabe.
- Tous le même mot en secret, sauf l'intrus (ou les deux intrus).
- Dessin collaboratif, chacun sa couleur, encre limitée, deux rotations.
  Interdit de dire le mot ou de l'écrire.
- Vote contre un innocent : l'intrus gagne. Intrus démasqué : devinette
  (4 propositions ou réponse libre, en français ou en arabe).
- Scores : intrus gagnant 2 points ; groupe gagnant 1 point chacun.

## Limites honnêtes

- Le mot-clé et le code de partie sont des verrouillages d'usage entre
  amis, pas une sécurité forte.
- En plusieurs téléphones, tout repose sur ton téléphone : batterie,
  application ouverte, écran éveillé, point d'accès actif. Si Android
  ferme l'application, la partie s'arrête.
- Deux intrus demande 6 joueurs minimum ; si vous êtes moins, le jeu
  le dit clairement et il faut désactiver l'option ou attendre des amis.
- L'historique des scores ne cumule qu'en mode un seul appareil.
- Testé ici : parties complètes simulées dans les deux modes, en français
  et en arabe (moteur un seul appareil sous Node, serveur Java réel en
  HTTP), démo guidée jusqu'au bout, parité des textes FR/AR, usurpation
  refusée sans jeton secret, vote sans les absents, deux intrus, gomme,
  couleurs, discussion, code de partie, difficulté, QR code.
  Reste à confirmer sur ton OPPO : l'installation de cette version,
  le nouvel accueil et l'icône sur ton écran, l’accueil sans défilement, la démo au doigt, l'ouverture de
  l'application e-mail depuis l'aide, l'affichage arabe de droite à
  gauche, le dessin au doigt, le scan du QR code par un ami et
  l'enregistrement du dessin dans la galerie. Note le message exact
  si un souci apparaît.
