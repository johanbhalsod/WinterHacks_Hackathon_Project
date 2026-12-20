import { useState } from 'react'
import { Alert } from '../../components/Alert'
import { itemLabel } from '../../lib/format'
import type { ShelterRequest, ShelterRequestInput } from '../../types/api'
import { RequestForm } from './RequestForm'
import { RequestList } from './RequestList'

interface RequestsTabProps {
  requests: ShelterRequest[]
  onCreate: (input: ShelterRequestInput) => Promise<ShelterRequest>
}

export function RequestsTab({ requests, onCreate }: RequestsTabProps) {
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const shelterSuggestions = [...new Set(requests.map((request) => request.shelterName))].sort(
    (a, b) => a.localeCompare(b),
  )
  const locationSuggestions = [...new Set(requests.map((request) => request.location))].sort(
    (a, b) => a.localeCompare(b),
  )

  async function handleCreate(input: ShelterRequestInput) {
    const created = await onCreate(input)
    setSuccessMessage(
      `Posted a request for ${created.quantityNeeded} ${itemLabel(created.itemType, created.quantityNeeded)} from ${created.shelterName} in ${created.location}.`,
    )
  }

  return (
    <>
      <header className="page-heading">
        <div>
          <p className="eyebrow">Shelter Requests</p>
          <h1>Urgent needs, clearly prioritised.</h1>
          <p className="page-heading__sub">
            Shelter and NGO teams can raise requests for winter essentials. Every request is sorted
            by urgency so critical needs surface first.
          </p>
        </div>
      </header>

      {successMessage ? (
        <Alert tone="success" title="Request posted" onDismiss={() => setSuccessMessage(null)}>
          <p>{successMessage}</p>
        </Alert>
      ) : null}

      <div className="workspace-grid workspace-grid--form-right">
        <section className="panel" aria-labelledby="request-list-heading">
          <div className="panel__head panel__head--row">
            <div>
              <h2 id="request-list-heading">Open requests</h2>
              <p>
                {requests.length === 1 ? '1 request' : `${requests.length} requests`} · sorted
                critical → high → normal.
              </p>
            </div>
            <span className="panel__count" aria-hidden="true">
              {requests.length}
            </span>
          </div>
          <RequestList requests={requests} />
        </section>

        <section className="panel panel--form" aria-labelledby="request-form-heading">
          <div className="panel__head">
            <h2 id="request-form-heading">Raise a request</h2>
            <p>Tell us what the shelter needs, how many, and how soon.</p>
          </div>
          <RequestForm
            onSubmit={handleCreate}
            shelterSuggestions={shelterSuggestions}
            locationSuggestions={locationSuggestions}
          />
        </section>
      </div>
    </>
  )
}
