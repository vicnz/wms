import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import z from 'zod'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Field, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { ActionFunctionArgs, data, redirect, useFetcher } from 'react-router-dom'
import { PasswordInput } from '@/components/ui/PasswordInput'
import { Separator } from '@/components/ui/separator'
import { UserCircle2 } from 'lucide-react'
import db, { fetchOnce } from '@lib/db'

const credentials = z
  .object({
    email: z.email(),
    name: z.string().min(3),
    password: z.string().min(5),
    confirmPassword: z.string().min(5)
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword']
  })

const pocketbaseUrl = import.meta.env.VITE_POCKETBASE_URL!
type IPayload = z.infer<typeof credentials>

export async function registerAction({ request }: ActionFunctionArgs) {
  let payload: IPayload
  const env = await window.api.getEnv([
    'MAIN_VITE_POCKETBASE_SUPERUSER_EMAIL',
    'MAIN_VITE_POCKETBASE_SUPERUSER_PASSWORD'
  ])

  if (!env || !pocketbaseUrl) {
    return redirect('/not-found')
  }

  const clientCredentials = {
    user: env['MAIN_VITE_POCKETBASE_SUPERUSER_EMAIL'],
    passphrase: env['MAIN_VITE_POCKETBASE_SUPERUSER_PASSWORD']
  }

  try {
    const json = await request.json()
    const valid = credentials.safeParse(json)
    if (valid.error) throw Error('Invalid format')
    payload = valid.data
  } catch {
    return data({ error: 'Invalid JSON body.' }, { status: 400 })
  }

  try {
    const client = db.getSuperuserInstance()
    client
      .collection('_superusers')
      .authWithPassword(clientCredentials.user!, clientCredentials.passphrase!)

    await fetchOnce('register:new:user', () =>
      client.collection('users').create({
        email: payload.email,
        emailVisibility: true,
        name: payload.name,
        password: payload.password,
        passwordConfirm: payload.confirmPassword
      })
    )
    return redirect('/auth/login');

  } catch (error) {
    console.log(error)
    return data({ error: 'Server Error' }, { status: 500 })
  }
}

export default function RegisterUser() {

  const fetcher = useFetcher()
  const form = useForm<z.infer<typeof credentials>>({
    resolver: zodResolver(credentials),
    defaultValues: {
      email: '',
      name: '',
      password: '',
      confirmPassword: ''
    }
  })

  async function onSave(values: z.infer<typeof credentials>) {
    const data: IPayload = {
      email: values?.email?.trim(),
      name: values?.name?.trim(),
      password: values?.password?.trim(),
      confirmPassword: values?.confirmPassword?.trim()
    }

    fetcher.submit(data, { method: 'post', encType: 'application/json' })
  }

  return (
    <>
      <div className="flex min-h-svh flex-col items-center justify-center gap-6 bg-muted p-6 md:p-10">
        <div className="flex w-full max-w-sm flex-col gap-2">
          <div className="flex flex-col gap-2 items-center">
            <UserCircle2 className="size-16 stroke-1" />
          </div>
          <div className={'flex flex-col gap-3'}>
            <Card className="shadow-none border-0 bg-transparent">
              <CardHeader className="text-center">
                <CardTitle className="text-xl font-black">Register</CardTitle>
                <CardDescription className="text-xs">Register an app user</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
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
                  name="name"
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel>Name</FieldLabel>
                      <Input
                        {...field}
                        placeholder="John Doe"
                        aria-invalid={fieldState.invalid}
                        className="h-12"
                      />
                    </Field>
                  )}
                />
                <Separator />
                <Controller
                  control={form.control}
                  name="password"
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel>Password</FieldLabel>
                      <PasswordInput
                        {...field}
                        className="h-12"
                        placeholder="Minimum of 6 characters"
                        aria-invalid={fieldState.invalid}
                      />
                    </Field>
                  )}
                />
                <Controller
                  control={form.control}
                  name="confirmPassword"
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel>Confirm Password</FieldLabel>
                      <PasswordInput
                        {...field}
                        className="h-12"
                        placeholder="Minimum of 6 characters"
                        aria-invalid={fieldState.invalid}
                      />
                    </Field>
                  )}
                />
                <div className="h-2"></div>
                <Field>
                  <Button onClick={() => form.handleSubmit(onSave)()} className="h-12">
                    REGISTER
                  </Button>
                </Field>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </>
  )
}
