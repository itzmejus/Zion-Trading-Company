"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { Eye, Search } from "lucide-react"

import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { LinkButton } from "@/components/shared/link-button"
import { DeleteConfirmButton } from "@/components/shared/delete-confirm-button"
import { deleteQuotation } from "@/lib/actions/quotations"
import { formatCurrency, formatDate } from "@/lib/format"
import type { QuotationListItem } from "@/lib/data/quotations"

export function QuotationsTable({ quotations }: { quotations: QuotationListItem[] }) {
  const [query, setQuery] = useState("")

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return quotations
    return quotations.filter(
      (quote) =>
        quote.quote_number.toLowerCase().includes(q) ||
        quote.customer_name.toLowerCase().includes(q)
    )
  }, [quotations, query])

  return (
    <div className="space-y-4">
      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search quote number or company..."
          className="pl-8"
        />
      </div>

      {filtered.length === 0 && (
        <div className="rounded-md border py-8 text-center text-muted-foreground">
          No quotations found.
        </div>
      )}

      {/* Phone: stacked cards */}
      <div className="space-y-3 md:hidden">
        {filtered.map((quotation) => (
          <div key={quotation.id} className="space-y-2 rounded-md border p-4">
            <Link href={`/quotations/${quotation.id}`} className="block">
              <p className="font-semibold">{quotation.quote_number}</p>
              <p className="text-sm text-muted-foreground">
                {quotation.customer_name} · {formatDate(quotation.quote_date)}
              </p>
            </Link>
            <div className="flex items-center justify-between border-t pt-2">
              <span className="font-semibold">{formatCurrency(quotation.grand_total)}</span>
              <div className="flex items-center gap-1">
                <LinkButton
                  href={`/quotations/${quotation.id}`}
                  variant="outline"
                  size="sm"
                  aria-label={`View quotation ${quotation.quote_number}`}
                >
                  <Eye className="size-4" />
                  View
                </LinkButton>
                <DeleteConfirmButton
                  itemLabel="Quotation"
                  onConfirm={() => deleteQuotation(quotation.id)}
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Tablet and desktop: full table */}
      {filtered.length > 0 && (
        <div className="hidden rounded-md border md:block">
          <Table className="text-sm xl:text-base">
            <TableHeader>
              <TableRow>
                <TableHead>Quote #</TableHead>
                <TableHead>Company</TableHead>
                <TableHead>Date</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead className="w-20 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((quotation) => (
                <TableRow key={quotation.id}>
                  <TableCell className="font-medium">
                    <Link href={`/quotations/${quotation.id}`} className="underline underline-offset-4">
                      {quotation.quote_number}
                    </Link>
                  </TableCell>
                  <TableCell className="min-w-28 break-words whitespace-normal">{quotation.customer_name}</TableCell>
                  <TableCell>{formatDate(quotation.quote_date)}</TableCell>
                  <TableCell className="text-right">{formatCurrency(quotation.grand_total)}</TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-1">
                      <LinkButton
                        href={`/quotations/${quotation.id}`}
                        variant="outline"
                        size="sm"
                        aria-label={`View quotation ${quotation.quote_number}`}
                      >
                        <Eye className="size-4" />
                        View
                      </LinkButton>
                      <DeleteConfirmButton
                        itemLabel="Quotation"
                        onConfirm={() => deleteQuotation(quotation.id)}
                      />
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}
