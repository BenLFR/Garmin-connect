import { useEffect, useState } from 'react'
import { api } from './api'
import { TabBar, LevelUpModal, useFloaters } from './components.jsx'
import { SCENES, bossArt, classArt, themeVars } from './art.jsx'
import Onboarding from './screens/Onboarding.jsx'
import Refuge from './screens/Refuge.jsx'
import Hero from './screens/Hero.jsx'
import WorldMap from './screens/WorldMap.jsx'
import Quests from './screens/Quests.jsx'
import Journal from './screens/Journal.jsx'

const SLOT_NAMES = { gear: 'Écusson', halo: 'Lumière', title: 'Titre' }

export default function App() {
  const [state, setState] = useState(null) // null = loading
  const [needsOnboarding, setNeedsOnboarding] = useState(false)
  const [tab, setTab] = useState('refuge')
  const [lastEvent, setLastEvent] = useState(null)
  const [levelUp, setLevelUp] = useState(null)
  const [syncing, setSyncing] = useState(false)
  const [floatLayer, spawnFloat] = useFloaters()

  const refresh = async () => {
    const res = await api.getState()
    if (res.onboardingRequired) setNeedsOnboarding(true)
    else { setState(res); setNeedsOnboarding(false) }
  }

  useEffect(() => { refresh().catch(console.error) }, [])

  // Honest local reminder: once per day, on open, if the player enabled it.
  // No push server — this fires only when the (installed) app is opened.
  useEffect(() => {
    const readiness = state?.wellness?.readiness
    if (readiness == null) return
    const today = new Date().toISOString().slice(0, 10)
    if (localStorage.getItem('fq_notify') !== '1') return
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return
    if (localStorage.getItem('fq_notify_last') === today) return
    localStorage.setItem('fq_notify_last', today)
    const body = readiness < 50
      ? `Énergie ${readiness}/100. Sortie facile ou repos : les deux rapportent aujourd'hui.`
      : `Énergie ${readiness}/100. Bon jour pour aller voir plus loin.`
    navigator.serviceWorker?.ready
      .then((reg) => reg.showNotification('FitQuest', {
        body, icon: '/icons/icon-192.png', badge: '/icons/icon-192.png',
      }))
      .catch(() => {})
  }, [state?.wellness?.readiness])

  const handleSync = async () => {
    setSyncing(true)
    try {
      const res = await api.sync()
      const ev = res.newActivities?.[0]
      if (ev) {
        setLastEvent({ ...ev, questRewards: res.questRewards || [], recoveryReward: res.recoveryReward })
        const gains = [[`+${ev.activity.xpBreakdown.xp} XP`]]
        if (ev.bossDamage > 0) gains.push([`−${ev.bossDamage} PV${ev.critical ? ', coup critique' : ''}`, true])
        if (res.recoveryReward) gains.push([`Repos +${res.recoveryReward.xp} XP`])
        ;(res.questRewards || []).forEach((qr) => gains.push([`Défi tenu +${qr.rewardXp} XP`]))
        ;(res.newCosmetics || []).forEach((item) => gains.push([`${SLOT_NAMES[item.slot]} : ${item.name}`]))
        gains.forEach(([text, dmg], i) =>
          setTimeout(() => spawnFloat(text, { dmg, x: 50, y: 46 }), i * 420))
      }
      setState(res.state)
      if (res.leveledUp) setTimeout(() => setLevelUp(res.levelAfter), 700)
    } catch (e) {
      console.error(e)
    } finally {
      setSyncing(false)
    }
  }

  if (needsOnboarding) return <Onboarding onDone={refresh} />

  if (!state) return <div className="loading">Chargement…</div>

  const { player } = state
  const go = (id) => { setTab(id); window.scrollTo(0, 0) }
  // wide screens: the painting of the current screen stays beside the column
  const stage = { quests: bossArt(state.boss.name), journal: SCENES.notebook }[tab] || classArt(player.class)

  return (
    <div className={`app app-${tab}`} style={themeVars(player.class, player.classColor)}>
      {tab !== 'map' && <div className="stage" style={{ backgroundImage: `url(${stage})` }} />}
      <main className="column" key={tab}>
        {tab === 'refuge' && (
          <Refuge state={state} lastEvent={lastEvent} onSync={handleSync} syncing={syncing} onNavigate={go} />
        )}
        {tab === 'hero' && <Hero state={state} onState={setState} />}
        {tab === 'map' && <WorldMap />}
        {tab === 'quests' && <Quests state={state} />}
        {tab === 'journal' && <Journal />}
      </main>
      <TabBar active={tab} onChange={go} />
      {floatLayer}
      {levelUp && <LevelUpModal level={levelUp} rank={player.rank} onClose={() => setLevelUp(null)} />}
    </div>
  )
}
