import { useEffect, useState } from 'react'
import { Form, Select, InputNumber, Input, Button, Card,
         Alert, Descriptions, Tag, Typography, Space, Divider } from 'antd'
import { SwapOutlined, CheckCircleOutlined } from '@ant-design/icons'
import api from '../services/api'
import { getApiError } from '../utils/apiError'
import notify from '../utils/notify'

const { Title, Text } = Typography

const tipoOpciones = [
  { value: 'ENTRADA',    label: '🟢 ENTRADA — ingreso de mercancía' },
  { value: 'SALIDA',     label: '🔴 SALIDA — despacho a técnico/obra' },
  { value: 'DEVOLUCION', label: '🔵 DEVOLUCIÓN — material devuelto' },
  { value: 'AJUSTE',     label: '🟠 AJUSTE — corrección de inventario' },
]

export default function Movimientos() {
  const [productos,  setProductos]  = useState([])
  const [tecnicos,   setTecnicos]   = useState([])
  const [producto,   setProducto]   = useState(null)
  const [resultado,  setResultado]  = useState(null)
  const [loading,    setLoading]    = useState(false)
  const [error,      setError]      = useState(null)
  const [tipo,       setTipo]       = useState(null)
  const [form]                      = Form.useForm()

  useEffect(() => {
    api.get('/productos')
      .then(r => setProductos(r.data))
      .catch(() => notify.msg.error('No se pudieron cargar los productos'))
    api.get('/auth/usuarios')
      .then(r => setTecnicos(r.data))
      .catch(() => notify.msg.error('No se pudieron cargar los técnicos'))
  }, [])

  const onProductoChange = (id) => {
    const p = productos.find(x => x.id === id)
    setProducto(p || null)
  }

  const onFinish = async (valores) => {
    const prod = productos.find((p) => p.id === valores.id_producto)

    if (valores.tipo === 'SALIDA' && prod && valores.cantidad > prod.stock_actual) {
      const ok = await notify.confirm({
        title: 'Stock insuficiente',
        content: `Solo hay ${prod.stock_actual} ${prod.unidad_medida}. ¿Registrar salida de ${valores.cantidad} de todas formas?`,
        okText: 'Continuar',
        tipo: 'warning',
      })
      if (!ok) return
    }

    setLoading(true)
    setError(null)
    setResultado(null)
    try {
      const { data } = await api.post('/movimientos', valores)
      setResultado(data)
      notify.success(
        'Movimiento registrado',
        `${data.tipo}: ${data.cantidad} × ${data.producto} — stock nuevo: ${data.stock_nuevo}`
      )
      form.resetFields()
      setProducto(null)
      setTipo(null)
      const r = await api.get('/productos')
      setProductos(r.data)
    } catch (err) {
      const msg = getApiError(err, 'Error al registrar movimiento')
      setError(msg)
      notify.error('Movimiento rechazado', msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <Title level={3} style={{ marginBottom: 24 }}>Registrar Movimiento</Title>

      <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
        {/* Formulario */}
        <Card style={{ flex: 1, minWidth: 340, borderRadius: 8 }}>
          {error && <Alert message={error} type="error" showIcon style={{ marginBottom: 16 }} />}

          <Form form={form} layout="vertical" onFinish={onFinish} size="large">
            <Form.Item name="id_producto" label="Producto"
                       rules={[{ required: true, message: 'Selecciona un producto' }]}>
              <Select showSearch placeholder="Buscar producto..."
                      optionFilterProp="children" onChange={onProductoChange}>
                {productos.map(p => (
                  <Select.Option key={p.id} value={p.id}>
                    {p.nombre} — <Text type="secondary">{p.categoria}</Text>
                    {' '}(<strong>{p.stock_actual} {p.unidad_medida}</strong>)
                  </Select.Option>
                ))}
              </Select>
            </Form.Item>

            <Form.Item name="tipo" label="Tipo de movimiento"
                       rules={[{ required: true, message: 'Selecciona el tipo' }]}>
              <Select placeholder="Seleccionar tipo" onChange={v => setTipo(v)}>
                {tipoOpciones.map(o => (
                  <Select.Option key={o.value} value={o.value}>{o.label}</Select.Option>
                ))}
              </Select>
            </Form.Item>

            <Form.Item name="cantidad" label={tipo === 'AJUSTE' ? 'Nuevo stock (cantidad final)' : 'Cantidad'}
                       rules={[{ required: true, message: 'Ingresa la cantidad' }]}>
              <InputNumber min={0.01} step={1} style={{ width: '100%' }}
                           placeholder={tipo === 'AJUSTE' ? 'Stock final deseado' : 'Cantidad a mover'} />
            </Form.Item>

            <Form.Item name="motivo" label="Motivo">
              <Input placeholder="Ej: Compra a proveedor, Trabajo OT-001..." />
            </Form.Item>

            <Form.Item name="referencia_doc" label="N° Documento / Referencia">
              <Input placeholder="Ej: OC-2024-045, Guía #123..." />
            </Form.Item>

            {(tipo === 'SALIDA' || tipo === 'DEVOLUCION') && (
              <Form.Item name="id_tecnico" label="Técnico asignado">
                <Select placeholder="Seleccionar técnico" allowClear>
                  {tecnicos.map(t => (
                    <Select.Option key={t.id} value={t.id}>{t.nombre}</Select.Option>
                  ))}
                </Select>
              </Form.Item>
            )}

            {tipo === 'SALIDA' && (
              <Form.Item name="id_orden_trabajo" label="Orden de Trabajo">
                <Input placeholder="Ej: OT-2024-001" />
              </Form.Item>
            )}

            <Form.Item name="observaciones" label="Observaciones">
              <Input.TextArea rows={2} />
            </Form.Item>

            <Button type="primary" htmlType="submit" block loading={loading}
                    icon={<SwapOutlined />} style={{ height: 44 }}>
              Registrar movimiento
            </Button>
          </Form>
        </Card>

        {/* Panel derecho: info del producto + resultado */}
        <div style={{ width: 300 }}>
          {producto && (
            <Card title="Stock actual" style={{ borderRadius: 8, marginBottom: 16 }}>
              <Descriptions column={1} size="small">
                <Descriptions.Item label="Producto">{producto.nombre}</Descriptions.Item>
                <Descriptions.Item label="Categoría">
                  <Tag color="blue">{producto.categoria}</Tag>
                </Descriptions.Item>
                <Descriptions.Item label="Stock actual">
                  <Text strong style={{
                    color: producto.stock_actual <= producto.stock_minimo ? '#ff4d4f' : '#52c41a',
                    fontSize: 20,
                  }}>
                    {producto.stock_actual} {producto.unidad_medida}
                  </Text>
                </Descriptions.Item>
                <Descriptions.Item label="Stock mínimo">{producto.stock_minimo}</Descriptions.Item>
              </Descriptions>
            </Card>
          )}

          {resultado && (
            <Card style={{ borderRadius: 8, borderColor: '#52c41a' }}>
              <Space direction="vertical" style={{ width: '100%' }}>
                <Text strong style={{ color: '#52c41a', fontSize: 16 }}>
                  <CheckCircleOutlined /> Movimiento registrado
                </Text>
                <Divider style={{ margin: '8px 0' }} />
                <Text>Producto: <strong>{resultado.producto}</strong></Text>
                <Text>Tipo: {resultado.tipo}</Text>
                <Text>Cantidad: <strong>{resultado.cantidad}</strong></Text>
                <Text>Stock anterior: {resultado.stock_anterior}</Text>
                <Text>Stock nuevo: <strong style={{ color: '#1890ff', fontSize: 16 }}>
                  {resultado.stock_nuevo}
                </strong></Text>
              </Space>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
