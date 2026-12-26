// Shared UI components — the DESIGN_SYSTEM.md library.
import { useEffect, useRef, useState } from 'react'
import { BookOpen, House, Map as MapIcon, PawPrint, Swords } from 'lucide-react'
import { SCENES } from './art.jsx'

// Animated numeric value (bars never jump, everything tweens)
export function useTween(target, duration = 600) {
  const [value, setValue] = useState(target)
  const fromRef = useRef(target)
  useEffect(() => {
    const from = fromRef.current
    if (from === target) return
    const t0 = performance.now()
    let raf
    const tick = (t) => {
      const p = Math.min((t - t0) / duration, 1)
      const eased = 1 - Math.pow(1 - p, 3) // ease-out cubic
      setValue(from + (target - from) * eased)
      if (p < 1) raf = requestAnimationFrame(tick)
      else fromRef.current = target
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, duration])
  return value
}

// Server quest labels read "Title — goal"
export function questParts(label) {
  const [title, goal = ''] = label.split(' — ')
  return { title, goal: goal.charAt(0).toUpperCase() + goal.slice(1) }
}

export const fmt = (n) => Math.round(n).toLocaleString('fr-FR')

// Plain progress bar (HP, quests, stats)
export function Bar({ value, max, color, size, label }) {
  const ratio = useTween(max > 0 ? Math.min(value / max, 1) : 0)
  return (
    <div
      className={`bar${size === 'lg' ? ' lg' : ''}`} style={{ '--bar': color }} aria-label={label}
      role="progressbar" aria-valuemin={0} aria-valuenow={Math.round(value)} aria-valuemax={max}
    >
      <span style={{ width: `${ratio * 100}%` }} />
    </div>
  )
}

// ---------------------------------------------------------------------------
// Ridge — the XP bar: an elevation profile climbed from left to right.
// Every level has its own profile, so a new level is a new climb. Each slope is
// one flat plane, lit when it climbs and in shadow when it drops, like the rocks
// in the paintings.
// ---------------------------------------------------------------------------

const RIDGE_W = 340
const RIDGE_H = 84

function ridgePoints(level) {
  let seed = level * 9301 + 49297
  const rand = () => {
    seed = (seed * 9301 + 49297) % 233280
    return seed / 233280
  }
  const n = 26
  const pts = []
  let bump = 0
  for (let i = 0; i <= n; i++) {
    const t = i / n
    bump = bump * 0.55 + (rand() - 0.5) * 17
    const climb = 70 - 54 * Math.pow(t, 1.25)
    const y = i === n ? 14 : Math.max(17, Math.min(75, climb + bump))
    pts.push([t * RIDGE_W, y])
  }
  return pts
}

export function Ridge({ level, value, max, nextLabel }) {
  const ratio = useTween(max > 0 ? Math.min(value / max, 1) : 0, 900)
  const pts = ridgePoints(level)
  const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('')
  const area = `${line}L${RIDGE_W} ${RIDGE_H}L0 ${RIDGE_H}Z`
  const x = ratio * RIDGE_W
  const i = Math.min(Math.floor(ratio * (pts.length - 1)), pts.length - 2)
  const [x0, y0] = pts[i]
  const [x1, y1] = pts[i + 1]
  const y = y0 + ((x - x0) / (x1 - x0)) * (y1 - y0)
  const planes = pts.slice(1).map(([bx, by], k) => {
    const [ax, ay] = pts[k]
    return (
      <path key={k} className={by < ay ? 'lit' : 'shade'}
        d={`M${ax} ${ay}L${bx} ${by}L${bx + 16} ${RIDGE_H}L${ax + 16} ${RIDGE_H}Z`} />
    )
  })
  return (
    <div className="ridge" role="progressbar" aria-label="Expérience" aria-valuemin={0} aria-valuenow={value} aria-valuemax={max}>
      <svg viewBox={`0 0 ${RIDGE_W} ${RIDGE_H}`} aria-hidden="true">
        <defs>
          <clipPath id="ridge-shape"><path d={area} /></clipPath>
          <clipPath id="ridge-done"><rect width={x} height={RIDGE_H} /></clipPath>
        </defs>
        <g clipPath="url(#ridge-shape)">
          <path d={area} className="ridge-base" />
          <g className="ridge-todo">{planes}</g>
          <g className="ridge-done" clipPath="url(#ridge-done)">
            <path d={area} className="ridge-base" />{planes}
          </g>
        </g>
        <circle cx={Math.max(5, Math.min(x, RIDGE_W - 5))} cy={y} r="5" className="ridge-you" />
      </svg>
      <div className="ridge-legend">
        <span><b>{fmt(value)}</b> / {fmt(max)} XP</span>
        <span>{nextLabel}</span>
      </div>
    </div>
  )
}

const STATS = [
  ['stamina', 'Endurance'], ['force', 'Force'], ['agilite', 'Agilité'],
  ['vitalite', 'Vitalité'], ['discipline', 'Régularité'],
]

export function StatRows({ sheet }) {
  return (
    <dl className="stats">
      {STATS.map(([key, name]) => (
        <div key={key}>
          <dt>{name}</dt>
          <dd>{sheet[key] ?? 0}</dd>
          <Bar value={sheet[key] ?? 0} max={100} label={name} />
        </div>
      ))}
    </dl>
  )
}

// Gains and damage, floating up from the button that caused them
let floatSeq = 0
export function useFloaters() {
  const [floaters, setFloaters] = useState([])
  const spawn = (text, { dmg = false, x = 50, y = 40 } = {}) => {
    const id = ++floatSeq
    setFloaters((f) => [...f, { id, text, dmg, x, y }])
    setTimeout(() => setFloaters((f) => f.filter((i) => i.id !== id)), 1700)
  }
  const layer = (
    <div className="float-layer" aria-live="polite">
      {floaters.map((f) => (
        <span key={f.id} className={`float-xp${f.dmg ? ' dmg' : ''}`} style={{ left: `${f.x}%`, top: `${f.y}%` }}>
          {f.text}
        </span>
      ))}
    </div>
  )
  return [layer, spawn]
}

export function LevelUpModal({ level, rank, onClose }) {
  const ref = useRef(null)
  useEffect(() => { ref.current?.focus() }, [])
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label={`Niveau ${level} atteint`}
      onKeyDown={(e) => { if (e.key === 'Escape') onClose() }}>
      <div className="levelup" style={{ backgroundImage: `url(${SCENES.summit})` }}>
        <div className="levelup-body">
          <p>Niveau</p>
          <div className="levelup-num">{level}</div>
          <h2>{rank?.name}</h2>
          <p>
            {rank?.next
              ? `Prochain rang : ${rank.next}, au niveau ${rank.nextLevel}.`
              : 'Tu as atteint le dernier rang de ta classe.'}
          </p>
          <button ref={ref} className="btn" onClick={onClose}>Continuer</button>
        </div>
      </div>
    </div>
  )
}

const TABS = [
  { id: 'refuge', Icon: House, label: 'Refuge' },
  { id: 'hero', Icon: PawPrint, label: 'Totem' },
  { id: 'map', Icon: MapIcon, label: 'Carte' },
  { id: 'quests', Icon: Swords, label: 'Défis' },
  { id: 'journal', Icon: BookOpen, label: 'Carnet' },
]

export function TabBar({ active, onChange }) {
  return (
    <nav className="tab-bar" aria-label="Navigation principale">
      {TABS.map(({ id, Icon, label }) => (
        <button key={id} data-tab={id} aria-current={active === id ? 'page' : undefined} onClick={() => onChange(id)}>
          <Icon size={22} strokeWidth={active === id ? 2.2 : 1.7} aria-hidden="true" />
          <span>{label}</span>
        </button>
      ))}
    </nav>
  )
}
