const parseLocalDate = (value) => {
  if (!value) return null
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(String(value)) ? `${value}T12:00:00` : value
  const parsed = new Date(normalized)
  return Number.isNaN(parsed.getTime()) ? null : parsed
}

export const formatINR = (amount) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(
    Number(amount || 0),
  )

export const formatDate = (value, options = { day: 'numeric', month: 'short', year: 'numeric' }) => {
  const parsed = parseLocalDate(value)
  return parsed ? new Intl.DateTimeFormat('en-IN', options).format(parsed) : '—'
}

export const paidRecordsForYear = (records, financialYear) =>
  records.filter(
    (record) => record.financialYear === financialYear && record.paid && Number.isFinite(record.netCredited),
  )

export const salaryTotals = (records, financialYear) =>
  paidRecordsForYear(records, financialYear).reduce(
    (totals, record) => ({
      credited: totals.credited + record.netCredited,
      incentives: totals.incentives + (record.earnings?.incentives || 0) + (record.earnings?.bonuses || 0),
    }),
    { credited: 0, incentives: 0 },
  )

export const latestPaidRecord = (records) =>
  [...records]
    .filter((record) => record.paid && record.netCredited != null)
    .sort((a, b) => (parseLocalDate(b.paymentDate)?.getTime() || 0) - (parseLocalDate(a.paymentDate)?.getTime() || 0))[0]
