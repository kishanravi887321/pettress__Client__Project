import { useRef } from 'react'
import { formatDate } from './dates'

type DateFieldProps = {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
}

function DateField({ id, label, value, onChange }: DateFieldProps) {
  const datePickerRef = useRef<HTMLInputElement>(null)

  function openDatePicker() {
    const datePicker = datePickerRef.current
    if (!datePicker) {
      return
    }

    if (typeof datePicker.showPicker === 'function') {
      datePicker.showPicker()
      return
    }

    datePicker.click()
  }

  return (
    <div className="record-input-field">
      <label htmlFor={id}>{label}</label>
      <div className="date-picker-control">
        <output className="date-picker-value" htmlFor={id}>{formatDate(value)}</output>
        <button
          aria-label={`Choose ${label.toLocaleLowerCase()}`}
          className="date-picker-button"
          onClick={openDatePicker}
          type="button"
        >
          <svg aria-hidden="true" viewBox="0 0 20 20" fill="none">
            <rect x="3" y="4.5" width="14" height="13" rx="2" stroke="currentColor" strokeWidth="1.5" />
            <path d="M6.5 2.75v3.5m7-3.5v3.5M3 8h14" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5" />
          </svg>
        </button>
        <input
          aria-label={label}
          className="date-picker-native"
          id={id}
          lang="en-IN"
          onChange={(event) => onChange(event.target.value)}
          ref={datePickerRef}
          tabIndex={-1}
          type="date"
          value={value}
        />
      </div>
    </div>
  )
}

export default DateField
