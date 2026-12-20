import { useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { Alert } from '../../components/Alert'
import { Icon } from '../../components/Icons'
import { getErrorMessage } from '../../api/errors'
import { getSafeHttpUrl, ITEM_TYPES, ITEM_TYPE_LABELS } from '../../lib/format'
import type { DonationInput, ItemType } from '../../types/api'

type DonationFormValues = {
  donorName: string
  itemType: ItemType
  quantity: string
  location: string
  imageUrl: string
}

type DonationField = keyof DonationFormValues
type DonationFormErrors = Partial<Record<DonationField, string>>

const INITIAL_VALUES: DonationFormValues = {
  donorName: '',
  itemType: 'blankets',
  quantity: '',
  location: '',
  imageUrl: '',
}

const FIELD_ORDER: DonationField[] = ['donorName', 'quantity', 'location', 'imageUrl']

function validateDonation(values: DonationFormValues): DonationFormErrors {
  const errors: DonationFormErrors = {}
  const quantity = Number(values.quantity)
  const imageUrl = values.imageUrl.trim()

  if (values.donorName.trim().length === 0) {
    errors.donorName = 'Enter the donation centre or donor name.'
  }

  if (values.location.trim().length === 0) {
    errors.location = 'Enter the pickup location.'
  }

  if (values.quantity.trim().length === 0 || !Number.isInteger(quantity) || quantity < 1) {
    errors.quantity = 'Enter a whole number of 1 or more.'
  }

  if (imageUrl.length > 0 && getSafeHttpUrl(imageUrl) === null) {
    errors.imageUrl = 'Enter a full http:// or https:// URL, or leave this field blank.'
  }

  return errors
}

interface DonationFormProps {
  onSubmit: (input: DonationInput) => Promise<void>
  locationSuggestions?: string[]
}

export function DonationForm({ onSubmit, locationSuggestions = [] }: DonationFormProps) {
  const [values, setValues] = useState<DonationFormValues>(INITIAL_VALUES)
  const [errors, setErrors] = useState<DonationFormErrors>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [imageFailed, setImageFailed] = useState(false)

  const inputRefs = useRef<Partial<Record<DonationField, HTMLInputElement | null>>>({})

  function updateField<K extends DonationField>(field: K, value: DonationFormValues[K]) {
    setValues((current) => ({ ...current, [field]: value }))
    setErrors((current) => {
      if (!current[field]) return current
      const next = { ...current }
      delete next[field]
      return next
    })
    if (field === 'imageUrl') {
      setImageFailed(false)
    }
    if (submitError) {
      setSubmitError(null)
    }
  }

  function handleSelectChange(event: ChangeEvent<HTMLSelectElement>) {
    updateField('itemType', event.target.value as ItemType)
  }

  function stepQuantity(delta: number) {
    const current = Math.max(0, Math.floor(Number(values.quantity) || 0))
    const next = Math.max(1, current + delta)
    updateField('quantity', String(next))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const nextErrors = validateDonation(values)
    setErrors(nextErrors)

    const firstInvalid = FIELD_ORDER.find((field) => nextErrors[field])
    if (firstInvalid) {
      inputRefs.current[firstInvalid]?.focus()
      return
    }

    setSubmitting(true)
    setSubmitError(null)

    try {
      await onSubmit({
        donorName: values.donorName.trim(),
        itemType: values.itemType,
        quantity: Number(values.quantity),
        location: values.location.trim(),
        imageUrl: values.imageUrl.trim(),
      })
      setValues(INITIAL_VALUES)
      setErrors({})
      setImageFailed(false)
    } catch (error) {
      setSubmitError(getErrorMessage(error, 'Could not add this donation. Please try again.'))
    } finally {
      setSubmitting(false)
    }
  }

  const imageDescribedBy = `donation-image-hint${errors.imageUrl ? ' donation-image-error' : ''}`
  const imagePreviewUrl = getSafeHttpUrl(values.imageUrl)
  const quantityDescribedBy = errors.quantity
    ? 'donation-quantity-error donation-quantity-hint'
    : 'donation-quantity-hint'

  return (
    <form className="form-stack" onSubmit={handleSubmit} noValidate>
      {submitError ? (
        <Alert tone="error" title="Could not add donation" onDismiss={() => setSubmitError(null)}>
          <p>{submitError}</p>
        </Alert>
      ) : null}

      <div className="field">
        <label htmlFor="donation-donor">Donation centre / donor name</label>
        <input
          ref={(node) => {
            inputRefs.current.donorName = node
          }}
          id="donation-donor"
          name="donorName"
          type="text"
          value={values.donorName}
          onChange={(event) => updateField('donorName', event.target.value)}
          placeholder="e.g. City Warmth Drive"
          autoComplete="organization"
          aria-invalid={Boolean(errors.donorName)}
          aria-describedby={errors.donorName ? 'donation-donor-error' : undefined}
        />
        {errors.donorName ? (
          <p className="field__error" id="donation-donor-error">
            {errors.donorName}
          </p>
        ) : null}
      </div>

      <div className="form-row">
        <div className="field">
          <label htmlFor="donation-item-type">Item type</label>
          <select
            id="donation-item-type"
            name="itemType"
            value={values.itemType}
            onChange={handleSelectChange}
          >
            {ITEM_TYPES.map((itemType) => (
              <option key={itemType} value={itemType}>
                {ITEM_TYPE_LABELS[itemType]}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="donation-quantity">Quantity</label>
          <div className="stepper">
            <button
              type="button"
              className="stepper__btn"
              onClick={() => stepQuantity(-1)}
              aria-label="Decrease quantity"
            >
              <Icon name="minus" size={15} />
            </button>
            <input
              ref={(node) => {
                inputRefs.current.quantity = node
              }}
              id="donation-quantity"
              name="quantity"
              type="number"
              inputMode="numeric"
              min={1}
              step={1}
              value={values.quantity}
              onChange={(event) => updateField('quantity', event.target.value)}
              placeholder="e.g. 50"
              aria-invalid={Boolean(errors.quantity)}
              aria-describedby={quantityDescribedBy}
            />
            <button
              type="button"
              className="stepper__btn"
              onClick={() => stepQuantity(1)}
              aria-label="Increase quantity"
            >
              <Icon name="plus" size={15} />
            </button>
          </div>
          <p className="field__hint" id="donation-quantity-hint">
            Whole items, e.g. 50 blankets.
          </p>
          {errors.quantity ? (
            <p className="field__error" id="donation-quantity-error">
              {errors.quantity}
            </p>
          ) : null}
        </div>
      </div>

      <div className="field">
        <label htmlFor="donation-location">Pickup location</label>
        <input
          ref={(node) => {
            inputRefs.current.location = node
          }}
          id="donation-location"
          name="location"
          type="text"
          list="donation-location-options"
          value={values.location}
          onChange={(event) => updateField('location', event.target.value)}
          placeholder="e.g. Navrangpura"
          autoComplete="address-level2"
          aria-invalid={Boolean(errors.location)}
          aria-describedby={errors.location ? 'donation-location-error' : undefined}
        />
        {locationSuggestions.length > 0 ? (
          <datalist id="donation-location-options">
            {locationSuggestions.map((location) => (
              <option key={location} value={location} />
            ))}
          </datalist>
        ) : null}
        {errors.location ? (
          <p className="field__error" id="donation-location-error">
            {errors.location}
          </p>
        ) : null}
      </div>

      <div className="field">
        <label htmlFor="donation-image">Image URL (optional)</label>
        <input
          ref={(node) => {
            inputRefs.current.imageUrl = node
          }}
          id="donation-image"
          name="imageUrl"
          type="url"
          value={values.imageUrl}
          onChange={(event) => updateField('imageUrl', event.target.value)}
          placeholder="https://..."
          aria-invalid={Boolean(errors.imageUrl)}
          aria-describedby={imageDescribedBy}
        />
        <p className="field__hint" id="donation-image-hint">
          Optional link to an item photo. Leave blank when there is no image.
        </p>
        {imagePreviewUrl && !imageFailed ? (
          <div className="image-preview">
            <img
              src={imagePreviewUrl}
              alt="Donation preview"
              loading="lazy"
              onError={() => setImageFailed(true)}
            />
            <span>Photo preview</span>
          </div>
        ) : null}
        {errors.imageUrl ? (
          <p className="field__error" id="donation-image-error">
            {errors.imageUrl}
          </p>
        ) : null}
      </div>

      <button type="submit" className="btn btn--primary btn--full" disabled={submitting}>
        {submitting ? (
          <>
            <span className="spinner spinner--sm" aria-hidden="true" />
            Adding…
          </>
        ) : (
          <>
            <Icon name="gift" size={18} />
            Add donation
          </>
        )}
      </button>

      <p className="form-note">
        New donations start with status <strong>Available</strong>.
      </p>
    </form>
  )
}
