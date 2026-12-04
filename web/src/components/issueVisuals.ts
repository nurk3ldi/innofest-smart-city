import {
  Alert02Icon,
  Bus01Icon,
  BulbIcon,
  Delete02Icon,
  DropletIcon,
  FireIcon,
  RoadIcon,
  Tree01Icon,
} from '@hugeicons/core-free-icons'

export const CATEGORY_ICON: Record<string, typeof RoadIcon> = {
  road: RoadIcon,
  lighting: BulbIcon,
  waste: Delete02Icon,
  water: DropletIcon,
  heating: FireIcon,
  greenery: Tree01Icon,
  transport: Bus01Icon,
  hazard: Alert02Icon,
}

export const CATEGORY_TINT: Record<string, string> = {
  road: '#8a6a52',
  lighting: '#8a7c48',
  waste: '#5f7350',
  water: '#4f6c86',
  heating: '#8a5448',
  greenery: '#4e7a5a',
  transport: '#5a5f86',
  hazard: '#86504f',
}

export const SEVERITY_COLOR: Record<string, string> = {
  high: '#FF5C5C',
  medium: '#FF9F43',
  low: '#F5D547',
}

export const STATUS_COLOR: Record<string, string> = {
  new: '#FFFFFF',
  assigned: '#FF9F43',
  in_progress: '#F5D547',
  resolved: '#3DD68C',
  rejected: '#9a9698',
}
