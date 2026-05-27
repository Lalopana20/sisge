import { useEffect, useState } from 'react'
import {
  Table, Button, Modal, Form, Input, Select, Space,
  Typography, Tag,
} from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined, UserOutlined } from '@ant-design/icons'
import api from '../services/api'
import { getApiError } from '../utils/apiError'
import notify from '../utils/notify'
import BackendStatusBanner from '../components/BackendStatusBanner'

const { Title } = Typography

const rolTag = {
  admin:      <Tag color="red">Administrador</Tag>,
  supervisor: <Tag color="blue">Supervisor</Tag>,
  operario:   <Tag color="green">Operario</Tag>,
}

export default function Usuarios() {
  const [data, setData]       = useState([])
  const [loading, setLoading] = useState(false)
  const [modal, setModal]     = useState(false)
  const [editando, setEditando] = useState(null)
  const [form] = Form.useForm()

  const cargar = async () => {
    setLoading(true)
    try {
      const r = await api.get('/usuarios')
      setData(r.data)
    } catch (err) {
      notify.error('Error al cargar', getApiError(err, 'No tienes permiso o el servidor no responde'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { cargar() }, [])

  const abrirModal = (registro = null) => {
    setEditando(registro)
    form.setFieldsValue(registro
      ? { nombre: registro.nombre, username: registro.username, email: registro.email, rol: registro.rol }
      : { nombre: '', username: '', email: '', password: '', rol: 'operario' })
    setModal(true)
  }

  const guardar = async (valores) => {
    try {
      if (editando) {
        const body = { nombre: valores.nombre, username: valores.username, email: valores.email || null, rol: valores.rol }
        if (valores.password) body.password = valores.password
        await api.put(`/usuarios/${editando.id}`, body)
        notify.success('Usuario actualizado', `${valores.nombre} guardado correctamente`)
      } else {
        await api.post('/usuarios', valores)
        notify.success('Usuario creado', `${valores.nombre} registrado en el sistema`)
      }
      setModal(false)
      cargar()
    } catch (err) {
      notify.error('Error al guardar', getApiError(err, 'No se pudo guardar el usuario'))
    }
  }

  const eliminar = async (registro) => {
    const identificador = registro.email || registro.username || registro.nombre;  // ✅ Usar username si no hay email
    const ok = await notify.confirm({
      title: '¿Eliminar usuario?',
      content: `Se eliminará a "${registro.nombre}" (${identificador}). Esta acción no se puede deshacer.`,
      okText: 'Sí, eliminar',
      tipo: 'danger',
    })
    if (!ok) return
    try {
      await api.delete(`/usuarios/${registro.id}`)
      notify.success('Usuario eliminado', `${registro.nombre} fue eliminado`)
      cargar()
    } catch (err) {
      notify.error('No se puede eliminar', getApiError(err, 'El usuario tiene registros asociados o es el último administrador'))
    }
  }

  const columnas = [
    { title: '#', dataIndex: 'id', key: 'id', width: 60 },
    { title: 'Nombre', dataIndex: 'nombre', key: 'nombre' },
    { title: 'Usuario', dataIndex: 'username', key: 'username' },
    { title: 'Email', dataIndex: 'email', key: 'email' },
    { title: 'Rol', dataIndex: 'rol', key: 'rol', render: (v) => rolTag[v] || v },
    {
      title: 'Acciones', key: 'acciones', width: 120,
      render: (_, r) => (
        <Space>
          <Button size="small" icon={<EditOutlined />} onClick={() => abrirModal(r)} />
          <Button size="small" danger icon={<DeleteOutlined />} onClick={() => eliminar(r)} />
        </Space>
      ),
    },
  ]

  return (
    <div>
      <BackendStatusBanner />
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <Title level={3} style={{ margin: 0 }}>
          <UserOutlined /> Gestión de usuarios
        </Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => abrirModal()}>
          Nuevo usuario
        </Button>
      </div>

      <Table dataSource={data} columns={columnas} rowKey="id"
             loading={loading} bordered size="middle" />

      <Modal
        title={editando ? 'Editar usuario' : 'Nuevo usuario'}
        open={modal}
        onCancel={() => setModal(false)}
        onOk={() => form.submit()}
        okText="Guardar"
        width={480}
      >
        <Form form={form} layout="vertical" onFinish={guardar} style={{ marginTop: 16 }}>
          <Form.Item name="nombre" label="Nombre completo"
                     rules={[{ required: true, message: 'Obligatorio' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="username" label="Nombre de usuario"
                     rules={[{ required: true, message: 'Obligatorio' },
                             { min: 3, message: 'Mínimo 3 caracteres' },
                             { pattern: /^[a-z0-9]+$/, message: 'Solo letras minúsculas y números, sin espacios' }]}>
            <Input autoComplete="off" placeholder="Ej: fernando, omar, santiago" />
          </Form.Item>
          <Form.Item name="email" label="Email (opcional)">
            <Input type="email" />
          </Form.Item>
          <Form.Item name="password" label={editando ? 'Nueva contraseña (opcional)' : 'Contraseña'}
                     rules={editando ? [] : [{ required: true, min: 6, message: 'Mínimo 6 caracteres' }]}>
            <Input.Password placeholder={editando ? 'Dejar vacío para no cambiar' : ''} />
          </Form.Item>
          <Form.Item name="rol" label="Rol / Permiso"
                     rules={[{ required: true, message: 'Selecciona un rol' }]}>
            <Select>
              <Select.Option value="admin">Administrador — control total</Select.Option>
              <Select.Option value="supervisor">Supervisor — catálogo sin eliminar</Select.Option>
              <Select.Option value="operario">Operario — movimientos y consultas</Select.Option>
            </Select>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
