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
  Palette : noir et gris uniquement
*/
const PAGE = { width: 210, left: 15, right: 195, bottom: 273 }
const COLORS = {
  black: [17, 17, 17], // titres, montants, textes principaux
  gray: [100, 100, 100], // textes secondaires
  lightGray: [210, 210, 210], // lignes de séparation
  white: [255, 255, 255],
  tableHead: [30, 30, 30], // en-tête du tableau
  rowTint: [247, 247, 247], // lignes alternées
}
const HEX = { black: '#111111', gray: '#646464' }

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

// Un seul format de montant : espaces simples, pas de décimales inutiles.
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
  color: HEX.black,
  strokeWidth: 2,
  'aria-hidden': true,
})).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '')
  .replace(/stroke="currentColor"/g, `stroke="${HEX.black}"`)

const createBrandLogoSvg = () => {
  const roller = renderIconContents(PaintRoller)
  const brush = renderIconContents(Paintbrush)
  return `<svg xmlns="http://www.w3.org/2000/svg" width="260" height="56" viewBox="0 0 260 56" fill="none"><g transform="translate(0 4)" color="${HEX.black}" stroke="${HEX.black}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${roller}</g><text x="36" y="23" fill="${HEX.black}" stroke="none" font-family="Bodoni Moda, Georgia, serif" font-size="20" font-weight="700" letter-spacing="0.5">Arslane<tspan fill="${HEX.gray}">Decor</tspan></text><g transform="translate(203 3) scale(.7)" color="${HEX.black}" stroke="${HEX.black}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${brush}</g><text x="36" y="46" fill="${HEX.gray}" stroke="none" font-family="Arial, sans-serif" font-size="9" font-weight="600" letter-spacing="1.1">PEINTURE &amp; ART MURAL</text></svg>`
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

// Utilise les valeurs enregistrées de la facture pour qu'un changement de catalogue ne la modifie pas.
const getLineAmounts = (item) => {
  const quantity = optionalNumber(item.quantity)
  const unitPrice = optionalNumber(item.unitPrice)
  const calculatedMaterials = (item.materials || []).reduce((total, material) =>
    total + finiteNumber(material.quantity) * finiteNumber(material.unitPrice), 0)
  const calculatedSubtotal = item.pricingMode === 'supply-installation' && item.pricingMethod === 'detailed'
    ? item.supplyMode === 'installation-only'
      ? finiteNumber(item.labourCost)
      : item.supplyMode === 'supply-only'
        ? calculatedMaterials
        : calculatedMaterials + finiteNumber(item.labourCost)
    : item.pricingMode === 'wall-preparation' && item.pricingMethod === 'fixed' ||
      item.pricingMode === 'supply-installation' && item.pricingMethod === 'simple' && item.pricingType === 'fixed'
      ? finiteNumber(item.fixedTotal)
      : quantity !== null && unitPrice !== null ? quantity * unitPrice : null
  const subtotal = optionalNumber(item.lineSubtotal) ?? calculatedSubtotal
  return {
    quantity,
    unitPrice: item.pricingMethod === 'detailed' || item.pricingMethod === 'fixed' || item.pricingType === 'fixed'
      ? null
      : unitPrice,
    subtotal,
    total: optionalNumber(item.lineTotal) ?? subtotal,
  }
}

// Fourniture et pose détaillée : pose + matériaux (montants fixes en DA).
const isFournitureEtPose = (item) =>
  item.pricingMode === 'supply-installation' && item.pricingMethod === 'detailed' &&
  item.supplyMode !== 'installation-only' && item.supplyMode !== 'supply-only'

const getRequestReference = (invoice) => {
  const request = invoice.request
  const requestId = typeof request === 'string' ? request : request?._id?.toString?.()
  return requestId ? `Devis lié ${requestId.slice(-8).toUpperCase()}` : ''
}

const downloadInvoicePdf = async (invoice) => {
  const document = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true })
  const client = { ...(invoice.client || {}), ...(invoice.clientSnapshot || {}) }
  const items = invoice.lineItems?.length
    ? invoice.lineItems
    : [{ description: invoice.description || 'Prestation', quantity: 1, unit: 'forfait', unitPrice: invoice.amount }]
  const lines = items.map(getLineAmounts)
  const subtotal = optionalNumber(invoice.subtotal) ?? Math.round(lines.reduce((sum, line) => sum + (line.subtotal ?? 0), 0) * 100) / 100
  const totalAmount = optionalNumber(invoice.amount) ?? subtotal
  const depositAmount = optionalNumber(invoice.depositAmount) ?? 0
  const remainingBalance = optionalNumber(invoice.remainingBalance) ?? Math.max(0, totalAmount - depositAmount)
  const clientCode = client.customerCode || getClientCode(invoice, client)
  const logo = await loadSvgAsPng(createBrandLogoSvg())
  await registerPdfFonts(document)

  // Petites aides de dessin : même police partout (Inter), deux couleurs seulement.
  const setText = (style, size, color) => {
    document.setFont('Inter', style)
    document.setFontSize(size)
    document.setTextColor(...color)
  }
  const drawLabel = (text, x, y) => {
    setText('bold', 8, COLORS.gray)
    document.text(text.toLocaleUpperCase('fr-FR'), x, y)
  }
  const drawValue = (text, x, y, options = {}) => {
    setText('normal', 9, COLORS.black)
    document.text(String(text), x, y, options)
  }

  // ── En-tête : titre et société à gauche, logo à droite ──
  setText('bold', 28, COLORS.black)
  document.text('FACTURE', PAGE.left, 25)
  const companyLines = [
    businessInfo.address,
    businessInfo.phone,
    businessInfo.email,
    businessInfo.website,
    ...Object.entries(businessInfo.legalIdentifiers || {}).map(([label, value]) => value && `${label} : ${value}`),
  ].filter((line) => typeof line === 'string' && line.trim())
  setText('normal', 8.5, COLORS.gray)
  const wrappedCompanyLines = companyLines.flatMap((line) => document.splitTextToSize(line, 90))
  if (wrappedCompanyLines.length) document.text(wrappedCompanyLines, PAGE.left, 36, { lineHeightFactor: 1.5 })
  document.addImage(logo, 'PNG', 137, 13, 58, 12.5)

  // ── Informations : client · référence · facture ──
  const requestReference = getRequestReference(invoice)
  const statusLabel = invoice.paymentStatus === 'paid'
    ? 'Payée'
    : depositAmount > 0 && totalAmount > depositAmount ? 'Partiellement payée' : 'Non payée'
  const issuedAt = formatDate(invoice.issueDate || invoice.createdAt)
  const dueAt = formatDate(invoice.dueDate)
  const infoTop = Math.max(70, 36 + wrappedCompanyLines.length * 5.3 + 10)

  document.setDrawColor(...COLORS.lightGray)
  document.setLineWidth(0.3)
  document.line(PAGE.left, infoTop - 8, PAGE.right, infoTop - 8)

  const clientName = `${client.firstName || ''} ${client.lastName || ''}`.trim() || 'Client'
  drawLabel('Facturé à', PAGE.left, infoTop)
  setText('bold', 11, COLORS.black)
  const clientNameLines = document.splitTextToSize(clientName, 56)
  document.text(clientNameLines, PAGE.left, infoTop + 8)
  const clientLines = [
    client.phone && `Téléphone : ${client.phone}`,
    client.address && `Adresse : ${client.address}`,
    client.email && `E-mail : ${client.email}`,
    clientCode && `Code client : ${clientCode}`,
  ].filter(Boolean)
  setText('normal', 8.5, COLORS.gray)
  const wrappedClientLines = clientLines.flatMap((line) => document.splitTextToSize(line, 56))
  const clientDetailsY = infoTop + 8 + clientNameLines.length * 5 + 2
  if (wrappedClientLines.length) document.text(wrappedClientLines, PAGE.left, clientDetailsY, { lineHeightFactor: 1.5 })

  const referenceX = 78
  drawLabel('Référence', referenceX, infoTop)
  let referenceY = infoTop + 8
  if (requestReference) {
    drawValue(requestReference, referenceX, referenceY, { maxWidth: 50 })
    referenceY += 6
  }
  drawValue(`Statut : ${statusLabel}`, referenceX, referenceY, { maxWidth: 50 })

  const invoiceInfoX = 137
  drawLabel('Détails', invoiceInfoX, infoTop)
  const invoiceRows = [
    ['N° de facture', invoice.invoiceNumber || '—'],
    ['Émission', issuedAt],
    ...(dueAt ? [['Échéance', dueAt]] : []),
  ]
  invoiceRows.forEach(([label, value], index) => {
    const y = infoTop + 8 + index * 7
    setText('normal', 8.5, COLORS.gray)
    document.text(label, invoiceInfoX, y)
    setText('semibold', 9, COLORS.black)
    document.text(String(value), PAGE.right, y, { align: 'right' })
  })

  const tableStartY = Math.max(infoTop + 50, clientDetailsY + wrappedClientLines.length * 4.5 + 12)

  // ── Tableau : quantité, description, prix unitaire, montant ──
  // Chaque service peut produire plusieurs lignes (F/P : pose, matériaux, total F/P).
  // `index` sert à alterner la teinte par service, pas par ligne.
  const body = items.flatMap((item, index) => {
    const line = lines[index]
    const tint = index % 2 === 1 ? { fillColor: COLORS.rowTint } : {}
    const makeRow = (cells, cellStyles = []) => cells.map((content, column) => ({
      content,
      styles: { ...tint, ...(cellStyles[column] || {}) },
    }))

    const description = typeof item.description === 'string' && item.description.trim()
      ? item.description.trim()
      : 'Prestation'
    const unit = typeof item.unit === 'string' && item.unit.trim() ? item.unit.trim() : 'forfait'
    const isFlat = unit.toLowerCase() === 'forfait'

    // ── Fourniture et pose (F/P) : pose, puis matériaux en montants fixes, puis total ──
    if (isFournitureEtPose(item)) {
      const labour = finiteNumber(item.labourCost)
      const quantity = optionalNumber(item.quantity)
      const unitPrice = optionalNumber(item.unitPrice)
      // Affiche quantité × prix seulement s'ils correspondent bien au montant de pose enregistré.
      const showRate = quantity !== null && unitPrice !== null && Math.abs(quantity * unitPrice - labour) < 0.01
      const materials = item.materials || []
      const serviceDescription = item.categoryId && description.startsWith(`${item.categoryId} (`)
        ? description
        : [description, [item.categoryId, 'Fourniture et pose (F/P)'].filter(Boolean).join(' · ')].join('\n')

      const labourRow = makeRow([
        showRate ? (isFlat ? '1' : `${formatQuantity(quantity)} ${unit}`) : '—',
        serviceDescription,
        showRate ? formatAmount(unitPrice) : '—',
        formatAmount(labour),
      ])

      const subRowStyle = { textColor: COLORS.gray, fontStyle: 'normal', minCellHeight: 10, cellPadding: { top: 3, right: 4, bottom: 3, left: 4 } }
      const materialRows = materials.map((material) => {
        const materialQuantity = optionalNumber(material.quantity)
        const materialPrice = optionalNumber(material.unitPrice)
        const materialUnit = typeof material.unit === 'string' ? material.unit.trim() : ''
        // Un matériau = montant fixe : pas de quantité ni de prix unitaire affichés.
        const isFixedAmount = (materialQuantity === null || materialQuantity === 1) &&
          (!materialUnit || materialUnit.toLowerCase() === 'forfait')
        const amount = optionalNumber(material.subtotal) ??
          (materialQuantity !== null && materialPrice !== null ? materialQuantity * materialPrice : materialPrice)
        return makeRow([
          isFixedAmount ? '—' : `${formatQuantity(materialQuantity)} ${materialUnit}`.trim(),
          material.name || 'Matériau',
          isFixedAmount ? '—' : formatAmount(materialPrice),
          formatAmount(amount),
        ], [
          subRowStyle,
          { ...subRowStyle, cellPadding: { top: 3, right: 4, bottom: 3, left: 9 } },
          subRowStyle,
          subRowStyle,
        ])
      })

      // Sans matériaux, la ligne de pose suffit : pas de total F/P en double.
      const totalRows = materials.length
        ? [makeRow(['', 'Total F/P', '', formatAmount(line.total)], [
          {},
          { fontStyle: 'bold' },
          {},
          { fontStyle: 'bold' },
        ])]
        : []
      return [labourRow, ...materialRows, ...totalRows]
    }

    // ── Autres services : une seule ligne, comme avant ──
    const pricingLabel = item.pricingMode === 'supply-installation'
      ? `${item.supplyMode === 'installation-only' ? 'Pose seulement' : item.supplyMode === 'supply-only' ? 'Fourniture seulement' : 'Fourniture et pose'}${item.pricingMethod === 'simple' && item.pricingType === 'fixed' ? ' · Forfait' : ''}`
      : item.pricingMode === 'wall-preparation'
        ? item.pricingMethod === 'fixed' ? 'Forfait' : 'Prix au m²'
        : ''
    const isDetailed = item.pricingMode === 'supply-installation' && item.pricingMethod === 'detailed'
    const categoryLabel = item.categoryId && !description.startsWith(`${item.categoryId} (`) ? item.categoryId : ''
    const detail = [
      description,
      [categoryLabel, pricingLabel].filter(Boolean).join(' · '),
      ...(isDetailed && item.supplyMode !== 'installation-only'
        ? (item.materials || []).map((material) => `Matériau : ${material.name} · ${formatQuantity(material.quantity)} ${material.unit} × ${formatAmount(material.unitPrice)} = ${formatAmount(material.subtotal)}`)
        : []),
      isDetailed && item.supplyMode !== 'supply-only' ? `Main-d’œuvre : ${formatAmount(item.labourCost)}` : '',
    ].filter(Boolean).join('\n')
    const quantityText = isFlat ? '1' : `${formatQuantity(line.quantity)} ${unit}`
    return [makeRow([quantityText, detail, formatAmount(line.unitPrice), formatAmount(line.total)])]
  })

  autoTable(document, {
    startY: tableStartY,
    head: [['QUANTITÉ', 'DESCRIPTION', 'PRIX UNITAIRE', 'MONTANT']],
    body,
    theme: 'plain',
    tableWidth: PAGE.right - PAGE.left,
    margin: { top: 24, bottom: 63, left: PAGE.left, right: PAGE.width - PAGE.right },
    rowPageBreak: 'avoid',
    showHead: 'everyPage',
    styles: {
      font: 'Inter',
      fontSize: 9,
      textColor: COLORS.black,
      cellPadding: { top: 7, right: 4, bottom: 7, left: 4 },
      overflow: 'linebreak',
      valign: 'middle',
      lineColor: COLORS.lightGray,
      lineWidth: { bottom: 0.2 },
      minCellHeight: 18,
      lineHeightFactor: 1.5,
    },
    headStyles: {
      fillColor: COLORS.tableHead,
      textColor: COLORS.white,
      font: 'Inter',
      fontStyle: 'bold',
      fontSize: 8,
      lineWidth: 0,
      minCellHeight: 12,
      cellPadding: { top: 4, right: 4, bottom: 4, left: 4 },
    },
    // La teinte alternée est appliquée par service dans `body` (voir makeRow).
    columnStyles: {
      0: { cellWidth: 26, halign: 'left', fontStyle: 'normal' },
      1: { cellWidth: 78, halign: 'left' },
      2: { cellWidth: 38, halign: 'right', fontStyle: 'normal' },
      3: { cellWidth: 38, halign: 'right', fontStyle: 'bold', textColor: COLORS.black },
    },
    didParseCell: (data) => {
      // Aligne les titres de colonnes sur leurs chiffres.
      if (data.section === 'head' && (data.column.index === 2 || data.column.index === 3)) data.cell.styles.halign = 'right'
    },
  })

  // ── Totaux : bloc aligné à droite ──
  let totalsY = document.lastAutoTable.finalY + 12
  const paidBalanceRows = depositAmount > 0
    ? [['Acompte', formatAmount(depositAmount)], ['Solde restant', formatAmount(remainingBalance)]]
    : []
  const totalsBlockHeight = 10 + 20 + paidBalanceRows.length * 8
  if (totalsY + totalsBlockHeight > PAGE.bottom - 28) {
    document.addPage()
    totalsY = 30
  }
  const totalsLabelX = 115
  const totalsValueX = PAGE.right
  setText('normal', 10, COLORS.gray)
  document.text('Sous-total', totalsLabelX, totalsY)
  setText('semibold', 10, COLORS.black)
  document.text(formatAmount(subtotal), totalsValueX, totalsY, { align: 'right' })

  const totalY = totalsY + 12
  document.setDrawColor(...COLORS.black)
  document.setLineWidth(0.5)
  document.line(totalsLabelX, totalY - 6, PAGE.right, totalY - 6)
  setText('bold', 10, COLORS.black)
  document.text('TOTAL', totalsLabelX, totalY + 2)
  setText('bold', 16, COLORS.black)
  document.text(formatAmount(totalAmount), totalsValueX, totalY + 2, { align: 'right' })

  paidBalanceRows.forEach(([label, value], index) => {
    const y = totalY + 16 + index * 8
    setText('normal', 10, COLORS.gray)
    document.text(label, totalsLabelX, y)
    setText('semibold', 10, COLORS.black)
    document.text(value, totalsValueX, y, { align: 'right' })
  })

  // ── Pied de page : remerciement, conditions, numéro de page ──
  const pageCount = document.getNumberOfPages()
  for (let pageNumber = 1; pageNumber <= pageCount; pageNumber += 1) {
    document.setPage(pageNumber)
    if (pageNumber > 1) {
      setText('bold', 8, COLORS.gray)
      document.text(`FACTURE ${invoice.invoiceNumber || '—'}`, PAGE.left, 14)
    }
    const footerTop = 257
    document.setFont('times', 'italic')
    document.setFontSize(22)
    document.setTextColor(...COLORS.black)
    document.text('Merci', PAGE.left, footerTop + 8)
    if (typeof businessInfo.paymentTerms === 'string' && businessInfo.paymentTerms.trim()) {
      document.setDrawColor(...COLORS.lightGray)
      document.setLineWidth(0.3)
      document.line(68, footerTop - 1, 68, footerTop + 12)
      drawLabel('Conditions de paiement', 74, footerTop + 2)
      setText('normal', 8, COLORS.gray)
      document.text(document.splitTextToSize(businessInfo.paymentTerms, 105), 74, footerTop + 8)
    }
    document.setDrawColor(...COLORS.lightGray)
    document.setLineWidth(0.3)
    document.line(PAGE.left, 279, PAGE.right, 279)
    setText('normal', 7.5, COLORS.gray)
    document.text('© ArslaneDecor — Peinture & Art Mural', PAGE.left, 286)
    document.text(`${invoice.invoiceNumber || 'Facture'}${clientCode ? ` · ${clientCode}` : ''} · ${pageNumber}/${pageCount}`, PAGE.right, 286, { align: 'right' })
  }

  document.save(`${(invoice.invoiceNumber || 'facture').replace(/[^\w-]/g, '_')}.pdf`)
}

export default downloadInvoicePdf