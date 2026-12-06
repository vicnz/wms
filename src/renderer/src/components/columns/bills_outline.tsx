import { createColumnHelper } from '@tanstack/react-table'
import { Checkbox } from '../ui/checkbox'
import { CollectionRecords } from '@lib/db.types'
import { DataTableFeatures } from '../datatable-features'
import { formatPeso } from '@lib/utils'
import { format } from 'date-fns'
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover'
import { EllipsisIcon } from 'lucide-react'

type BillCols = CollectionRecords['bills_unsettled']

const columnHelper = createColumnHelper<DataTableFeatures, BillCols>()

export const BillColumns = columnHelper.columns([
  columnHelper.display({
    id: 'select',
    header: ({ table }) => (
      <Checkbox
        checked={table.getIsAllPageRowsSelected()}
        //@ts-ignore
        indeterminate={table.getIsSomePageRowsSelected() && !table.getIsAllPageRowsSelected()}
        onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
        aria-label="Select all"
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        checked={row.getIsSelected()}
        onCheckedChange={(value) => row.toggleSelected(!!value)}
        aria-label="Select row"
      />
    ),
    enableSorting: false,
    enableHiding: false
  }),
  columnHelper.accessor('id', {
    header: 'Bill Id',
    cell: ({ row }) => <span className="uppercase">{row.original.id}</span>
  }),
  columnHelper.accessor('amount', {
    header: 'Amount',
    cell: ({ row }) => formatPeso((row.original?.amount ?? 0) as unknown as number)
  }),
  columnHelper.accessor('due', {
    header: 'Due Date',
    cell: ({ row }) => format(new Date(row.original.date!), 'MM/dd/yyyy')
  }),
  columnHelper.accessor('breakdown', {
    header: 'Breakdown',
    cell: ({ row }) => {
      return (
        <Popover>
          <PopoverTrigger>
            <EllipsisIcon />
          </PopoverTrigger>
          <PopoverContent>
            {(row.original?.breakdown as unknown as Array<Record<string, any>>)?.map(
              (item, idx) => (
                <div className="flex items-center justify-between text-sm" key={idx}>
                  <span>{item?.name}</span>
                  <span>{formatPeso(item?.value ?? 0)}</span>
                </div>
              )
            )}
          </PopoverContent>
        </Popover>
      )
    }
  })
])
