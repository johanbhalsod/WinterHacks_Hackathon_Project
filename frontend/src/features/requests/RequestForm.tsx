import { useState, type ChangeEvent, type FormEvent } from 'react'
import { Alert } from '../../components/Alert'
import { Icon } from '../../components/Icons'
import { getErrorMessage } from '../../api/errors'
import {
  ITEM_TYPES,
  ITEM_TYPE_LABELS,
  URGENCIES,
  URGENCY_OPTION_LABELS,
} from '../../lib/format'
import type { ItemType, ShelterRequestInput, Urgency } from '../../types/api'

type RequestFormValues = {
  shelterName: string
  itemType: ItemType
  quantityNeeded: string
  urgency: Urgency
  location: string
}

type RequestField = keyof RequestFormValues
type RequestFormErrors = Partial<Record<RequestField, string>>

const INITIAL_VALUES: RequestFormValues = {
  shelterName: '',
  itemType: 'blankets',
  quantityNeeded: '',
  urgency: 'normal',
  location: '',
}

function validateRequest(values: RequestFormValues): RequestFormErrors {
  const errors: RequestFormErrors = {}
  const quantityNeeded = Number(values.quantityNeeded)

  if (values.shelterName.trim().length === 0) {
    errors.shelterName = 'Enter the shelter or NGO name.'
  }

  if (values.location.trim().length === 0) {
    errors.location = 'Enter the shelter location.'
  }

  if (
    values.quantityNeeded.trim().length === 0 ||
    !Number.isInteger(quantityNeeded) ||
    quantityNeeded < 1
  ) {
    errors.quantityNeeded = 'Enter a whole number of 1 or more.'
  }

  return errors
}

interface RequestFormProps {
  onSubmit: (input: ShelterRequestInput) => Promise<void>
}

export function RequestForm({ onSubmit }: RequestFormProps) {
  const [values, setValues] = useState<RequestFormValues>(INITIAL_VALUES)
  const [errors, setErrors] = useState<RequestFormErrors>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  function updateField<K extends RequestField>(field: K, value: RequestFormValues[K]) {
    setValues((current) => ({ ...current, [field]: value }))
    setErrors((current) => {
      if (!current[field]) return current
      const next = { ...current }
      delete next[field]
      return next
    })
    if (submitError) {
      setSubmitError(null)
    }
  }

  function handleSelectChange(
    field: 'itemType' | 'urgency',
    event: ChangeEvent<HTMLSelectElement>,
  ) {
    if (field === 'itemType') {
      updateField('itemType', event.target.value as ItemType)
      return
    }

    updateField('urgency', event.target.value as Urgency)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const nextErrors = validateRequest(values)
    setErrors(nextErrors)

    if (Object.keys(nextErrors).length > 0) {
      return
    }

    setSubmitting(true)
    setSubmitError(null)

    try {
      await onSubmit({
        shelterName: values.shelterName.trim(),
        itemType: values.itemType,
        quantityNeeded: Number(values.quantityNeeded),
        urgency: values.urgency,
        location: values.location.trim(),
      })
      setValues(INITIAL_VALUES)
      setErrors({})
    } catch (error) {
      setSubmitError(getErrorMessage(error, 'Could not post this request. Please try again.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form className="form-stack" onSubmit={handleSubmit} noValidate>
      {submitError ? (
        <Alert tone="error" title="Could not post request" onDismiss={() => setSubmitError(null)}>
          <p>{submitError}</p>
        </Alert>
      ) : null}

      <div className="field">
        <label htmlFor="request-shelter">Shelter / NGO name</label>
        <input
          id="request-shelter"
          name="shelterName"
          type="text"
          value={values.shelterName}
          onChange={(event) => updateField('shelterName', event.target.value)}
          placeholder="e.g. Ashray Night Shelter"
          autoComplete="organization"
          aria-invalid={Boolean(errors.shelterName)}
          aria-describedby={errors.shelterName ? 'request-shelter-error' : undefined}
        />
        {errors.shelterName ? (
          <p className="field__error" id="request-shelter-error">
            {errors.shelterName}
          </p>
        ) : null}
      </div>

      <div className="form-row">
        <div className="field">
          <label htmlFor="request-item-type">Item needed</label>
          <select
            id="request-item-type"
            name="itemType"
            value={values.itemType}
            onChange={(event) => handleSelectChange('itemType', event)}
          >
            {ITEM_TYPES.map((itemType) => (
              <option key={itemType} value={itemType}>
                {ITEM_TYPE_LABELS[itemType]}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="request-quantity">Quantity needed</label>
          <input
            id="request-quantity"
            name="quantityNeeded"
            type="number"
            inputMode="numeric"
            min={1}
            step={1}
            value={values.quantityNeeded}
            onChange={(event) => updateField('quantityNeeded', event.target.value)}
            placeholder="e.g. 40"
            aria-invalid={Boolean(errors.quantityNeeded)}
            aria-describedby={errors.quantityNeeded ? 'request-quantity-error' : undefined}
          />
          {errors.quantityNeeded ? (
            <p className="field__error" id="request-quantity-error">
              {errors.quantityNeeded}
            </p>
          ) : null}
        </div>
      </div>

      <div className="field">
        <label htmlFor="request-urgency">Urgency</label>
        <select
          id="request-urgency"
          name="urgency"
          value={values.urgency}
          onChange={(event) => handleSelectChange('urgency', event)}
        >
          {URGENCIES.map((urgency) => (
            <option key={urgency} value={urgency}>
              {URGENCY_OPTION_LABELS[urgency]}
            </option>
          ))}
        </select>
      </div>

      <div className="field">
        <label htmlFor="request-location">Shelter location</label>
        <input
          id="request-location"
          name="location"
          type="text"
          value={values.location}
          onChange={(event) => updateField('location', event.target.value)}
          placeholder="e.g. Navrangpura"
          autoComplete="address-level2"
          aria-invalid={Boolean(errors.location)}
          aria-describedby={errors.location ? 'request-location-error' : undefined}
        />
        {errors.location ? (
          <p className="field__error" id="request-location-error">
            {errors.location}
          </p>
        ) : null}
      </div>

      <button type="submit" className="btn btn--primary btn--full" disabled={submitting}>
        {submitting ? (
          <>
            <span className="spinner spinner--sm" aria-hidden="true" />
            Posting…
          </>
        ) : (
          <>
            <Icon name="home" size={18} />
            Post shelter request
          </>
        )}
      </button>

      <p className="form-note">
        New requests start with status <strong>Open</strong> and are sorted by urgency.
      </p>
    </form>
  )
}
