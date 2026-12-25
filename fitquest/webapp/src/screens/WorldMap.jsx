// Carte — exploration first: the REAL map (OSM), but hidden.
// The world lies under mist; tiles are only revealed inside the hexes you have
// actually run through. The frontier is half-glimpsed, weekly beacons
// mark unexplored zones to go claim. Your city emerges as you run.
// A toggle shows the full map (with past tracks & segment quests).
import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import { api } from '../api'
import { Layers } from 'lucide-react'
import { Bar, questParts } from '../components.jsx'

const M_PER_DEG_LAT = 111320
const NEIGHBOURS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]]

// activity names come from Garmin/Strava and end up in popup HTML
function escapeHtml(text) {
  const el = document.createElement('i')
  el.textContent = text
  return el.innerHTML
}

function hexKeyToLatLon(h) { return [h.lat, h.lon] }

// Seamless cloud texture, painted once from the class colours. Blobs wrap
// around the tile edges so the pattern repeats without a seam.
function mistTile(ground, light) {
  const size = 640
  const tile = document.createElement('canvas')
  tile.width = tile.height = size
  const ctx = tile.getContext('2d')
  ctx.fillStyle = ground
  ctx.fillRect(0, 0, size, size)
  let seed = 7
  const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
  for (let i = 0; i < 46; i++) {
    const x = rand() * size
    const y = rand() * size
    const r = 60 + rand() * 120
    const alpha = 0.04 + rand() * 0.06
    for (const dx of [-size, 0, size]) {
      for (const dy of [-size, 0, size]) {
        ctx.save()
        ctx.translate(x + dx, y + dy)
        ctx.scale(1, 0.42) // banks of mist lie flat
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r)
        g.addColorStop(0, light)
        g.addColorStop(1, 'transparent')
        ctx.globalAlpha = alpha
        ctx.fillStyle = g
        ctx.fillRect(-r, -r, 2 * r, 2 * r)
        ctx.restore()
      }
    }
  }
  return tile
}

// Canvas fog-of-war: one veil of mist, clearings erased with composite
// 'destination-out'. Unlike an SVG polygon-with-holes (where overlapping
// holes re-fill under the evenodd rule), overlapping erases are invisible
// by construction — no hex tiling ever shows.
function makeFogLayer(explored, frontier, radiusM, tile) {
  const Fog = L.Layer.extend({
    onAdd(map) {
      this._map = map
      this._canvas = L.DomUtil.create('canvas', 'fog-canvas')
      this._canvas.style.pointerEvents = 'none'
      map.getPanes().overlayPane.appendChild(this._canvas)
      map.on('move zoom viewreset resize', this._redraw, this)
      this._redraw()
      return this
    },
    onRemove(map) {
      map.off('move zoom viewreset resize', this._redraw, this)
      L.DomUtil.remove(this._canvas)
      return this
    },
    _cellPx(cells) {
      if (!cells.length) return 0
      const { lat, lon } = cells[0]
      const a = this._map.latLngToContainerPoint([lat, lon])
      const b = this._map.latLngToContainerPoint([lat + radiusM / M_PER_DEG_LAT, lon])
      return Math.abs(a.y - b.y)
    },
    _tracePath(ctx, cells) {
      const map = this._map
      cells.forEach(({ lat, lon }) => {
        const c = map.latLngToContainerPoint([lat, lon])
        const edge = map.latLngToContainerPoint([
          lat, lon + radiusM / (M_PER_DEG_LAT * Math.cos((lat * Math.PI) / 180)),
        ])
        const rpx = Math.hypot(edge.x - c.x, edge.y - c.y) * 1.04
        for (let i = 0; i < 6; i++) {
          const a = ((60 * i - 30) * Math.PI) / 180
          const x = c.x + rpx * Math.cos(a)
          const y = c.y + rpx * Math.sin(a)
          i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)
        }
        ctx.closePath()
      })
    },
    _redraw() {
      const map = this._map
      const size = map.getSize()
      const canvas = this._canvas
      canvas.width = size.x
      canvas.height = size.y
      L.DomUtil.setPosition(canvas, map.containerPointToLayerPoint([0, 0]))
      const ctx = canvas.getContext('2d')
      // the mist is anchored to the ground, so it pans with the map
      const pattern = ctx.createPattern(tile, 'repeat')
      const o = map.latLngToContainerPoint(map.options.fogOrigin || [0, 0])
      pattern.setTransform(new DOMMatrix().translateSelf(o.x % tile.width, o.y % tile.height))
      ctx.globalAlpha = 0.97
      ctx.fillStyle = pattern
      ctx.fillRect(0, 0, size.x, size.y)
      ctx.globalCompositeOperation = 'destination-out'
      const blur = Math.max(3, Math.min(this._cellPx(explored) * 0.45, 12))
      ctx.filter = `blur(${blur}px)` // soft clearing edges, organic look
      ctx.beginPath()
      this._tracePath(ctx, explored)
      ctx.globalAlpha = 1
      ctx.fill() // your territory: fully revealed
      ctx.beginPath()
      this._tracePath(ctx, frontier)
      ctx.globalAlpha = 0.4
      ctx.fill() // the frontier: half-glimpsed, come claim it
      // areas revealed this week keep a warm glow: visible progress
      ctx.globalCompositeOperation = 'source-over'
      ctx.beginPath()
      this._tracePath(ctx, explored.filter((h) => h.newThisWeek))
      ctx.globalAlpha = 0.16
      ctx.fillStyle = '#ffcf6b'
      ctx.fill()
      ctx.filter = 'none'
      ctx.globalAlpha = 1
      ctx.globalCompositeOperation = 'source-over'
    },
  })
  return new Fog()
}

const playerIcon = L.divIcon({
  className: 'player-marker',
  html: '<div class="player-dot"></div>',
  iconSize: [18, 18],
  iconAnchor: [9, 9],
})

const beaconIcon = L.divIcon({
  className: 'beacon-marker',
  html: '<svg viewBox="0 0 40 48" width="40" height="48"><path d="M20 47C12 36 5 28 5 18a15 15 0 0 1 30 0c0 10-7 18-15 29Z"/><path class="flame" d="M20 9c1 5 6 7 6 12a6 6 0 0 1-12 0c0-3 2-4 3-6 1 1 1.5 2 2 3 1-3 1-6 1-9Z"/></svg>',
  iconSize: [40, 48],
  iconAnchor: [20, 47],
  popupAnchor: [0, -42],
})

export default function WorldMap() {
  const mapEl = useRef(null)
  const mapRef = useRef(null)
  const layersRef = useRef({}) // { fog, history }
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const [showAll, setShowAll] = useState(false)

  useEffect(() => {
    api.map().then(setData).catch((e) => setError(String(e.message || e)))
  }, [])

  useEffect(() => {
    if (!data || !mapEl.current || mapRef.current) return

    const css = getComputedStyle(mapEl.current)
    const colour = (name) => css.getPropertyValue(name).trim()
    const map = L.map(mapEl.current, { zoomControl: false, attributionControl: true })
    mapRef.current = map
    L.control.zoom({ position: 'topright' }).addTo(map)

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      className: 'painted-tiles',
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map)

    const explored = data.hexes.filter((h) => h.lat != null)
    const visitedKeys = new Set(explored.map((h) => `${h.q},${h.r}`))
    const byKey = Object.fromEntries(explored.map((h) => [`${h.q},${h.r}`, h]))

    // frontier: unexplored neighbours of explored hexes (positions derived
    // from a neighbour's centre, offset in hex-space via the server radius)
    const frontier = []
    const seen = new Set()
    explored.forEach((h) => {
      NEIGHBOURS.forEach(([dq, dr]) => {
        const key = `${h.q + dq},${h.r + dr}`
        if (visitedKeys.has(key) || seen.has(key)) return
        seen.add(key)
        // approximate the neighbour centre from this hex's latlon
        const R = data.hexRadiusM
        const dx = R * Math.sqrt(3) * (dq + dr / 2)
        const dy = R * 1.5 * dr
        frontier.push({
          lat: h.lat + dy / M_PER_DEG_LAT,
          lon: h.lon + dx / (M_PER_DEG_LAT * Math.cos((h.lat * Math.PI) / 180)),
        })
      })
    })

    // -- FOG OF WAR: one canvas veil, clearings erased (no visible tiling) --
    const center = data.player
      ? [data.player.lat, data.player.lon]
      : explored.length ? hexKeyToLatLon(explored[0]) : [48.8566, 2.3522]
    map.options.fogOrigin = center
    const fog = makeFogLayer(explored, frontier, data.hexRadiusM, mistTile(colour('--raised'), colour('--accent')))

    // -- HISTORY LAYER (full-map mode): past tracks + segment quests --------
    const historyItems = []
    data.tracks.forEach((t) => {
      if (t.points.length > 1) {
        historyItems.push(L.polyline(t.points, { color: '#c8452f', weight: 3.5, opacity: 0.75 }))
      }
    })
    data.segments.forEach((seg) => {
      if (seg.points.length < 2) return
      const color = seg.doneThisWeek ? '#2f7d5b' : '#e0992b'
      const line = L.polyline(seg.points, { color, weight: 5, opacity: 0.9 })
      line.bindPopup(
        `<b>${escapeHtml(seg.name)}</b>${String(seg.distanceKm).replace('.', ',')} km, couru le ` +
        `${new Date(`${seg.date}T12:00:00`).toLocaleDateString('fr-FR')}<br/>` +
        (seg.doneThisWeek ? 'Déjà reparcouru cette semaine.' : 'Reparcours cet itinéraire pour tenir le défi.')
      )
      historyItems.push(line)
    })
    const history = L.layerGroup(historyItems)

    // -- beacons: weekly unexplored targets, always visible -----------------
    ;(data.explorationTargets || []).forEach((t) => {
      L.marker([t.lat, t.lon], { icon: beaconIcon })
        .addTo(map)
        .bindPopup('<b>Terrain inconnu</b>Cours jusqu\'ici pour lever la brume.')
    })

    if (data.player) {
      L.marker([data.player.lat, data.player.lon], { icon: playerIcon })
        .addTo(map)
        .bindPopup('<b>Tu es ici</b>Fin de ta dernière sortie.')
    }

    layersRef.current = { fog, history }
    fog.addTo(map)

    // open on the player and this week's beacons, clear of the panel below
    const targets = (data.explorationTargets || []).map((t) => [t.lat, t.lon])
    if (targets.length) {
      map.fitBounds([center, ...targets], {
        paddingTopLeft: [36, 70], paddingBottomRight: [36, 290], maxZoom: 14,
      })
    } else map.setView(center, 13)
    return () => { map.remove(); mapRef.current = null }
  }, [data])

  // exploration mode ⇄ full map
  useEffect(() => {
    const map = mapRef.current
    const { fog, history } = layersRef.current
    if (!map || !fog) return
    if (showAll) {
      map.removeLayer(fog); history.addTo(map)
    } else {
      history.remove(); map.addLayer(fog)
    }
  }, [showAll])

  if (error) {
    return <div className="body"><p className="notice">La carte n'a pas pu être chargée : {error}</p></div>
  }

  const geoQuest = data?.geoQuests?.[0]
  const beacons = data?.explorationTargets?.length || 0

  return (
    <div className="map-screen">
      <div ref={mapEl} className="map" />
      <div className="map-hud">
        {!data ? <p>Lecture de tes traces…</p> : (
          <>
            <div className="map-head">
              <h1>{data.hexes.length}</h1>
              <button className="btn small quiet" aria-pressed={showAll} onClick={() => setShowAll(!showAll)}>
                <Layers size={17} aria-hidden="true" />{showAll ? 'Brume' : 'Mes traces'}
              </button>
            </div>
            <p className="map-count">
              zones explorées{data.newHexesThisWeek > 0 && `, dont ${data.newHexesThisWeek} cette semaine`}
            </p>
            {data.hexes.length === 0 && !data.pendingActivities && (
              <p>Tout est encore sous la brume. Ta première sortie en lèvera un morceau.</p>
            )}
            {beacons > 0 && !showAll && (
              <p>Cours jusqu'à une balise pour lever la brume autour d'elle.</p>
            )}
            {geoQuest && (
              <>
                <div className="row-label"><span>{questParts(geoQuest.label).goal}</span><b>{geoQuest.progress} sur {geoQuest.target}</b></div>
                <Bar value={geoQuest.progress} max={geoQuest.target} label={geoQuest.label} />
              </>
            )}
            {data.pendingActivities > 0 && <p className="hint">{data.pendingActivities} trace{data.pendingActivities > 1 ? 's' : ''} encore à lire. Rouvre la carte pour continuer.</p>}
            {data.demo && <p className="hint">Traces simulées (essai sans compte).</p>}
          </>
        )}
      </div>
    </div>
  )
}
