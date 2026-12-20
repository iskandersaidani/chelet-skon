# Chelet Skon — Le Dessinateur Intrus

<p align="center">
  <img src="assets/logo.jpg" alt="Logo officiel Chelet Skon" width="360">
</p>

> « Dessine clairement et tu révèles le mot ; dessine trop peu et tu te révèles toi-même. »

**Chelet Skon** est un jeu de soirée tunisien pour **3 à 8 joueurs**. Tout le monde reçoit secrètement le même mot et le dessine à tour de rôle sur un dessin commun… sauf **l’intrus**, qui ne connaît que la catégorie et doit faire semblant d’avoir compris.

Version actuelle : **3.0** · Android et PC · Français / العربية · Hors ligne · Aucun compte, aucun paiement, aucun traceur.

<p align="center">
  <img src="assets/ecran-accueil.jpg" alt="Écran d’accueil Chelet Skon" width="320">
</p>

## Le principe

1. Chaque joueur voit sa carte en secret : carte jaune avec le mot, ou carte violette « ? » pour l’intrus.
2. À tour de rôle, chacun ajoute des traits au même dessin, dans sa couleur. Encre limitée, minuteur qui démarre au premier trait, deux rotations.
3. Interdit de dire le mot à voix haute ou de l’écrire.
4. Discussion, puis vote secret : qui est l’intrus ?
5. Si le groupe vote contre un innocent, l’intrus gagne. Si l’intrus est démasqué, il a une dernière chance de deviner le mot.
6. Scores : intrus gagnant **+2**, groupe gagnant **+1** pour chaque joueur du groupe. Égalité au vote : on rediscute et on revote une fois.

## Modes de jeu

### Plusieurs téléphones (Android)

Chacun joue sur son téléphone, tous connectés au point d’accès Wi-Fi de l’hôte. Le serveur du jeu tourne dans l’application Android, sans internet et sans Termux. L’hôte règle la partie avant d’inviter, puis les amis rejoignent par **QR code** ou **code de partie à 4 lettres**. Chaque ami choisit sa langue sur son téléphone.

### Un seul appareil (Android ou PC)

Tout le monde joue sur le même téléphone ou le même PC, on se le passe. Cartes secrètes un par un, dessin à tour de rôle, vote secret un par un. Aucun Wi-Fi nécessaire.

### Apprendre en jouant

Une démo guidée optionnelle explique le jeu pas à pas avec des joueurs fictifs, sans compter de points.

## Fonctions

- **48 mots tunisiens en 8 catégories**, en français et en arabe
- Choix de la langue **Français / العربية** dès le premier écran, interface arabe complète de droite à gauche
- Catégories à cocher et **mots personnalisés**
- Difficulté facile, normal ou difficile
- **Deux intrus** en option à partir de 6 joueurs
- Gomme, annuler le dernier trait, couleurs au choix
- Minuteur de tour et minuteur de discussion réglables
- Historique des scores entre soirées
- Sauvegarde du dessin final en image PNG
- Menu ☰ disponible même en pleine partie, sans jamais révéler le mot ni l’intrus
- Aide intégrée et contact par e-mail
- Design **Tunisian Cartoon 3D** : porte bleue cloutée, zellige, bougainvillier, palmier, maisons blanches et bleues

## Installer

**Téléchargement officiel gratuit : [Chelet Skon sur itch.io](https://iskander-saidani.itch.io/chelet-skon)** — APK Android et version PC, sans compte et sans paiement. Mot-clé à l’ouverture du jeu : `chelet-skon`.

Vous pouvez aussi télécharger les fichiers directement depuis ce dépôt, ci-dessous.

### Android

1. Téléchargez [`releases/Chelet-Skon-v3.0.apk`](releases/Chelet-Skon-v3.0.apk) sur votre téléphone.
2. Ouvrez le fichier téléchargé.
3. Si Android le demande, autorisez l’installation depuis cette source, puis revenez et touchez **Installer**.
4. Ouvrez **Chelet Skon**, choisissez la langue, puis le mode de jeu.

Android 7.0 ou plus récent. L’APK est auto-signé et ne vient pas du Play Store : l’avertissement d’installation hors magasin est normal.

Le mot-clé de la soirée est `chelet-skon`. Il est public dans le code : c’est un simple verrouillage entre amis, pas une sécurité forte. Le code de partie à 4 lettres a le même rôle.

Guide complet : [`docs/LISEZ-MOI-APK.md`](docs/LISEZ-MOI-APK.md)

### PC

1. Ouvrez le dossier [`pc/`](pc/).
2. Double-cliquez `Chelet-Skon-PC.html` : il s’ouvre dans Chrome ou votre navigateur par défaut.
3. Choisissez la langue, écrivez les prénoms, puis commencez.

Aucune installation, aucun internet, aucun compte. Le MVP PC est un mode un seul appareil, à la souris.

Guide complet : [`pc/LISEZ-MOI-PC.md`](pc/LISEZ-MOI-PC.md)

## Contenu du dépôt

```text
.
├── README.md
├── LICENSE
├── assets/                 Logo officiel et écran d’accueil
├── releases/               APK Android v3.0 prêt à installer
├── pc/                     MVP PC en un fichier HTML hors ligne
├── docs/                   Guides et description détaillée du jeu
└── android/                Code source Android, assets du jeu et tests
```

Description détaillée : [`docs/description-detaillee.docx`](docs/description-detaillee.docx)

## Confidentialité et sécurité

- Aucun compte, aucun paiement, aucun traceur, aucune publicité.
- Aucune donnée personnelle n’est envoyée sur internet.
- Permissions Android : `INTERNET` pour le serveur local du mode plusieurs téléphones, et `VIBRATE` pour les retours tactiles.
- En mode plusieurs téléphones, chaque joueur reçoit un jeton secret personnel ; l’identifiant public seul ne donne ni le mot secret, ni le vote, ni les pouvoirs de l’hôte.
- Aucune clé de signature, aucun mot de passe et aucun secret ne sont publiés dans ce dépôt.

## Limites honnêtes

- En mode plusieurs téléphones, tout repose sur le téléphone de l’hôte : application ouverte, écran éveillé, point d’accès actif. Si l’hôte quitte, la partie s’arrête.
- L’historique des scores ne cumule qu’en mode un seul appareil.
- Le MVP PC n’a pas de mode plusieurs téléphones.
- Premier essai réel recommandé à 3 joueurs avant une grande soirée.

## Contact

Une question, un bug, une idée de mot tunisien ? Écrivez à **919kander@gmail.com**.

## Licence

Voir [`LICENSE`](LICENSE). Choix proposé à valider par l’auteur : code sous licence MIT, nom, logo et identité visuelle Chelet Skon réservés à leur auteur.

---

## العربية

# شلّة سكون — الرسّام الدخيل

> «ارسم بوضوح تكشف الكلمة، وارسم قليلاً تكشف نفسك.»

**شلّة سكون** لعبة سهرة تونسية من **3 إلى 8 لاعبين**. الكلّ ياخذ نفس الكلمة في السرّ ويرسمها بالدور على نفس الرسمة… إلا **الدخيل**، اللي يعرف كان الصنف ولازم يمثّل اللي فهم.

### كيفاش نلعبو؟

1. كل لاعب يشوف بطاقتو في السرّ: بطاقة صفراء فيها الكلمة، ولا بطاقة بنفسجية «؟» للدخيل.
2. كل واحد يزيد خطوط على نفس الرسمة بالدور، بلونو. الحبر محدود، والوقت يبدا من أول خط، وزوز دورات.
3. ممنوع تقول الكلمة ولا تكتبها.
4. نقاش، وبعد تصويت في السرّ: شكون الدخيل؟
5. كان صوّتتو ضد بريء، الدخيل يربح. كان كشفتو الدخيل، عندو فرصة أخيرة يخمّن الكلمة.
6. النقاط: الدخيل الرابح **+2**، والمجموعة الرابحة **+1** لكل لاعب.

### طرق اللعب

- **برشا تلفونات**: كل واحد في تلفونو، والكل متصلين بنقطة الواي فاي متاع المضيف، من غير إنترنت. الانضمام برمز QR ولا بكود اللعبة.
- **جهاز واحد**: الكل يلعبو في نفس التلفون ولا نفس الحاسوب، نمرّروه لبعضنا بالدور.
- **تعلّم وانت تلعب**: جولة تجريبية اختيارية تفسّر اللعبة خطوة بخطوة، من غير نقاط.

### التثبيت

- **أندرويد**: حمّل `releases/Chelet-Skon-v3.0.apk`، افتحو، اسمح بالتثبيت من المصدر كان طلب، وبعد اختار اللغة وطريقة اللعب. كلمة السرّ متاع السهرة هي `chelet-skon`، وهي معروفة في الكود: قفل بين الأصحاب، موش حماية قوية.
- **حاسوب**: افتح `pc/Chelet-Skon-PC.html` في المتصفح. من غير تثبيت ومن غير إنترنت.

48 كلمة تونسية في 8 أصناف، بالفرنسية والعربية، من غير حساب ومن غير خلاص ومن غير تتبّع.

**التحميل الرسمي المجاني: [Chelet Skon على itch.io](https://iskander-saidani.itch.io/chelet-skon)** — نسخة أندرويد ونسخة حاسوب. كلمة الدخول: `chelet-skon`.

للتواصل: **919kander@gmail.com**
