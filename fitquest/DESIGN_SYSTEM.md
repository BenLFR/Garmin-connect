# FitQuest : direction artistique

Un coureur minuscule face à des titans de pierre. Chaque écran s'ouvre sur
une peinture d'ambiance, dans l'esprit du concept art de cinéma : échelle
monumentale, larges touches au couteau, une tache de soleil rasant dans une
palette réduite. L'interface reste calme et laisse la place à l'image.

## 1. Couleur : une lumière par classe

Toute l'app prend les couleurs de la classe du joueur. `ground` est prélevé
dans l'ombre au pied de sa peinture, pour que l'image et la page ne fassent
qu'un ; l'accent est la couleur dominante de la scène, ciel ou roche.

| Classe | `--ground` | `--panel` | `--raised` | `--accent` |
|--------|-----------|-----------|------------|------------|
| Loup | `#191a22` | `#252833` | `#343948` | `#93abe0`, ciel bleu acier |
| Faucon | `#211e25` | `#2e2a35` | `#403b4b` | `#c4aee8`, ciel lavande |
| Ours | `#271d26` | `#372833` | `#4b3641` | `#f3915a`, grès au soleil |
| Bouquetin | `#1f212b` | `#2a303d` | `#394252` | `#5cc0cb`, ciel turquoise |
| Renard | `#211c22` | `#30272c` | `#453739` | `#e2ab26`, ciel moutarde |

Les trois premières colonnes sont dans `THEMES` (`webapp/src/art.jsx`),
l'accent vient du serveur (`CLASSES[...]["color"]`, `server/game/engine.py`).

Trois couleurs ne changent jamais (`:root`, `webapp/src/styles.css`) :
`--gold`, la tache de soleil des peintures, pour l'action principale, l'XP et
les récompenses ; `--danger` pour les boss et les alertes ; `--ink` et
`--ink-dim` pour le texte.

## 2. Typographie et formes

- **Archivo**, en chasse large (titres, chiffres, boutons) : massive et
  posée, comme le titre d'un livre d'art.
- **Hanken Grotesk** (texte courant) : lisible en petit corps.

Les deux sont embarquées (`@fontsource-variable`), rien n'est chargé depuis
un serveur tiers. Pas de texte sous 14 px, sauf les libellés d'onglets et les
conditions de déblocage.

Les angles sont taillés comme la pierre (`--cut`, 3 px) : pas de pilules ni de
grandes cartes arrondies.

## 3. Illustrations (`webapp/public/art`)

| Fichiers | Usage |
|----------|-------|
| `loup`, `faucon`, `ours`, `bouquetin`, `renard` | un titan, moitié ruine moitié montagne, en forme d'animal totem |
| `boss/*` | 8 boss de palier et 5 boss d'expédition |
| `monde`, `refuge`, `carnet`, `sommet` | accueil, connexion, carnet, passage de niveau |
| `ecussons/*` | fragments des peintures, découpés en écussons |

Règles pour en ajouter une :

- format 2:3, un seul sujet colossal dans les deux tiers hauts, un seul
  coureur vu de dos, au plus 5 % de la hauteur, juste sous le milieu ;
- grandes touches carrées et raclures au couteau, bords perdus, détail au seul
  point focal ; deux ou trois masses de valeurs, chaud contre froid ;
- une tache de soleil aux bords francs, sans faisceau visible dans l'air ;
- des rochers sombres cadrent la scène, le quart inférieur est une ombre vide
  (c'est là que viennent les titres) ;
- ni contour encré, ni rendu lisse, ni visage, ni texte, ni signature ;
- s'inspirer d'un courant, jamais copier la composition d'une œuvre existante ;
- WebP de 1024 px de large, moins de 260 Ko ;
- une nouvelle image sous un nom existant demande de changer `CACHE` dans
  `public/sw.js` ;
- un nouveau boss se déclare dans `BOSS_ART` (`art.jsx`) avec le nom exact
  envoyé par le serveur.

Les images ont été générées par IA (outil d'images de Codex, OpenAI) pour ce
projet. L'icône de l'app est un détail de la peinture du Loup. Les
pictogrammes viennent de Lucide (licence ISC).

## 4. Éléments propres à FitQuest

| Élément | Où | Principe |
|---------|----|----------|
| **Crête** (`Ridge`) | Refuge | la barre d'XP est un profil d'altitude en pans de roche, clairs quand ça monte et sombres quand ça descend, différent à chaque niveau |
| **Brume** (`WorldMap`) | Carte | la vraie carte est couverte d'une brume aux couleurs de la classe, qui se lève là où tu as couru |
| **Balise** | Carte | une flamme qui vacille marque chaque zone à découvrir |
| **Écusson** (`Patch`) | Totem | un fragment de peinture, gagné par une série, un boss ou un niveau |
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
