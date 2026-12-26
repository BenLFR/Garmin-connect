# FitQuest — Game Design Document

> RPG de fitness par-dessus les données Garmin Connect : **faire du sport = jouer**.
> Esthétique : **concept art monumental, un coureur minuscule face à des titans de pierre**, voir [`DESIGN_SYSTEM.md`](DESIGN_SYSTEM.md). Boucle validée : solo XP + niveaux,
> effort relatif, guildes mixtes en phase 2.

---

## 1. Pilier central : l'effort relatif

L'XP n'est **jamais** basée sur la performance brute (km, allure absolue).
Elle est basée sur les métriques Garmin **normalisées à l'individu** :
Training Load, Training Effect, Training Readiness, Body Battery.

Conséquences de design :

- Un débutant et un athlète gagnent autant d'XP pour un effort équivalent *pour eux*.
- Le repos fait partie du jeu (la Vitalité récompense la récupération).
- Le surentraînement est **puni par la mécanique** (plafond d'XP par readiness),
  pas par un pop-up moralisateur.

## 2. Les classes

Choisies à la première connexion, **recommandées d'après l'historique Garmin**
(analyse des 4 dernières semaines). Respec possible 1×/saison.

Cinq animaux totems. Chacun a son terrain et son heure du jour, et donne ses
couleurs à toute l'app.

| Classe | Archétype | Terrain | XP favorisée (×1,5) | Signaux |
|--------|-----------|---------|---------------------|---------|
| **Loup** | Endurance : il ne court pas vite, il ne s'arrête pas | Forêts noyées de brume, à la tombée du jour | Volume aérobie, longues sorties | Durée et part d'aérobie |
| **Faucon** | Vitesse : une seconde d'élan, et il est déjà passé | Falaises de calcaire, aux herbes d'automne | Intervalles, pics d'intensité | Anaerobic TE |
| **Ours** | Force : la montagne pousse, il pousse plus fort | Canyon de grès rouge, en fin de jour | Musculation, charge | Séances de renforcement |
| **Bouquetin** | Ascension : là où le sentier finit, il commence | Arêtes et névés, sous un ciel turquoise | Dénivelé, côtes | Dénivelé positif |
| **Renard** | Exploration : jamais deux fois le même chemin | Dunes orange, quand la lune se lève | Variété, découverte | Types d'activités différents |

**Rangs** : le nom de l'animal grandit aux niveaux 1, 5, 10 et 20 (Louveteau,
Coureur de meute, Loup gris, Loup blanc). C'est un titre, sans aucun bonus.

**Anciens profils** : Rôdeur, Assassin, Guerrier, Paladin et Voyageur
deviennent Loup, Faucon, Ours, Bouquetin et Renard au premier chargement ; XP,
niveau et défis déjà réclamés sont conservés.

**Règle clé** : la classe accélère l'XP dans son domaine (×1.5) mais l'XP hors-classe
reste à ×1.0 — le cross-training n'est jamais puni.

## 3. Le moteur d'XP (v2 — validé par l'audit scientifique)

> Révisé après audit contre la littérature : voir [`SCIENCE.md`](SCIENCE.md).
> Principe : **récompenser le processus, pas le résultat** (objectifs de
> processus : d = 1.36 vs 0.09 pour le résultat).

Pour chaque activité synchronisée :

```
base      = minutes d'activité × 2          # Z1 paie autant que Z3 à la minute
mClasse   = activité colle à la classe ? 1.5 : 1.0
mSemaines = 1 + min(semainesRéussies, 4) × 0.05   # streak HEBDO, cap +20 %
plafond   = readiness (piloté par le SWC HRV) :
            < 25 → 0.3 · < 50 → 0.7 · sinon 1.0
budgetTID = séance intense ET > 20 % de minutes intenses cette semaine ? 0.6 : 1.0

XP = round(base × mClasse × mSemaines × plafond × budgetTID)
```

Et à côté de l'XP d'activité :

- **XP de récupération** : un jour de repos dans une semaine active rapporte
  +40 XP — le repos est une action de jeu, pas une punition.
- **Records perso = trophées, zéro XP** : payer les PRs pousse aux efforts
  max non planifiés.
- **Budget d'intensité** : le HIIT reste efficace mais sa dose doit rester
  ≈ 20 % du volume (modèles pyramidal/polarisé) — au-delà, l'XP est décotée.

## 4. Courbe de niveaux

```
XP_pour_passer_du_niveau_n_au_niveau_n+1 = 100 × n^1.5
```

| Niveau | XP cumulée | Rythme réel (~900 XP/sem. active) |
|--------|-----------|------------------------------------|
| 2 | 100 | 1ʳᵉ séance |
| 5 | ~1 700 | ~2 semaines (ou immédiat avec le backfill d'historique) |
| 10 | ~11 100 | ~1 saison |
| 25 | ~119 000 | année 1 bien remplie |
| 50 | ~690 000 | légende du long cours |

À l'onboarding, l'historique analysé est **backfillé en XP** (« ton passé
compte ») : un joueur actif démarre déjà niveau 4-6 — le hook des premiers
niveaux sans tricher sur la courbe. Prestige au-delà du soft-cap saisonnier.

## 5. Feuille de personnage

5 attributs sur 0–100, recalculés chaque nuit à partir des vraies données —
**ton perso est ton corps** :

| Stat | Source Garmin (lib `garminconnect`) |
|------|--------------------------------------|
| STAMINA | `get_endurance_score` + volume aérobie 4 sem |
| FORCE | charge muscu + effet anaérobie |
| AGILITÉ | `get_max_metrics` (VO2max) + PRs d'allure |
| VITALITÉ | `get_hrv_data` + `get_sleep_data` + `get_training_readiness` |
| DISCIPLINE | streak + régularité hebdo |

**VITALITÉ** est la mécanique anti-surentraînement : elle monte quand on récupère
bien et conditionne la puissance en combat de boss.

## 6. La boucle quotidienne

```
Sport → sync Garmin → pull activités → calcul XP
  → animation de gain (+ éventuel LEVEL UP!)
  → la nuit : recalcul feuille de perso + readiness (jauge d'énergie)
  → au réveil : « Vitalité 82/100, prêt à en découdre »
```

## 7. Les boss

Un boss = défi **calibré sur les stats actuelles du joueur** (jamais absolu),
avec une **barre de vie** entamée sur plusieurs séances (raid). Deux règles
de sécurité issues de l'audit :

- **HP = 100 % d'une semaine type** (pas un stretch) : le défi est la
  constance, pas le pic de volume.
- **Plafond anti-spike** : les dégâts d'une séance sont plafonnés à 110 % de
  la plus grosse séance des 30 derniers jours (les pics isolés de volume
  augmentent le risque de blessure de 52-64 %, BJSM 2025). Aucune séance
  héroïque ne tue un boss d'un coup.

- Idée pour un boss de Loup : « tiens la Z3 pendant 45 min » / « +10 % vs ta plus longue sortie du mois »
- Idée pour un boss de Faucon : « nouveau PR sur 1 km » / « X watts pendant 30 s »
- **World boss** (guilde) : barre de vie collective = somme des loads de la guilde
  sur la semaine — le moment MMO.

## 8. Guildes (phase 2)

**Party mixte** avec bonus de diversité : une guilde couvrant plusieurs classes est
plus forte → pousse à recruter des profils variés (tank/heal/DPS d'un raid MMO).

## 9. Saisons (phase 3)

Saisons de ~3 mois (ladder/battle pass) avec reset partiel : les stats "corps"
persistent, le classement compétitif reset. Personne n'est distancé pour toujours.

---

## 10. Périmètre MVP (ce que livre l'app actuelle)

- ✅ Onboarding : connexion (mode démo ou Garmin réel), analyse d'historique,
  recommandation de classe, choix confirmé.
- ✅ Moteur XP complet (formule ci-dessus) + niveaux.
- ✅ Feuille de personnage 5 stats.
- ✅ Dashboard : XP bar animée, streak, readiness, feed d'activités avec détail du calcul.
- ✅ Boss de palier (barre de vie calibrée, coup critique ×1.2 sur activité de classe).
- ✅ Popup LEVEL UP animée.
- ✅ **Phase 2 (livrée)** — Défis hebdo : 3 quêtes à rotation le lundi, dont une
  taillée pour la classe, récompensées à la sync. Guilde « party mixte » avec
  bonus de diversité (+5 %/classe distincte, cap +20 %) et **world boss** à
  barre de vie collective ; en mode démo la party est simulée par des
  compagnons PNJ qui infligent leurs dégâts quotidiens — les formes de données
  sont le contrat du vrai multijoueur.
- 🔜 Multijoueur réel (guildes persistantes), saisons, respec de classe.
