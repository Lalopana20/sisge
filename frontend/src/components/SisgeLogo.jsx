import { Typography } from 'antd'
import { useTheme } from '../context/ThemeContext'

const { Text } = Typography

export default function SisgeLogo({ height = 56, showText = false, className = '' }) {
  // useTheme puede no estar disponible fuera del provider (ej. en Login antes de cargar)
  let logoUrl = ''
  try {
    const { config } = useTheme()
    logoUrl = config?.logoUrl || ''
  } catch {
    logoUrl = ''
  }

  const src = logoUrl || '/logo-sisge.png'

  return (
    <div className={`sisge-logo ${className}`.trim()}>
      <img
        src={src}
        alt="SISGE — Sistema de Gestión de Almacén"
        style={{ height, width: 'auto', objectFit: 'contain' }}
        draggable={false}
        onError={(e) => {
          // Si el logo personalizado falla, vuelve al original
          if (e.target.src !== window.location.origin + '/logo-sisge.png') {
            e.target.src = '/logo-sisge.png'
          }
        }}
      />
      {showText && (
        <Text strong className="sisge-logo__text">
          SISGE
        </Text>
      )}
    </div>
  )
}
