import { useState, useEffect, useRef, useCallback } from 'react';
import {
  Row, Col, Card, Statistic, Table, Tag, Spin, Alert, Typography,
} from 'antd';
import {
  AppstoreOutlined,
  SwapOutlined,
  WarningOutlined,
  ExperimentOutlined,
  ToolOutlined,
  ShoppingCartOutlined,
  ArrowUpOutlined,
  ArrowDownOutlined,
} from '@ant-design/icons';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell,
} from 'recharts';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import BackendStatusBanner from '../components/BackendStatusBanner';
import SisgeLogo from '../components/SisgeLogo';
import dayjs from 'dayjs';

const { Title, Text } = Typography;

const TIPOS_MOVIMIENTO = {
  ENTRADA: { label: 'Entrada', color: 'green' },
  SALIDA: { label: 'Salida', color: 'red' },
  DEVOLUCION: { label: 'Devolución', color: 'blue' },
  AJUSTE: { label: 'Ajuste', color: 'orange' },
};

const COL_PIE = ['#52c41a', '#ff4d4f', '#1890ff', '#faad14'];

const STAT_GRADIENTS = {
  productos: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
  movimientos: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
  stock_bajo: 'linear-gradient(135deg, #f5576c 0%, #ff6b6b 100%)',
  alertas: 'linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)',
  ubicaciones: 'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)',
  devoluciones: 'linear-gradient(135deg, #89f7fe 0%, #66a6ff 100%)',
};

function AnimatedCounter({ value, duration = 1500 }) {
  const [display, setDisplay] = useState(0);
  const ref = useRef(null);
  const startTime = useRef(null);

  const animate = useCallback((timestamp) => {
    if (!startTime.current) startTime.current = timestamp;
    const progress = Math.min((timestamp - startTime.current) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    setDisplay(Math.floor(eased * value));
    if (progress < 1) {
      ref.current = requestAnimationFrame(animate);
    }
  }, [value, duration]);

  useEffect(() => {
    if (value > 0) {
      startTime.current = null;
      ref.current = requestAnimationFrame(animate);
    } else {
      setDisplay(0);
    }
    return () => { if (ref.current) cancelAnimationFrame(ref.current); };
  }, [value, animate]);

  return <span>{display.toLocaleString()}</span>;
}

function StatCard({ title, value, icon, gradient, suffix, onClick, loading }) {
  return (
    <Card
      className="stat-card-moderno"
      style={{ background: gradient, border: 'none', cursor: onClick ? 'pointer' : 'default' }}
      onClick={onClick}
      hoverable={!!onClick}
    >
      <Spin spinning={loading} size="small">
        <Row align="middle" justify="space-between">
          <Col>
            <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 13, fontWeight: 500, textTransform: 'uppercase', letterSpacing: 1 }}>
              {title}
            </Text>
            <div style={{ color: '#fff', fontSize: 30, fontWeight: 700, marginTop: 4 }}>
              {loading ? '...' : <AnimatedCounter value={value} />}
            </div>
            {suffix && <Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: 12 }}>{suffix}</Text>}
          </Col>
          <Col>
            <div style={{
              fontSize: 42, color: 'rgba(255,255,255,0.25)', display: 'flex', alignItems: 'center',
            }}>
              {icon}
            </div>
          </Col>
        </Row>
      </Spin>
    </Card>
  );
}

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [grafica, setGrafica] = useState([]);
  const [ultimos, setUltimos] = useState([]);
  const [alertas, setAlertas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    let cancel = false;
    async function cargar() {
      try {
        const [resStats, resGrafica, resMovimientos, resAlertas] = await Promise.all([
          api.get('/reportes/dashboard'),
          api.get('/reportes/por-categoria'),
          api.get('/movimientos?limit=10'),
          api.get('/ubicaciones/alertas?dias=7'),
        ]);
        if (cancel) return;
        const d = resStats.data?.data || resStats.data || {};
        setStats(d);
        setGrafica(Array.isArray(resGrafica.data?.data) ? resGrafica.data.data : (Array.isArray(resGrafica.data) ? resGrafica.data : []));
        const movs = resMovimientos.data?.data || (Array.isArray(resMovimientos.data) ? resMovimientos.data : []);
        setUltimos(Array.isArray(movs) ? movs : []);
        setAlertas(Array.isArray(resAlertas.data) ? resAlertas.data : []);
      } catch (err) {
        if (!cancel) setError(err.message);
      } finally {
        if (!cancel) setLoading(false);
      }
    }
    cargar();
    return () => { cancel = true; };
  }, []);

  if (loading) {
    return (
      <div className="loading-container">
        <Spin size="large" />
        <p style={{ marginTop: 16, color: '#888' }}>Cargando dashboard...</p>
      </div>
    );
  }

  if (error) {
    return <Alert message="Error al cargar el dashboard" description={error} type="error" showIcon />;
  }

  const movimientosPorTipo = Array.isArray(stats?.movimientos_por_tipo)
    ? stats.movimientos_por_tipo.map(m => ({ ...m, fill: COL_PIE[['ENTRADA', 'SALIDA', 'DEVOLUCION', 'AJUSTE'].indexOf(m.tipo)] }))
    : [];

  return (
    <div className="dashboard-page">
      <BackendStatusBanner />

      <div className="dashboard-header fade-in">
        <div>
          <Title level={3} style={{ margin: 0 }}>Panel Principal</Title>
          <Text type="secondary">Resumen general del almacén</Text>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <SisgeLogo height={36} showText={false} />
        </div>
      </div>

      {stats && (
        <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
          <Col xs={24} sm={12} lg={4}>
            <StatCard
              title="Productos"
              value={stats.total_productos || 0}
              icon={<AppstoreOutlined />}
              gradient={STAT_GRADIENTS.productos}
              onClick={() => navigate('/productos')}
            />
          </Col>
          <Col xs={24} sm={12} lg={4}>
            <StatCard
              title="Movimientos"
              value={stats.total_movimientos || 0}
              icon={<SwapOutlined />}
              gradient={STAT_GRADIENTS.movimientos}
              onClick={() => navigate('/movimientos')}
            />
          </Col>
          <Col xs={24} sm={12} lg={4}>
            <StatCard
              title="Stock Bajo"
              value={stats.stock_bajo || 0}
              icon={<WarningOutlined />}
              gradient={STAT_GRADIENTS.stock_bajo}
              suffix="productos críticos"
            />
          </Col>
          <Col xs={24} sm={12} lg={4}>
            <StatCard
              title="Alertas"
              value={stats.alertas || 0}
              icon={<ExperimentOutlined />}
              gradient={STAT_GRADIENTS.alertas}
              suffix="material sin retornar"
              onClick={() => navigate('/ubicaciones')}
            />
          </Col>
          <Col xs={24} sm={12} lg={4}>
            <StatCard
              title="En Ubicaciones"
              value={stats.total_ubicaciones || 0}
              icon={<ToolOutlined />}
              gradient={STAT_GRADIENTS.ubicaciones}
              suffix="ítems fuera"
            />
          </Col>
          <Col xs={24} sm={12} lg={4}>
            <StatCard
              title="En Devolución"
              value={stats.alertas || 0}
              icon={<ShoppingCartOutlined />}
              gradient={STAT_GRADIENTS.devoluciones}
              suffix="pendientes"
            />
          </Col>
        </Row>
      )}

      {alertas.length > 0 && (
        <Alert
          className="fade-in"
          type="warning"
          showIcon
          icon={<WarningOutlined />}
          message={
            <span>
              Hay <strong>{alertas.length}</strong> material(es) sin retornar con más de 7 días.
              <a onClick={() => navigate('/ubicaciones')} style={{ marginLeft: 8 }}>Ver ubicaciones</a>
            </span>
          }
          style={{ marginTop: 16 }}
          closable
        />
      )}

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24} lg={14}>
          <Card
            title={<><SwapOutlined /> Movimientos por Categoría</>}
            className="fade-in card-chart"
          >
            {grafica.length > 0 ? (
              <ResponsiveContainer width="100%" height={320}>
                <BarChart data={grafica} barGap={4}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.06)" />
                  <XAxis dataKey="nombre" tick={{ fontSize: 11 }} angle={-30} textAnchor="end" height={60} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="total_productos" name="Stock Total" fill="#667eea" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="stock_min" name="Stock Mínimo" fill="#f5576c" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div style={{ textAlign: 'center', padding: 40, color: '#888' }}>Sin datos de categorías</div>
            )}
          </Card>
        </Col>

        <Col xs={24} lg={10}>
          <Card
            title={<><SwapOutlined /> Distribución de Movimientos</>}
            className="fade-in card-chart"
          >
            {movimientosPorTipo.length > 0 ? (
              <ResponsiveContainer width="100%" height={320}>
                <PieChart>
                  <Pie
                    data={movimientosPorTipo}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={4}
                    dataKey="total"
                    label={({ tipo, total }) => `${TIPOS_MOVIMIENTO[tipo]?.label || tipo}: ${total}`}
                  >
                    {movimientosPorTipo.map((entry, i) => (
                      <Cell key={i} fill={entry.fill} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend
                    formatter={(value, entry) => {
                      const item = movimientosPorTipo[entry?.payload?.index || 0];
                      return item ? `${TIPOS_MOVIMIENTO[item.tipo]?.label || item.tipo}: ${item.total}` : value;
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div style={{ textAlign: 'center', padding: 40, color: '#888' }}>Sin datos de movimientos</div>
            )}
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24} lg={14}>
          <Card
            title={<><SwapOutlined /> Últimos Movimientos</>}
            className="fade-in card-chart"
          >
            <Table
              dataSource={ultimos.slice(0, 10)}
              rowKey="id"
              pagination={false}
              size="small"
              columns={[
                { title: 'Fecha', dataIndex: 'fecha', render: (v) => dayjs(v).format('DD/MM/YYYY HH:mm'), width: 130 },
                { title: 'Producto', dataIndex: 'producto', ellipsis: true },
                {
                  title: 'Tipo', dataIndex: 'tipo', width: 110,
                  render: (v) => {
                    const info = TIPOS_MOVIMIENTO[v] || { label: v, color: 'default' };
                    return <Tag color={info.color}>{info.label}</Tag>;
                  },
                },
                { title: 'Cantidad', dataIndex: 'cantidad', width: 80, align: 'right' },
              ]}
            />
          </Card>
        </Col>

        <Col xs={24} lg={10}>
          <Card
            title={<><WarningOutlined /> Productos con Stock Crítico</>}
            className="fade-in card-chart"
          >
            {stats?.productos_bajo && stats.productos_bajo.length > 0 ? (
              <Table
                dataSource={stats.productos_bajo}
                rowKey="id"
                pagination={false}
                size="small"
                columns={[
                  { title: 'Producto', dataIndex: 'nombre', ellipsis: true },
                  { title: 'Stock', dataIndex: 'stock_actual', width: 70, align: 'right' },
                  { title: 'Mínimo', dataIndex: 'stock_minimo', width: 70, align: 'right' },
                ]}
              />
            ) : (
              <div style={{ textAlign: 'center', padding: 40, color: '#888' }}>
                <ArrowUpOutlined style={{ fontSize: 32, color: '#52c41a', display: 'block', marginBottom: 8 }} />
                No hay productos con stock crítico
              </div>
            )}
          </Card>
        </Col>
      </Row>
    </div>
  );
}
