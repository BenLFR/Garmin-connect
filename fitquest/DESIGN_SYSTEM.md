# FitQuest : direction artistique

La montagne peinte à la gouache. Chaque écran s'ouvre sur une illustration
pleine page qui se fond dans la couleur de fond, puis le contenu suit, sans
cadres ni ornements : la peinture porte l'ambiance, l'interface reste calme.

## 1. Couleur : une lumière par classe

Toute l'app prend les couleurs de la classe du joueur. `ground` est prélevé
en bas de sa peinture, pour que l'image et la page ne fassent qu'un.

| Classe | `--ground` | `--panel` | `--raised` | `--accent` |
|--------|-----------|-----------|------------|------------|
| Loup | `#0f1a22` | `#182731` | `#223440` | `#8fb8d6` |
| Faucon | `#15172a` | `#20233b` | `#2c3050` | `#f2c14e` |
| Ours | `#1d1310` | `#2b1e19` | `#3a2a23` | `#e08a5b` |
| Bouquetin | `#0c2026` | `#143038` | `#1d3f49` | `#7fd1c7` |
| Renard | `#1e1222` | `#2d1d32` | `#3c2943` | `#f07f4f` |

Les trois premières colonnes sont dans `THEMES` (`webapp/src/art.jsx`),
l'accent vient du serveur (`CLASSES[...]["color"]`, `server/game/engine.py`).

Trois couleurs ne changent jamais (`:root`, `webapp/src/styles.css`) :
`--gold` pour l'action principale, l'XP et les récompenses, `--danger` pour
les boss et les alertes, `--ink` / `--ink-dim` pour le texte.

## 2. Typographie

- **Jost** (titres, chiffres, boutons) : une géométrique des années 1920,
  l'esprit des affiches de stations alpines.
- **Hanken Grotesk** (texte courant) : lisible en petit corps.

Les deux sont embarquées (`@fontsource-variable`), rien n'est chargé depuis
un serveur tiers. Pas de texte sous 14 px, sauf les libellés d'onglets.

## 3. Illustrations (`webapp/public/art`)

| Fichiers | Usage |
|----------|-------|
| `loup`, `faucon`, `ours`, `bouquetin`, `renard` | un coureur et son animal, un terrain, une heure du jour |
| `boss/*` | 8 boss de palier et 5 boss d'expédition |
| `monde`, `refuge`, `carnet`, `sommet` | accueil, connexion, carnet, passage de niveau |

Règles pour en ajouter une :

- gouache et contour encré, lumière rasante, texture de papier, aucun texte ;
- format 3:4, sujet dans les deux tiers hauts, quart inférieur sombre et vide
  (c'est là que viennent les titres) ;
- WebP de 1100 px de large, moins de 250 Ko ;
- un nouveau boss se déclare dans `BOSS_ART` (`art.jsx`) avec le nom exact
  envoyé par le serveur.

Les images et la tête de loup de l'icône ont été générées par IA (modèle
Nano Banana, via Higgsfield) pour ce projet. Les écussons sont dessinés en
SVG dans `art.jsx`, les pictogrammes viennent de Lucide (licence ISC).

## 4. Éléments propres à FitQuest

| Élément | Où | Principe |
|---------|----|----------|
| **Crête** (`Ridge`) | Refuge | la barre d'XP est un profil d'altitude, différent à chaque niveau, que le point doré gravit |
| **Brume** (`WorldMap`) | Carte | la vraie carte est couverte d'une brume aux couleurs de la classe, qui se lève là où tu as couru |
| **Balise** | Carte | une flamme qui vacille marque chaque zone à découvrir |
| **Écusson** (`Patch`) | Totem | un paysage brodé, gagné par une série, un boss ou un niveau |
| **Rang** | Totem, Refuge | le nom de l'animal grandit aux niveaux 1, 5, 10 et 20, sans bonus |

## 5. Mise en page

- Mobile d'abord (390 px), une seule action dorée par écran, zones tactiles
  d'au moins 44 px.
- À partir de 960 px : la peinture reste fixe à gauche, le contenu défile à
  droite. La carte prend toute la largeur.

## 6. Mouvement

L'animation dit qu'il s'est passé quelque chose : la crête se gravit, l'XP
s'envole, le chiffre du niveau monte. Rien ne tourne en boucle, sauf la flamme
des balises. `prefers-reduced-motion` coupe tout.
