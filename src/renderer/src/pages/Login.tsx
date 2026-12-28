import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'react-toastify'
import z from 'zod'
import { redirect, useNavigate } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import AppIcon from '@/assets/icon.png'
import logger from 'electron-log/renderer.js'
import { PasswordInput } from '@/components/ui/PasswordInput'
import db, { fetchOnce } from '@lib/db'

const pocketbaseUrl = import.meta.env.VITE_POCKETBASE_URL!

const credentials = z.object({
  email: z.email(),
  password: z.string().min(5)
})

export async function loader({ request }) {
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
      .authWithPassword(credentials.user!, credentials.passphrase!, {
        requestKey: 'authenticate',
        signal: request.signal
      })

    const userList = await fetchOnce('fetch:userlist', () =>
      client.collection('users').getFullList({
        requestKey: 'fetch:userlist',
        signal: request.signal
      })
    )

    console.log(userList);
    if (userList && userList.length < 1) {
      //register a user
      return redirect('/register')
    }
    return null
  } catch (error) {
    console.log(error)
    redirect('/page-not-found')
    return undefined
  }
}

export default function LoginPage() {
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const form = useForm<z.infer<typeof credentials>>({
    resolver: zodResolver(credentials),
    defaultValues: {
      email: '',
      password: ''
    }
  })

  async function onSubmit(save: z.infer<typeof credentials>) {
    try {
      await signIn(save.email, save.password)
      navigate('/')
    } catch (error) {
      logger.error('Login Error', error instanceof Error ? error.message : error)
      toast('Error Logging In, please try again', {
        position: 'top-center',
        type: 'error'
      })
    }
  }

  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-6 bg-muted p-6 md:p-10">
      <div className="flex w-full max-w-sm flex-col gap-2">
        <div className="flex flex-col gap-2 items-center">
          <img src={AppIcon} alt="app-icon" className="size-20 object-contain" />
          <span className="font-black text-2xl">WMS</span>
        </div>
        <div className={'flex flex-col gap-6'}>
          <Card className="shadow-none border-0 bg-transparent">
            <CardHeader className="text-center">
              <CardTitle className="text-xl font-black">Welcome Back</CardTitle>
              <CardDescription>Login with the registered email and password</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Controller
                control={form.control}
                name="email"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel>Email</FieldLabel>
                    <Input
                      {...field}
                      placeholder="johndoe@example.com"
                      aria-invalid={fieldState.invalid}
                      className="h-12"
                    />
                  </Field>
                )}
              />
              <Controller
                control={form.control}
                name="password"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel>Password</FieldLabel>
                    <PasswordInput
                      {...field}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          form.handleSubmit(onSubmit)()
                        }
                      }}
                      className="h-12"
                      aria-invalid={fieldState.invalid}
                    />
                  </Field>
                )}
              />
              <div className="h-2"></div>
              <Field>
                <Button onClick={() => form.handleSubmit(onSubmit)()} className="h-12">
                  LOGIN
                </Button>
              </Field>
            </CardContent>
          </Card>
      
        </div>
      </div>
    </div>
  )
}
