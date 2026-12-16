export async function downloadManagerPdf(title, lines, filename, subtitle = 'Demonstration data') {
  const { jsPDF } = await import('jspdf')
  const pdf = new jsPDF({ unit: 'pt', format: 'a4' })
  const margin = 48
  const sanitizePdfText = (value) => String(value).replaceAll('₹', 'INR ').replaceAll('Â·', '·').replaceAll('â€”', '-').replaceAll('â€“', '-')
  let y = 54
  pdf.setFont('helvetica', 'bold'); pdf.setFontSize(18); pdf.text(sanitizePdfText(title), margin, y); y += 24
  pdf.setFont('helvetica', 'normal'); pdf.setFontSize(9); pdf.text(`Generated ${new Date().toLocaleString('en-IN')} | ${sanitizePdfText(subtitle)}`, margin, y); y += 26
  pdf.setDrawColor(56, 48, 44); pdf.line(margin, y - 12, 547, y - 12)
  pdf.setFontSize(10)
  for (const line of lines) {
    const wrapped = pdf.splitTextToSize(sanitizePdfText(line), 495)
    if (y + wrapped.length * 14 > 770) { pdf.addPage(); y = 54 }
    pdf.text(wrapped, margin, y); y += wrapped.length * 14 + 6
  }
  const pages = pdf.getNumberOfPages()
  for (let page = 1; page <= pages; page += 1) {
    pdf.setPage(page)
    pdf.setFontSize(8)
    pdf.text(`${page} / ${pages}`, 547, 812, { align: 'right' })
  }
  pdf.save(filename)
}
