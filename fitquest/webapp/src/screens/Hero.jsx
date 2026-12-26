// Totem — class painting, ranks, attributes and the collection.
import { useState } from 'react'
import { Lock } from 'lucide-react'
import { api } from '../api'
import { StatRows, fmt } from '../components.jsx'
import { Patch, classArt } from '../art.jsx'

export function equippedVisuals(cosmetics) {
  const items = cosmetics?.items || []
  const equipped = cosmetics?.equipped || {}
  const byId = Object.fromEntries(items.map((i) => [i.id, i]))
  return {
    title: byId[equipped.title]?.name || null,
    haloColor: byId[equipped.halo]?.color || null,
    gear: equipped.gear || null,
  }
}

const SLOTS = [['gear', 'Écussons'], ['halo', 'Lumières'], ['title', 'Titres']]

function Item({ item, equipped, busy, art, onToggle }) {
  const locked = !item.unlocked
  return (
    <button
      className={`item item-${item.slot}`} disabled={locked || busy} aria-pressed={equipped}
      onClick={() => onToggle(item)}
    >
      {item.slot === 'gear' && <Patch id={item.id} size={72} locked={locked} />}
      {item.slot === 'halo' && <span className="swatch" style={{ '--c': item.color, '--art': `url(${art})` }} />}
      <span className="item-name">{item.name}</span>
      {locked && <small><Lock size={11} aria-hidden="true" /> {item.unlockLabel}</small>}
      {equipped && <small>Porté</small>}
    </button>
  )
}

export default function Hero({ state, onState }) {
  const { player, level, characterSheet, prCount, weekStreak, cosmetics } = state
  const [busy, setBusy] = useState(false)
  const visuals = equippedVisuals(cosmetics)
  const equipped = cosmetics?.equipped || {}

  const toggle = async (item) => {
    setBusy(true)
    try {
      const next = equipped[item.slot] === item.id ? null : item.id
      const res = await api.equip(item.slot, next)
      onState?.(res)
    } catch (e) {
      console.error(e)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <header className="hero tall" style={{ '--light': visuals.haloColor || 'transparent' }}>
        <div className={`hero-art art-${player.class}`} style={{ backgroundImage: `url(${classArt(player.class)})` }} />
        <div className="hero-text">
          {visuals.gear && <Patch id={visuals.gear} size={58} />}
          <h1>{player.className}</h1>
          <p>{player.tagline}</p>
        </div>
      </header>

      <div className="body">
        <p className="lead">
          {player.archetype}. {player.terrain}.<br />
          XP ×1,5 sur : {player.favors}.
        </p>

        <section>
          <h2>Rang</h2>
          <ol className="ranks">
            {player.ranks.map((r, i) => (
              <li key={r.name} className={i < player.rank.index ? 'past' : i === player.rank.index ? 'now' : ''}
                aria-current={i === player.rank.index ? 'step' : undefined}>
                <b>{r.name}</b><small>Niveau {r.level}</small>
              </li>
            ))}
          </ol>
        </section>

        <section>
          <h2>Attributs</h2>
          <StatRows sheet={characterSheet} />
          <p className="hint">Calculés sur tes vraies données. La vitalité monte quand tu récupères, et renforce tes dégâts.</p>
        </section>

        {cosmetics && SLOTS.map(([slot, title]) => {
          const items = cosmetics.items.filter((i) => i.slot === slot)
          return (
            <section key={slot}>
              <h2>{title} <small>{items.filter((i) => i.unlocked).length} sur {items.length}</small></h2>
              <div className={`items items-${slot}`}>
                {items.map((item) => (
                  <Item key={item.id} item={item} busy={busy} equipped={equipped[slot] === item.id}
                    art={classArt(player.class)} onToggle={toggle} />
                ))}
              </div>
            </section>
          )
        })}

        <section>
          <h2>Parcours</h2>
          <dl className="figures">
            <div><dd>{fmt(level.totalXp)}</dd><dt>XP au total</dt></div>
            <div><dd>{prCount}</dd><dt>Records</dt></div>
            <div><dd>{cosmetics ? cosmetics.counters.bossKills : weekStreak}</dd><dt>{cosmetics ? 'Boss vaincus' : 'Semaines tenues'}</dt></div>
          </dl>
        </section>
      </div>
    </>
  )
}
