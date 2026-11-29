import { createColumnHelper } from '@tanstack/react-table'
import { type DataTableFeatures } from '@/components/datatable-features'
import { CollectionRecords } from '@lib/db.types'
import { format } from 'date-fns'
import { convertToCurrency } from '@lib/formatters'

type PaymentCols = CollectionRecords['payments']

const columnHelper = createColumnHelper<DataTableFeatures, PaymentCols>()

export const PaymentColumns = columnHelper.columns([
  columnHelper.accessor('bill', {
    header: 'Bill No.'
  }),
  columnHelper.accessor('date', {
    header: 'Date',
    cell: ({ row }) => format(new Date(row.original.date!), 'MM/dd/yyyy')
  }),
  columnHelper.accessor('amount', {
    header: 'Total',
    cell: ({ row }) => convertToCurrency(row.original.amount ?? '0', 'en', 'PHP')
  }),
  columnHelper.accessor('method', {
    header: 'Mode of Payment'
  }),
  columnHelper.accessor('transaction_ref', {
    header: 'Transaction Ref'
  }),
  columnHelper.accessor('created', {
    header: 'Created',
    cell: ({ row }) => format(new Date(row.original.date!), 'MM/dd/yyyy')
  }),

  // columnHelper.display({
  //   id: 'sub_action',
  //   cell: ({ row }) => {
  //     return (
  //       <Button asChild size="sm">
  //         <Link to={`/payment/${row.original.id}/single`}>
  //           Details
  //           <ArrowUpRight />
  //         </Link>
  //       </Button>
  //     )
  //   }
  // })
])
