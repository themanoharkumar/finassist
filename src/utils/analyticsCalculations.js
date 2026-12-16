export function calculateFinancialSummary(rows = []) {
  const totals = rows.reduce((summary, row) => ({
    revenue: summary.revenue + row.revenue,
    expenses: summary.expenses + row.expenses,
  }), { revenue: 0, expenses: 0 })
  const netProfit = totals.revenue - totals.expenses
  return {
    ...totals,
    netProfit,
    profitMargin: totals.revenue === 0 ? 0 : (netProfit / totals.revenue) * 100,
  }
}

export function summarizeByFinancialYear(rows = [], financialYears = []) {
  return financialYears.map((financialYear) => {
    const summary = calculateFinancialSummary(rows.filter((row) => row.financialYear === financialYear))
    return { financialYear, ...summary }
  })
}

export function calculateFinancialRatios(summary, balanceSheet = {}) {
  const currentRatio = balanceSheet.currentLiabilities
    ? balanceSheet.currentAssets / balanceSheet.currentLiabilities
    : null
  const debtToEquity = balanceSheet.shareholdersEquity
    ? balanceSheet.totalDebt / balanceSheet.shareholdersEquity
    : null
  const returnOnEquity = balanceSheet.shareholdersEquity
    ? (summary.netProfit / balanceSheet.shareholdersEquity) * 100
    : null

  return { currentRatio, debtToEquity, returnOnEquity }
}

export function filterFinancialRows(rows = [], { financialYear = 'All', fromDate = '', toDate = '' } = {}) {
  return rows.filter((row) => {
    const inFinancialYear = financialYear === 'All' || row.financialYear === financialYear
    // Each row is a monthly aggregate; include it when that month overlaps the date range.
    const monthStart = `${row.date.slice(0, 7)}-01`
    const monthEnd = `${row.date.slice(0, 7)}-31`
    const inDateRange = (!fromDate || monthEnd >= fromDate) && (!toDate || monthStart <= toDate)
    return inFinancialYear && inDateRange
  })
}
