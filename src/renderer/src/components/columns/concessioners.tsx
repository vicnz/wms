import { createColumnHelper } from '@tanstack/react-table'
import { type DataTableFeatures } from '@/components/datatable-features'
import { CollectionRecords } from '@lib/db.types'
import { Button } from '../ui/button'
import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { format } from 'date-fns'

type ConcessionerCols = CollectionRecords['consessioners'] & {
  expand: {
    accounts_via_user: Array<CollectionRecords['accounts']>
  }
}

const columnHelper = createColumnHelper<DataTableFeatures, ConcessionerCols>()

export const ConcessionColumns = columnHelper.columns([
  columnHelper.accessor('id', {
    header: 'Customer No.',
    cell: ({ row }) => row.original.id.toUpperCase()
  }),
  columnHelper.accessor('name', {
    header: 'Customer'
  }),
  columnHelper.accessor('expand.accounts_via_user', {
    header: 'Accounts',
    cell: ({ row }) => {
      return <>{row.original.expand.accounts_via_user?.length}</>
    }
  }),
  columnHelper.accessor('created', {
    header: 'Created',
    cell: ({ row }) => format(new Date(row.original.created), 'MMM dd, yyyy')
  }),
  columnHelper.display({
    id: 'action',
    cell: ({ row }) => {
      return (
        <Button asChild variant={'link'}>
          <Link to={`/concessioner/${row.original.id}`}>
            Details
            <ArrowUpRight />
          </Link>
        </Button>
      )
    }
  })
])
