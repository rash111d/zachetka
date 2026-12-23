export const MAX_TRIP_DAYS = 30
export const MAX_TRIPS = 10

const validDate = value => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const d = new Date(`${value}T00:00:00.000Z`)
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value
}

export function tripDates(start, end) {
  if (!validDate(start) || !validDate(end)) return null
  if (end < start) return []
  const first = new Date(`${start}T00:00:00.000Z`)
  const last = new Date(`${end}T00:00:00.000Z`)
  const count = Math.round((last - first) / 86400000) + 1
  if (count > MAX_TRIP_DAYS) return null
  return Array.from({ length: count }, (_, i) => new Date(first.getTime() + i * 86400000).toISOString().slice(0, 10))
}

export function currencyOf(country) {
  const currencies = country?.currencies
  if (!currencies || typeof currencies !== 'object') return null
  const codes = Object.keys(currencies).filter(Boolean)
  if (!codes.length) return null
  const own = codes.filter(code => code.toUpperCase().startsWith(String(country.cca2 || '').toUpperCase()))
  return (own.length ? own : codes).sort((a, b) => a.localeCompare(b))[0].toUpperCase()
}

export function toKzt(amount, code, rates) {
  if (!Number.isFinite(Number(amount)) || !code || !rates || typeof rates !== 'object') return null
  if (String(code).toUpperCase() === 'KZT') return Number(Number(amount).toFixed(2))
  const rate = rates[String(code).toLowerCase()]
  if (!Number.isFinite(Number(rate)) || Number(rate) <= 0) return null
  return Number((Number(amount) / Number(rate)).toFixed(2))
}

export function tripBudget({ dailyLocal, days, code, rates, extraKzt = 0 }) {
  if (!Number.isFinite(Number(dailyLocal)) || dailyLocal < 0 || !Number.isInteger(days) || days < 1 ||
      !Number.isFinite(Number(extraKzt)) || extraKzt < 0) return null
  const totalLocal = Number((Number(dailyLocal) * days).toFixed(2))
  const converted = toKzt(totalLocal, code, rates)
  if (converted === null) return null
  return { totalLocal, totalKzt: Number((converted + Number(extraKzt)).toFixed(2)) }
}

export function pickCapital(results, cca2) {
  if (!Array.isArray(results)) return null
  const matches = results.filter(x => String(x.country_code || '').toUpperCase() === String(cca2 || '').toUpperCase())
  const item = matches.find(x => x.feature_code === 'PPLC') || matches[0]
  return item ? { name: item.name, lat: item.latitude, lon: item.longitude } : null
}

export function holidaysInTrip(holidays, dates) {
  if (!Array.isArray(holidays) || !Array.isArray(dates)) return []
  const allowed = new Set(dates)
  const seen = new Set()
  return holidays.filter(h => allowed.has(h.date) && !seen.has(h.date) && seen.add(h.date))
    .map(h => ({ date: h.date, name: h.localName || h.name }))
}

export function splitByForecast(dates, today) {
  const end = new Date(`${today}T00:00:00.000Z`)
  end.setUTCDate(end.getUTCDate() + 15)
  const limit = end.toISOString().slice(0, 10)
  return { forecast: dates.filter(d => d >= today && d <= limit), beyond: dates.filter(d => d > limit || d < today) }
}

export function pluralRu(n, forms) {
  const abs = Math.abs(n) % 100
  const last = abs % 10
  if (abs > 10 && abs < 20) return forms[2]
  if (last > 1 && last < 5) return forms[1]
  if (last === 1) return forms[0]
  return forms[2]
}

export function routeLabel(path) {
  if (!path) return 'Только самолётом'
  if (path.length === 1) return 'Вы уже здесь'
  return `По суше: ${path.length - 1} ${pluralRu(path.length - 1, ['граница', 'границы', 'границ'])}`
}

export function initialTrips() { return { trips: [] } }

export function tripsReducer(state, action) {
  if (!state || !Array.isArray(state.trips)) return state
  if (action.type === 'ADD') {
    const t = action.trip
    const dates = tripDates(t?.start, t?.end)
    if (!t || !t.id || !t.country || !dates?.length || state.trips.length >= MAX_TRIPS ||
      state.trips.some(x => x.id === t.id || (x.country === t.country && x.start === t.start))) return state
    return { ...state, trips: [...state.trips, { ...t, daily: Math.max(0, Number(t.daily) || 0) }].sort((a, b) => a.start.localeCompare(b.start)) }
  }
  if (action.type === 'REMOVE') {
    const next = state.trips.filter(t => t.id !== action.id)
    return next.length === state.trips.length ? state : { ...state, trips: next }
  }
  if (action.type === 'SET_DAILY') {
    if (!Number.isFinite(Number(action.daily)) || Number(action.daily) < 0) return state
    let changed = false
    const trips = state.trips.map(t => {
      if (t.id !== action.id) return t
      changed = true
      return { ...t, daily: Number(action.daily) }
    })
    return changed ? { ...state, trips } : state
  }
  return state
}

export function encodeTrip(trip) {
  const params = new URLSearchParams({ c: trip.country, s: trip.start, e: trip.end, d: String(trip.daily) })
  return `?${params.toString()}`
}

export function decodeTrip(search) {
  const p = new URLSearchParams(search)
  const country = p.get('c'), start = p.get('s'), end = p.get('e'), dailyRaw = p.get('d')
  if (!/^[A-Z]{3}$/.test(country || '') || !tripDates(start, end)?.length) return null
  const daily = Number(dailyRaw)
  return { country, start, end, daily: Number.isFinite(daily) && daily >= 0 ? daily : 0 }
}

// Вариант 11: праздники Казахстана, которые пользователь пропустит дома.
export function getHomeHolidays(holidays, dates) {
  return holidaysInTrip(holidays, dates)
}
