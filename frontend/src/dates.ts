export function getDateAfter30Days(value: string) {
  const date = new Date(`${value}T00:00:00.000Z`)
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    return ''
  }

  date.setUTCDate(date.getUTCDate() + 30)
  return date.toISOString().slice(0, 10)
}

export function formatDate(value: string) {
  const parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  const date = new Date(`${value}T00:00:00.000Z`)
  if (!parts || Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    return value
  }

  return `${parts[3]}/${parts[2]}/${parts[1].slice(-2)}`
}
