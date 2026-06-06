const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080'

function getToken(): string | null {
  if (typeof window === 'undefined') return null
  return localStorage.getItem('routeiq_token')
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken()
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  }

  const res = await fetch(`${API}${path}`, { ...options, headers })

  if (res.status === 401) {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('routeiq_token')
      localStorage.removeItem('routeiq_user')
      window.location.href = '/login'
    }
    throw new Error('Unauthorized')
  }

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }))
    throw new Error(err.error || 'Request failed')
  }

  return res.json()
}

export const api = {
  auth: {
    login: (email: string, password: string) =>
      request<{ token: string; user: { id: string; email: string; name: string } }>(
        '/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }
      ),
    register: (email: string, password: string, name: string) =>
      request<{ token: string; user: { id: string; email: string; name: string } }>(
        '/auth/register', { method: 'POST', body: JSON.stringify({ email, password, name }) }
      ),
  },
  vehicles: {
    list: () => request<import('@/types').Vehicle[]>('/api/vehicles'),
    create: (name: string, cls: import('@/types').VehicleClass) =>
      request<import('@/types').Vehicle>('/api/vehicles', {
        method: 'POST',
        body: JSON.stringify({ name, class: cls }),
      }),
    delete: (id: string) => request<{ deleted: string }>(`/api/vehicles/${id}`, { method: 'DELETE' }),
  },
  routes: {
    optimize: (vehicle_id: string, waypoints: import('@/types').Waypoint[]) =>
      request<import('@/types').OptimizeResponse>('/api/routes/optimize', {
        method: 'POST',
        body: JSON.stringify({ vehicle_id, waypoints }),
      }),
    get: (id: string) => request<import('@/types').OptimizeResponse>(`/api/routes/${id}`),
  },
  history: {
    list: () => request<import('@/types').OptimizationRun[]>('/api/history'),
  },
  reports: {
    all: () => request<import('@/types').VehicleReport[]>('/api/reports/vehicles'),
    vehicle: (id: string) => request<import('@/types').VehicleReport>(`/api/reports/vehicle/${id}`),
  },
}

export function createSSEConnection(
  runId: string,
  onMessage: (data: import('@/types').PositionUpdate) => void,
  onDone: () => void,
  onError: () => void
): EventSource {
  const token = getToken()
  const url = `${API}/live/stream/${runId}?token=${token}`

  // Note: EventSource doesn't support custom headers; token via query param
  // In production, use a signed short-lived token instead
  const es = new EventSource(url)

  es.onmessage = (e) => {
    try {
      const data = JSON.parse(e.data)
      if (data.type === 'connected') return
      onMessage(data as import('@/types').PositionUpdate)
      if (data.done) {
        es.close()
        onDone()
      }
    } catch {
      // ignore parse errors
    }
  }

  es.onerror = () => {
    es.close()
    onError()
  }

  return es
}
