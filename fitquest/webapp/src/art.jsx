// Everything painted: class, boss and patch artwork (public/art), the
// per-class colours and the activity icons.
import {
  Bike, Dumbbell, Flame, Footprints, Mountain, MountainSnow, Route, Swords, TrendingUp, Waves,
} from 'lucide-react'

// Each class sets the colours of the whole app (see styles.css): `ground` is
// sampled from the dark foot of its painting, so the art melts into the page.
// `focus` keeps runner and titan in frame when the painting is cropped narrow.
export const THEMES = {
  loup: { ground: '#191a22', panel: '#252833', raised: '#343948', focus: '70%' },
  faucon: { ground: '#211e25', panel: '#2e2a35', raised: '#403b4b', focus: '38%' },
  ours: { ground: '#271d26', panel: '#372833', raised: '#4b3641', focus: '74%' },
  bouquetin: { ground: '#1f212b', panel: '#2a303d', raised: '#394252', focus: '90%' },
  renard: { ground: '#211c22', panel: '#30272c', raised: '#453739', focus: '96%' },
}

export function themeVars(playerClass, color) {
  const t = THEMES[playerClass] || THEMES.loup
  return { '--ground': t.ground, '--panel': t.panel, '--raised': t.raised, '--accent': color || '#93abe0', '--focus': t.focus }
}

export const classArt = (playerClass) => `/art/${THEMES[playerClass] ? playerClass : 'loup'}.webp`

export const SCENES = {
  world: '/art/monde.webp',
  summit: '/art/sommet.webp',
  refuge: '/art/refuge.webp',
  notebook: '/art/carnet.webp',
}

// Boss names come from the server (engine.BOSS_NAMES, quests.WORLD_BOSS_NAMES)
const BOSS_ART = {
  'Golem des Contreforts': 'golem',
  'Spectre du Bitume': 'spectre',
  'Hydre des Fractionnés': 'hydre',
  'Titan de Fonte': 'titan',
  'Wyverne des Crêtes': 'wyverne',
  'Liche du Canapé': 'liche',
  'Béhémoth Brumeux': 'behemoth',
  'Seigneur du Chrono': 'chrono',
  'Dragon de la Sédentarité': 'dragon',
  'Kraken des Excuses': 'kraken',
  'Colosse du Lundi': 'colosse',
  'Hydre Hivernale': 'hydre-hivernale',
  'Léviathan du Renoncement': 'leviathan',
}

export const bossArt = (name) => `/art/boss/${BOSS_ART[name] || 'golem'}.webp`

export function ClassAvatar({ playerClass, color, size = 44 }) {
  return (
    <span
      className={`avatar avatar-${playerClass}`}
      style={{ width: size, height: size, backgroundImage: `url(${classArt(playerClass)})`, '--ring': color }}
    />
  )
}

const ICONS = {
  running: Route, track_running: Route, trail_running: Mountain, hiking: Footprints,
  walking: Footprints, cycling: Bike, gravel_cycling: Bike, mountain_biking: Bike,
  indoor_cycling: Bike, lap_swimming: Waves, open_water_swimming: Waves,
  strength_training: Dumbbell, hiit: Flame, stair_climbing: TrendingUp,
  mountaineering: MountainSnow,
}

export function ActivityIcon({ type, size = 20 }) {
  const Icon = ICONS[type] || Swords
  return <Icon size={size} strokeWidth={1.75} aria-hidden="true" />
}

// Patches: fragments of the paintings. Ids match server game/cosmetics.py ("gear" slot)
export function Patch({ id, size = 56, locked = false }) {
  return (
    <span className={`patch${locked ? ' locked' : ''}`} style={{ width: size }}>
      <img src={`/art/ecussons/${id}.webp`} width="240" height="276" alt="" />
    </span>
  )
}
