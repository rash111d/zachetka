import { it, expect } from 'vitest'
import { dayScore, weatherLabel } from '../lib/weekend'
it('scores comfortable day highly',()=>expect(dayScore({temperature:22,precipitation:0,sunshine:9,wind:5})).toBeGreaterThan(80))
it('reduces score for rain',()=>expect(dayScore({temperature:22,precipitation:90,sunshine:9,wind:5})).toBeLessThan(dayScore({temperature:22,precipitation:0,sunshine:9,wind:5})))
it('keeps score in range',()=>expect(dayScore({temperature:-20,precipitation:100,sunshine:0,wind:90})).toBeGreaterThanOrEqual(0))
it('labels good score',()=>expect(weatherLabel(90)).toBe('Отличная погода'))