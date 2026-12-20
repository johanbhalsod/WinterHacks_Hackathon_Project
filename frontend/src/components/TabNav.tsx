import { motion } from 'motion/react'
import { useRef, type KeyboardEvent } from 'react'
import { Icon, type IconName } from './Icons'

export type TabId = 'donations' | 'requests' | 'deliveries' | 'admin'

interface TabDefinition {
  id: TabId
  label: string
  icon: IconName
}

export interface TabCount {
  value: number
  label: string
}

const TABS: TabDefinition[] = [
  { id: 'donations', label: 'Donation Centre', icon: 'gift' },
  { id: 'requests', label: 'Shelter Requests', icon: 'home' },
  { id: 'deliveries', label: 'Volunteer Deliveries', icon: 'truck' },
  { id: 'admin', label: 'Admin Overview', icon: 'chart' },
]

interface TabNavProps {
  activeTab: TabId
  onChange: (tab: TabId) => void
  counts?: Partial<Record<TabId, TabCount>>
}

export function TabNav({ activeTab, onChange, counts }: TabNavProps) {
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([])

  function focusTab(index: number) {
    const normalizedIndex = (index + TABS.length) % TABS.length
    const tab = TABS[normalizedIndex]
    onChange(tab.id)
    tabRefs.current[normalizedIndex]?.focus()
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let nextIndex: number | null = null

    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowDown':
        nextIndex = index + 1
        break
      case 'ArrowLeft':
      case 'ArrowUp':
        nextIndex = index - 1
        break
      case 'Home':
        nextIndex = 0
        break
      case 'End':
        nextIndex = TABS.length - 1
        break
      default:
        return
    }

    event.preventDefault()
    if (nextIndex !== null) {
      focusTab(nextIndex)
    }
  }

  return (
    <nav className="tabs-shell" aria-label="Primary sections">
      <div className="tabs" role="tablist" aria-label="GiveTogether sections">
        {TABS.map((tab, index) => {
          const isActive = tab.id === activeTab
          const count = counts?.[tab.id]

          return (
            <button
              key={tab.id}
              ref={(node) => {
                tabRefs.current[index] = node
              }}
              type="button"
              role="tab"
              id={`tab-${tab.id}`}
              aria-selected={isActive}
              aria-controls={`panel-${tab.id}`}
              tabIndex={isActive ? 0 : -1}
              className={`tab${isActive ? ' tab--active' : ''}`}
              onClick={() => onChange(tab.id)}
              onKeyDown={(event) => handleKeyDown(event, index)}
            >
              {isActive ? (
                <motion.span
                  layoutId="active-tab-pill"
                  className="tab__active-bg"
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  aria-hidden="true"
                />
              ) : null}
              <span className="tab__content">
                <Icon name={tab.icon} size={18} className="tab__icon" />
                <span className="tab__label">{tab.label}</span>
                {count ? (
                  <span className="tab__count" aria-label={count.label}>
                    {count.value}
                  </span>
                ) : null}
              </span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}
