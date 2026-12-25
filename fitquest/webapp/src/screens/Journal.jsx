// Carnet — activity log with the full XP maths, so the formula never
// feels arbitrary.
import { useEffect, useState } from 'react'
import { api } from '../api'
import { fmt } from '../components.jsx'
import { ActivityIcon, SCENES } from '../art.jsx'

const num = (n) => String(n).replace('.', ',')

function xpDetail(bd) {
  if (!bd) return ''
  const parts = [`${num(bd.baseMinutes)} min ×2`]
  if (bd.classMultiplier > 1) parts.push(`classe ×${num(bd.classMultiplier)}`)
  if (bd.weekStreakMultiplier > 1) parts.push(`série ×${num(bd.weekStreakMultiplier)}`)
  if (bd.readinessCap < 1) parts.push(`fatigue ×${num(bd.readinessCap)}`)
  if (bd.tidFactor < 1) parts.push(`intensité ×${num(bd.tidFactor)}`)
  return parts.join(', ')
}

function byWeek(acts) {
  const groups = []
  acts.forEach((a) => {
    const d = new Date(`${a.startDate}T12:00:00`)
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
    const key = d.toISOString().slice(0, 10)
    const last = groups[groups.length - 1]
    if (last?.key === key) last.acts.push(a)
    else groups.push({ key, monday: d, acts: [a] })
  })
  return groups
}

export default function Journal() {
  const [acts, setActs] = useState(null)
  const [error, setError] = useState(false)
  useEffect(() => {
    api.activities().then((d) => setActs(d.activities)).catch(() => { setError(true); setActs([]) })
  }, [])

  return (
    <>
      <header className="hero short">
        <div className="hero-art" style={{ backgroundImage: `url(${SCENES.notebook})` }} />
        <div className="hero-text"><h1>Carnet</h1></div>
      </header>
      <div className="body">
        {acts === null && <p className="hint">Chargement des séances…</p>}
        {error && <p className="notice">Le carnet n'a pas pu être chargé. Rouvre cet onglet pour réessayer.</p>}
        {acts?.length === 0 && !error && <p className="hint">Aucune séance pour l'instant. La prochaine s'écrira ici.</p>}
        {acts && byWeek(acts).map((week) => (
          <section key={week.key}>
            <h2>
              Semaine du {week.monday.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}{' '}
              <small>{fmt(week.acts.reduce((s, a) => s + (a.xpBreakdown?.xp ?? 0), 0))} XP</small>
            </h2>
            {week.acts.map((a) => (
              <div className="session act-row" key={a.activityId}>
                <ActivityIcon type={a.activityType} size={24} />
                <div>
                  <b>{a.activityName}</b>
                  <small>
                    {new Date(`${a.startDate}T12:00:00`).toLocaleDateString('fr-FR', { weekday: 'long' })},{' '}
                    {a.durationMinutes} min{a.isPR && <em>Record</em>}
                  </small>
                  <small className="maths">{xpDetail(a.xpBreakdown)}</small>
                </div>
                <strong>+{fmt(a.xpBreakdown?.xp ?? 0)}</strong>
              </div>
            ))}
          </section>
        ))}
      </div>
    </>
  )
}
