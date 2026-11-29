import { PropsWithChildren, ReactNode } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from './ui/dialog'
import { Button } from './ui/button'
import { Table, TableBody, TableCell, TableRow } from './ui/table'
import { BugIcon, DownloadIcon } from 'lucide-react'

export function AboutDialog(props: PropsWithChildren<{ Element?: ReactNode }>) {
  function showFeedbackDialog() {
    //@ts-ignore
    if (window?.BugDrop) {
      //@ts-ignore
      window.BugDrop.open()
    }
  }

  function checkForUpdates() {
    window?.api?.checkForUpdate()
  }

  return (
    <Dialog>
      <DialogTrigger asChild>{props.children}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>About WMS</DialogTitle>
          <DialogDescription>
            {__APP_DESCRIPTION__ ?? (
              <span>
                Water Manager System, is tool used to manage water bill and reading computation with
                charts and graphs to represent analytical data.
              </span>
            )}
          </DialogDescription>
        </DialogHeader>
        <div>
          <Table>
            <TableBody>
              <TableRow>
                <TableCell>Version</TableCell>
                <TableCell className="text-right">v{__APP_VERSION__ ?? '0'}</TableCell>
              </TableRow>
              <TableRow>
                <TableCell>Email</TableCell>
                <TableCell className="text-right">
                  <a
                    href={`mailto:${__APP_AUTHOR__ ?? 'none@email.com'}`}
                    className="hover:underline underline-offset-2"
                  >
                    {__APP_AUTHOR__ ?? 'N/A'}
                  </a>
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell>Homepage</TableCell>
                <TableCell className="text-right">
                  <a
                    href={__APP_HOMEPAGE__ ?? '#'}
                    className="hover:underline underline-offset-2"
                    target="_blank"
                    onClick={() => {
                      window.api.externalLink(__APP_HOMEPAGE__)
                    }}
                  >
                    @vicnz
                  </a>
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell>Chat</TableCell>
                <TableCell className="text-right">
                  <a
                    href={`https://www.m.me/z3n0n3z`}
                    className="hover:underline underline-offset-2"
                    target="_blank"
                    onClick={() => {
                      window.api.externalLink(`https://www.m.me/z3n0n3z`)
                    }}
                  >
                    facebook
                  </a>
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>
        <DialogFooter>
          <Button size="xs" onClick={() => checkForUpdates()}>
            <DownloadIcon /> Check For Update
          </Button>
          <div className="flex-1"></div>
          <Button size="xs" onClick={() => showFeedbackDialog()} variant={'destructive'}>
            <BugIcon />
            Report An Issue
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
