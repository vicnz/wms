import { CollectionRecords } from '@lib/db.types'
import { useDeferredValue, useEffect, useState, useTransition } from 'react'
import db, { fetchOnce } from '@lib/db'
import { Logger } from '@lib/utils'
import { InputGroup, InputGroupAddon, InputGroupInput } from './ui/input-group'
import { SearchIcon } from 'lucide-react'
import { Separator } from './ui/separator'
import { SkeletonShimmer } from './skeleton-content'
import { Item, ItemContent, ItemDescription, ItemTitle } from './ui/item'

type AccountDetails = CollectionRecords['accounts'] & {
  expand?: { user: CollectionRecords['consessioners'] | null }
}
export function SelectAccount(props: { onSelect: (account: AccountDetails) => void }) {
  const { onSelect } = props
  const [query, setQuery] = useState<string>('')
  const find = useDeferredValue(query)
  const [pending, startTransition] = useTransition()
  const [list, setList] = useState<Array<AccountDetails>>()

  const preload = () => {
    startTransition(async () => {
      const client = db.getInstance()
      try {
        const result = await fetchOnce(`accounts?expand=accounts_via_user`, () =>
          client.collection('accounts').getList(1, 10, {
            filter: `user.name ~ '%${find}%'`,
            expand: 'user',
            requestKey: `accounts?expand=accounts_via_user`
          })
        )

        setList(result.items as any)
      } catch (error) {
        setList([])
        Logger.Warn(
          'Failed to fetch concessioner list',
          error instanceof Error ? error.message : error
        )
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
                onSelect(item)
              }}
            >
              <ItemContent>
                <ItemTitle>{item.expand?.user?.name}</ItemTitle>
                <ItemDescription className="uppercase">{item.id}</ItemDescription>
              </ItemContent>
            </Item>
          ))}
        </div>
      )}
    </>
  )
}
