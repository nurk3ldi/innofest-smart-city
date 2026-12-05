import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react-native'
import { colors } from '../theme'

export default function Icon({
  icon,
  size = 20,
  color = colors.text,
  strokeWidth = 1.8,
}: {
  icon: IconSvgElement
  size?: number
  color?: string
  strokeWidth?: number
}) {
  return <HugeiconsIcon icon={icon} size={size} color={color} strokeWidth={strokeWidth} />
}
