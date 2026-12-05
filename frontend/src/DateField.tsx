import { useRef } from 'react'
import { Calendar } from 'lucide-react'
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
    <div className="flex flex-col gap-1.5">
      <label className="text-xs font-semibold text-[#232E32]/75" htmlFor={id}>
        {label}
      </label>
      <div className="relative flex h-10 items-center justify-between rounded-xl border border-[#232E32]/12 bg-white px-3 text-sm text-[#232E32] focus-within:border-[#1B47DB] focus-within:ring-2 focus-within:ring-[#1B47DB]/10">
        <output className="font-medium tabular-nums" htmlFor={id}>
          {formatDate(value)}
        </output>
        <button
          aria-label={`Choose ${label.toLocaleLowerCase()}`}
          className="rounded-lg p-1 text-[#232E32]/60 transition-colors hover:bg-[#EBEBEC] hover:text-[#1B47DB]"
          onClick={openDatePicker}
          type="button"
        >
          <Calendar className="h-4 w-4" />
        </button>
        <input
          aria-label={label}
          className="pointer-events-none absolute inset-0 h-full w-full opacity-0"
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
