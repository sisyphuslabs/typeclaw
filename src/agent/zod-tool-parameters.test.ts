import { describe, expect, test } from 'bun:test'

import { z } from 'zod'

import { probeSchema } from '@/watches/store'

import { zodToToolParameters } from './plugin-tools'

describe('zodToToolParameters', () => {
  test('inlines local $defs and breaks recursive z.json() ref cycles for Gemini compatibility', () => {
    const params = zodToToolParameters(
      z.object({
        action: z.enum(['create', 'list']),
        probe: probeSchema.optional(),
      }),
    ) as Record<string, unknown>

    const serialized = JSON.stringify(params)
    expect(params.$defs).toBeUndefined()
    expect(serialized).not.toContain('"$ref"')
    expect(serialized).not.toContain('#/$defs/')
    expect(serialized).toContain('"bundled"')
    expect(serialized).toContain('"target"')
  })
})
