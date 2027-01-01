import "server-only"

import path from "node:path"
import type { ReactNode } from "react"
import { Document, Font, Image, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer"

import { formatCurrency, formatDate } from "@/lib/format"
import type { InvoiceWithDetails } from "@/lib/data/invoices"
import type { QuotationWithDetails } from "@/lib/data/quotations"
import type { CompanyProfile } from "@/lib/types/database"

// Geist is embedded because the built-in PDF fonts have no rupee sign.
const fontDir = path.join(process.cwd(), "lib/pdf/fonts")
Font.register({
  family: "Geist",
  fonts: [
    { src: path.join(fontDir, "Geist-Regular.ttf"), fontWeight: 400 },
    { src: path.join(fontDir, "Geist-SemiBold.ttf"), fontWeight: 600 },
  ],
})
Font.registerHyphenationCallback((word) => [word])

const GREY = "#555555"
const s = StyleSheet.create({
  page: { fontFamily: "Geist", fontSize: 9, lineHeight: 1.4, color: "#000000", paddingTop: 36, paddingBottom: 44, paddingHorizontal: 30 },
  header: { flexDirection: "row", justifyContent: "space-between", gap: 16, borderBottomWidth: 1.5, borderColor: "#1e293b", paddingBottom: 10 },
  title: { fontSize: 17, fontWeight: 600, lineHeight: 1.25 },
  right: { textAlign: "right" },
  badge: { alignSelf: "flex-end", borderWidth: 1.5, paddingHorizontal: 8, paddingVertical: 3, marginBottom: 6, fontSize: 9, fontWeight: 600, letterSpacing: 1 },
  grey: { color: GREY },
  bold: { fontWeight: 600 },
  party: { marginTop: 12, padding: 9, borderRadius: 4, backgroundColor: "#f8fafc" },
  label: { fontSize: 7, fontWeight: 600, letterSpacing: 0.5, color: GREY },
  table: { marginTop: 12 },
  headRow: { flexDirection: "row", borderBottomWidth: 1.5, paddingVertical: 5, fontWeight: 600 },
  row: { flexDirection: "row", borderBottomWidth: 0.5, borderColor: "#dddddd", paddingVertical: 4 },
  totalsBox: { marginTop: 12, marginLeft: "auto", width: 210, borderWidth: 0.5, borderColor: "#cccccc", borderRadius: 4, padding: 9 },
  totalsRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 3 },
  grand: { flexDirection: "row", justifyContent: "space-between", borderTopWidth: 1.5, paddingTop: 5, marginTop: 2, fontSize: 11, fontWeight: 600 },
  footer: { marginTop: 24, borderTopWidth: 0.5, borderColor: "#bbbbbb", paddingTop: 10, flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", gap: 16 },
  signatory: { alignItems: "center", marginLeft: "auto" },
  images: { flexDirection: "row", alignItems: "center", gap: 6, height: 60 },
  seal: { width: 60, height: 60, objectFit: "contain" },
  signature: { width: 96, height: 48, objectFit: "contain" },
  // Anchored from the top: with a line height set, react-pdf pushes "bottom" text off the page.
  pageNumber: { position: "absolute", top: 812, left: 30, right: 30, textAlign: "center", fontSize: 7, color: GREY },
})

interface PdfImage {
  data: Buffer
  format: "png" | "jpg"
}

interface SignatoryImages {
  seal: PdfImage | null
  signature: PdfImage | null
  /** Saved images that could not be placed in the PDF. */
  missing: string[]
}

/** PDFs can only embed PNG and JPEG, so check the real file type. */
async function loadImage(url: string): Promise<PdfImage | null> {
  try {
    const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(8000) })
    if (!response.ok) return null
    const data = Buffer.from(await response.arrayBuffer())
    if (data.subarray(0, 4).toString("hex") === "89504e47") return { data, format: "png" }
    if (data.subarray(0, 2).toString("hex") === "ffd8") return { data, format: "jpg" }
    return null
  } catch {
    return null
  }
}

async function loadSignatoryImages(profile: CompanyProfile): Promise<SignatoryImages> {
  const [seal, signature] = await Promise.all([
    profile.seal_url ? loadImage(profile.seal_url) : null,
    profile.signature_url ? loadImage(profile.signature_url) : null,
  ])
  const missing: string[] = []
  if (profile.seal_url && !seal) missing.push("seal")
  if (profile.signature_url && !signature) missing.push("signature")
  return { seal, signature, missing }
}

function joinParts(parts: (string | null | undefined)[], separator = ", ") {
  return parts.filter(Boolean).join(separator)
}

interface Column<T> {
  label: string
  /** Width in points. The one column without a width takes the remaining space. */
  width?: number
  align?: "right"
  bold?: boolean
  value: (item: T, index: number) => string
}

function ItemsTable<T extends { id: string }>({
  columns,
  items,
  fontSize,
}: {
  columns: Column<T>[]
  items: T[]
  fontSize: number
}) {
  const cell = (column: Column<T>) => ({
    ...(column.width ? { width: column.width } : { flex: 1 }),
    textAlign: column.align ?? ("left" as const),
    paddingRight: 4,
  })
  return (
    <View style={[s.table, { fontSize }]}>
      <View style={s.headRow} fixed>
        {columns.map((column) => (
          <Text key={column.label} style={cell(column)}>
            {column.label}
          </Text>
        ))}
      </View>
      {items.map((item, index) => (
        <View key={item.id} style={s.row} wrap={false}>
          {columns.map((column) => (
            <Text key={column.label} style={[cell(column), column.bold ? s.bold : {}]}>
              {column.value(item, index)}
            </Text>
          ))}
        </View>
      ))}
    </View>
  )
}

function Totals({ rows, grandTotal }: { rows: [string, string][]; grandTotal: number }) {
  return (
    <View style={s.totalsBox} wrap={false}>
      {rows.map(([label, value]) => (
        <View key={label} style={s.totalsRow}>
          <Text style={s.grey}>{label}</Text>
          <Text>{value}</Text>
        </View>
      ))}
      <View style={s.grand}>
        <Text>Grand Total</Text>
        <Text>{formatCurrency(grandTotal)}</Text>
      </View>
    </View>
  )
}

function Notes({ notes }: { notes: string }) {
  if (!notes) return null
  return (
    <View style={{ marginTop: 12 }}>
      <Text style={[s.bold, s.grey]}>Notes</Text>
      <Text>{notes}</Text>
    </View>
  )
}

function Signatory({ images, companyName }: { images: SignatoryImages; companyName?: string }) {
  return (
    <View style={s.signatory}>
      <View style={s.images}>
        {/* eslint-disable-next-line jsx-a11y/alt-text -- PDF image, not an HTML img */}
        {images.seal && <Image src={images.seal} style={s.seal} />}
        {/* eslint-disable-next-line jsx-a11y/alt-text -- PDF image, not an HTML img */}
        {images.signature && <Image src={images.signature} style={s.signature} />}
      </View>
      {companyName && <Text style={s.grey}>For {companyName}</Text>}
      <Text style={[s.grey, { fontSize: 7.5 }]}>Authorized Signatory</Text>
    </View>
  )
}

function Sheet({ title, author, children }: { title: string; author: string; children: ReactNode }) {
  return (
    <Document title={title} author={author}>
      <Page size="A4" style={s.page}>
        {children}
        <Text
          fixed
          style={s.pageNumber}
          render={({ pageNumber, totalPages }) =>
            totalPages > 1 ? `Page ${pageNumber} of ${totalPages}` : ""
          }
        />
      </Page>
    </Document>
  )
}

function InvoicePdf({
  invoice,
  profile,
  images,
}: {
  invoice: InvoiceWithDetails
  profile: CompanyProfile
  images: SignatoryImages
}) {
  type Item = InvoiceWithDetails["items"][number]
  const sameState = invoice.cgst_total > 0 || invoice.sgst_total > 0
  const { customer } = invoice
  const contact = joinParts([profile.phone, profile.email], " · ")

  const columns: Column<Item>[] = [
    { label: "#", width: 16, value: (_, index) => String(index + 1) },
    { label: "Item", value: (item) => item.item_name },
    { label: "HSN", width: 42, value: (item) => item.hsn_code || "—" },
    { label: "Qty", width: 30, align: "right", value: (item) => String(item.qty) },
    { label: "Rate", width: 54, align: "right", value: (item) => formatCurrency(item.rate) },
    { label: "Disc %", width: 30, align: "right", value: (item) => `${item.discount_percent}%` },
    { label: "Gross", width: 58, align: "right", value: (item) => formatCurrency(item.gross_amount) },
    { label: "GST %", width: 30, align: "right", value: (item) => `${item.sgst_percent + item.cgst_percent}%` },
    ...(sameState
      ? ([
          { label: "CGST", width: 52, align: "right", value: (item) => formatCurrency(item.cgst_amount) },
          { label: "SGST", width: 52, align: "right", value: (item) => formatCurrency(item.sgst_amount) },
        ] satisfies Column<Item>[])
      : ([
          { label: "IGST", width: 54, align: "right", value: (item) => formatCurrency(item.igst_amount) },
        ] satisfies Column<Item>[])),
    { label: "Total", width: 60, align: "right", bold: true, value: (item) => formatCurrency(item.total_amount) },
  ]

  return (
    <Sheet title={`Bill ${invoice.invoice_number}`} author={profile.company_name}>
      <View style={s.header}>
        <View style={{ flex: 1 }}>
          <Text style={s.title}>{profile.company_name}</Text>
          <Text style={s.grey}>{joinParts([profile.address, profile.city, profile.state, profile.pincode])}</Text>
          {profile.gstin && <Text style={s.grey}>GSTIN: {profile.gstin}</Text>}
          {contact && <Text style={s.grey}>{contact}</Text>}
        </View>
        <View style={s.right}>
          <Text style={s.badge}>TAX INVOICE</Text>
          <Text>Bill No: {invoice.invoice_number}</Text>
          <Text>Date: {formatDate(invoice.invoice_date)}</Text>
          <Text>Type: {invoice.bill_type === "cash" ? "Cash" : "Credit"}</Text>
        </View>
      </View>

      <View style={s.party}>
        <Text style={s.label}>BILL TO</Text>
        <Text style={[s.bold, { fontSize: 10 }]}>{customer.name}</Text>
        {customer.contact_person && <Text style={s.grey}>Attn: {customer.contact_person}</Text>}
        <Text style={s.grey}>{joinParts([customer.address, customer.city, customer.state, customer.pincode])}</Text>
        {customer.gstin && <Text style={s.grey}>GSTIN: {customer.gstin}</Text>}
      </View>

      <ItemsTable columns={columns} items={invoice.items} fontSize={7} />

      <Totals
        grandTotal={invoice.grand_total}
        rows={[
          ["Subtotal", formatCurrency(invoice.subtotal)],
          ["Discount", `- ${formatCurrency(invoice.discount_total)}`],
          ...(sameState
            ? ([
                ["CGST", formatCurrency(invoice.cgst_total)],
                ["SGST", formatCurrency(invoice.sgst_total)],
              ] as [string, string][])
            : ([["IGST", formatCurrency(invoice.igst_total)]] as [string, string][])),
        ]}
      />
      <Notes notes={invoice.notes} />

      <View style={s.footer} wrap={false}>
        <View>
          <Text style={[s.bold, s.grey]}>Bank Details</Text>
          {profile.bank_name && <Text>Bank: {profile.bank_name}</Text>}
          {profile.account_holder && <Text>Account holder: {profile.account_holder}</Text>}
          {profile.account_number && <Text>Account no: {profile.account_number}</Text>}
          {profile.ifsc && <Text>IFSC: {profile.ifsc}</Text>}
          {profile.branch && <Text>Branch: {profile.branch}</Text>}
        </View>
        <Signatory images={images} companyName={profile.company_name} />
      </View>
    </Sheet>
  )
}

function QuotationPdf({
  quotation,
  profile,
  images,
}: {
  quotation: QuotationWithDetails
  profile: CompanyProfile
  images: SignatoryImages
}) {
  const place = joinParts([quotation.customer.city, quotation.customer.state])
  const columns: Column<QuotationWithDetails["items"][number]>[] = [
    { label: "#", width: 20, value: (_, index) => String(index + 1) },
    { label: "Item", value: (item) => item.item_name },
    { label: "Qty", width: 45, align: "right", value: (item) => String(item.qty) },
    { label: "Rate", width: 80, align: "right", value: (item) => formatCurrency(item.rate) },
    { label: "Disc %", width: 45, align: "right", value: (item) => `${item.discount_percent}%` },
    { label: "Total", width: 85, align: "right", bold: true, value: (item) => formatCurrency(item.total_amount) },
  ]

  return (
    <Sheet title={`Quotation ${quotation.quote_number}`} author={profile.company_name}>
      <View style={s.header}>
        <Text style={s.title}>QUOTATION</Text>
        <View style={s.right}>
          <Text>Quote No: {quotation.quote_number}</Text>
          <Text>Date: {formatDate(quotation.quote_date)}</Text>
        </View>
      </View>

      <View style={s.party}>
        <Text style={s.label}>QUOTE FOR</Text>
        <Text style={[s.bold, { fontSize: 10 }]}>{quotation.customer.name}</Text>
        {place && <Text style={s.grey}>{place}</Text>}
      </View>

      <ItemsTable columns={columns} items={quotation.items} fontSize={9} />

      <Totals
        grandTotal={quotation.grand_total}
        rows={[
          ["Subtotal", formatCurrency(quotation.subtotal)],
          ["Discount", `- ${formatCurrency(quotation.discount_total)}`],
        ]}
      />
      <Notes notes={quotation.notes} />

      <View style={s.footer} wrap={false}>
        <Signatory images={images} />
      </View>
    </Sheet>
  )
}

function pdfResponse(pdf: Buffer, documentNumber: string, missing: string[]) {
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${pdfFileName(documentNumber)}"`,
      "Cache-Control": "private, no-store",
      "X-Missing-Images": missing.join(","),
    },
  })
}

function pdfFileName(documentNumber: string) {
  return `${documentNumber.replace(/[^A-Za-z0-9_-]+/g, "-")}.pdf`
}

export async function invoicePdfResponse(invoice: InvoiceWithDetails, profile: CompanyProfile) {
  const images = await loadSignatoryImages(profile)
  const pdf = await renderToBuffer(<InvoicePdf invoice={invoice} profile={profile} images={images} />)
  return pdfResponse(pdf, invoice.invoice_number, images.missing)
}

export async function quotationPdfResponse(quotation: QuotationWithDetails, profile: CompanyProfile) {
  const images = await loadSignatoryImages(profile)
  const pdf = await renderToBuffer(<QuotationPdf quotation={quotation} profile={profile} images={images} />)
  return pdfResponse(pdf, quotation.quote_number, images.missing)
}
