import { PageBreadcrumb } from '@/components/breadcrumb'
import Layout from '@/components/layouts/default'
import ProtectedRoute from '@/components/protected-route'
import { AppSidebar } from '@/components/sidebars/default'
import { Button } from '@/components/ui/button'
import { ChevronLeft, ChevronRight, PhilippinePeso, RefreshCcw } from 'lucide-react'
import { useLoaderData, useNavigate, useSearchParams } from 'react-router-dom'
import db, { fetchOnce } from '@lib/db'
import { DataTable } from '@/components/datatable'
import { PaymentColumns } from '@/components/columns/payments'
import { Logger } from '@lib/utils'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { SelectAccount } from '@/components/select-account'
import { useState } from 'react'

export async function loader({ request }) {
  const client = db.getInstance()
  const url = new URL(request.url)
  const page = parseInt(url.searchParams.get('page') || '1', 10)
  const perPage = parseInt(url.searchParams.get('perPage') || '10', 10) // 10 rows by default
  const ref = url.searchParams.get('ref')

  try {
    const result = await fetchOnce(`payments?expand=bills`, () =>
      client.collection('payments').getList(page, perPage, {
        requestKey: `payments?expand=bills`,
        filter: ref ? `id = '${ref}'` : undefined,
        signal: request.signal
      })
    )
    return {
      items: result.items,
      page: result.page,
      perPage: result.perPage,
      totalItems: result.totalItems,
      totalPages: result.totalPages
    }
  } catch (error) {
    Logger.Error('Failed to fetch payments', error instanceof Error ? error.message : error)
    //@ts-ignore
    if (error?.isAbort) return { items: [], page: 1, perPage: 10, totalItems: 0, totalPages: 0 }
    console.error('Database Connectivity Error:', error)
    return { items: [], page: 1, perPage: 10, totalItems: 0, totalPages: 0 }
  }
}

export default function PaymentPage() {
  const { items, page, totalPages } = useLoaderData<typeof loader>()

  const [_, setSearchParams] = useSearchParams()
  const navigate = useNavigate()

  const handlePageChange = (newPage: number) => {
    setSearchParams((prev) => {
      prev.set('page', newPage.toString())
      return prev
    })
  }
  const [open, setOpen] = useState(false)

  return (
    <>
      <ProtectedRoute>
        <div className="h-screen w-screen grid place-items-center">
          <Layout
            Sidebar={<AppSidebar />}
            Header={
              <>
                <PageBreadcrumb
                  breadcrumb={[
                    { title: 'Dashboard', url: '/' },
                    { title: 'Payments', active: true }
                  ]}
                />
                <div className="flex-1"></div>
                <Button variant="outline" onClick={() => navigate(0)}>
                  <RefreshCcw />
                  <span>Reload</span>
                </Button>
                <Sheet open={open} onOpenChange={(e) => setOpen(e)}>
                  <SheetTrigger asChild>
                    <Button>
                      <PhilippinePeso /> New Payment
                    </Button>
                  </SheetTrigger>
                  <SheetContent>
                    <SheetHeader>
                      <SheetTitle>Select Account</SheetTitle>
                    </SheetHeader>
                    <SelectAccount
                      onSelect={(e) => {
                        setOpen(false)
                        navigate(`/payment/multiple/${e.id}`)
                      }}
                    />
                  </SheetContent>
                </Sheet>
              </>
            }
          >
            <div className="px-6 py-4 space-y-2">
              <DataTable columns={PaymentColumns} data={items as any} />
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
