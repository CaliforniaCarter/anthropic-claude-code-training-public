import { merchantById } from "@/data/merchants"
import { Payment } from "@/data/types"
import { formatMoney } from "./money"

/**
 * CSV export for the payments table.
 *
 * Ops picks the columns and the scope (NWP-101). The card last four is off
 * unless asked for, so a default export is safe to send to a merchant.
 */

export const EXPORT_COLUMNS = [
  "id",
  "created_at",
  "merchant",
  "description",
  "status",
  "method",
  "card_brand",
  "last4",
  "amount",
  "currency",
] as const

export type ExportColumn = (typeof EXPORT_COLUMNS)[number]

/** What an export contains when the caller does not choose: no card data. */
export const DEFAULT_EXPORT_COLUMNS: readonly ExportColumn[] =
  EXPORT_COLUMNS.filter((column) => column !== "last4")

export const EXPORT_SCOPES = ["filtered", "all"] as const
export type ExportScope = (typeof EXPORT_SCOPES)[number]

export type ParsedColumns =
  | { ok: true; columns: readonly ExportColumn[] }
  | { ok: false; error: string }

/**
 * Validates a client-supplied column list (comma separated) against the
 * allowlist. Order is kept as requested. A missing value means the defaults;
 * an empty, unknown, or repeated column is rejected.
 */
export function parseExportColumns(raw: string | null): ParsedColumns {
  if (raw === null) return { ok: true, columns: DEFAULT_EXPORT_COLUMNS }
  if (raw.trim() === "") {
    return { ok: false, error: "Choose at least one column to export." }
  }
  const requested = raw.split(",").map((name) => name.trim())
  const seen = new Set<string>()
  for (const name of requested) {
    if (!(EXPORT_COLUMNS as readonly string[]).includes(name)) {
      return { ok: false, error: "One or more requested columns are not available." }
    }
    if (seen.has(name)) {
      return { ok: false, error: "Each column can only be listed once." }
    }
    seen.add(name)
  }
  return { ok: true, columns: requested as ExportColumn[] }
}

function escapeCell(value: string): string {
  if (/[",\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`
  return value
}

function cell(payment: Payment, column: ExportColumn): string {
  switch (column) {
    case "id":
      return payment.id
    case "created_at":
      return payment.createdAt
    case "merchant":
      return merchantById(payment.merchantId)?.name ?? payment.merchantId
    case "description":
      return payment.description
    case "status":
      return payment.status
    case "method":
      return payment.method
    case "card_brand":
      return payment.cardBrand ?? ""
    case "last4":
      return payment.last4 ?? ""
    case "amount":
      return formatMoney(payment.amount, payment.currency)
    case "currency":
      return payment.currency
  }
}

export function toCsv(
  payments: Payment[],
  columns: readonly ExportColumn[] = EXPORT_COLUMNS,
): string {
  const header = columns.join(",")
  const rows = payments.map((payment) =>
    columns.map((column) => escapeCell(cell(payment, column))).join(","),
  )
  return [header, ...rows].join("\n")
}

const FILENAME_PART = /^[a-z_]+$/

/**
 * `payments-<label>-<date>.csv`. With a scope, the label is "all", the status
 * filter when one is active ("disputed"), or "filtered" for any other
 * narrowing. Without one it is the plain `payments-<date>.csv`. Only
 * allowlisted words reach the filename.
 */
export function exportFilename(
  date = new Date(),
  options: { scope?: ExportScope; status?: string; narrowed?: boolean } = {},
): string {
  const { scope, status, narrowed = false } = options
  let label = ""
  if (scope === "all") label = "all-"
  else if (scope === "filtered") {
    if (status && status !== "all" && FILENAME_PART.test(status)) label = `${status}-`
    else if (narrowed) label = "filtered-"
    else label = "all-"
  }
  return `payments-${label}${date.toISOString().slice(0, 10)}.csv`
}
