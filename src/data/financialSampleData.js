// Fixed, illustrative sample records. Replace this module with the FastAPI data adapter later.
const yearRows = (financialYear, months, revenue, expenses) => months.map((month, index) => ({
  financialYear,
  month,
  date: `${financialYear.slice(2)}-${String(index + 1).padStart(2, '0')}-01`,
  revenue: revenue[index] * 1000,
  expenses: expenses[index] * 1000,
}))

export const financialYears = ['FY2024', 'FY2025', 'FY2026']

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export const monthlyFinancialData = [
  ...yearRows('FY2024', months,
    [600, 630, 650, 670, 680, 690, 700, 710, 720, 750, 800, 800],
    [450, 460, 470, 480, 490, 500, 510, 520, 530, 540, 560, 790]),
  ...yearRows('FY2025', months,
    [750, 780, 800, 820, 830, 840, 850, 860, 870, 890, 900, 910],
    [520, 530, 540, 550, 560, 570, 580, 590, 600, 610, 620, 930]),
  ...yearRows('FY2026', months,
    [880, 920, 960, 980, 1000, 1010, 1020, 1040, 1060, 1080, 1120, 1330],
    [640, 650, 660, 670, 680, 690, 700, 700, 710, 720, 760, 820]),
]

// Illustrative balance sheet inputs used only for the ratio cards.
export const balanceSheetSampleData = {
  FY2024: { currentAssets: 2200000, currentLiabilities: 1100000, totalDebt: 6000000, shareholdersEquity: 10000000 },
  FY2025: { currentAssets: 2700000, currentLiabilities: 1200000, totalDebt: 7000000, shareholdersEquity: 12000000 },
  FY2026: { currentAssets: 3100000, currentLiabilities: 1250000, totalDebt: 8000000, shareholdersEquity: 16000000 },
}
