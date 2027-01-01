interface BillLine {
  product_id?: string | null
  item_name: string
}

export function normalizeName(name: string) {
  return name.trim().replace(/\s+/g, " ").toLowerCase()
}

/** Name of the first item listed more than once, or null. */
export function findRepeatedItem(lines: BillLine[]): string | null {
  const seen = new Set<string>()
  for (const line of lines) {
    const keys = [`name:${normalizeName(line.item_name)}`]
    if (line.product_id) keys.push(`product:${line.product_id}`)
    if (keys.some((key) => seen.has(key))) return line.item_name.trim()
    keys.forEach((key) => seen.add(key))
  }
  return null
}

export function repeatedItemMessage(itemName: string) {
  return `"${itemName}" is on this bill more than once. Use one line and change its quantity.`
}

/**
 * Scores a product for a typed search: 0 hides it, higher is listed first.
 * Every word must match. Numbers match whole sizes, so "tee 2" finds
 * "Tee Joint - 2 inch" but not "12 inch", and "tee 1" lists 1 inch before 10 inch.
 */
export function productSearchScore(search: string, name: string, hsnCode: string) {
  const text = normalizeName(name)
  let score = 1
  for (const word of normalizeName(search).split(" ")) {
    if (/^\d+$/.test(word)) {
      // Digits only, so safe to place in a pattern.
      if (new RegExp(`(^|\\D)${word}(\\D|$)`).test(text)) continue
      if (new RegExp(`(^|\\D)${word}`).test(text)) score = Math.min(score, 0.5)
      else if (word.length >= 4 && hsnCode.startsWith(word)) score = Math.min(score, 0.4)
      else return 0
    } else if (!text.includes(word)) {
      return 0
    }
  }
  return score
}
