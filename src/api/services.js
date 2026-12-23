import { cachedJson, TTL } from './cache'
import { currencyOf, pickCapital } from '../lib/trip'

export async function loadCapital(country) {
  const name = country.capital?.[0]
  if (!name) throw new Error('Столица не указана')
  const data = await cachedJson(`geo-${country.cca3}`, `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=10&language=en&format=json`, TTL.daily)
  const capital = pickCapital(data.results, country.cca2)
  if (!capital) throw new Error('Не удалось определить координаты столицы')
  return capital
}
export async function loadForecast(capital, start, end) {
  const key = `forecast-${capital.lat}-${capital.lon}-${start}-${end}`
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${capital.lat}&longitude=${capital.lon}&daily=temperature_2m_max,precipitation_probability_max,sunshine_duration,wind_speed_10m_max&timezone=auto&start_date=${start}&end_date=${end}`
  return cachedJson(key, url, TTL.forecast)
}
export async function loadHolidays(code, year) {
  return cachedJson(`holidays-${code}-${year}`, `https://date.nager.at/api/v3/PublicHolidays/${year}/${code}`, TTL.daily)
}
export async function loadRates() {
  return cachedJson('rates-kzt', 'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/kzt.json', TTL.daily)
}
export async function loadTrip(country, dates) {
  const independent = await Promise.allSettled([
    loadCapital(country),
    loadHolidays(country.cca2, dates[0].slice(0, 4)),
    loadHolidays('KZ', dates[0].slice(0, 4)),
    loadRates()
  ])
  const [capitalResult, holidaysResult, homeResult, ratesResult] = independent
  let forecastResult = { status: 'rejected', reason: new Error('Нет координат столицы') }
  if (capitalResult.status === 'fulfilled') {
    forecastResult = await Promise.allSettled([loadForecast(capitalResult.value, dates[0], dates.at(-1))]).then(x => x[0])
  }
  return {
    capital: capitalResult,
    holidays: holidaysResult,
    homeHolidays: homeResult,
    rates: ratesResult,
    forecast: forecastResult,
    currency: currencyOf(country)
  }
}