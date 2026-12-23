// Оценка погодного дня: 0–100, чем выше, тем комфортнее.
export function dayScore({ temperature = 20, precipitation = 0, sunshine = 8, wind = 10 } = {}) {
  let score = 100
  if (temperature < 10) score -= (10 - temperature) * 2.5
  if (temperature > 28) score -= (temperature - 28) * 2
  score -= Math.min(precipitation, 100) * 0.35
  score -= Math.max(0, 5 - sunshine) * 4
  score -= Math.max(0, wind - 20) * 0.8
  return Math.max(0, Math.min(100, Math.round(score)))
}

export function weatherLabel(score) {
  if (score >= 80) return 'Отличная погода'
  if (score >= 60) return 'Хороший день'
  if (score >= 40) return 'Переменная погода'
  return 'Лучше подготовиться'
}
