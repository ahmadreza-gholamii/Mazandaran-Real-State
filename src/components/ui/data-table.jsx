"use client"

import { useMemo, useState } from "react"
import { LuArrowDown, LuArrowUp, LuArrowUpDown } from "react-icons/lu"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { cn } from "@/lib/utils"

export function DataTable({
  columns = [],
  data = [],
  pageSize = 5,
  searchable = true,
  searchPlaceholder = "Search...",
  className,
  emptyMessage = "No results found.",
}) {
  const [query, setQuery] = useState("")
  const [sort, setSort] = useState(null)
  const [page, setPage] = useState(0)

  const filteredRows = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase()
    const filtered = needle
      ? data.filter((row) =>
          columns.some((column) =>
            String(column.accessor ? column.accessor(row) : row[column.key] ?? "")
              .toLocaleLowerCase()
              .includes(needle),
          ),
        )
      : [...data]

    if (!sort) return filtered
    const column = columns.find((item) => item.key === sort.key)
    if (!column) return filtered

    return filtered.sort((left, right) => {
      const a = column.accessor ? column.accessor(left) : left[column.key]
      const b = column.accessor ? column.accessor(right) : right[column.key]
      const comparison =
        typeof a === "number" && typeof b === "number"
          ? a - b
          : String(a ?? "").localeCompare(String(b ?? ""), undefined, {
              numeric: true,
              sensitivity: "base",
            })
      return sort.direction === "asc" ? comparison : -comparison
    })
  }, [columns, data, query, sort])

  const safePageSize = Math.max(1, pageSize)
  const pageCount = Math.max(1, Math.ceil(filteredRows.length / safePageSize))
  const currentPage = Math.min(page, pageCount - 1)
  const visibleRows = filteredRows.slice(
    currentPage * safePageSize,
    (currentPage + 1) * safePageSize,
  )

  function toggleSort(key) {
    setSort((current) => ({
      key,
      direction:
        current?.key === key && current.direction === "asc" ? "desc" : "asc",
    }))
    setPage(0)
  }

  return (
    <div className={cn("space-y-3", className)}>
      {searchable ? (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <Input
            aria-label="Search table"
            className="w-full sm:max-w-xs"
            placeholder={searchPlaceholder}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setPage(0)
            }}
          />
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {filteredRows.length} {filteredRows.length === 1 ? "result" : "results"}
          </p>
        </div>
      ) : null}
      <div className="w-full overflow-x-auto rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              {columns.map((column) => (
                <TableHead key={column.key} className={column.className}>
                  {column.sortable === false ? (
                    column.header
                  ) : (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="-ms-3 h-8 gap-1"
                      aria-label={`Sort by ${column.header}`}
                      onClick={() => toggleSort(column.key)}
                    >
                      {column.header}
                      {sort?.key === column.key ? (
                        sort.direction === "asc" ? (
                          <LuArrowUp aria-hidden="true" className="size-3.5" />
                        ) : (
                          <LuArrowDown aria-hidden="true" className="size-3.5" />
                        )
                      ) : (
                        <LuArrowUpDown aria-hidden="true" className="size-3.5 opacity-50" />
                      )}
                    </Button>
                  )}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {visibleRows.length ? (
              visibleRows.map((row, rowIndex) => (
                <TableRow key={row.id ?? `${currentPage}-${rowIndex}`}>
                  {columns.map((column) => (
                    <TableCell key={column.key} className={column.className}>
                      {column.render
                        ? column.render(row)
                        : column.accessor
                          ? column.accessor(row)
                          : row[column.key]}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={Math.max(columns.length, 1)}
                  className="h-24 text-center text-muted-foreground"
                >
                  {emptyMessage}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">
          Page {currentPage + 1} of {pageCount}
        </p>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={currentPage === 0}
            onClick={() => setPage(currentPage - 1)}
          >
            Previous
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={currentPage >= pageCount - 1}
            onClick={() => setPage(currentPage + 1)}
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  )
}
