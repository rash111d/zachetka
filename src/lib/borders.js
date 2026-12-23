// Граф сухопутных границ. Список можно расширять данными из world-countries.
export function buildGraph(countries) {
  const graph = {}
  for (const country of countries || []) {
    const code = country.cca3
    graph[code] = Array.isArray(country.borders) ? country.borders.filter(Boolean) : []
  }
  return graph
}

export function shortestPath(graph, start, end) {
  if (!graph || !start || !end || !Object.hasOwn(graph, start) || !Object.hasOwn(graph, end)) return null
  if (start === end) return [start]
  const queue = [[start]]
  const visited = new Set([start])
  while (queue.length) {
    const path = queue.shift()
    for (const next of graph[path.at(-1)] || []) {
      if (visited.has(next)) continue
      const candidate = [...path, next]
      if (next === end) return candidate
      visited.add(next)
      queue.push(candidate)
    }
  }
  return null
}
