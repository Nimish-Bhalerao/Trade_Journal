const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')

export class ApiError extends Error {
  constructor(message, { status = 0, fieldErrors = null, isNetwork = false } = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.fieldErrors = fieldErrors
    this.isNetwork = isNetwork
  }
}

function buildQuery(params = {}) {
  const sp = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      sp.set(key, String(value))
    }
  })
  const qs = sp.toString()
  return qs ? `?${qs}` : ''
}

async function request(path, options = {}) {
  const url = `${API_BASE}${path}`
  let response
  try {
    response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    })
  } catch (err) {
    throw new ApiError(
      'Unable to reach the Trade Journal backend at localhost:8080.',
      { status: 0, isNetwork: true, cause: err },
    )
  }

  if (response.status === 204) {
    return null
  }

  const contentType = response.headers.get('content-type') || ''
  const data = contentType.includes('application/json')
    ? await response.json().catch(() => null)
    : await response.text().catch(() => null)

  if (!response.ok) {
    const isProxyOffline =
      (response.status === 502 || response.status === 504) &&
      (!data || (typeof data === 'string' && !data.trim()))
    if (isProxyOffline) {
      throw new ApiError(
        'Backend API is offline on localhost:8080. Start the Spring Boot backend first.',
        { status: response.status, isNetwork: true },
      )
    }
    const message =
      (data && typeof data === 'object' && data.message) ||
      `Request failed with HTTP ${response.status}`
    const fieldErrors =
      data && typeof data === 'object' && data.field_errors ? data.field_errors : null
    throw new ApiError(message, { status: response.status, fieldErrors })
  }

  return data
}

export const tradesApi = {
  list(params = {}) {
    return request(`/api/trades${buildQuery(params)}`)
  },
  async listAll(params = {}) {
    const first = await this.list({ ...params, page: 0, size: 100 })
    const items = [...(first?.content || [])]
    const totalPages = first?.total_pages || 1
    if (totalPages > 1) {
      const restPages = Array.from({ length: totalPages - 1 }, (_, i) =>
        this.list({ ...params, page: i + 1, size: 100 }),
      )
      const restResults = await Promise.all(restPages)
      for (const res of restResults) {
        if (res?.content) items.push(...res.content)
      }
    }
    return items
  },
  summary(params = {}) {
    return request(`/api/trades/summary${buildQuery(params)}`)
  },
  getById(tradeId) {
    return request(`/api/trades/${tradeId}`)
  },
  create(payload, validateSymbol = false) {
    const qs = validateSymbol ? '?validate_symbol=true' : ''
    return request(`/api/trades${qs}`, {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },
  update(tradeId, payload, validateSymbol = false) {
    const qs = validateSymbol ? '?validate_symbol=true' : ''
    return request(`/api/trades/${tradeId}${qs}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    })
  },
  close(tradeId, payload) {
    return request(`/api/trades/${tradeId}/close`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    })
  },
  remove(tradeId) {
    return request(`/api/trades/${tradeId}`, {
      method: 'DELETE',
    })
  },
}

export const symbolsApi = {
  search(q = '', segment = '', limit = 20) {
    return request(`/api/symbols/search${buildQuery({ q, segment, limit })}`)
  },
  get(symbol, segment = '') {
    return request(`/api/symbols/${encodeURIComponent(symbol)}${buildQuery({ segment })}`)
  },
  refresh() {
    return request('/api/symbols/refresh', {
      method: 'POST',
    })
  },
}
