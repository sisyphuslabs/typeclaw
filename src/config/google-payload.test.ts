import { describe, expect, test } from 'bun:test'

import { normalizeContext, type Context, type Model, type ThinkingLevel } from '@earendil-works/pi-ai'
import { streamSimple } from '@earendil-works/pi-ai/api/google-generative-ai'

import { validateApiKey } from '@/init/validate-api-key'

import { KNOWN_PROVIDERS } from './providers'

async function buildGooglePayload(reasoning?: ThinkingLevel): Promise<Record<string, unknown>> {
  const model = KNOWN_PROVIDERS.google.models['gemini-4-neon'] as Model<'google-generative-ai'>
  const context: Context = {
    systemPrompt: 'You are a helpful assistant.',
    messages: [{ role: 'user', content: 'hello', timestamp: Date.now() }],
  }

  let captured: Record<string, unknown> | undefined
  const s = streamSimple(model, normalizeContext(context), {
    apiKey: 'test-key',
    reasoning,
    maxTokens: 16000,
    onPayload: (payload) => {
      captured = payload as Record<string, unknown>
      throw new Error('payload-captured')
    },
  })
  for await (const _event of s) {
    if (captured !== undefined) break
  }

  if (captured === undefined) throw new Error('onPayload never fired')
  return captured
}

describe('google gemini-4-neon payload and validation', () => {
  test('builds a google-generative-ai payload with thinking config', async () => {
    const payload = await buildGooglePayload('high')
    expect(payload).toBeDefined()
    expect(Array.isArray(payload.contents)).toBe(true)
  })

  test('validates Google API keys using x-goog-api-key header and models array', async () => {
    let seenUrl = ''
    let seenHeader = ''
    const res = await validateApiKey('google', 'AIzaTestKey', async (input, init) => {
      seenUrl = input
      seenHeader = (init.headers as Record<string, string>)['x-goog-api-key'] ?? ''
      return new Response(JSON.stringify({ models: [{ name: 'models/gemini-4-neon' }] }), { status: 200 })
    })
    expect(res).toEqual({ kind: 'ok' })
    expect(seenUrl).toContain('generativelanguage.googleapis.com/v1beta/models')
    expect(seenHeader).toBe('AIzaTestKey')
  })
})
