import { useMemo, useState } from 'react'
import { Banknote, CalendarDays, IndianRupee, Percent, ReceiptText } from 'lucide-react'
import AnalyticsFilters from '../components/analytics/AnalyticsFilters.jsx'
import AnalyticsKpiCard from '../components/analytics/AnalyticsKpiCard.jsx'
import FinancialRatios from '../components/analytics/FinancialRatios.jsx'
import MonthlyComparisonChart from '../components/analytics/MonthlyComparisonChart.jsx'
import ProfitLossAnalysis from '../components/analytics/ProfitLossAnalysis.jsx'
import YearComparisonChart from '../components/analytics/YearComparisonChart.jsx'
import { balanceSheetSampleData, financialYears, monthlyFinancialData } from '../data/financialSampleData.js'
import { calculateFinancialRatios, calculateFinancialSummary, filterFinancialRows, summarizeByFinancialYear } from '../utils/analyticsCalculations.js'
import { formatINR } from '../utils/formatters.js'

const dateBounds = {
  All: ['2024-01-01', '2026-12-31'],
  FY2024: ['2024-01-01', '2024-12-31'],
  FY2025: ['2025-01-01', '2025-12-31'],
  FY2026: ['2026-01-01', '2026-12-31'],
}

export default function Analytics() {
  const [financialYear, setFinancialYear] = useState('All')
  const [fromDate, setFromDate] = useState(dateBounds.All[0])
  const [toDate, setToDate] = useState(dateBounds.All[1])

  const filteredRows = useMemo(() => filterFinancialRows(monthlyFinancialData, { financialYear, fromDate, toDate }), [financialYear, fromDate, toDate])
  const summary = useMemo(() => calculateFinancialSummary(filteredRows), [filteredRows])
  const yearSummaries = useMemo(() => summarizeByFinancialYear(monthlyFinancialData, financialYears), [])
  const chartRows = useMemo(() => filteredRows.map((row) => ({ ...row, chartLabel: financialYear === 'All' ? `${row.month} '${row.financialYear.slice(-2)}` : row.month })), [filteredRows, financialYear])

  const ratioYear = financialYear === 'All' ? (filteredRows.at(-1)?.financialYear || 'FY2026') : financialYear
  const ratios = calculateFinancialRatios(yearSummaries.find((year) => year.financialYear === ratioYear) || summary, balanceSheetSampleData[ratioYear])
  const periodLabel = financialYear === 'All' ? 'all sample years' : financialYear

  const handleYearChange = (nextYear) => {
    setFinancialYear(nextYear)
    setFromDate(dateBounds[nextYear][0])
    setToDate(dateBounds[nextYear][1])
  }

  return <div className="mx-auto w-full max-w-[1500px] space-y-6">
    <header className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-sm font-semibold uppercase tracking-[0.14em] text-indigo-600">FINANCIAL INTELLIGENCE</p><h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Financial Analytics</h1><p className="mt-1 max-w-2xl text-sm text-slate-500">Explore revenue, profitability, and financial health across your sample periods.</p></div><span className="inline-flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800"><CalendarDays size={15} />Illustrative sample data</span></header>

    <AnalyticsFilters financialYear={financialYear} fromDate={fromDate} toDate={toDate} onFinancialYearChange={handleYearChange} onFromDateChange={setFromDate} onToDateChange={setToDate} />

    <section className="grid grid-cols-2 gap-3 xl:grid-cols-4" aria-label="Financial summary">
      <AnalyticsKpiCard title="Total Revenue" value={formatINR(summary.revenue)} helper={periodLabel} icon={Banknote} sentiment="positive" />
      <AnalyticsKpiCard title="Total Expenses" value={formatINR(summary.expenses)} helper="Operating outflow · selected period" icon={ReceiptText} sentiment="neutral" />
      <AnalyticsKpiCard title="Net Profit" value={formatINR(summary.netProfit)} helper={summary.netProfit >= 0 ? 'Revenue exceeds expenses' : 'Expenses exceed revenue'} icon={IndianRupee} sentiment={summary.netProfit >= 0 ? 'positive' : 'negative'} />
      <AnalyticsKpiCard title="Profit Margin" value={`${summary.profitMargin.toFixed(1)}%`} helper="Net profit ÷ revenue" icon={Percent} sentiment={summary.profitMargin >= 0 ? 'positive' : 'negative'} />
    </section>

    <section className="grid gap-5 xl:grid-cols-2"><MonthlyComparisonChart data={chartRows} financialYear={periodLabel} /><YearComparisonChart data={yearSummaries} selectedYear={financialYear} /></section>

    <section className="grid items-start gap-5 xl:grid-cols-2"><ProfitLossAnalysis summary={summary} periodLabel={periodLabel} /><FinancialRatios ratios={ratios} financialYear={ratioYear} /></section>

    <p className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs leading-5 text-slate-500">Sample figures are fixed illustrative data for interface testing. Revenue and expenses are aggregated from the monthly sample rows; profit, margin, and ratios are calculated by reusable helpers. Replace the sample data adapter with PostgreSQL-backed FastAPI responses when available.</p>
  </div>
}
