import type { LucideIcon, LucideProps } from 'lucide-react'
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  BedDouble,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Footprints,
  Gift,
  Home,
  Image,
  Info,
  Layers,
  ListFilter,
  MapPin,
  Minus,
  Moon,
  Package,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Shirt,
  Snowflake,
  Sparkles,
  Sun,
  TrendingUp,
  Truck,
  User,
  Users,
  WifiOff,
  X,
} from 'lucide-react'
import type { ItemType } from '../types/api'

export type IconName =
  | 'gift'
  | 'home'
  | 'truck'
  | 'chart'
  | 'pin'
  | 'clock'
  | 'image'
  | 'box'
  | 'sparkles'
  | 'check'
  | 'checkCircle'
  | 'user'
  | 'users'
  | 'close'
  | 'alert'
  | 'warning'
  | 'info'
  | 'arrowRight'
  | 'refresh'
  | 'reset'
  | 'search'
  | 'filter'
  | 'sun'
  | 'moon'
  | 'chevronDown'
  | 'minus'
  | 'plus'
  | 'wifiOff'
  | 'trendingUp'
  | 'snowflake'
  | 'items'
  | 'blankets'
  | 'jackets'
  | 'sweaters'
  | 'socks'
  | 'other'

const ICONS: Record<IconName, LucideIcon> = {
  gift: Gift,
  home: Home,
  truck: Truck,
  chart: BarChart3,
  pin: MapPin,
  clock: Clock,
  image: Image,
  box: Package,
  sparkles: Sparkles,
  check: Check,
  checkCircle: CheckCircle2,
  user: User,
  users: Users,
  close: X,
  alert: AlertTriangle,
  warning: AlertTriangle,
  info: Info,
  arrowRight: ArrowRight,
  refresh: RefreshCw,
  reset: RotateCcw,
  search: Search,
  filter: ListFilter,
  sun: Sun,
  moon: Moon,
  chevronDown: ChevronDown,
  minus: Minus,
  plus: Plus,
  wifiOff: WifiOff,
  trendingUp: TrendingUp,
  snowflake: Snowflake,
  items: Layers,
  blankets: BedDouble,
  jackets: Shirt,
  sweaters: Layers,
  socks: Footprints,
  other: Package,
}

/** Icon used for each item type across donation, request, and delivery cards. */
export const ITEM_TYPE_ICONS: Record<ItemType, IconName> = {
  blankets: 'blankets',
  jackets: 'jackets',
  sweaters: 'sweaters',
  socks: 'socks',
  other: 'other',
}

interface IconProps extends Omit<LucideProps, 'name' | 'size'> {
  name: IconName
  size?: number
}

export function Icon({ name, size = 20, strokeWidth = 1.85, ...rest }: IconProps) {
  const LucideComponent = ICONS[name]

  return (
    <LucideComponent
      size={size}
      strokeWidth={strokeWidth}
      aria-hidden="true"
      focusable="false"
      {...rest}
    />
  )
}
