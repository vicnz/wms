import Layout from '@/components/layouts/default'
import ProtectedRoute from '@/components/protected-route'
import { AppSidebar } from '@/components/sidebars/default'
import { Button } from '@/components/ui/button'
import {
  ChevronDownIcon,
  DatabaseBackupIcon,
  DatabasePlusIcon,
  DownloadIcon,
  RefreshCwIcon,
  SettingsIcon,
  TrashIcon,
  UploadCloudIcon
} from 'lucide-react'
import { PageBreadcrumb } from '@/components/breadcrumb'
import { Item, ItemActions, ItemContent, ItemDescription, ItemTitle } from '@/components/ui/item'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { redirect, useLoaderData, useRevalidator } from 'react-router-dom'
import db, { fetchOnce } from '@lib/db'
import { formatBytes, isEmpty, Logger } from '@lib/utils'
import { Empty, EmptyContent } from '@/components/ui/empty'
import { Separator } from '@/components/ui/separator'
import cronstrue from 'cronstrue'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { toast } from 'react-toastify'
import { useDeferredValue, useState } from 'react'
import { useAlertDialog } from '@/hooks/use-alert-dialog'
import { uploadValidatedBackup } from '@/lib/uploadBackup'
import { ModeToggle } from '@/components/usetheme'

const pocketbaseUrl = import.meta.env.VITE_POCKETBASE_URL!

//@ts-ignore
export async function loader({ request }): Promise<
  | {
      backups: Array<{
        key: string
        size: number
        modified: string
      }> | null
      settings: Record<string, any> | null
    }
  | null
  | undefined
> {
  const env = await window.api.getEnv([
    'MAIN_VITE_POCKETBASE_SUPERUSER_EMAIL',
    'MAIN_VITE_POCKETBASE_SUPERUSER_PASSWORD'
  ])

  if (!env || !pocketbaseUrl) {
    redirect('/not-found')
  }

  const credentials = {
    user: env['MAIN_VITE_POCKETBASE_SUPERUSER_EMAIL'],
    passphrase: env['MAIN_VITE_POCKETBASE_SUPERUSER_PASSWORD']
  }

  try {
    const client = db.getSuperuserInstance()
    await client
      .collection('_superusers')
      .authWithPassword(credentials.user!, credentials.passphrase!)

    const results = await Promise.all([
      await fetchOnce(`fetch:settings`, () =>
        client.settings.getAll({
          fields: 'backups',
          requestKey: 'fetch:settings',
          signal: request.signal
        })
      ),
      await fetchOnce(`fetch:backups`, () =>
        client.backups.getFullList({
          requestKey: `fetch:backups`,
          signal: request.signal
        })
      )
    ])

    const settings = results[0]
    const backups = results[1]

    return {
      settings,
      backups
    }
  } catch (error) {
    console.log(error)
    Logger.Error('Renderer Error', error)
    redirect('/page-not-found')
    return undefined
  }
}

const backupSchedules = [
  {
    cron: '15 12 * * *',
    label: 'Every day at 12:15 PM'
  },
  {
    cron: '30 12 * * 5',
    label: 'Every Friday at 12:30 PM'
  },
  {
    cron: '0 12 1 * *',
    label: 'On the 1st of every month at 12:00 PM'
  }
]

export default function Settings() {
  const revalidator = useRevalidator()
  const { AlertDialogComponent, prompt, confirm } = useAlertDialog()
  const data = useLoaderData<typeof loader>()

  const settings = data?.settings as Record<string, any>
  const schedule = isEmpty(settings['backups']?.cron)
    ? null
    : cronstrue.toString(settings['backups']?.cron)

  const [currentSchedule, setCurrentSchedule] = useState(settings['backups']?.cron)
  const [maxFiles, setMaxFiles] = useState(settings['backups']?.cronMaxKeep ?? '0')
  const deferredMaxFiles = useDeferredValue(maxFiles)

  async function updateBackupSchedule() {
    try {
      const client = db.getSuperuserInstance()
      await fetchOnce(`update:backup-schedule`, () =>
        client.settings.update({
          backups: {
            cron: currentSchedule
          }
        })
      )
      toast.success('Updated backup schedule')
      revalidator.revalidate()
    } catch (error) {
      console.log(error)
      Logger.Error('Renderer Error', error)
      toast.error('Something went wrong')
    }
  }
  async function updateBackupMaxFiles() {
    if (deferredMaxFiles < 1) {
      toast.warning('Invalid value')
    }
    try {
      const client = db.getSuperuserInstance()
      await fetchOnce(`update:backup-max-files`, () =>
        client.settings.update({
          backups: {
            cronMaxKeep: Number(deferredMaxFiles) ?? 1
          }
        })
      )
      toast.success('Update max files')
      revalidator.revalidate()
    } catch (error) {
      console.log(error)
      Logger.Error('Renderer Error', error)
      toast.error('Something went wrong')
    }
  }
  async function createBackup() {
    const prompted = await prompt({
      title: 'Create a backup',
      description: 'Enter a name for this backup file',
      defaultValue: '',
      placeholder: 'critical-backup-today.zip',
      actionText: 'Create'
    })

    if (prompted.trim()?.length < 3) {
      return
    }

    //perform backup here
    try {
      let name = prompted?.trim()
      if (!name.endsWith('.zip')) {
        name = `${name}.zip`
      }

      console.log(name)
      const client = db.getSuperuserInstance()
      await fetchOnce(`create:backup-file`, () => client.backups.create(name))
      toast.success('Backup created')
      revalidator.revalidate()
    } catch (error) {
      console.log(error)
      Logger.Error('Renderer Error', error)
      toast.error('Something went wrong')
    }
  }

  async function deleteBackup(key: string) {
    const confirmed = await confirm({
      title: 'Remove Backup',
      description: `Are you sure you want to delete this backup "${key}"?`
    })

    if (confirmed !== true) {
      return
    }
    //perform backup delete here
    try {
      const client = db.getSuperuserInstance()
      await fetchOnce(`delete:backup-file`, () => client.backups.delete(key))
      toast.success(`Backup "${key} was removed"`)
      revalidator.revalidate()
    } catch (error) {
      console.log(error)
      Logger.Error('Renderer Error', error)
      toast.error('Something went wrong')
    }
  }

  async function downloadBackup(key: string) {
    const confirmed = await confirm({
      title: 'Download',
      description: `Downloading this backup "${key}"?`
    })

    if (confirmed !== true) {
      return
    }

    try {
      const client = db.getSuperuserInstance()
      const token = await client.files.getToken()

      const url = client.backups.getDownloadURL(token, key)
      const result = await window.api.downloadToFile({
        url: url,
        fileName: key
      })

      if (result.saved) {
        toast.success(`"${key}" downloaded successfully`)
        revalidator.revalidate()
      } else {
        throw Error('Failed to download backup')
      }
    } catch (error) {
      console.log(error)
      Logger.Error('Renderer Error', error)
      toast.error('Something went wrong')
    }
  }

  async function handleSelectAndUploadBackup() {
    const check = await window.api.pickAndInspectZip()
    if (check.canceled || !check.filePath || !check.fileName) return

    if (check.errors.length > 0) {
      toast.error('Backup validation failed')
      Logger.Error('Backup Upload Error', check.errors)
      console.error('Backup validation failed:', check.errors)
      return
    }

    if (check.warnings.length > 0) {
      toast.warn('Backup warnings')
      Logger.Warn('Backup Upload Error', check.errors)
      console.warn('Backup warnings:', check.warnings)
    }

    const buffer = await window.api.readZipBuffer(check.filePath)
    await uploadValidatedBackup(buffer, check.fileName)
    revalidator.revalidate()
  }

  async function restoreBackup(key: string) {
    const confirmed = await confirm({
      title: 'Restore',
      description: `This backup "${key}" will replace the data of the database. For precautionary measures, it is recommended to download first the backup. You'll need to relaunch the app after the operation.`,
      actionText: 'Restore'
    })

    if (confirmed !== true) {
      return
    }

    try {
      const client = db.getSuperuserInstance()
      const token = await client.files.getToken()
      const url = client.backups.getDownloadURL(token, key)

      const response = await fetch(url)
      if (!response.ok) {
        throw new Error(`Failed to download backup: ${response.statusText}`)
      }
      const arrayBuffer = await response.arrayBuffer()

      // 1. Stop PB, extract zip, and replace pb_data in main process
      const result = await window.api.restorePocketBase(arrayBuffer)
      if (!result.success) {
        throw new Error(result.error)
      }

      client.authStore.clear()
      localStorage.clear()
      sessionStorage.clear()

      await window.api.exitApp()
    } catch (error) {
      console.log(error)
      Logger.Error('Restore Error', error)
    }
  }

  async function checkForUpdates() {
    try {
      const result = await window.api.checkForUpdate()
      console.log('Update check result:', result)
    } catch (error) {
      console.error('Update check failed:', error)
    }
  }

  return (
    <>
      {AlertDialogComponent}
      <ProtectedRoute>
        <div className="h-screen w-screen grid place-items-center">
          <Layout
            Sidebar={<AppSidebar />}
            Header={
              <>
                <PageBreadcrumb
                  breadcrumb={[
                    { title: 'Dashboard', url: '/' },
                    { title: 'Settings', active: true }
                  ]}
                />
                <div className="flex-1"></div>
                <Button size="sm" variant={'outline'} onClick={() => checkForUpdates()}>
                  <UploadCloudIcon /> Check for Update
                </Button>
              </>
            }
          >
            <div className="px-6 py-4 space-y-2">
              <div className="md:max-w-[65%] sm:max-w-[80%] mx-auto space-y-1">
                <section className="mb-6">
                  <div className="text-bold flex items-center gap-1.5">
                    <SettingsIcon className="size-5" />
                    <span className="flex-1">Settings</span>
                  </div>
                  <Item className="px-0">
                    <ItemContent>
                      <ItemTitle>App Theme</ItemTitle>
                      <ItemDescription className="text-xs">
                        Set to UI theme for better visual view
                      </ItemDescription>
                    </ItemContent>
                    <ItemActions>
                      <ModeToggle/>
                    </ItemActions>
                  </Item>
                  <Item className="px-0">
                    <ItemContent>
                      <ItemTitle>Backup Schedule</ItemTitle>
                      <ItemDescription className="text-xs">
                        Select the date or schedule of backups
                      </ItemDescription>
                    </ItemContent>
                    <ItemActions>
                      <Select
                        value={currentSchedule}
                        onValueChange={(val) => {
                          setCurrentSchedule(val)
                          updateBackupSchedule()
                        }}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder={schedule ?? 'Select backup schedule'} />
                        </SelectTrigger>
                        <SelectContent>
                          {backupSchedules?.map((item, idx) => (
                            <SelectItem value={item.cron} key={idx}>
                              {item.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </ItemActions>
                  </Item>
                  <Item className="px-0">
                    <ItemContent>
                      <ItemTitle>Max Backup Files</ItemTitle>
                      <ItemDescription className="text-xs">
                        Enter the maximum backup files
                      </ItemDescription>
                    </ItemContent>
                    <ItemActions>
                      <Input
                        value={maxFiles}
                        className="w-[100px]"
                        type="number"
                        onChange={(val) => setMaxFiles(val.target.value)}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter') {
                            updateBackupMaxFiles()
                          }
                        }}
                      />
                    </ItemActions>
                  </Item>
                </section>
                <section className="mb-6 space-y-1">
                  <div className="text-bold flex items-center gap-1.5">
                    <DatabaseBackupIcon className="size-5" />
                    <span className="flex-1">Backups</span>
                    <Button size="sm" variant={'outline'} onClick={() => createBackup()}>
                      <DatabasePlusIcon />
                      Create
                    </Button>
                    <Button
                      size="sm"
                      variant={'outline'}
                      onClick={() => handleSelectAndUploadBackup()}
                    >
                      <UploadCloudIcon />
                      Upload Backup
                    </Button>
                  </div>
                  <Separator className="my-2 bg-transparent" />

                  {data?.backups && data.backups?.length < 1 && (
                    <Empty>
                      <EmptyContent>
                        <ItemTitle>No Backups</ItemTitle>
                      </EmptyContent>
                    </Empty>
                  )}
                  {data?.backups?.map((item) => (
                    <Collapsible className="rounded-lg border group/collapsible" key={item.key}>
                      <Item variant="default">
                        <ItemContent>
                          <ItemTitle>{item.key}</ItemTitle>
                          <ItemDescription>
                            {item.modified} ({formatBytes(item.size)})
                          </ItemDescription>
                        </ItemContent>
                        <ItemActions>
                          <CollapsibleTrigger asChild>
                            <Button variant="ghost" size="icon" aria-label="Toggle backup details">
                              <ChevronDownIcon
                                className={`h-4 w-4 transition-transform duration-200 group-data-[state=open]:rotate-180`}
                              />
                            </Button>
                          </CollapsibleTrigger>
                        </ItemActions>
                      </Item>

                      <CollapsibleContent className="border-t px-4 py-3 text-sm text-muted-foreground flex flex-col gap-2">
                        <span>PocketBase snapshot verified. Includes SQLite database</span>
                        <div className="flex items-center gap-2">
                          <Button
                            size="xs"
                            variant={'outline'}
                            onClick={() => restoreBackup(item.key)}
                          >
                            <RefreshCwIcon />
                            Restore
                          </Button>
                          <Button
                            size="xs"
                            variant={'outline'}
                            onClick={() => downloadBackup(item.key)}
                          >
                            <DownloadIcon />
                            Download
                          </Button>
                          <Button
                            size="xs"
                            variant={'destructive'}
                            onClick={() => deleteBackup(item.key)}
                          >
                            <TrashIcon />
                            Remove
                          </Button>
                        </div>
                      </CollapsibleContent>
                    </Collapsible>
                  ))}
                </section>
                <div className="py-16 grid place-items-center">
                  <span className="text-muted-foreground text-xs">v{__APP_VERSION__}</span>
                </div>
              </div>
            </div>
          </Layout>
        </div>
      </ProtectedRoute>
    </>
  )
}
