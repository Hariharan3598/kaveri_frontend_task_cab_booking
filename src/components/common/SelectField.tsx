import { useId } from 'react'
import type { ChangeEvent } from 'react'

export interface SelectOption {
  readonly value: string
  readonly label: string
}

interface SelectFieldProps {
  readonly label: string
  readonly value: string
  readonly options: readonly SelectOption[]
  readonly placeholder?: string
  readonly error?: string
  readonly disabled?: boolean
  readonly onChange: (value: string) => void
}

/**
 * Labelled select with inline validation messaging.
 *
 * The label is bound to the control with a generated id (`useId`, so two
 * instances on one page cannot collide), and the error is wired through
 * `aria-describedby` with `aria-invalid`. A screen reader therefore announces
 * *why* the field is invalid, instead of the user only seeing red text they
 * cannot perceive.
 */
export const SelectField = ({
  label,
  value,
  options,
  placeholder = 'Select an option',
  error,
  disabled = false,
  onChange,
}: SelectFieldProps) => {
  const selectId = useId()
  const errorId = `${selectId}-error`

  const handleChange = (event: ChangeEvent<HTMLSelectElement>): void => {
    onChange(event.target.value)
  }

  return (
    <div className="field">
      <label className="field__label" htmlFor={selectId}>
        {label}
      </label>

      <select
        id={selectId}
        className={`field__control ${error ? 'field__control--invalid' : ''}`}
        value={value}
        disabled={disabled}
        onChange={handleChange}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
      >
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>

      {error ? (
        <p className="field__error" id={errorId}>
          {error}
        </p>
      ) : null}
    </div>
  )
}
