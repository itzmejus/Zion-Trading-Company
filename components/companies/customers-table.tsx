"use client"

import { useMemo, useState } from "react"
import { Search } from "lucide-react"

import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { CustomerFormDialog } from "@/components/companies/customer-form-dialog"
import { DeleteConfirmButton } from "@/components/shared/delete-confirm-button"
import { WhatsAppIcon } from "@/components/shared/whatsapp-icon"
import { whatsappDigits, whatsappUrl } from "@/lib/whatsapp"
import { deleteCustomer } from "@/lib/actions/customers"
import type { Customer } from "@/lib/types/database"

function WhatsAppLink({ customer }: { customer: Customer }) {
  const digits = whatsappDigits(customer.whatsapp ?? "")
  if (!digits) return null
  return (
    <a
      href={whatsappUrl(digits)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Open WhatsApp chat with ${customer.name}`}
      className="inline-flex items-center gap-1.5 underline-offset-4 hover:underline pointer-coarse:min-h-11"
    >
      <WhatsAppIcon className="size-4 shrink-0 text-[#128c4a]" />
      {customer.whatsapp}
    </a>
  )
}

export function CustomersTable({ customers }: { customers: Customer[] }) {
  const [query, setQuery] = useState("")

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return customers
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.gstin.toLowerCase().includes(q) ||
        c.contact_person.toLowerCase().includes(q)
    )
  }, [customers, query])

  return (
    <div className="space-y-4">
      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search companies, contact person, or GSTIN..."
          className="pl-8"
        />
      </div>

      {filtered.length === 0 && (
        <div className="rounded-md border py-8 text-center text-muted-foreground">
          No companies found.
        </div>
      )}

      {/* Phone and tablet: cards (two columns on tablets) */}
      <div className="grid gap-3 md:grid-cols-2 xl:hidden">
        {filtered.map((customer) => (
          <div key={customer.id} className="space-y-2 rounded-md border p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="break-words font-semibold">{customer.name}</p>
                {customer.contact_person && (
                  <p className="text-sm text-muted-foreground">Attn: {customer.contact_person}</p>
                )}
              </div>
              <div className="flex shrink-0 gap-1">
                <CustomerFormDialog customer={customer} />
                <DeleteConfirmButton
                  itemLabel="Company"
                  onConfirm={() => deleteCustomer(customer.id)}
                />
              </div>
            </div>
            <div className="space-y-0.5 border-t pt-2 text-sm text-muted-foreground">
              <p>{customer.state || "—"} · {customer.phone || "—"}</p>
              {customer.gstin && <p>GSTIN: {customer.gstin}</p>}
              <WhatsAppLink customer={customer} />
            </div>
          </div>
        ))}
      </div>

      {/* Desktop: full table */}
      {filtered.length > 0 && (
        <div className="hidden rounded-md border xl:block">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Company</TableHead>
                <TableHead>Contact person</TableHead>
                <TableHead>GSTIN</TableHead>
                <TableHead>State</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>WhatsApp</TableHead>
                <TableHead className="w-24 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((customer) => (
                <TableRow key={customer.id}>
                  <TableCell className="min-w-40 font-medium break-words whitespace-normal">{customer.name}</TableCell>
                  <TableCell className="min-w-32 break-words whitespace-normal">{customer.contact_person || "—"}</TableCell>
                  <TableCell>{customer.gstin || "—"}</TableCell>
                  <TableCell>{customer.state || "—"}</TableCell>
                  <TableCell>{customer.phone || "—"}</TableCell>
                  <TableCell>{customer.whatsapp ? <WhatsAppLink customer={customer} /> : "—"}</TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <CustomerFormDialog customer={customer} />
                      <DeleteConfirmButton
                        itemLabel="Company"
                        onConfirm={() => deleteCustomer(customer.id)}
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
