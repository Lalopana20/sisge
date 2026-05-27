import { useState } from 'react'
import { Form, Input, Button, Card, Typography, Alert } from 'antd'
import { UserOutlined, LockOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useTheme, loginBgStyle } from '../context/ThemeContext'
import SisgeLogo from '../components/SisgeLogo'
import ThemeToggle from '../components/ThemeToggle'

const { Text } = Typography

export default function Login() {
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState(null)
  const { login }  = useAuth()
  const { config } = useTheme()
  const navigate   = useNavigate()

  const onFinish = async ({ username, password }) => {
    setLoading(true)
    setError(null)
    try {
      await login(username, password)
      navigate('/dashboard')
    } catch (err) {
      const status = err.response?.status
      
      // ✅ Detectar error 429 (demasiados intentos)
      if (status === 429) {
        setError('Demasiados intentos de login. Por favor, espera 15 minutos antes de intentar nuevamente.')
      }
      // ✅ Detectar error 401 (credenciales incorrectas)
      else if (status === 401) {
        setError('Usuario o contraseña incorrectos. Verifica tus credenciales.')
      }
      // ✅ Error de red
      else if (err.message === 'Network Error') {
        setError('No se pudo conectar al servidor. Verifica que el backend esté corriendo.')
      }
      // ✅ Error genérico
      else {
        setError(err.response?.data?.error || 'Error al iniciar sesión. Intenta nuevamente.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-page" style={loginBgStyle(config)}>
      <div className="login-page__toolbar">
        <ThemeToggle showLabel size="small" />
      </div>

      <Card className="login-card">
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <SisgeLogo height={72} className="sisge-logo--login" />
          <Text type="secondary" style={{ display: 'block', marginTop: 12 }}>
            Sistema de Gestión de Almacén
          </Text>
        </div>

        {error && <Alert message={error} type="error" showIcon style={{ marginBottom: 16 }} />}

        <Form layout="vertical" onFinish={onFinish} size="large">
          <Form.Item name="username"
            rules={[{ required: true, message: 'Ingresa tu nombre de usuario' }]}>
            <Input prefix={<UserOutlined />} placeholder="Usuario" autoComplete="username" />
          </Form.Item>

          <Form.Item name="password"
            rules={[{ required: true, message: 'Ingresa tu contraseña' }]}>
            <Input.Password prefix={<LockOutlined />} placeholder="Contraseña" autoComplete="current-password" />
          </Form.Item>

          <Button type="primary" htmlType="submit" block loading={loading}
                  style={{ height: 44, borderRadius: config.borderRadius }}>
            Iniciar sesión
          </Button>
        </Form>
      </Card>
    </div>
  )
}
