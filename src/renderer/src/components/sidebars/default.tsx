import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator
} from '@/components/ui/sidebar'
import { useAuth } from '@/context/AuthContext'
import { useAlertDialog } from '@/hooks/use-alert-dialog'
import { cn } from 'cn'
import {
  ChartPieIcon,
  CoinsIcon,
  FileTextIcon,
  GaugeIcon,
  InfoIcon,
  LineChartIcon,
  LogOutIcon,
  ReceiptIcon,
  SettingsIcon, UserIcon,
  UsersIcon
} from 'lucide-react'
import { useNavigate, Link, useLocation } from 'react-router-dom'
import { AboutDialog } from '../about'

const navigation = [
  {
    url: '/concessioners',
    label: 'Clients',
    icon: UsersIcon
  },
  {
    url: '/accounts',
    label: 'Accounts',
    icon: UserIcon
  },
  {
    separator: true
  },
  {
    url: '/readings',
    label: 'Readings',
    icon: GaugeIcon
  },
  {
    url: '/billings',
    label: 'Billing',
    icon: ReceiptIcon
  },
  {
    url: '/payments',
    label: 'Payment',
    icon: CoinsIcon
  },
  {
    url: '/reports',
    label: 'Reports',
    icon: FileTextIcon
  },
  {
    separator: true
  },
  {
    url: '/rates',
    label: 'Rates',
    icon: LineChartIcon
  }
]
export function AppSidebar() {
  const { signOut } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const { AlertDialogComponent, confirm } = useAlertDialog()

  async function onSignOut() {
    const confirmed = await confirm({
      title: 'Sign Out',
      description: 'Are you sure you want to sign out?',
      actionText: 'Confirm',
      isDestructive: true
    })

    if (confirmed === true) {
      try {
        signOut()
        navigate('/auth/login')
      } catch {
        console.log('Service is not validated')
        return
      }
    }
    return
  }
  return (
    <>
      <Sidebar variant="inset" className='border-r border-r-accent'>
        <SidebarHeader>
          <SidebarMenu>
            <SidebarMenuItem>
              <div className="flex flex-col gap-1">
                <div className="text-lg font-bold">WMS</div>
                <div className="text-sm text-muted-foreground">Hydro Bill Management Tool</div>
              </div>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup className="gap-1">
            <SidebarMenuItem
              className={cn(
                location.pathname === '/' ? 'bg-primary text-primary-foreground rounded-md' : ''
              )}
            >
              <SidebarMenuButton asChild>
                <Link to={'/'}>
                  <ChartPieIcon />
                  <span>Dashboard</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            {navigation.map((item, idx) => {
              if (item?.separator == true) {
                return <SidebarSeparator key={idx} className="bg-sidebar-border" />
              }
              return (
                <SidebarMenuItem
                  key={idx}

                  className={cn(
                    location.pathname.length > 1 && location.pathname.startsWith(item.url!)
                      ? 'bg-primary text-primary-foreground rounded-md'
                      : ''
                  )}
                >
                  <SidebarMenuButton asChild>
                    <Link to={item.url!}>
                      {item.icon && <item.icon />}
                      <span>{item.label}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              )
            })}
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter>
          <SidebarMenu>
            <SidebarMenuItem
              className={cn(
                location.pathname.length > 1 && location.pathname.startsWith('/settings')
                  ? 'bg-primary text-primary-foreground rounded-md'
                  : ''
              )}
            >
              <SidebarMenuButton asChild >
                <Link to="/settings">
                  <SettingsIcon />
                  Settings
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <AboutDialog>
                <SidebarMenuButton>
                  <InfoIcon />
                  About
                </SidebarMenuButton>
              </AboutDialog>
            </SidebarMenuItem>
            <SidebarSeparator className="bg-sidebar-border" />
            <SidebarMenuItem>
              <SidebarMenuButton onClick={() => onSignOut()} className='hover:bg-destructive/20'>
                <LogOutIcon /> Sign Out
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
      </Sidebar>
      {AlertDialogComponent}
    </>
  )
}
