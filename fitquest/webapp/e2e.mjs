// E2E drive: onboarding → refuge → sessions until level-up → every tab.
// Needs the server on :8000 with a blank profile (POST /api/reset).
// Screenshots go to $SHOTS_DIR when it is set.
import { chromium } from 'playwright'

const SHOTS = process.env.SHOTS_DIR
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' })
const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
const shot = (name) => SHOTS && page.screenshot({ path: `${SHOTS}/${name}.png` })
const fail = async (msg) => { console.error('FAIL:', msg); await shot('failure'); process.exit(1) }
const see = (selector, what, timeout = 8000) =>
  page.waitForSelector(selector, { timeout }).catch(() => fail(what))

const crashes = []
page.on('pageerror', (e) => crashes.push(String(e)))
const missing = []
page.on('response', (r) => r.status() === 404 && missing.push(r.url()))

await page.goto('http://localhost:8000/')

// Welcome, then the data source
await see('.wordmark', 'welcome screen')
await shot('01-welcome')
await page.click('text=Commencer')
await see('text=Connecter Garmin', 'data source screen')
await shot('02-connect')
await page.click('text=Essayer sans compte')

// Class reveal: five totems, the recommended one selected
await see('.class-card', 'class reveal', 10000)
const totems = await page.locator('.class-card').count()
if (totems !== 5) await fail(`expected 5 classes, got ${totems}`)
if (await page.locator('.class-card[aria-checked="true"]').count() !== 1) await fail('no recommended class')
console.log('reveal:', (await page.textContent('.reveal-head h1')).trim())
await shot('03-reveal')
await page.click('.reveal-foot .btn')

// Name, then off we go
await see('input', 'confirm screen')
await page.fill('input', 'Ben')
await shot('04-confirm')
await page.click('text=Partir')

// Refuge
await see('.ridge', 'refuge', 10000)
await page.waitForTimeout(1000) // let the ridge climb
await shot('05-refuge')

// Simulate sessions until a level-up (max 8)
let leveled = false
for (let i = 0; i < 8 && !leveled; i++) {
  await page.click('.sync')
  leveled = await page.waitForSelector('.levelup', { timeout: 1600 }).then(() => true, () => false)
  if (i === 0) await shot('06-session')
}
if (leveled) {
  await page.waitForTimeout(900)
  await shot('07-levelup')
  await page.click('.levelup .btn')
} else console.log('note: no level-up in 8 sessions (fine, random loads)')

// Every tab shows its own content
const TABS = [
  ['hero', 'text=Attributs', '08-totem'],
  ['map', '.fog-canvas', '09-carte'],
  ['quests', 'text=Défis de la semaine', '10-defis'],
  ['journal', '.act-row', '11-carnet'],
]
for (const [tab, selector, name] of TABS) {
  await page.click(`[data-tab=${tab}]`)
  await see(selector, `${tab} tab`)
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
  if (overflow > 0) await fail(`${tab} tab scrolls sideways by ${overflow}px`)
  await page.waitForTimeout(600)
  await shot(name)
}

if (crashes.length) await fail(crashes.join('\n'))
if (missing.length) await fail(`missing files: ${missing.join(', ')}`)
console.log('E2E OK')
await browser.close()
