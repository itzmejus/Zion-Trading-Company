/** Long lists are cut short: showing hundreds of rows makes older iPads lag. */
export const MAX_PICKER_RESULTS = 40

/**
 * Height for a picker's list, based on everything in it rather than on the
 * current search, so the popup does not resize and jump while typing.
 */
export function pickerListHeight(itemCount: number, rowRem: number) {
  return `${Math.min(18, Math.max(5, itemCount * rowRem + 0.5))}rem`
}

export function MoreResultsNote({ total }: { total: number }) {
  if (total <= MAX_PICKER_RESULTS) return null
  return (
    <p className="px-3 py-2 text-sm text-muted-foreground">
      {total - MAX_PICKER_RESULTS} more. Type to search.
    </p>
  )
}
