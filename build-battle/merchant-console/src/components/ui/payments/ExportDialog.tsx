"use client"

import { Button } from "@/components/Button"
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/Drawer"
import { Download } from "lucide-react"
import { useState } from "react"

/** Mirrors EXPORT_COLUMNS in src/lib/csv.ts; the server re-validates every name. */
const COLUMNS = [
  { id: "id", label: "Payment ID" },
  { id: "created_at", label: "Date" },
  { id: "merchant", label: "Merchant" },
  { id: "description", label: "Description" },
  { id: "status", label: "Status" },
  { id: "method", label: "Method" },
  { id: "card_brand", label: "Card brand" },
  { id: "last4", label: "Card last four" },
  { id: "amount", label: "Amount" },
  { id: "currency", label: "Currency" },
] as const

const DEFAULT_SELECTED = COLUMNS.filter((c) => c.id !== "last4").map((c) => c.id)

type Scope = "filtered" | "all"

export function ExportDialog({
  filterQuery,
  filteredCount,
  totalCount,
}: {
  /** Active table filters as a query string, without page. */
  filterQuery: string
  filteredCount: number
  totalCount: number
}) {
  const [selected, setSelected] = useState<string[]>(DEFAULT_SELECTED)
  const [scope, setScope] = useState<Scope>("filtered")

  const toggle = (id: string) =>
    setSelected((current) =>
      current.includes(id) ? current.filter((c) => c !== id) : [...current, id],
    )

  // Keep the file's columns in table order regardless of click order.
  const ordered = COLUMNS.map((c) => c.id).filter((id) => selected.includes(id))
  const count = scope === "all" ? totalCount : filteredCount
  const canDownload = ordered.length > 0

  const params = new URLSearchParams(filterQuery)
  params.delete("page")
  params.set("scope", scope)
  params.set("columns", ordered.join(","))
  const href = `/api/payments/export?${params.toString()}`

  return (
    <Drawer>
      <DrawerTrigger asChild>
        <Button variant="secondary" className="w-full gap-2 py-1.5 sm:w-fit">
          <Download
            className="-ml-0.5 size-4 shrink-0 text-gray-400 dark:text-gray-600"
            aria-hidden="true"
          />
          Export
        </Button>
      </DrawerTrigger>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Export payments</DrawerTitle>
          <DrawerDescription>
            Choose what goes in the CSV file.
          </DrawerDescription>
        </DrawerHeader>
        <DrawerBody className="space-y-6">
          <fieldset>
            <legend className="text-sm font-medium text-gray-900 dark:text-gray-50">
              Scope
            </legend>
            <div className="mt-2 space-y-2">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="radio"
                  name="export-scope"
                  checked={scope === "filtered"}
                  onChange={() => setScope("filtered")}
                />
                Current filter ({filteredCount.toLocaleString()} payments)
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="radio"
                  name="export-scope"
                  checked={scope === "all"}
                  onChange={() => setScope("all")}
                />
                All payments ({totalCount.toLocaleString()} payments)
              </label>
            </div>
          </fieldset>

          <fieldset>
            <legend className="text-sm font-medium text-gray-900 dark:text-gray-50">
              Columns
            </legend>
            <div className="mt-2 space-y-2">
              {COLUMNS.map((column) => (
                <label key={column.id} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={selected.includes(column.id)}
                    onChange={() => toggle(column.id)}
                  />
                  {column.label}
                </label>
              ))}
            </div>
            {!canDownload && (
              <p role="alert" className="mt-2 text-sm text-red-600 dark:text-red-500">
                Choose at least one column.
              </p>
            )}
          </fieldset>
        </DrawerBody>
        <DrawerFooter className="items-center">
          <p className="mr-auto text-sm text-gray-500" aria-live="polite">
            {count.toLocaleString()} rows will be exported
          </p>
          {canDownload ? (
            <Button asChild>
              <a href={href} download>
                Download
              </a>
            </Button>
          ) : (
            <Button disabled>Download</Button>
          )}
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  )
}
