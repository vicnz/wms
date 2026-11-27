import { PageBreadcrumb } from '@/components/breadcrumb'
import Layout from '@/components/layouts/default'
import ProtectedRoute from '@/components/protected-route'
import { AppSidebar } from '@/components/sidebars/default'
import { Button } from '@/components/ui/button'
import { SaveIcon } from 'lucide-react'
import { useLoaderData, useNavigate, useSearchParams } from 'react-router-dom'
import pb from '@lib/db'
import z from 'zod'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { UseFormReturn } from 'react-hook-form'
import { useDeferredValue, useState, useTransition } from 'react'
import { CollectionRecords } from '@lib/db.types'

export const loader = async ({ params, request }) => {
  const db = pb.getInstance()
  const url = new URL(request.url)
  const id = params.id

  if (id === 'new') {
    
    return {
      data: undefined,
    }
  }

  // try {
  //   const result = await db.collection('bills').getOne(id, {
  //     // expand: 'accounts_via_user',
  //     order: '-updated'
  //   })
  //   // return result.items
  //   return {
  //     data: result
  //   }
  // } catch (error) {
  //   console.log(error)
  //   //@ts-ignore
  //   return { data: undefined }
  // }
}

const formSchema = z.object({
  account: z.string(),
  reading: z.string(),
  date: z.date(),
  due: z.date(),
  base_charge: z.coerce.number(),
  consumption_charge: z.coerce.number(),
  tax: z.coerce.number()
})

export default function BillingSingle() {
  const { data } = useLoaderData<typeof loader>()
  const navigate = useNavigate()
  const [search, setSearch] = useSearchParams()

  return (
    <ProtectedRoute>
      <div className="h-screen w-screen grid place-items-center">
        <Layout
          Sidebar={<AppSidebar />}
          Header={
            <>
              <PageBreadcrumb
                breadcrumb={[
                  { title: 'Dashboard', url: '/' },
                  { title: 'Billings', url: '/billings' },
                  { title: 'Bill', active: true }
                ]}
              />
              <div className="flex-1"></div>
              <Button variant="outline" disabled>
                <SaveIcon />
                <span>Save</span>
              </Button>
              <Button variant={'outline'} onClick={() => navigate(-1)}>
                <span>Cancel</span>
              </Button>
            </>
          }
        >
          <div className="px-6 py-4 space-y-2">
            <div className="grid grid-cols-1 gap-2 md:grid-cols-[400px_1fr]">
              <div className="flex flex-col gap-2">
                <Card>
                  <CardHeader>
                    <CardTitle>Select Reading Value</CardTitle>
                    <CardDescription>
                      Pick the reading item to generate an invoice for it.
                    </CardDescription>
                  </CardHeader>
                  <CardContent></CardContent>
                </Card>
              </div>
              <div className="flex flex-col gap-2"></div>
            </div>
          </div>
        </Layout>
      </div>
    </ProtectedRoute>
  )
}

function SelectBilling(props: { form: UseFormReturn<IFormSchema> }) {
  const { form } = props
  const [query, setQuery] = useState<string>('')
  const find = useDeferredValue(query)
  const [pending, startTransition] = useTransition()
  const [list, setList] = useState<Array<CollectionRecords['readings']>>()

  const preload = () => {
    startTransition(async () => {
      const client = db.getInstance()
      try {
        const result = await client.collection('consessioners').getList(1, 10, {
          filter: `name ~ '%${find}%'`,
          expand: 'accounts_via_user',
          requestKey: null
        })
        setList(result.items as any)
      } catch (error) {
        setList([])
        console.log('error')
        console.error(error)
      }
    })
  }

  useEffect(() => {
    preload()
  }, [find])

  return (
    <>
      <div className="p-2">
        <InputGroup>
          <InputGroupAddon align={'inline-start'}>
            <SearchIcon />
          </InputGroupAddon>
          <InputGroupInput
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search Name"
          />
        </InputGroup>
      </div>
      <Separator />
      {pending && !list ? (
        <SkeletonShimmer type="paragraph" />
      ) : (
        <div className=" p-2">
          {list?.map((item, idx) => (
            <Item
              key={idx}
              className="p-2 hover:bg-accent rounded-md hover:cursor-pointer"
              aria-label="button"
              onClick={() => {
                form.setValue('user', item.id)
                form.setValue('owner', item.name)
              }}
            >
              <ItemContent>
                <ItemTitle>{item.name}</ItemTitle>
                <ItemDescription className="uppercase">{item.id}</ItemDescription>
              </ItemContent>
            </Item>
          ))}
        </div>
      )}
    </>
  )
}