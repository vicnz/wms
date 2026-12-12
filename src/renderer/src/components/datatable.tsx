import {
  flexRender,
  RowSelectionState,
  Updater,
  useTable,
  type ColumnDef,
  type RowData
} from '@tanstack/react-table'

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table'

import { features, type DataTableFeatures } from './datatable-features'
import { useState } from 'react'
import { cn } from 'cn'

interface DataTableProps<TData extends RowData> {
  columns: ColumnDef<DataTableFeatures, TData>[]
  data: TData[]
}

export function DataTable<TData extends RowData>({ columns, data }: DataTableProps<TData>) {
  const table = useTable({
    features,
    data,
    columns
  })

  return (
    <div className="overflow-hidden rounded-md border bg-background">
      <Table>
        <TableHeader>
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id}>
              {headerGroup.headers.map((header) => {
                return (
                  <TableHead key={header.id}>
                    {header.isPlaceholder ? null : <table.FlexRender header={header} />}
                  </TableHead>
                )
              })}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {table.getRowModel().rows?.length ? (
            table.getRowModel().rows.map((row) => (
              <TableRow key={row.id} data-state={row.getIsSelected() && 'selected'}>
                {row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id}>
                    <table.FlexRender cell={cell} />
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell colSpan={columns.length} className="h-24 text-center">
                No results.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  )
}

interface DataTableWithSelectProps<TData extends { id: string }, TValue> {
  //@ts-ignore
  columns: ColumnDef<TData, TValue>[]
  data: TData[]
  onSelect?: (selectedIds: string[]) => void
  isValid?: boolean
}

export function DataTableWithSelect<TData extends { id: string }, TValue>({
  columns,
  data,
  onSelect,
  isValid
}: DataTableWithSelectProps<TData, TValue>) {
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({})

  const handleRowSelectionChange = (updater: Updater<RowSelectionState>) => {
    const nextSelection = typeof updater === 'function' ? updater(rowSelection) : updater

    setRowSelection(nextSelection)

    if (onSelect) {
      const selectedIds = Object.keys(nextSelection).filter((id) => nextSelection[id])
      onSelect(selectedIds)
    }
  }

  const table = useTable({
    features: features,
    data,
    //@ts-ignore
    columns,
    getRowId: (row) => row.id,
    onRowSelectionChange: handleRowSelectionChange,
    state: {
      rowSelection
    }
  })

  const selectedCount = Object.keys(rowSelection).filter((id) => rowSelection[id]).length

  return (
    <div className="space-y-2">
      <div
        className={cn('text-muted-foreground text-sm', isValid === false ? '' : 'text-destructive')}
      >
        {selectedCount} of {table.getRowModel().rows.length} row(s) selected.
      </div>

      <div className="overflow-hidden rounded-md border">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <TableHead key={header.id}>
                    {header.isPlaceholder
                      ? null
                      : flexRender(header.column.columnDef.header, header.getContext())}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow key={row.id} data-state={row.getIsSelected?.() ? 'selected' : undefined}>
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-24 text-center">
                  No results.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
