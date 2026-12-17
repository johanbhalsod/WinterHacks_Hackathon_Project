import { useState } from 'react'
import { apiMode } from './api/client'
import { Alert } from './components/Alert'
import { Icon } from './components/Icons'
import { TabNav, type TabId } from './components/TabNav'
import { useGiveTogether } from './hooks/useGiveTogether'
import { AdminTab } from './features/admin/AdminTab'
import { DeliveriesTab } from './features/deliveries/DeliveriesTab'
import { DonationsTab } from './features/donations/DonationsTab'
import { RequestsTab } from './features/requests/RequestsTab'

const TAB_IDS: TabId[] = ['donations', 'requests', 'deliveries', 'admin']

function getInitialTab(): TabId {
  const hash = window.location.hash.replace('#', '')
  return TAB_IDS.includes(hash as TabId) ? (hash as TabId) : 'donations'
}

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>(getInitialTab)
  const {
    donations,
    requests,
    deliveries,
    initialLoading,
    loadError,
    refreshAll,
    addDonation,
    addRequest,
    runMatching,
    claimDelivery,
    markDelivered,
  } = useGiveTogether()

  const pendingCount = deliveries.filter((delivery) => delivery.status === 'Pending').length

  const counts = {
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
  }

  function handleRetry() {
    void refreshAll().catch(() => undefined)
  }

  function changeTab(tab: TabId) {
    setActiveTab(tab)
    window.history.replaceState(
      null,
      '',
      `${window.location.pathname}${window.location.search}#${tab}`,
    )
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
    <div className="app">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>

      <header className="site-header">
        <div className="container site-header__inner">
          <div className="brand">
            <span className="brand__mark" aria-hidden="true">
              <Icon name="gift" size={22} />
            </span>
            <div>
              <p className="brand__name">GiveTogether</p>
              <p className="brand__tagline">Winter Blanket Run</p>
            </div>
          </div>

          <span className={`mode-pill mode-pill--${apiMode}`} title={modeTitle}>
            <span className="mode-pill__dot" aria-hidden="true" />
            {apiMode === 'live' ? 'Live API' : 'Demo data'}
          </span>
        </div>
      </header>

      <div className="container">
        <TabNav activeTab={activeTab} onChange={changeTab} counts={counts} />
      </div>

      <main id="main-content" className="container main-content" aria-busy={initialLoading}>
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
            <span className="spinner" aria-hidden="true" />
            <p>Loading donations, requests, and deliveries…</p>
          </div>
        ) : (
          <div className="tab-panels">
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
    </div>
  )
}
