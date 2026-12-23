import { it, expect } from 'vitest'
import { buildGraph, shortestPath } from '../lib/borders'
it('builds graph',()=>expect(buildGraph([{cca3:'A',borders:['B']},{cca3:'B',borders:[]}])).toEqual({A:['B'],B:[]}))
it('finds shortest path',()=>expect(shortestPath({A:['B','C'],B:['D'],C:['D'],D:[]},'A','D')).toEqual(['A','B','D']))
it('returns same node',()=>expect(shortestPath({A:[]},'A','A')).toEqual(['A']))
it('returns null if disconnected',()=>expect(shortestPath({A:[],B:[]},'A','B')).toBeNull())