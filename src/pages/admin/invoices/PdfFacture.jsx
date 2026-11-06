import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Paintbrush, PaintRoller } from 'lucide-react'
import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import interRegularUrl from './fonts/Inter-Regular.ttf?url'
import interSemiBoldUrl from './fonts/Inter-SemiBold.ttf?url'
import interBoldUrl from './fonts/Inter-Bold.ttf?url'
import businessInfo from './businessInfo'

/*
  Palette : #001B48 · #02457A · #018ABE · #97CADB · #D6E8EE
*/
const PAGE = { width: 210, left: 15, right: 195, bottom: 273 }
const COLORS = {
  black: [0, 27, 72], // #001B48 : textes et titres
  gray: [2, 69, 122], // #02457A : textes secondaires
  lightGray: [151, 202, 219], // #97CADB : lignes
  headerGray: [214, 232, 238], // #D6E8EE
  white: [255, 255, 255],
  accent: [1, 138, 190], // #018ABE : ligne du total
  navy: [0, 27, 72], // #001B48 : en-tête du tableau
  rowTint: [244, 249, 251], // lignes alternées
}

const finiteNumber = (value, fallback = 0) => {
  const number = Number(value)
  return Number.isFinite(number) ? number : fallback
}

const optionalNumber = (value) => {
  if (value === null || value === undefined || value === '') return null
  const number = Number(value)
  return Number.isFinite(number) ? number : null
}

const toBase64 = (arrayBuffer) => {
  const bytes = new Uint8Array(arrayBuffer)
  let binary = ''
  const chunkSize = 0x8000
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize))
  }
  return btoa(binary)
}

const registerPdfFonts = async (document) => {
  const fonts = [
    ['Inter-Regular.ttf', interRegularUrl, 'normal'],
    ['Inter-SemiBold.ttf', interSemiBoldUrl, 'semibold'],
    ['Inter-Bold.ttf', interBoldUrl, 'bold'],
  ]
  const loadedFonts = await Promise.all(fonts.map(async ([fileName, url, style]) => {
    const response = await fetch(url)
    if (!response.ok) throw new Error(`Impossible de charger la police ${fileName}.`)
    return { fileName, style, base64: toBase64(await response.arrayBuffer()) }
  }))

  loadedFonts.forEach(({ fileName, style, base64 }) => {
    document.addFileToVFS(fileName, base64)
    document.addFont(fileName, 'Inter', style)
  })
}

// Single amount formatter: regular grouped spaces, no slash separators or padded decimals.
const formatAmount = (amount) => {
  const number = optionalNumber(amount)
  if (number === null) return '—'
  const formatted = new Intl.NumberFormat('fr-FR', {
    useGrouping: true,
    maximumFractionDigits: 2,
  }).format(number).replace(/[\u00a0\u202f]/g, ' ')
  return `${formatted} ${businessInfo.currency || 'DA'}`
}

const formatQuantity = (quantity) => {
  const number = optionalNumber(quantity)
  return number === null
    ? '—'
    : new Intl.NumberFormat('fr-FR', { useGrouping: false, maximumFractionDigits: 2 }).format(number)
}

const formatDate = (date) => {
  if (!date) return ''
  const parsed = new Date(date)
  return Number.isNaN(parsed.getTime()) ? '' : parsed.toLocaleDateString('fr-FR')
}

const getClientCode = (invoice, client) => {
  const rawId = client?._id || invoice.client?._id || invoice.client
  const id = typeof rawId === 'string' ? rawId : rawId?.toString?.()
  if (!id || !/^[a-f\d]{24}$/i.test(id)) return ''
  return `CLI-${id.slice(-8).toUpperCase()}`
}

const renderIconContents = (Icon) => renderToStaticMarkup(createElement(Icon, {
  size: 28,
  color: '#001B48',
  strokeWidth: 2,
  'aria-hidden': true,
})).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '')
  .replace(/stroke="currentColor"/g, 'stroke="#001B48"')
  .replace(/color="#001B48"/g, 'color="#001B48"')

const createBrandLogoSvg = () => {
  const roller = renderIconContents(PaintRoller)
  const brush = renderIconContents(Paintbrush)
  return `<svg xmlns="http://www.w3.org/2000/svg" width="260" height="56" viewBox="0 0 260 56" fill="none"><g transform="translate(0 4)" color="#001B48" stroke="#001B48" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${roller}</g><text x="36" y="23" fill="#001B48" stroke="none" font-family="Bodoni Moda, Georgia, serif" font-size="20" font-weight="700" letter-spacing="0.5">Arslane<tspan fill="#018ABE">Decor</tspan></text><g transform="translate(203 3) scale(.7)" color="#001B48" stroke="#001B48" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${brush}</g><text x="36" y="46" fill="#02457A" stroke="none" font-family="Arial, sans-serif" font-size="9" font-weight="600" letter-spacing="1.1">PEINTURE &amp; ART MURAL</text></svg>`
}

const loadSvgAsPng = (svg) => new Promise((resolve, reject) => {
  const image = new Image()
  const objectUrl = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }))
  image.onload = () => {
    try {
      const canvas = document.createElement('canvas')
      canvas.width = image.naturalWidth
      canvas.height = image.naturalHeight
      const context = canvas.getContext('2d')
      if (!context) throw new Error('Canvas indisponible.')
      context.drawImage(image, 0, 0)
      resolve(canvas.toDataURL('image/png'))
    } catch (error) {
      reject(error)
    } finally {
      URL.revokeObjectURL(objectUrl)
    }
  }
  image.onerror = () => {
    URL.revokeObjectURL(objectUrl)
    reject(new Error('Impossible de préparer le logo ArslaneDecor.'))
  }
  image.src = objectUrl
})

// Derive PDF amounts from the saved quantity and unit price (never the live catalog).
const getLineAmounts = (item) => {
  const quantity = optionalNumber(item.quantity)
  const unitPrice = optionalNumber(item.unitPrice)
  const subtotal = quantity !== null && unitPrice !== null ? quantity * unitPrice : null
  const discountPercentage = optionalNumber(item.discountPercentage)
  const discountAmount = subtotal === null
    ? finiteNumber(item.discountAmount)
    : discountPercentage !== null
      ? Math.min(subtotal, Math.round((subtotal * discountPercentage / 100 + Number.EPSILON) * 100) / 100)
      : Math.min(subtotal, finiteNumber(item.discountAmount))
  return {
    quantity,
    unitPrice,
    subtotal,
    discountAmount,
    total: subtotal === null ? null : Math.max(0, subtotal - discountAmount),
  }
}

const getRequestReference = (invoice) => {
  const request = invoice.request
  const requestId = typeof request === 'string' ? request : request?._id?.toString?.()
  return requestId ? `Devis lié  ${requestId.slice(-8).toUpperCase()}` : ''
}

const downloadInvoicePdf = async (invoice) => {
  const document = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true })
  const client = { ...(invoice.client || {}), ...(invoice.clientSnapshot || {}) }
  const items = invoice.lineItems?.length
    ? invoice.lineItems
    : [{ description: invoice.description || 'Prestation', quantity: 1, unit: 'forfait', unitPrice: invoice.amount }]
  const lines = items.map(getLineAmounts)
  const subtotal = Math.round(lines.reduce((sum, line) => sum + (line.subtotal ?? 0), 0) * 100) / 100
  const discountTotal = Math.round(lines.reduce((sum, line) => sum + line.discountAmount, 0) * 100) / 100
  const totalAmount = Math.max(0, Math.round((subtotal - discountTotal + Number.EPSILON) * 100) / 100)
  const clientCode = client.customerCode || getClientCode(invoice, client)
  const logo = await loadSvgAsPng(createBrandLogoSvg())
  await registerPdfFonts(document)

  const drawLabel = (text, x, y) => {
    document.setFont('helvetica', 'bold')
    document.setFontSize(8)
    document.setTextColor(...COLORS.black)
    document.text(text.toLocaleUpperCase('fr-FR'), x, y)
  }
  const drawValue = (text, x, y, options = {}) => {
    document.setFont('helvetica', 'normal')
    document.setFontSize(8.5)
    document.setTextColor(...COLORS.black)
    document.text(String(text), x, y, options)
  }

  // Header: large invoice title and company identity on the left, logo on the right.
  document.setFont('helvetica', 'bold')
  document.setFontSize(31)
  document.setTextColor(...COLORS.black)
  document.text('FACTURE', PAGE.left, 23)
  document.setFontSize(12)
  document.text('ArslaneDecor', PAGE.left, 31)
  const companyLines = [
    businessInfo.address,
    businessInfo.phone,
    businessInfo.email,
    businessInfo.website,
    ...Object.entries(businessInfo.legalIdentifiers || {}).map(([label, value]) => value && `${label} : ${value}`),
  ].filter((line) => typeof line === 'string' && line.trim())
  document.setFont('helvetica', 'normal')
  document.setFontSize(8)
  document.setTextColor(...COLORS.gray)
  const wrappedCompanyLines = companyLines.flatMap((line) => document.splitTextToSize(line, 90))
  if (wrappedCompanyLines.length) document.text(wrappedCompanyLines, PAGE.left, 37, { lineHeightFactor: 1.35 })
  document.addImage(logo, 'PNG', 137, 12, 58, 12.5)

  // Three information columns, collapsing to two when no reference/status exists.
  const requestReference = getRequestReference(invoice)
  const paidAmount = optionalNumber(invoice.amountPaid ?? invoice.paidAmount)
  const balanceDue = optionalNumber(invoice.balanceDue ?? invoice.remainingAmount)
  const statusLabel = invoice.paymentStatus === 'paid'
    ? 'Payée'
    : paidAmount > 0 && totalAmount > paidAmount
      ? 'Partiellement payée'
      : 'Non payée'
  const hasReferenceColumn = Boolean(requestReference || statusLabel)
  const issuedAt = formatDate(invoice.issueDate || invoice.createdAt)
  const dueAt = formatDate(invoice.dueDate)
  const infoTop = 66
  const clientName = `${client.firstName || ''} ${client.lastName || ''}`.trim() || 'Client'
  drawLabel('Facturé à', PAGE.left, infoTop)
  document.setFont('helvetica', 'bold')
  document.setFontSize(10)
  document.setTextColor(...COLORS.black)
  const clientNameLines = document.splitTextToSize(clientName, 54)
  document.text(clientNameLines, PAGE.left, infoTop + 7)
  const clientLines = [
    client.phone && `Téléphone : ${client.phone}`,
    client.address && `Adresse : ${client.address}`,
    client.email && `E-mail : ${client.email}`,
    clientCode && `Code client : ${clientCode}`,
  ].filter(Boolean)
  document.setFont('helvetica', 'normal')
  document.setFontSize(7.5)
  document.setTextColor(...COLORS.gray)
  const wrappedClientLines = clientLines.flatMap((line) => document.splitTextToSize(line, 56))
  const clientDetailsY = infoTop + 7 + clientNameLines.length * 4.5 + 1
  if (wrappedClientLines.length) document.text(wrappedClientLines, PAGE.left, clientDetailsY, { lineHeightFactor: 1.35 })

  const referenceX = 78
  if (hasReferenceColumn) {
    drawLabel('Référence', referenceX, infoTop)
    let referenceY = infoTop + 7
    if (requestReference) {
      drawValue(requestReference, referenceX, referenceY, { maxWidth: 48 })
      referenceY += 6
    }
    drawValue(`Statut : ${statusLabel}`, referenceX, referenceY, { maxWidth: 48 })
  }

  const invoiceInfoX = hasReferenceColumn ? 137 : 112
  const invoiceValueX = PAGE.right
  drawLabel('Facture', invoiceInfoX, infoTop)
  const invoiceRows = [
    ['FACTURE N°', invoice.invoiceNumber || '—'],
    ['DATE D’ÉMISSION', issuedAt],
    ...(dueAt ? [['ÉCHÉANCE', dueAt]] : []),
  ]
  invoiceRows.forEach(([label, value], index) => {
    const y = infoTop + 8 + index * 7
    document.setFont('helvetica', 'bold')
    document.setFontSize(7)
    document.setTextColor(...COLORS.gray)
    document.text(label, invoiceInfoX, y)
    drawValue(value, invoiceValueX, y, { align: 'right' })
  })

  const tableStartY = Math.max(112, clientDetailsY + wrappedClientLines.length * 3.8 + 6)
  document.setDrawColor(...COLORS.lightGray)
  document.setLineWidth(0.3)
  document.line(PAGE.left, tableStartY - 6, PAGE.right, tableStartY - 6)

  // Fixed four-column table: quantity, description/unit, unit price, and amount.
  const body = items.map((item, index) => {
    const line = lines[index]
    const description = typeof item.description === 'string' && item.description.trim()
      ? item.description.trim()
      : 'Prestation'
    const unit = typeof item.unit === 'string' && item.unit.trim() ? item.unit.trim() : 'forfait'
    const detail = unit.toLowerCase() === 'forfait' ? description : `${description}\nUnité : ${unit}`
    return [formatQuantity(line.quantity), detail, formatAmount(line.unitPrice), formatAmount(line.total)]
  })

  autoTable(document, {
    startY: tableStartY,
    head: [['QTÉ', 'DESCRIPTION', 'PRIX UNITAIRE', 'MONTANT']],
    body,
    theme: 'plain',
    tableWidth: PAGE.right - PAGE.left,
    margin: { top: 22, bottom: 63, left: PAGE.left, right: PAGE.width - PAGE.right },
    rowPageBreak: 'avoid',
    showHead: 'everyPage',
    styles: {
      font: 'Inter',
      fontSize: 9,
      textColor: COLORS.black,
      cellPadding: { top: 4.5, right: 3, bottom: 4.5, left: 3 },
      overflow: 'linebreak',
      valign: 'middle',
      lineColor: COLORS.lightGray,
      lineWidth: { bottom: 0.15 },
      minCellHeight: 9,
    },
    headStyles: {
      fillColor: COLORS.navy,
      textColor: COLORS.white,
      fontStyle: 'bold',
      lineWidth: 0,
      minCellHeight: 10,
    },
    alternateRowStyles: { fillColor: COLORS.rowTint },
    columnStyles: {
      0: { cellWidth: 18, halign: 'center', font: 'Inter', fontStyle: 'normal' },
      1: { cellWidth: 86, halign: 'left' },
      2: { cellWidth: 38, halign: 'right', font: 'Inter', fontStyle: 'semibold', fontSize: 10 },
      3: { cellWidth: 38, halign: 'right', font: 'Inter', fontStyle: 'semibold', fontSize: 10, textColor: COLORS.black },
    },
  })

  const totalsRows = [
    ['Sous-total', formatAmount(subtotal)],
    ...(discountTotal > 0 ? [['Remise', formatAmount(discountTotal)]] : []),
  ]
  let totalsY = document.lastAutoTable.finalY + 8
  const paidBalanceRows = [
    ...(paidAmount !== null && paidAmount > 0 && paidAmount < totalAmount ? [['Montant payé', formatAmount(paidAmount)]] : []),
    ...(balanceDue !== null && paidAmount !== null && paidAmount > 0 && paidAmount < totalAmount ? [['Solde restant', formatAmount(balanceDue)]] : []),
  ]
  const totalsBlockHeight = totalsRows.length * 6 + 23 + paidBalanceRows.length * 6
  if (totalsY + totalsBlockHeight > PAGE.bottom - 28) {
    document.addPage()
    totalsY = 25
  }
  const totalsLabelX = 115
  const totalsValueX = PAGE.right - 3
  totalsRows.forEach(([label, value], index) => {
    const y = totalsY + index * 6
    document.setFont('Inter', 'semibold')
    document.setFontSize(11)
    document.setTextColor(...COLORS.gray)
    document.text(label, totalsLabelX, y)
    document.setFont('Inter', 'semibold')
    document.setTextColor(...COLORS.black)
    document.text(value, totalsValueX, y, { align: 'right' })
  })
  const totalY = totalsY + totalsRows.length * 6 + 4
  document.setDrawColor(...COLORS.accent)
  document.setLineWidth(0.45)
  document.line(totalsLabelX, totalY - 5, PAGE.right, totalY - 5)
  document.setFont('Inter', 'bold')
  document.setFontSize(11)
  document.setTextColor(...COLORS.black)
  document.text('TOTAL À PAYER', totalsLabelX, totalY + 2)
  document.setFont('Inter', 'bold')
  document.setFontSize(17)
  document.text(formatAmount(totalAmount), totalsValueX, totalY + 2, { align: 'right' })

  paidBalanceRows.forEach(([label, value], index) => {
    const y = totalY + 14 + index * 6
    document.setFont('Inter', 'semibold')
    document.setFontSize(11)
    document.setTextColor(...COLORS.gray)
    document.text(label, totalsLabelX, y)
    document.setFont('Inter', 'semibold')
    document.setTextColor(...COLORS.black)
    document.text(value, totalsValueX, y, { align: 'right' })
  })

  // Thank-you and configured payment terms are reserved above the footer on each page.
  const pageCount = document.getNumberOfPages()
  for (let pageNumber = 1; pageNumber <= pageCount; pageNumber += 1) {
    document.setPage(pageNumber)
    if (pageNumber > 1) {
      document.setFont('helvetica', 'bold')
      document.setFontSize(8)
      document.setTextColor(...COLORS.gray)
      document.text(`FACTURE ${invoice.invoiceNumber || '—'}`, PAGE.left, 13)
    }
    const footerTop = 257
    document.setFont('times', 'italic')
    document.setFontSize(23)
    document.setTextColor(...COLORS.black)
    document.text('Merci', PAGE.left, footerTop + 8)
    if (typeof businessInfo.paymentTerms === 'string' && businessInfo.paymentTerms.trim()) {
      document.setDrawColor(...COLORS.accent)
      document.setLineWidth(0.35)
      document.line(68, footerTop - 1, 68, footerTop + 12)
      drawLabel('Conditions de paiement', 74, footerTop + 2)
      document.setFont('helvetica', 'normal')
      document.setFontSize(8)
      document.setTextColor(...COLORS.gray)
      document.text(document.splitTextToSize(businessInfo.paymentTerms, 105), 74, footerTop + 8)
    }
    document.setDrawColor(...COLORS.lightGray)
    document.setLineWidth(0.3)
    document.line(PAGE.left, 279, PAGE.right, 279)
    document.setFont('helvetica', 'normal')
    document.setFontSize(7.5)
    document.setTextColor(...COLORS.gray)
    document.text('© ArslaneDecor — Peinture & Art Mural', PAGE.left, 286)
    document.text(`${invoice.invoiceNumber || 'Facture'}${clientCode ? ` · ${clientCode}` : ''} · ${pageNumber}/${pageCount}`, PAGE.right, 286, { align: 'right' })
  }

  document.save(`${(invoice.invoiceNumber || 'facture').replace(/[^\w-]/g, '_')}.pdf`)
}

export default downloadInvoicePdf