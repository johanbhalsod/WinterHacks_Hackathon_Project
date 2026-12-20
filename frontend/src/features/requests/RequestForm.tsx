import { useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { Alert } from '../../components/Alert'
import { Icon } from '../../components/Icons'
import { getErrorMessage } from '../../api/errors'
import {
  ITEM_TYPES,
  ITEM_TYPE_LABELS,
  URGENCIES,
  URGENCY_LABELS,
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

const FIELD_ORDER: RequestField[] = ['shelterName', 'quantityNeeded', 'location']

const URGENCY_HINTS: Record<Urgency, string> = {
  critical: 'Immediate need — surfaced at the top of the request list and matched first.',
  high: 'Needed soon — prioritised after critical requests.',
  normal: 'Routine support — matched after more urgent requests.',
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
  shelterSuggestions?: string[]
  locationSuggestions?: string[]
}

export function RequestForm({
  onSubmit,
  shelterSuggestions = [],
  locationSuggestions = [],
}: RequestFormProps) {
  const [values, setValues] = useState<RequestFormValues>(INITIAL_VALUES)
  const [errors, setErrors] = useState<RequestFormErrors>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const inputRefs = useRef<Partial<Record<RequestField, HTMLInputElement | null>>>({})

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

  function stepQuantity(delta: number) {
    const current = Math.max(0, Math.floor(Number(values.quantityNeeded) || 0))
    const next = Math.max(1, current + delta)
    updateField('quantityNeeded', String(next))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const nextErrors = validateRequest(values)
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

  const quantityDescribedBy = errors.quantityNeeded
    ? 'request-quantity-error request-quantity-hint'
    : 'request-quantity-hint'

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
          ref={(node) => {
            inputRefs.current.shelterName = node
          }}
          id="request-shelter"
          name="shelterName"
          type="text"
          list="request-shelter-options"
          value={values.shelterName}
          onChange={(event) => updateField('shelterName', event.target.value)}
          placeholder="e.g. Ashray Night Shelter"
          autoComplete="organization"
          aria-invalid={Boolean(errors.shelterName)}
          aria-describedby={errors.shelterName ? 'request-shelter-error' : undefined}
        />
        {shelterSuggestions.length > 0 ? (
          <datalist id="request-shelter-options">
            {shelterSuggestions.map((shelter) => (
              <option key={shelter} value={shelter} />
            ))}
          </datalist>
        ) : null}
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
          <div className="stepper">
            <button
              type="button"
              className="stepper__btn"
              onClick={() => stepQuantity(-1)}
              aria-label="Decrease quantity needed"
            >
              <Icon name="minus" size={15} />
            </button>
            <input
              ref={(node) => {
                inputRefs.current.quantityNeeded = node
              }}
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
              aria-describedby={quantityDescribedBy}
            />
            <button
              type="button"
              className="stepper__btn"
              onClick={() => stepQuantity(1)}
              aria-label="Increase quantity needed"
            >
              <Icon name="plus" size={15} />
            </button>
          </div>
          <p className="field__hint" id="request-quantity-hint">
            Whole items, e.g. 40 blankets.
          </p>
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
          aria-describedby="request-urgency-hint"
        >
          {URGENCIES.map((urgency) => (
            <option key={urgency} value={urgency}>
              {URGENCY_OPTION_LABELS[urgency]}
            </option>
          ))}
        </select>
        <p className="field__hint" id="request-urgency-hint">
          <span className={`urgency-dot urgency-dot--${values.urgency}`} aria-hidden="true" />
          {URGENCY_LABELS[values.urgency]} priority: {URGENCY_HINTS[values.urgency]}
        </p>
      </div>

      <div className="field">
        <label htmlFor="request-location">Shelter location</label>
        <input
          ref={(node) => {
            inputRefs.current.location = node
          }}
          id="request-location"
          name="location"
          type="text"
          list="request-location-options"
          value={values.location}
          onChange={(event) => updateField('location', event.target.value)}
          placeholder="e.g. Navrangpura"
          autoComplete="address-level2"
          aria-invalid={Boolean(errors.location)}
          aria-describedby={errors.location ? 'request-location-error' : undefined}
        />
        {locationSuggestions.length > 0 ? (
          <datalist id="request-location-options">
            {locationSuggestions.map((location) => (
              <option key={location} value={location} />
            ))}
          </datalist>
        ) : null}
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
