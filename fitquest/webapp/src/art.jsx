// Everything painted or drawn: class and boss artwork (public/art), the
// per-class light, activity icons and the embroidered patches.
import {
  Bike, Dumbbell, Flame, Footprints, Mountain, MountainSnow, Route, Swords, TrendingUp, Waves,
} from 'lucide-react'

// Each class sets the colours of the whole app (see styles.css): `ground` is
// sampled from the bottom of its painting, so the art melts into the page.
// `focus` keeps runner and animal in frame when the painting is cropped narrow.
export const THEMES = {
  loup: { ground: '#0f1a22', panel: '#182731', raised: '#223440', focus: '70%' },
  faucon: { ground: '#15172a', panel: '#20233b', raised: '#2c3050', focus: '55%' },
  ours: { ground: '#1d1310', panel: '#2b1e19', raised: '#3a2a23', focus: '68%' },
  bouquetin: { ground: '#0c2026', panel: '#143038', raised: '#1d3f49', focus: '68%' },
  renard: { ground: '#1e1222', panel: '#2d1d32', raised: '#3c2943', focus: '72%' },
}

export function themeVars(playerClass, color) {
  const t = THEMES[playerClass] || THEMES.loup
  return { '--ground': t.ground, '--panel': t.panel, '--raised': t.raised, '--accent': color || '#8fb8d6', '--focus': t.focus }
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

// ---------------------------------------------------------------------------
// Patches — ids match server game/cosmetics.py ("gear" slot)
// ---------------------------------------------------------------------------

const PATCHES = {
  g_bandeau: { // the trail
    sky: '#c9d8c5', rim: '#2f5d50',
    scene: (
      <>
        <path d="M0 46 L18 30 L32 42 L46 26 L64 44 V64 H0Z" fill="#5b8a72" />
        <path d="M0 54 Q18 44 34 52 T64 50 V64 H0Z" fill="#2f5d50" />
        <path d="M30 64 Q40 56 31 50 T36 38" fill="none" stroke="#f3e3b8" strokeWidth="3" strokeLinecap="round" />
      </>
    ),
  },
  g_epee: { // first win: a flag on a cairn
    sky: '#f0b48a', rim: '#7a3b2e',
    scene: (
      <>
        <circle cx="45" cy="22" r="7" fill="#fbe3b0" />
        <path d="M0 50 L22 40 L42 40 L64 50 V64 H0Z" fill="#7a3b2e" />
        <path d="M24 44h16l-3-6H27zM28 37h9l-2-5h-5z" fill="#4f241d" />
        <path d="M32 32V13" stroke="#fff3dc" strokeWidth="2" />
        <path d="M32 13l13 4.5-13 4.500z" fill="#d8432f" />
      </>
    ),
  },
  g_bouclier: { // three wins: three peaks
    sky: '#a9c4d8', rim: '#2b3f63',
    scene: (
      <>
        <path d="M-4 56 L14 28 L30 56Z" fill="#5f7ea6" />
        <path d="M34 56 L50 28 L68 56Z" fill="#5f7ea6" />
        <path d="M10 60 L32 17 L54 60Z" fill="#2b3f63" />
        <path d="M32 17l7 13.5-4-2-3 4-3-4-4 2zM14 28l4 7-4-1.5-4 2zM50 28l4 7-4-1.5-4 2z" fill="#f7f4ea" />
        <path d="M0 56h64v8H0z" fill="#1d2c48" />
      </>
    ),
  },
  g_couronne: { // the summit: rays behind a peak
    sky: '#f6d27a', rim: '#8a5a14',
    scene: (
      <>
        <path d="M32 32 L4 6 L16 0Z M32 32 L26 -4 L38 -4Z M32 32 L48 0 L60 6Z M32 32 L68 22 L68 34Z M32 32 L-4 22 L-4 34Z" fill="#fff0bf" />
        <path d="M4 60 L32 20 L60 60Z" fill="#8a5a14" />
        <path d="M32 20l9 13-5-2-4 5-4-5-5 2z" fill="#fffaf0" />
        <path d="M0 56h64v8H0z" fill="#5d3b0b" />
      </>
    ),
  },
  g_aile: { // the rope team
    sky: '#5a4a86', rim: '#241b42',
    scene: (
      <>
        <circle cx="17" cy="18" r="5" fill="#efe6ff" />
        <path d="M0 58 L64 22 V64 H0Z" fill="#e9e4f5" />
        <path d="M12 50 Q21 49 27 41 Q36 41 42 33" fill="none" stroke="#e2674a" strokeWidth="1.8" />
        <g fill="#241b42">
          <circle cx="12" cy="42" r="2.6" /><path d="M9.5 45h5l1 8h-7z" />
          <circle cx="27" cy="33.5" r="2.6" /><path d="M24.5 36.500h5l1 8h-7z" />
          <circle cx="42" cy="25" r="2.6" /><path d="M39.5 28h5l1 8h-7z" />
        </g>
      </>
    ),
  },
}

export function Patch({ id, size = 56, locked = false }) {
  const patch = PATCHES[id]
  if (!patch) return null
  const clip = `patch-${id}`
  return (
    <svg className={`patch${locked ? ' locked' : ''}`} width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <defs><clipPath id={clip}><circle cx="32" cy="32" r="28" /></clipPath></defs>
      <circle cx="32" cy="32" r="31" fill={patch.rim} />
      <g clipPath={`url(#${clip})`}>
        <rect width="64" height="64" fill={patch.sky} />
        {patch.scene}
      </g>
      <circle cx="32" cy="32" r="29.5" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="1" strokeDasharray="2.6 1.8" />
    </svg>
  )
}
