// Défis — the tier boss, the weekly challenges, the guild expedition.
import { Check } from 'lucide-react'
import { Bar, fmt, questParts } from '../components.jsx'
import { ClassAvatar, bossArt } from '../art.jsx'

function Quest({ q }) {
  const { title, goal } = questParts(q.label)
  return (
    <li className={q.done ? 'quest done' : 'quest'}>
      <div className="quest-head">
        <b>{q.done && <Check size={17} strokeWidth={2.6} aria-label="Tenu" />}{title}</b>
        <strong>+{q.rewardXp} XP</strong>
      </div>
      <div className="quest-goal"><span>{goal}</span><span>{q.progress} sur {q.target}</span></div>
      <Bar value={q.progress} max={q.target} label={title} />
    </li>
  )
}

export default function Quests({ state }) {
  const { boss, quests, guild, worldBoss, player } = state
  const bonus = Math.round((guild.diversityBonus - 1) * 100)
  const party = [{ name: player.name, class: player.class, you: true }, ...guild.members]

  return (
    <>
      <header className="hero boss">
        <div className="hero-art" style={{ backgroundImage: `url(${bossArt(boss.name)})` }} />
        <div className="hero-text"><h1>{boss.name}</h1></div>
      </header>
      <div className="body">
        <div className="hp">
          <div className="row-label">
            <span><b className="hp-now">{fmt(boss.hp)}</b> PV sur {fmt(boss.maxHp)}</span>
            <strong>+{fmt(boss.rewardXp)} XP</strong>
          </div>
          <Bar value={boss.hp} max={boss.maxHp} color="var(--danger)" size="lg" label="Points de vie du boss" />
          <p className="hint">
            Chaque séance le blesse, ×1,2 si elle correspond à ta classe. Les très grosses séances sont plafonnées :
            c'est la régularité qui le fait tomber.
          </p>
        </div>

        <section>
          <h2>Défis de la semaine</h2>
          <ul className="quests">{quests.map((q) => <Quest key={q.id} q={q} />)}</ul>
          <p className="hint">Nouveaux défis chaque lundi, dont un pour ta classe.</p>
        </section>

        <section className="expedition">
          <div className="expedition-art" style={{ backgroundImage: `url(${bossArt(worldBoss.name)})` }}>
            <h2>{worldBoss.name}</h2>
          </div>
          <div className="row-label">
            <span>{fmt(worldBoss.hp)} PV sur {fmt(worldBoss.maxHp)}</span>
            <strong>+{fmt(worldBoss.rewardXp)} XP</strong>
          </div>
          <Bar value={worldBoss.hp} max={worldBoss.maxHp} color="var(--danger)" size="lg" label="Points de vie du boss d'expédition" />
          <h3>{guild.name}</h3>
          <ul className="party">
            {party.map((m) => (
              <li key={m.name + m.class}>
                <ClassAvatar playerClass={m.class} size={52} color={m.you ? player.classColor : undefined} />
                <span>{m.you ? 'Toi' : m.name}</span>
              </li>
            ))}
          </ul>
          {bonus > 0 && <p className="hint">Classes variées : +{bonus} % de dégâts pour tous.</p>}
          {guild.log?.length > 0 && (
            <ul className="gains">
              {guild.log.slice(0, 4).map((h, i) => <li key={i}>{h.name} <strong className="dmg">−{h.damage} PV</strong></li>)}
            </ul>
          )}
          <p className="hint">Tes compagnons sont simulés pour l'instant.</p>
        </section>
      </div>
    </>
  )
}
