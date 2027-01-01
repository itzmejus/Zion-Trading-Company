"use client"

import { useState } from "react"
import { Check, ChevronsUpDown } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { MAX_PICKER_RESULTS, MoreResultsNote, pickerListHeight } from "@/components/shared/picker-list"
import { cn } from "@/lib/utils"
import type { Customer } from "@/lib/types/database"

export function CustomerCombobox({
  customers,
  value,
  onChange,
}: {
  customers: Customer[]
  value: string | undefined
  onChange: (customer: Customer) => void
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const selected = customers.find((c) => c.id === value)

  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const matches = customers.filter((c) => words.every((w) => c.name.toLowerCase().includes(w)))

  function handleOpenChange(nextOpen: boolean) {
    if (nextOpen) setQuery("")
    setOpen(nextOpen)
  }

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger
        render={
          <Button
            type="button"
            variant="outline"
            className="w-full justify-between font-normal"
          />
        }
      >
        <span className={cn("min-w-0 truncate", !selected && "text-muted-foreground")}>
          {selected ? selected.name : "Select company..."}
        </span>
        <ChevronsUpDown className="size-4 opacity-50" />
      </PopoverTrigger>
      <PopoverContent className="w-(--anchor-width) p-0">
        <Command shouldFilter={false}>
          <CommandInput
            placeholder="Search companies..."
            value={query}
            onValueChange={setQuery}
          />
          <CommandList style={{ height: pickerListHeight(customers.length, 2.5) }}>
            <CommandEmpty>
              {customers.length ? "No company found." : "No companies yet. Add one in Companies."}
            </CommandEmpty>
            <CommandGroup>
              {matches.slice(0, MAX_PICKER_RESULTS).map((customer) => (
                <CommandItem
                  key={customer.id}
                  value={customer.id}
                  onSelect={() => {
                    onChange(customer)
                    setOpen(false)
                  }}
                >
                  <Check
                    className={cn(
                      "size-4",
                      customer.id === value ? "opacity-100" : "opacity-0"
                    )}
                  />
                  {customer.name}
                </CommandItem>
              ))}
            </CommandGroup>
            <MoreResultsNote total={matches.length} />
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
