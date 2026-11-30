import { SkeletonShimmer } from './skeleton-content'
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarHeader,
  SidebarInset,
  SidebarMenuItem,
  SidebarProvider
} from './ui/sidebar'
import { Skeleton } from './ui/skeleton'

export function UISkeleton(props: { type?: 'cards' | 'table' }) {
  return (
    <SidebarProvider>
      <Sidebar variant="inset">
        <SidebarHeader>
          <Skeleton className="h-10 bg-background" />
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup className="gap-1">
            {Array.from({ length: 5 }).map((_, idx) => (
              <SidebarMenuItem key={idx}>
                <Skeleton className="h-10 bg-background" />
              </SidebarMenuItem>
            ))}
          </SidebarGroup>
        </SidebarContent>
      </Sidebar>
      <SidebarInset>
        <div className="p-3 flex flex-col gap-2">
          {props?.type === 'table' && <SkeletonShimmer type={'table'} />}
          {props?.type === 'cards' && (
            <div className="grid grid-cols-2 gap-2">
              <SkeletonShimmer type={'card'} />
              <SkeletonShimmer type={'card'} />
            </div>
          )}
          <SkeletonShimmer type={'item'} />
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
