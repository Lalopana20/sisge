import { useAuth } from '../context/AuthContext';

export function usePermisos() {
  const { usuario, permisos, tienePermiso, puedeVerModulo } = useAuth();

  const esAdmin = usuario?.rol === 'admin';
  const esSupervisor = usuario?.rol === 'supervisor';
  const esOperario = usuario?.rol === 'operario';

  const puedeEditar = (modulo) => tienePermiso(modulo, 'editar');
  const puedeEliminar = (modulo) => tienePermiso(modulo, 'eliminar');

  return {
    usuario,
    permisos,
    esAdmin,
    esSupervisor,
    esOperario,
    tienePermiso,
    puedeVerModulo,
    puedeEditar,
    puedeEliminar,
  };
}
