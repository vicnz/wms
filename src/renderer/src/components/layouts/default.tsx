import { PropsWithChildren, ReactNode } from 'react'
import { SidebarInset, SidebarProvider, SidebarTrigger } from '../ui/sidebar'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Button } from '../ui/button'
import { UndoIcon } from 'lucide-react'

export default function Layout(
  props: PropsWithChildren<{
    Sidebar: ReactNode
    Header?: ReactNode
  }>
) {
  const { Sidebar, Header, children } = props
  const navigate = useNavigate()
  const [search, _] = useSearchParams()
  const isRef = search.get('ref')

  return (
    <SidebarProvider>
      {Sidebar}
      <SidebarInset>
        <div className="py-3 px-6 flex items-center gap-1 border-b border-b-accent bg-sidebar">
          <SidebarTrigger />
          {isRef && (
            <Button size="xs" className="mx-2" variant={'default'} onClick={() => navigate(-1)}>
              <UndoIcon /> Return
            </Button>
          )}
          {Header}
        </div>
        <div className="relative h-full w-full overflow-y-auto scrollbar-thin scrollbar-thumb-border scrollbar-track-transparent">
          <div className="absolute inset-0 h-auto w-full">{children}</div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
