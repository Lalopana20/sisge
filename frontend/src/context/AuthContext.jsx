import { createContext, useContext, useState, useEffect } from 'react'
import api from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [usuario, setUsuario]     = useState(null)
  const [permisos, setPermisos]   = useState({})
  const [modulosVisibles, setModulosVisibles] = useState([])
  const [cargando, setCargando]   = useState(true)

  const limpiarSesion = () => {
    setUsuario(null)
    setPermisos({})
    setModulosVisibles([])
    api.clearToken()
  }

  useEffect(() => {
    api.get('/auth/me')
      .then(({ data }) => {
        // data = { usuario, permisos, modulos_visibles }
        setUsuario(data.usuario)
        setPermisos(data.permisos || {})
        setModulosVisibles(data.modulos_visibles || [])
      })
      .catch(() => limpiarSesion())
      .finally(() => setCargando(false))
  }, [])

  const login = async (username, password) => {
    const { data } = await api.post('/auth/login', { username, password })
    
    api.setToken(data.token)
    setUsuario(data.usuario)
    setPermisos(data.permisos || {})
    setModulosVisibles(data.modulos_visibles || [])
    
    return data.usuario
  }

  const logout = async () => {
    try {
      await api.post('/auth/logout')
    } catch (err) {
      console.error('Error al cerrar sesión:', err)
    }
    limpiarSesion()
  }

  // Helper para verificar permisos
  const tienePermiso = (modulo, accion = 'ver') => {
    if (!usuario) return false
    if (usuario.rol === 'admin') return true
    return permisos[modulo]?.[accion] || false
  }

  // Helper para verificar si puede ver un módulo
  const puedeVerModulo = (modulo) => {
    if (!usuario) return false
    if (usuario.rol === 'admin') return true
    return modulosVisibles.includes(modulo)
  }

  return (
    <AuthContext.Provider value={{ 
      usuario, 
      permisos, 
      modulosVisibles,
      cargando, 
      login, 
      logout,
      tienePermiso,
      puedeVerModulo,
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
