import { useState } from 'react'
import { Alert } from '../../components/Alert'
import { itemLabel } from '../../lib/format'
import type { Donation, DonationInput } from '../../types/api'
import { DonationForm } from './DonationForm'
import { DonationList } from './DonationList'

interface DonationsTabProps {
  donations: Donation[]
  onCreate: (input: DonationInput) => Promise<Donation>
}

export function DonationsTab({ donations, onCreate }: DonationsTabProps) {
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const locationSuggestions = [...new Set(donations.map((donation) => donation.location))].sort(
    (a, b) => a.localeCompare(b),
  )

  async function handleCreate(input: DonationInput) {
    const created = await onCreate(input)
    setSuccessMessage(
      `Added ${created.quantity} ${itemLabel(created.itemType, created.quantity)} from ${created.donorName} in ${created.location}.`,
    )
  }

  return (
    <>
      <header className="page-heading">
        <div>
          <p className="eyebrow">Donation Centre</p>
          <h1>Log winter stock, ready for its next stop.</h1>
          <p className="page-heading__sub">
            Record blankets, jackets, and essentials dropped off at a donation centre. Available
            stock becomes eligible for smart matching.
          </p>
        </div>
      </header>

      {successMessage ? (
        <Alert tone="success" title="Donation added" onDismiss={() => setSuccessMessage(null)}>
          <p>{successMessage}</p>
        </Alert>
      ) : null}

      <div className="workspace-grid workspace-grid--form-left">
        <section className="panel panel--form" aria-labelledby="donation-form-heading">
          <div className="panel__head">
            <h2 id="donation-form-heading">New donation</h2>
            <p>Add what is available and where volunteers can pick it up.</p>
          </div>
          <DonationForm onSubmit={handleCreate} locationSuggestions={locationSuggestions} />
        </section>

        <section className="panel" aria-labelledby="donation-list-heading">
          <div className="panel__head panel__head--row">
            <div>
              <h2 id="donation-list-heading">Available inventory</h2>
              <p>
                {donations.length === 1
                  ? '1 donation record at the centre.'
                  : `${donations.length} donation records at the centre.`}
              </p>
            </div>
            <span className="panel__count" aria-hidden="true">
              {donations.length}
            </span>
          </div>
          <DonationList donations={donations} />
        </section>
      </div>
    </>
  )
}
