import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { resetMockData } from './api/mockBackend'

vi.mock('canvas-confetti', () => ({
  default: vi.fn(),
}))

describe('GiveTogether App', () => {
  beforeEach(async () => {
    window.location.hash = ''
    await resetMockData()
  })

  it('validates and creates a donation in Donation Centre', async () => {
    const user = userEvent.setup()
    render(<App />)

    await screen.findByText('City Warmth Drive')

    await user.click(screen.getByRole('button', { name: /add donation/i }))
    expect(screen.getByText('Enter the donation centre or donor name.')).toBeInTheDocument()
    expect(screen.getByText('Enter the pickup location.')).toBeInTheDocument()
    expect(screen.getByText('Enter a whole number of 1 or more.')).toBeInTheDocument()

    await user.type(screen.getByLabelText(/donation centre \/ donor name/i), 'Warm Hands Drive')
    await user.type(screen.getByLabelText(/^quantity$/i), '42')
    await user.type(screen.getByLabelText(/pickup location/i), 'Thaltej')
    await user.click(screen.getByRole('button', { name: /add donation/i }))

    await screen.findByText('Donation added')
    expect(screen.getByText('Warm Hands Drive')).toBeInTheDocument()
  })

  it('posts a shelter request and displays it in Shelter Requests', async () => {
    const user = userEvent.setup()
    render(<App />)

    await screen.findByText('City Warmth Drive')
    await user.click(screen.getByRole('tab', { name: /shelter requests/i }))

    await user.type(screen.getByLabelText(/shelter \/ ngo name/i), 'Hope Night Shelter')
    await user.type(screen.getByLabelText(/quantity needed/i), '25')
    await user.selectOptions(screen.getByLabelText(/urgency/i), 'critical')
    await user.type(screen.getByLabelText(/shelter location/i), 'Paldi')
    await user.click(screen.getByRole('button', { name: /post shelter request/i }))

    await screen.findByText('Request posted')
    expect(screen.getByText('Hope Night Shelter')).toBeInTheDocument()
  })

  it('handles volunteer claim validation, 409 Conflict refresh, and completion', async () => {
    const user = userEvent.setup()
    render(<App />)

    await screen.findByText('City Warmth Drive')
    await user.click(screen.getByRole('tab', { name: /volunteer deliveries/i }))

    const pendingHeading = screen.getByRole('heading', { name: 'Pending' })
    const pendingColumn = pendingHeading.closest('section')!
    const claimButtons = within(pendingColumn).getAllByRole('button', { name: /claim delivery/i })

    // Missing volunteer name focuses the input and alerts the user.
    await user.click(claimButtons[0])
    expect(screen.getByText('Add your volunteer name first')).toBeInTheDocument()
    expect(screen.getByLabelText(/your volunteer name/i)).toHaveFocus()

    // Enter name, then simulate another browser tab claiming del_301 first.
    await user.type(screen.getByLabelText(/your volunteer name/i), 'Aarav Patel')

    const rawState = window.localStorage.getItem('givetogether.mock.v1')
    expect(rawState).toBeTruthy()
    const parsed = JSON.parse(rawState!) as {
      deliveries: Array<{ deliveryId: string; status: string; claimedBy: string | null }>
    }
    const targetCardTitle = within(pendingColumn).getAllByRole('heading', { level: 3 })[0].textContent
    const staleId = targetCardTitle?.includes('18') ? 'del_301' : 'del_304'
    for (const delivery of parsed.deliveries) {
      if (delivery.deliveryId === staleId) {
        delivery.status = 'Claimed'
        delivery.claimedBy = 'Kavita Rao'
      }
    }
    window.localStorage.setItem('givetogether.mock.v1', JSON.stringify(parsed))

    await user.click(within(pendingColumn).getAllByRole('button', { name: /claim delivery/i })[0])

    await screen.findByText('Delivery already claimed')
    expect(screen.getByText('409 Conflict')).toBeInTheDocument()
    expect(screen.getByText('ALREADY_CLAIMED')).toBeInTheDocument()

    await waitFor(() => {
      expect(screen.getByText('Kavita Rao')).toBeInTheDocument()
    })

    // Mark an existing Claimed delivery as Delivered.
    const claimedHeading = screen.getByRole('heading', { name: 'Claimed' })
    const claimedColumn = claimedHeading.closest('section')!
    await user.click(
      within(claimedColumn).getAllByRole('button', { name: /mark as delivered/i })[0],
    )
    await screen.findByText('Delivery completed')
  })

  it('runs smart matching in Admin Overview and resets demo data from header', async () => {
    const user = userEvent.setup()
    render(<App />)

    await screen.findByText('City Warmth Drive')
    await user.click(screen.getByRole('tab', { name: /admin overview/i }))

    await user.click(screen.getByRole('button', { name: /run smart matching/i }))
    await screen.findByText('Smart matching complete')

    await user.click(screen.getByRole('button', { name: /view deliveries/i }))
    expect(screen.getByRole('tab', { name: /volunteer deliveries/i })).toHaveAttribute(
      'aria-selected',
      'true',
    )

    // Reset demo data restores initial pending count (2).
    await user.click(screen.getByRole('button', { name: /reset demo data/i }))
    const deliveriesTab = screen.getByRole('tab', { name: /volunteer deliveries/i })
    await waitFor(() => {
      expect(within(deliveriesTab).getByLabelText('2 pending deliveries')).toBeInTheDocument()
    })
  })
})
