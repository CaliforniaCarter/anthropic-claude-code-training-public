import { filterPayments, parseFilters, sortPayments } from "@/data/queries"
import { GENERATED_AT } from "@/data/generate"
import {
  EXPORT_SCOPES,
  ExportScope,
  exportFilename,
  parseExportColumns,
  toCsv,
} from "@/lib/csv"
import { NextRequest, NextResponse } from "next/server"

const badRequest = (message: string) =>
  NextResponse.json({ error: message }, { status: 400 })

/**
 * Exports payments as CSV (NWP-101).
 *
 * - `columns`: comma-separated allowlisted names, in output order. Omitted
 *   means every column except the card last four.
 * - `scope`: `filtered` (default, honors the filters) or `all`.
 *
 * Both scopes go through the one query builder and ignore pagination.
 */
export function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams

  const parsed = parseExportColumns(params.get("columns"))
  if (!parsed.ok) return badRequest(parsed.error)

  const scopeParam = params.get("scope") ?? "filtered"
  if (!(EXPORT_SCOPES as readonly string[]).includes(scopeParam)) {
    return badRequest("Scope must be 'filtered' or 'all'.")
  }
  const scope = scopeParam as ExportScope

  const filters = scope === "all" ? parseFilters(new URLSearchParams()) : parseFilters(params)
  const rows = sortPayments(filterPayments(filters), filters.sort, filters.direction)
  const narrowed = Boolean(
    filters.merchantId || filters.search || filters.from || filters.to,
  )

  return new Response(toCsv(rows, parsed.columns), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="${exportFilename(GENERATED_AT, {
        scope,
        status: filters.status,
        narrowed,
      })}"`,
    },
  })
}
