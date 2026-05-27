import { Routes, Route, Navigate } from 'react-router-dom'
import { Spin } from 'antd'
import { useAuth } from './context/AuthContext'
import MainLayout from './components/Layout/MainLayout'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Categorias from './pages/Categorias'
import Productos from './pages/Productos'
import Movimientos from './pages/Movimientos'
import Historial from './pages/Historial'
import Reportes from './pages/Reportes'
import Usuarios from './pages/Usuarios'
import Auditoria from './pages/Auditoria'
import Ubicaciones from './pages/Ubicaciones'
import api, { setNotificacionHandler } from './services/api'
import notify from './utils/notify'

// Protege rutas: valida token al cargar y redirige si no hay sesión
function PrivateRoute({ children }) {
  const { usuario, cargando } = useAuth()
  if (cargando) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>
        <Spin size="large" />
      </div>
    )
  }
  return usuario ? children : <Navigate to="/login" replace />
}

function AdminRoute({ children }) {
  const { usuario, cargando } = useAuth()
  if (cargando) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>
        <Spin size="large" />
      </div>
    )
  }
  return usuario?.rol === 'admin' ? children : <Navigate to="/dashboard" replace />
}

// Registrar handler para notificaciones globales del interceptor API
setNotificacionHandler((tipo, titulo, descripcion) => {
  notify[tipo]?.(titulo, descripcion)
})

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        path="/"
        element={
          <PrivateRoute>
            <MainLayout />
          </PrivateRoute>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard"    element={<Dashboard />} />
        <Route path="categorias"   element={<Categorias />} />
        <Route path="productos"    element={<Productos />} />
        <Route path="movimientos"  element={<Movimientos />} />
        <Route path="historial"    element={<Historial />} />
        <Route path="reportes"     element={<Reportes />} />
        <Route path="ubicaciones"  element={<Ubicaciones />} />
        <Route path="usuarios" element={
          <AdminRoute><Usuarios /></AdminRoute>
        } />
        <Route path="auditoria" element={
          <AdminRoute><Auditoria /></AdminRoute>
        } />
      </Route>
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  )
}

