# Chelet Skon — version PC (MVP)

Le Dessinateur intrus, sur un seul PC, à la souris. Aucune installation,
aucun internet, aucun compte.

## Ouvrir le jeu

1. Décompresse le ZIP dans un dossier de ton PC (par exemple Bureau).
2. Double-clique **Chelet-Skon-PC.html** : il s'ouvre dans Chrome
   (ou ton navigateur par défaut). C'est tout.
3. Choisis la langue : **Français** ou **العربية**.
4. Écris les prénoms (3 à 8 joueurs), clique le rond coloré pour changer
   la couleur de dessin de chacun, puis **Commencer la manche**.

Astuce : mets un raccourci du fichier sur le Bureau pour le retrouver vite.

## Comment on joue

- Tous reçoivent secrètement le même mot tunisien… sauf **l'intrus**, qui ne
  voit que la catégorie. On se passe la souris : chacun clique sa carte en
  secret, puis la cache.
- À tour de rôle, chacun dessine **à la souris** (cliquer-glisser dans le
  cadre) dans sa couleur. Encre limitée, minuteur qui démarre au premier
  trait, deux rotations. Gomme et « Annuler mon trait » si tu te trompes.
- Interdit de dire le mot à voix haute ou de l'écrire en lettres.
- Discussion (minuteur réglable), puis vote secret un par un : qui est
  l'intrus ? Égalité = on revote une fois.
- Intrus démasqué = dernière chance de deviner le mot (4 propositions ou
  réponse libre). Scores : intrus gagnant +2, groupe gagnant +1 chacun.
- À la fin, **Enregistrer le dessin** télécharge une image PNG du dessin
  avec le mot secret et la date.

## Le menu ☰ (en haut à droite, même en pleine partie)

Reprendre, recommencer la manche, nouvelle partie, options, classement des
soirées, quitter. Le menu ne montre jamais le mot secret ni l'intrus, et le
minuteur se met en pause pendant qu'il est ouvert.

Options : langue français/arabe, durée du tour (10/20/30 s), encre limitée
ou illimitée, catégories à cocher, difficulté (facile = catégorie +
première lettre, normal = catégorie, difficile = catégorie secrète aussi),
deux intrus dès 6 joueurs, minuteur de discussion, mode sombre, petits
sons (désactivés par défaut), mots personnalisés, export/import de tes mots
et de ton classement en fichier JSON.

## Corrections de l'audit du 20 décembre 2026, appliquées dès ce MVP

- **Pas de mode plusieurs téléphones** dans ce MVP : tout se passe sur un
  seul PC, donc le trou de triche trouvé par l'audit (un joueur qui lit le
  mot d'un autre via le réseau) n'existe pas ici. Aucun serveur, aucun
  réseau, aucune adresse à taper.
- **Aucun secret dans les fichiers** : pas de clé, pas de mot de passe, et
  même pas de mot-clé d'accès (inutile sur ton propre PC).
- **Joueur absent** : boutons « passer son tour » au dessin, « continuer
  sans son vote » au vote, et abandon à la devinette. Personne ne bloque
  la manche.
- **Aucune permission, aucun traceur, aucune adresse externe** : le fichier
  ne demande rien et ne contacte rien. Vérifié dans le code.
- **Le premier dessinateur tourne** à chaque manche, et le même intrus ne
  retombe pas deux manches de suite (à partir de 4 joueurs).
- **Mots abstraits remplacés** par des objets concrets à dessiner :
  lanterne du ramadan, robe de mariée tunisienne, habits neufs de l'Aïd,
  barque de pêche, guirlande de fête.
- **Pas de répétition de mot** dans une soirée : le jeu tire d'abord les
  mots jamais vus.
- **Accessibilité** : contraste ocre renforcé, zoom du navigateur autorisé,
  annonces pour lecteur d'écran (aria-live), animations calmées si ton
  système demande moins de mouvements, focus clavier visible.
- **Plafond de traits** par tour, pour garder le dessin fluide.

## Ce qui est gardé sur ton PC

Dans le navigateur (localStorage) : langue, options, prénoms, couleurs,
mots personnalisés, classement des soirées, mots déjà joués. Rien ne sort
du PC. Pour tout effacer : efface les données de navigation du fichier, ou
utilise l'export JSON avant de changer de PC. Si ton navigateur refuse le
stockage pour un fichier local, le jeu marche quand même, mais il oubliera
ces réglages à la fermeture.

## Limites honnêtes

- MVP **un seul PC** : pas de mode plusieurs téléphones pour le moment.
  C'est un choix de sécurité (voir audit), pas un oubli.
- Testé par des parties simulées automatiques (4 joueurs, 6 joueurs deux
  intrus, joueur absent, arabe), mais **pas encore essayé à la souris sur
  ton PC** : premier essai à faire, idéalement une manche complète.
- La manche en cours n'est pas sauvegardée si tu fermes l'onglet.
- L'arabe mélange dialecte tunisien et arabe simple, comme dans l'APK.
