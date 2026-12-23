const memory = new Map()
export async function cachedJson(key, url, ttl) {
  const now = Date.now()
  const saved = memory.get(key)
  if (saved && now - saved.time < ttl) return saved.value
  const response = await fetch(url)
  if (!response.ok) throw new Error(response.status === 404 ? 'Данные не найдены (404)' : `Ошибка сервиса (${response.status})`)
  const value = await response.json()
  memory.set(key, { time: now, value })
  return value
}
export const clearApiCache = () => memory.clear()
export const TTL = { forecast: 30 * 60 * 1000, daily: 24 * 60 * 60 * 1000 }
