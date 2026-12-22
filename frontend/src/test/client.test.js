import { describe, expect, it, vi } from 'vitest'
import { symbolsApi } from '../api/client'

describe('api client proxy vs backend error handling', () => {
  it('treats empty 502 proxy response as offline backend error', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('', { status: 502, headers: { 'content-type': 'text/plain' } })),
    )

    await expect(symbolsApi.search('NIFTY', 'FNO')).rejects.toMatchObject({
      status: 502,
      isNetwork: true,
      message: 'Backend API is offline on localhost:8080. Start the Spring Boot backend first.',
    })
  })

  it('preserves structured backend JSON error message on 502', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({ status: 502, message: 'Failed to fetch symbol master from NSE API' }),
          { status: 502, headers: { 'content-type': 'application/json' } },
        ),
      ),
    )

    await expect(symbolsApi.search('NIFTY', 'FNO')).rejects.toMatchObject({
      status: 502,
      isNetwork: false,
      message: 'Failed to fetch symbol master from NSE API',
    })
  })
})
