// Refuge (home) — who you are, where you stand on the climb, one action.
import { useState } from 'react'
import { Bell, ChevronRight, RefreshCw } from 'lucide-react'
import { Bar, Ridge, fmt, questParts } from '../components.jsx'
import { ActivityIcon, Patch, bossArt, classArt } from '../art.jsx'
import { equippedVisuals } from './Hero.jsx'

function Reminder() {
  const supported = typeof Notification !== 'undefined'
  const [enabled, setEnabled] = useState(
    () => supported && Notification.permission === 'granted' && localStorage.getItem('fq_notify') === '1'
  )
  if (!supported) return null
  const toggle = async () => {
    if (enabled) {
      localStorage.removeItem('fq_notify')
      return setEnabled(false)
    }
    if (await Notification.requestPermission() === 'granted') {
      localStorage.setItem('fq_notify', '1')
      setEnabled(true)
    }
  }
  return (
    <section className="reminder">
      <Bell size={20} strokeWidth={1.75} aria-hidden="true" />
      <p>
        <b>Rappel du matin</b>
        Ton énergie du jour, à la première ouverture. Sur iPhone, ajoute d'abord FitQuest à l'écran d'accueil.
      </p>
      <button className="btn small quiet" aria-pressed={enabled} onClick={toggle}>
        {enabled ? 'Désactiver' : 'Activer'}
      </button>
    </section>
  )
}

function LastSession({ event, boss }) {
  const act = event.activity
  return (
    <section>
      <h2>Dernière séance</h2>
      <div className="session">
        <ActivityIcon type={act.activityType} size={24} />
        <div>
          <b>{act.activityName}</b>
          <small>{act.durationMinutes} min, charge {fmt(act.trainingLoad)}{act.isPR && ', record personnel'}</small>
        </div>
        <strong>+{fmt(act.xpBreakdown.xp)} XP</strong>
      </div>
      <ul className="gains">
        {event.bossDamage > 0 && (
          <li>
            {event.bossDamage} dégâts {event.bossDefeated ? 'et boss vaincu' : `à ${boss.name}`}
            {event.critical && ', coup critique'}
            {event.spikeCapped && ', plafonnés car la séance dépasse largement ton habitude'}
            {event.bossDefeated && <strong>+{fmt(event.bossRewardXp)} XP</strong>}
          </li>
        )}
        {event.worldBossDamage > 0 && (
          <li>
            {event.worldBossDamage} dégâts pour l'expédition
            {event.worldBossDefeated && <strong>+{fmt(event.worldBossRewardXp)} XP</strong>}
          </li>
        )}
        {event.recoveryReward && <li>Jour de repos respecté hier <strong>+{event.recoveryReward.xp} XP</strong></li>}
        {(event.questRewards || []).map((qr) => (
          <li key={qr.label}>Défi tenu : {questParts(qr.label).title} <strong>+{qr.rewardXp} XP</strong></li>
        ))}
      </ul>
    </section>
  )
}

export default function Refuge({ state, lastEvent, onSync, syncing, onNavigate }) {
  const { player, level, weekStreak, weekPattern, wellness, boss, intensity, spikeGuard, cosmetics } = state
  const visuals = equippedVisuals(cosmetics)
  const readiness = wellness.readiness
  const days = weekPattern.activeDaysThisWeek
  const tooMany = days > weekPattern.healthyMax

  return (
    <>
      <header className="hero" style={{ '--light': visuals.haloColor || 'transparent' }}>
        <div className={`hero-art art-${player.class}`} style={{ backgroundImage: `url(${classArt(player.class)})` }} />
        <div className="hero-text">
          {visuals.gear && <Patch id={visuals.gear} size={58} />}
          <h1 style={{ '--len': player.name.length }}>{player.name}</h1>
          <p>{player.rank.name}{visuals.title && <span>{visuals.title}</span>}</p>
          <div className="hero-level"><small>Niveau</small>{level.level}</div>
        </div>
      </header>

      <div className="body">
        <Ridge level={level.level} value={level.xpInLevel} max={level.xpToNext} nextLabel={`Niveau ${level.level + 1}`} />

        <button className="btn sync" onClick={onSync} disabled={syncing}>
          <RefreshCw size={19} strokeWidth={2.2} className={syncing ? 'spin' : ''} aria-hidden="true" />
          {syncing ? 'Synchronisation…' : player.mode === 'demo' ? 'Simuler une séance'
            : player.mode === 'strava' ? 'Synchroniser Strava' : 'Synchroniser Garmin'}
        </button>

        <dl className="figures">
          <div className={readiness < 50 ? 'low' : ''}><dd>{readiness}</dd><dt>Énergie</dt></div>
          <div><dd>{wellness.sleepScore}</dd><dt>Sommeil</dt></div>
          <div><dd>{weekStreak}</dd><dt>{weekStreak > 1 ? 'Semaines tenues' : 'Semaine tenue'}</dt></div>
        </dl>
        {readiness < 50 && (
          <p className="notice">
            Ton corps récupère encore : l'XP compte ×{readiness < 25 ? '0,3' : '0,7'} aujourd'hui.
            Une sortie facile ou du repos te servira mieux.
          </p>
        )}

        {lastEvent && <LastSession event={lastEvent} boss={boss} />}

        <button className="boss-teaser" onClick={() => onNavigate('quests')}>
          <span className="teaser-art" style={{ backgroundImage: `url(${bossArt(boss.name)})` }} />
          <span className="teaser-text">
            <b>{boss.name}</b>
            <small>{fmt(boss.hp)} PV restants sur {fmt(boss.maxHp)}</small>
            <Bar value={boss.hp} max={boss.maxHp} color="var(--danger)" label="Points de vie du boss" />
          </span>
          <ChevronRight size={22} aria-hidden="true" />
        </button>

        <section>
          <h2>Cette semaine</h2>
          <div className="row-label"><span>Jours actifs</span><b>{days}</b></div>
          <div className="pips" aria-hidden="true">
            {Array.from({ length: 7 }, (_, i) => (
              <i key={i} className={`${i < days ? 'on' : ''}${i >= weekPattern.healthyMax ? ' rest' : ''}`} />
            ))}
          </div>
          <p className="hint">
            {tooMany
              ? 'Aucun jour de repos : cette semaine ne comptera pas dans ta série.'
              : `Vise ${weekPattern.healthyMin} à ${weekPattern.healthyMax} jours. Le repos rapporte aussi de l'XP.`}
          </p>

          {intensity && intensity.totalMinutes > 0 && (
            <>
              <div className="row-label">
                <span>Minutes intenses</span>
                <b>{intensity.intenseMinutes} sur {intensity.budgetMinutes}</b>
              </div>
              <Bar value={intensity.intenseMinutes} label="Minutes intenses"
                max={Math.max(intensity.budgetMinutes, intensity.intenseMinutes, 1)}
                color={intensity.over ? 'var(--danger)' : undefined} />
              <p className="hint">
                {intensity.over
                  ? "Budget dépassé : les séances intenses rapportent ×0,6. Du volume facile le reconstitue."
                  : `Jusqu'à ${Math.round(intensity.target * 100)} % de ton temps peut être intense à plein tarif.`}
                {spikeGuard?.cap != null && ` Au-delà de ${Math.round(spikeGuard.cap)} de charge, une séance n'inflige plus de dégâts en plus.`}
              </p>
            </>
          )}
        </section>

        <Reminder />
      </div>
    </>
  )
}
