import { PageBreadcrumb } from '@/components/breadcrumb'
import { ReadingColumns } from '@/components/columns/readings'
import { DataTable } from '@/components/datatable'
import Layout from '@/components/layouts/default'
import ProtectedRoute from '@/components/protected-route'
import { AppSidebar } from '@/components/sidebars/default'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import db, { fetchOnce } from '@lib/db'
import { Logger } from '@lib/utils'
import { ChevronLeft, ChevronRight, PlusIcon, RefreshCcw, SheetIcon, UndoIcon } from 'lucide-react'
import { Link, useLoaderData, useNavigate, useSearchParams } from 'react-router-dom'

export async function loader({ request }) {
  const client = db.getInstance()
  const url = new URL(request.url)
  const query = url.searchParams.get('q')
  const id = url.searchParams.get('id')
  const meter = url.searchParams.get('meter')
  const date_from = url.searchParams.get('from')
  const date_to = url.searchParams.get('to')
  const ref = url.searchParams.get('ref')
  //pagination
  const page = parseInt(url.searchParams.get('page') || '1', 10)
  const perPage = parseInt(url.searchParams.get('perPage') || '10', 10) // 10 rows by default

  const filter: string[] = []
  
  if (query && query.length > 2) {
    filter.push(`meter ~ '%${query}%'`)
  }

  if (id || ref) {
    filter.push(`id = '${id || ref}'`)
  }

  if (meter) {
    filter.push(`meter = '${meter}'`)
  }

  if (date_from && date_to) {
    filter.push(`from <= '${date_from}'`)
    filter.push(`to >= '${date_to}'`)
  }


  try {
    const result = await fetchOnce(`readings?expand=meter,bills_via_reading`, () =>
      client.collection('readings').getList(page, perPage, {
        filter: filter?.length > 1 ? filter?.join(' && ') : filter[0],
        expand: 'meter,bills_via_reading',
        sort: '-date',
        requestKey: `readings?expand=meter,bills_via_reading`,
        signal: request.signal
      })
    )

    console.log('Results', result)
    return {
      items: result.items,
      page: result.page,
      perPage: result.perPage,
      totalItems: result.totalItems,
      totalPages: result.totalPages
    }
  } catch (error) {
    Logger.Error('Failed to fetch readings', error instanceof Error ? error.message : error)
    //@ts-ignore
    if (error?.isAbort) return { items: [], page: 1, perPage: 10, totalItems: 0, totalPages: 0 }
    console.error('Database Connectivity Error:', error)
    return { items: [], page: 1, perPage: 10, totalItems: 0, totalPages: 0 }
  }
}

export default function ReadingsPage() {
  const { items, page, totalPages } = useLoaderData<typeof loader>()
  const navigate = useNavigate()
  const [search, setSearchParams] = useSearchParams()
  // const [date, setDate] = useState<{from?: Date, to?: Date}>({
  //   from: undefined,
  //   to: undefined
  // })

  const handlePageChange = (newPage: number) => {
    setSearchParams((prev) => {
      prev.set('page', newPage.toString())
      return prev
    })
  }

  // const handleDateChange = (date: Date) => {
  //   setSearchParams((prev) => {
  //     return prev;
  //   })
  // }
  const isRef = !search.get('ref') && search.get('meter') ? true : false

  return (
    <>
      <ProtectedRoute>
        <div className="h-screen w-screen grid place-items-center">
          <Layout
            Sidebar={<AppSidebar />}
            Header={
              <>
                {isRef && (
                  <Button
                    size="xs"
                    className="mx-2"
                    variant={'default'}
                    onClick={() => navigate(-1)}
                  >
                    <UndoIcon /> Return
                  </Button>
                )}
                <PageBreadcrumb
                  breadcrumb={[
                    { title: 'Dashboard', url: '/' },
                    { title: 'Readings', active: true }
                  ]}
                />
                <div className="flex-1"></div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild disabled>
                    <Button variant={'outline'}>
                      <SheetIcon />
                      <span>File</span>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent>
                    <DropdownMenuItem>Import</DropdownMenuItem>
                    <DropdownMenuItem>Export</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
                <Button variant="outline" onClick={() => navigate(0)}>
                  <RefreshCcw />
                  <span>Reload</span>
                </Button>
                <Button asChild>
                  <Link to="/reading/new">
                    <PlusIcon /> New Reading
                  </Link>
                </Button>
              </>
            }
          >
            <div className="px-6 py-4 space-y-2">
              {/* <div className="flex flex-col md:flex-row items-start md:items-center gap-2 justify-end">
                <Field orientation={'horizontal'} className="w-fit">
                  <FieldLabel className="whitespace-nowrap">Start of Billing Date</FieldLabel>
                  <DatePicker onSelectedDate={(val) => {}} selectedDate={undefined} />
                </Field>
                <Field orientation={'horizontal'} className="w-fit">
                  <FieldLabel className="whitespace-nowrap">End of Billing Date</FieldLabel>
                  <DatePicker onSelectedDate={(val) => {}} selectedDate={undefined} />
                </Field>
              </div> */}
              <DataTable columns={ReadingColumns} data={items as any} />
              <div className="flex items-center justify-end space-x-2 py-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(page - 1)}
                  disabled={page <= 1}
                >
                  <ChevronLeft />
                </Button>
                <span className="text-sm font-medium">
                  {page} of {totalPages || 1}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(page + 1)}
                  disabled={page >= totalPages}
                >
                  <ChevronRight />
                </Button>
              </div>
            </div>
          </Layout>
        </div>
      </ProtectedRoute>
    </>
  )
}
