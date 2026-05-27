import axios from 'axios'

let authToken = null
const listeners = []

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,
})

api.setToken = (token) => {
  authToken = token
  listeners.forEach(fn => fn(token))
}

api.clearToken = () => {
  authToken = null
  listeners.forEach(fn => fn(null))
}

api.onTokenChange = (fn) => {
  listeners.push(fn)
  return () => {
    const idx = listeners.indexOf(fn)
    if (idx >= 0) listeners.splice(idx, 1)
  }
}

api.interceptors.request.use((config) => {
  if (authToken) {
    config.headers.Authorization = `Bearer ${authToken}`
  }
  return config
})

let mostrarNotificacion = null
export function setNotificacionHandler(handler) {
  mostrarNotificacion = handler
}

api.interceptors.response.use(
  (response) => {
    // Unificar formato: si response.data es { success: true, data: ... },
    // devolver response.data.data como el cuerpo de la respuesta
    if (response.data && typeof response.data === 'object' && 'success' in response.data && 'data' in response.data) {
      response.data = response.data.data
    }
    return response
  },
  (error) => {
    const status = error.response?.status
    const url = error.config?.url || ''
    const esRutaAuth = url.includes('/auth/login') || url.includes('/auth/me')

    if (error.message === 'Network Error') {
      if (mostrarNotificacion) mostrarNotificacion('error', 'Sin conexión al servidor', 'Verifica que el backend esté en ejecución (puerto 3000).')
    } else if (error.code === 'ECONNABORTED') {
      if (mostrarNotificacion) mostrarNotificacion('warning', 'Tiempo de espera agotado', 'La operación tardó demasiado. Intenta de nuevo.')
    } else if (status === 401 && !esRutaAuth) {
      if (mostrarNotificacion) mostrarNotificacion('warning', 'Sesión expirada', 'Tu sesión ha expirado. Serás redirigido al login.')
      setTimeout(() => { window.location.href = '/login' }, 1000)
    }

    return Promise.reject(error)
  }
)

export default api
