import { Navigate } from 'react-router-dom';
import { Result, Button } from 'antd';
import { useAuth } from '../context/AuthContext';

/**
 * Componente para proteger rutas según permisos
 */
export default function ProtectedRoute({ children, modulo, accion = 'ver' }) {
  const { usuario, tienePermiso, cargando } = useAuth();

  if (cargando) {
    return <div style={{ padding: 24, textAlign: 'center' }}>Cargando...</div>;
  }

  if (!usuario) {
    return <Navigate to="/login" replace />;
  }

  // Si no se especifica módulo, solo verifica autenticación
  if (!modulo) {
    return children;
  }

  // Verificar permiso específico
  if (!tienePermiso(modulo, accion)) {
    return (
      <Result
        status="403"
        title="Acceso Denegado"
        subTitle={`No tienes permisos para ${accion === 'ver' ? 'ver' : 'acceder a'} este módulo.`}
        extra={
          <Button type="primary" onClick={() => window.history.back()}>
            Volver
          </Button>
        }
      />
    );
  }

  return children;
}
