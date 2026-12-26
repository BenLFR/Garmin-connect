// Onboarding (UX_FLOWS.md §1) — the class reveal happens before any
// commitment. Each step is one painting with one decision on it.
import { useEffect, useRef, useState } from 'react'
import { api } from '../api'
import { SCENES, classArt, themeVars } from '../art.jsx'

const AUTH_ERRORS = {
  bad_credentials: 'Email ou mot de passe refusé par Garmin.',
  bad_mfa_code: 'Code refusé. Vérifie-le et réessaie.',
  rate_limited: 'Garmin limite les tentatives : réessaie dans 20-30 minutes.',
  no_pending_login: 'Session expirée : reprends depuis tes identifiants.',
  garmin_error: 'Garmin est injoignable pour le moment.',
}

export default function Onboarding({ onDone }) {
  const [step, setStep] = useState('welcome')
  const [mode, setMode] = useState('demo')
  const [analysis, setAnalysis] = useState(null)
  const [selected, setSelected] = useState(null)
  const [name, setName] = useState('')
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [mfaCode, setMfaCode] = useState('')
  const [mfaNeeded, setMfaNeeded] = useState(false)
  const [authError, setAuthError] = useState(null)

  // Returning from the Strava OAuth redirect: resume the flow seamlessly
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const strava = params.get('strava')
    if (!strava) return
    window.history.replaceState({}, '', '/')
    if (strava === 'connected') startScan('strava')
    else {
      setError(strava === 'denied'
        ? 'Autorisation Strava refusée. Réessaie ou choisis une autre source.'
        : 'La connexion à Strava n\'a pas abouti. Réessaie.')
      setStep('connect')
    }
  }, [])

  const connectStrava = async () => {
    setBusy(true)
    setError(null)
    try {
      const { configured, connected } = await api.stravaStatus()
      setBusy(false)
      if (connected) return startScan('strava')
      if (!configured) {
        setError('Strava n\'est pas configuré sur ce serveur : crée une app sur '
          + 'strava.com/settings/api et renseigne STRAVA_CLIENT_ID / STRAVA_CLIENT_SECRET.')
        return
      }
      window.location.href = '/api/strava/connect'
    } catch (e) {
      setBusy(false)
      setError(String(e.message || e))
    }
  }

  const connectGarmin = async () => {
    setBusy(true)
    setError(null)
    try {
      const { connected } = await api.garminStatus()
      setBusy(false)
      if (connected) return startScan('garmin')
      setAuthError(null)
      setMfaNeeded(false)
      setStep('garmin-login')
    } catch (e) {
      setBusy(false)
      setError(AUTH_ERRORS[e.message] || String(e.message || e))
    }
  }

  const submitLogin = async () => {
    setBusy(true)
    setAuthError(null)
    try {
      const res = await api.garminLogin(email.trim(), password)
      setPassword('')
      setBusy(false)
      if (res.status === 'mfa_required') return setMfaNeeded(true)
      startScan('garmin')
    } catch (e) {
      setBusy(false)
      setAuthError(AUTH_ERRORS[e.message] || String(e.message || e))
      if (e.message === 'no_pending_login') setMfaNeeded(false)
    }
  }

  const submitMfa = async () => {
    setBusy(true)
    setAuthError(null)
    try {
      await api.garminMfa(mfaCode)
      setBusy(false)
      startScan('garmin')
    } catch (e) {
      setBusy(false)
      setAuthError(AUTH_ERRORS[e.message] || String(e.message || e))
      if (e.message === 'no_pending_login') setMfaNeeded(false)
    }
  }

  const startScan = async (chosenMode) => {
    setMode(chosenMode)
    setStep('scan')
    setError(null)
    const t0 = Date.now()
    try {
      const res = await api.analyze(chosenMode)
      // the scan screen is part of the show — let it breathe ≥1.6 s
      await new Promise((r) => setTimeout(r, Math.max(0, 1600 - (Date.now() - t0))))
      setAnalysis(res)
      setSelected(res.recommendation.recommended)
      setStep('reveal')
    } catch (e) {
      setError(String(e.message || e))
      setStep('connect')
    }
  }

  const confirm = async () => {
    setBusy(true)
    try {
      await api.choose(mode, selected, name || 'Héros')
      onDone()
    } catch (e) {
      setError(String(e.message || e))
      setBusy(false)
    }
  }

  const railRef = useRef(null)
  // The rail opens on the recommended class, then follows the swipe
  useEffect(() => {
    if (step !== 'reveal') return
    railRef.current?.querySelector('[aria-checked="true"]')
      ?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'instant' })
  }, [step])
  const followSwipe = (e) => {
    const rail = e.currentTarget
    const mid = rail.scrollLeft + rail.clientWidth / 2
    const cards = [...rail.children]
    const nearest = cards.reduce((a, b) => (
      Math.abs(b.offsetLeft + b.offsetWidth / 2 - mid) < Math.abs(a.offsetLeft + a.offsetWidth / 2 - mid) ? b : a))
    // on wide screens every card is visible: only clicks select
    if (rail.scrollWidth > rail.clientWidth + 8) setSelected(nearest.dataset.class)
  }

  const classes = analysis?.classes
  const recommended = analysis?.recommendation.recommended
  const cls = classes?.[selected]
  const theme = cls && (step === 'reveal' || step === 'confirm') ? themeVars(selected, cls.color) : themeVars('loup')

  return (
    <div className={`onb onb-${step}`} style={theme}>
      {step !== 'reveal' && (
        <div className="onb-art" style={{ backgroundImage: `url(${
          step === 'confirm' ? classArt(selected) : step === 'garmin-login' || step === 'connect' ? SCENES.refuge : SCENES.world})` }} />
      )}

      {step === 'welcome' && (
        <>
          <h1 className="wordmark">FitQuest</h1>
          <div className="onb-panel">
            <p className="onb-pitch">Derrière chez toi, il y a un monde que tu n'as pas encore couru.</p>
            <button className="btn" onClick={() => setStep('connect')}>Commencer</button>
          </div>
        </>
      )}

      {step === 'connect' && (
        <div className="onb-panel">
          <h1>D'où viennent tes sorties ?</h1>
          <p>
            Tes quatre dernières semaines révèlent l'animal que tu es déjà.
            L'effort est jugé par rapport à toi, jamais aux autres.
          </p>
          {error && <p className="notice" role="alert">{error}</p>}
          <button className="btn" disabled={busy} onClick={connectGarmin}>Connecter Garmin</button>
          <button className="btn quiet" disabled={busy} onClick={connectStrava}>Connecter Strava</button>
          <button className="btn text" onClick={() => startScan('demo')}>Essayer sans compte</button>
          <p className="hint">Strava fonctionne aussi avec Apple Watch, Polar, Suunto, Coros ou un simple téléphone.</p>
        </div>
      )}

      {step === 'garmin-login' && (
        <form className="onb-panel" onSubmit={(e) => { e.preventDefault(); mfaNeeded ? submitMfa() : submitLogin() }}>
          <h1>{mfaNeeded ? 'Entre ton code Garmin' : 'Connexion Garmin'}</h1>
          <p>
            {mfaNeeded
              ? 'Garmin vient de te l\'envoyer par email ou dans son app.'
              : 'Tes identifiants partent directement chez Garmin et ne sont jamais enregistrés ici.'}
          </p>
          {authError && <p className="notice" role="alert">{authError}</p>}
          {!mfaNeeded ? (
            <>
              <label>Email
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" />
              </label>
              <label>Mot de passe
                <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
              </label>
              <button className="btn" disabled={busy || !email || !password}>{busy ? 'Connexion…' : 'Se connecter'}</button>
              <button type="button" className="btn text" onClick={() => setStep('connect')}>Retour</button>
            </>
          ) : (
            <>
              <label>Code à 6 chiffres
                <input className="code" inputMode="numeric" value={mfaCode} maxLength={6} autoComplete="one-time-code"
                  onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, ''))} />
              </label>
              <button className="btn" disabled={busy || mfaCode.length < 6}>{busy ? 'Vérification…' : 'Valider'}</button>
              <button type="button" className="btn text" onClick={() => setMfaNeeded(false)}>Changer d'identifiants</button>
            </>
          )}
        </form>
      )}

      {step === 'scan' && (
        <div className="onb-panel" role="status">
          <h1>On suit tes traces…</h1>
          <p>Lecture de tes quatre dernières semaines.</p>
          <div className="scan"><span /></div>
        </div>
      )}

      {step === 'reveal' && cls && (
        <>
          <header className="reveal-head">
            <p>Tes {analysis.activityCount} dernières sorties le disent</p>
            <h1>Tu es {classes[recommended].name} à {analysis.recommendation.affinities[recommended]}&nbsp;%</h1>
          </header>
          <div className="rail" ref={railRef} role="radiogroup" aria-label="Classes" onScroll={followSwipe}>
            {Object.entries(classes).map(([key, c]) => (
              <button
                key={key} type="button" role="radio" aria-checked={selected === key} data-class={key}
                className="class-card" style={{ ...themeVars(key, c.color), backgroundImage: `url(${classArt(key)})` }}
                onClick={(e) => {
                  setSelected(key)
                  e.currentTarget.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' })
                }}
              >
                <span className="class-text">
                  <span className="class-name">{c.name}</span>
                  <span className="class-arch">{c.archetype}, {analysis.recommendation.affinities[key]}&nbsp;% d'affinité</span>
                  <span className="class-tag">{c.tagline}</span>
                </span>
              </button>
            ))}
          </div>
          <div className="reveal-foot">
            <button className="btn" onClick={() => setStep('confirm')}>Choisir {cls.name}</button>
          </div>
        </>
      )}

      {step === 'confirm' && cls && (
        <form className="onb-panel" onSubmit={(e) => { e.preventDefault(); if (!busy) confirm() }}>
          <h1>{cls.name}</h1>
          <p>{cls.tagline} XP&nbsp;×1,5 sur&nbsp;: {cls.favors}.</p>
          {error && <p className="notice" role="alert">{error}</p>}
          <label>Ton nom
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={16} autoComplete="nickname" />
          </label>
          <button className="btn" disabled={busy}>{busy ? 'Un instant…' : 'Partir'}</button>
          <button type="button" className="btn text" onClick={() => setStep('reveal')}>Revoir les classes</button>
          <p className="hint">Tes {analysis.activityCount} dernières sorties comptent déjà : elles deviennent ton XP de départ.</p>
        </form>
      )}
    </div>
  )
}
