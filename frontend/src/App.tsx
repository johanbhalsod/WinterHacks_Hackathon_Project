import { useCallback, useEffect, useMemo, useState } from 'react'
import { apiMode } from './api/client'
import { Alert } from './components/Alert'
import { Hero } from './components/Hero'
import { Icon } from './components/Icons'
import { TabNav, type TabId } from './components/TabNav'
import { AdminTab } from './features/admin/AdminTab'
import { DeliveriesTab } from './features/deliveries/DeliveriesTab'
import { DonationsTab } from './features/donations/DonationsTab'
import { RequestsTab } from './features/requests/RequestsTab'
import { useGiveTogether } from './hooks/useGiveTogether'
import { useOnlineStatus } from './hooks/useOnlineStatus'

const TAB_IDS: TabId[] = ['donations', 'requests', 'deliveries', 'admin']

const TAB_TITLES: Record<TabId, string> = {
  donations: 'Donation Centre',
  requests: 'Shelter Requests',
  deliveries: 'Volunteer Deliveries',
  admin: 'Admin Overview',
}

function getTabFromHash(): TabId {
  const hash = window.location.hash.replace('#', '')
  return TAB_IDS.includes(hash as TabId) ? (hash as TabId) : 'donations'
}

function scrollToApp() {
  document.getElementById('app')?.scrollIntoView?.({ behavior: 'smooth', block: 'start' })
}

interface ToastState {
  id: number
  message: string
}

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>(getTabFromHash)
  const [toast, setToast] = useState<ToastState | null>(null)
  const online = useOnlineStatus()
  const {
    donations,
    requests,
    deliveries,
    initialLoading,
    refreshing,
    loadError,
    refreshAll,
    resetDemoData,
    addDonation,
    addRequest,
    runMatching,
    claimDelivery,
    markDelivered,
  } = useGiveTogether()

  const pendingCount = deliveries.filter((delivery) => delivery.status === 'Pending').length

  const counts = useMemo(
    () => ({
      donations: {
        value: donations.length,
        label: `${donations.length} ${donations.length === 1 ? 'donation' : 'donations'}`,
      },
      requests: {
        value: requests.length,
        label: `${requests.length} ${requests.length === 1 ? 'shelter request' : 'shelter requests'}`,
      },
      deliveries: {
        value: pendingCount,
        label: `${pendingCount} pending ${pendingCount === 1 ? 'delivery' : 'deliveries'}`,
      },
    }),
    [donations.length, pendingCount, requests.length],
  )

  useEffect(() => {
    const syncFromHash = () => setActiveTab(getTabFromHash())

    window.addEventListener('hashchange', syncFromHash)
    window.addEventListener('popstate', syncFromHash)
    return () => {
      window.removeEventListener('hashchange', syncFromHash)
      window.removeEventListener('popstate', syncFromHash)
    }
  }, [])

  useEffect(() => {
    document.title = `${TAB_TITLES[activeTab]} · GiveTogether`
  }, [activeTab])

  useEffect(() => {
    if (window.location.hash) {
      const frame = window.requestAnimationFrame(scrollToApp)
      return () => window.cancelAnimationFrame(frame)
    }
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 3600)
    return () => window.clearTimeout(timer)
  }, [toast])

  const notify = useCallback((message: string) => {
    setToast({ id: Date.now(), message })
  }, [])

  function handleRetry() {
    void refreshAll()
      .then(() => notify('Everything is up to date.'))
      .catch(() => undefined)
  }

  function handleResetDemo() {
    void resetDemoData()
      .then(() => notify('Demo data restored to its winter seed.'))
      .catch(() => undefined)
  }

  function changeTab(tab: TabId) {
    setActiveTab(tab)
    window.history.pushState(
      null,
      '',
      `${window.location.pathname}${window.location.search}#${tab}`,
    )
  }

  function navigateFromHero(tab: TabId) {
    changeTab(tab)
  }

  function openDeliveries() {
    changeTab('deliveries')
    window.requestAnimationFrame(() => {
      document.getElementById('panel-deliveries')?.focus()
    })
  }

  const modeTitle =
    apiMode === 'live'
      ? 'Connected to the live API configured by VITE_API_URL.'
      : 'Using the built-in mock API. Set VITE_API_URL to connect the live AWS API.'

  return (
    <>
      <Hero onNavigate={navigateFromHero} />

      <div className="app" id="app">
        <a className="skip-link" href="#main-content">
          Skip to content
        </a>

        <header className="site-header">
          <div className="container site-header__inner">
            <div className="brand">
              <span className="brand__mark" aria-hidden="true">
                <Icon name="gift" size={19} />
              </span>
              <div>
                <p className="brand__name">GiveTogether</p>
                <p className="brand__tagline">Winter Blanket Run</p>
              </div>
            </div>

            <div className="header-actions">
              <button
                type="button"
                className="header-btn"
                onClick={handleRetry}
                disabled={initialLoading || refreshing}
                aria-label="Refresh data"
                title="Refresh donations, requests, and deliveries"
              >
                <Icon
                  name="refresh"
                  size={15}
                  className={refreshing ? 'icon--spin' : undefined}
                />
                <span className="header-btn__label">Refresh</span>
              </button>

              {apiMode === 'mock' ? (
                <button
                  type="button"
                  className="header-btn"
                  onClick={handleResetDemo}
                  disabled={initialLoading || refreshing}
                  aria-label="Reset demo data"
                  title="Restore the default winter demo dataset"
                >
                  <Icon name="reset" size={15} />
                  <span className="header-btn__label">Reset demo</span>
                </button>
              ) : null}

              <span className={`mode-pill mode-pill--${apiMode}`} title={modeTitle}>
                <span className="mode-pill__dot" aria-hidden="true" />
                {apiMode === 'live' ? 'Live API' : 'Demo data'}
              </span>
            </div>
          </div>
        </header>

        <div className="container">
          <TabNav activeTab={activeTab} onChange={changeTab} counts={counts} />
        </div>

        <main
          id="main-content"
          className="container main-content"
          aria-busy={initialLoading || refreshing}
        >
          {!online ? (
            <Alert tone="warning" title="You are offline">
              <p>Showing the data already loaded. Reconnect to refresh donations and deliveries.</p>
            </Alert>
          ) : null}

          {loadError ? (
            <Alert
              tone="error"
              title="Could not load GiveTogether data"
              action={{ label: 'Try again', onClick: handleRetry }}
            >
              <p>{loadError}</p>
            </Alert>
          ) : null}

          {initialLoading ? (
            <div className="loading-panel" role="status" aria-live="polite">
              <div className="skeleton-stack" aria-hidden="true">
                <div className="skeleton skeleton--title" />
                <div className="skeleton skeleton--sub" />
                <div className="skeleton-grid">
                  <div className="skeleton skeleton--card" />
                  <div className="skeleton skeleton--card" />
                </div>
              </div>
              <p>Loading donations, requests, and deliveries…</p>
            </div>
          ) : (
            <div className="tab-panels" key={activeTab}>
              <section
                id="panel-donations"
                className="tab-panel"
                role="tabpanel"
                aria-labelledby="tab-donations"
                tabIndex={0}
                hidden={activeTab !== 'donations'}
              >
                <DonationsTab donations={donations} onCreate={addDonation} />
              </section>

              <section
                id="panel-requests"
                className="tab-panel"
                role="tabpanel"
                aria-labelledby="tab-requests"
                tabIndex={0}
                hidden={activeTab !== 'requests'}
              >
                <RequestsTab requests={requests} onCreate={addRequest} />
              </section>

              <section
                id="panel-deliveries"
                className="tab-panel"
                role="tabpanel"
                aria-labelledby="tab-deliveries"
                tabIndex={0}
                hidden={activeTab !== 'deliveries'}
              >
                <DeliveriesTab
                  deliveries={deliveries}
                  onClaim={claimDelivery}
                  onMarkDelivered={markDelivered}
                />
              </section>

              <section
                id="panel-admin"
                className="tab-panel"
                role="tabpanel"
                aria-labelledby="tab-admin"
                tabIndex={0}
                hidden={activeTab !== 'admin'}
              >
                <AdminTab
                  donations={donations}
                  requests={requests}
                  deliveries={deliveries}
                  onRunMatch={runMatching}
                  onViewDeliveries={openDeliveries}
                />
              </section>
            </div>
          )}
        </main>

        <footer className="site-footer">
          <div className="container site-footer__inner">
            <p>GiveTogether · Winter Blanket Run</p>
            <p>Built for Winter Hacks (AWS) 2026</p>
          </div>
        </footer>

        {toast ? (
          <div className="toast" role="status" aria-live="polite" key={toast.id}>
            <span className="toast__icon" aria-hidden="true">
              <Icon name="checkCircle" size={18} />
            </span>
            <p>{toast.message}</p>
            <button
              type="button"
              className="toast__close"
              onClick={() => setToast(null)}
              aria-label="Dismiss notification"
            >
              <Icon name="close" size={16} />
            </button>
          </div>
        ) : null}
      </div>
    </>
  )
}
