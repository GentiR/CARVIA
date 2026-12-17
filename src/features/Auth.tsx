import { useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useMutation, useQuery } from '@tanstack/react-query'
import { FormProvider, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { login, signup, recover, newPassword, safeNext } from '../lib/validation'
import { api, adoptSession, demo } from '../lib/api'
import { Logo } from '../app/shell'
import { Button, Checkbox, Dialog, ErrorState, Skeleton } from '../components/ui'
import { Field, PersonalFields, PasswordFields } from '../components/forms'
import type { Session } from '../types'
function Login({ suffix, done }: { suffix: string; done: (user: Session | null) => Promise<void> }) {
  const form = useForm({ resolver: zodResolver(login), defaultValues: { remember: false } })
  const action = useMutation({ mutationFn: api.login, onSuccess: done })
  return (
    <FormProvider {...form}>
      <form noValidate className="stack" onSubmit={form.handleSubmit((v) => action.mutate(v))}>
        <h1>Log In</h1>
        <p>Welcome back! Please log in to your account.</p>
        <Field label="Email" name="email" type="email" autoComplete="username" />
        <Field label="Password" type="password" name="password" autoComplete="current-password" />
        <div className="between text-sm">
          <Checkbox {...form.register('remember')}>Remember Me</Checkbox>
          <Link className="link" to={'/reset-password' + suffix}>
            Forgot password?
          </Link>
        </div>
        {action.error && <ErrorState error={action.error} />}
        <Button disabled={action.isPending}>Log In</Button>
        <p>
          Don't have an account?{' '}
          <Link className="link" to={'/register' + suffix}>
            Create Account
          </Link>
        </p>
        {demo && <div className="notice">Demo login · guest@carvia.example / Drive2026</div>}
      </form>
    </FormProvider>
  )
}
function Register({ done }: { done: (user: Session | null) => Promise<void> }) {
  const form = useForm({
    resolver: zodResolver(signup),
    defaultValues: { terms: false, privacy: false },
  })
  const action = useMutation({
    mutationFn: (v: z.infer<typeof signup>) =>
      api.register({
        first: v.first,
        last: v.last,
        email: v.email,
        phone: v.phone,
        password: v.password,
        terms: v.terms,
        privacy: v.privacy,
      }),
    onSuccess: done,
  })
  const [policy, set] = useState('')
  return (
    <FormProvider {...form}>
      <form className="stack" noValidate onSubmit={form.handleSubmit((v) => action.mutate(v))}>
        <h1>Create Account</h1>
        <p>Join CARVIA and start renting today.</p>
        {demo && (
          <div className="notice">
            Use sample details only. Demo profiles and passwords last until reload.
          </div>
        )}
        <PersonalFields />
        <Field name="password" label="Password" type="password" autoComplete="new-password" />
        <Field name="confirm" label="Confirm Password" type="password" autoComplete="new-password" />
        {(['terms', 'privacy'] as const).map((k) => (
          <div key={k}>
            <div className="row">
              <Checkbox {...form.register(k)}>I accept the</Checkbox>
              <button type="button" className="link" onClick={() => set(k)}>
                {k === 'terms' ? 'Terms and Conditions' : 'Privacy Policy'}
              </button>
            </div>
            <small className="danger">{form.formState.errors[k]?.message}</small>
          </div>
        ))}
        {action.error && <ErrorState error={action.error} />}
        <Button disabled={action.isPending}>Create Account</Button>
      </form>
      {policy && (
        <Dialog
          title={policy === 'terms' ? 'Terms and Conditions' : 'Privacy Policy'}
          close={() => set('')}
        >
          {demo ? (
            <p>
              {policy === 'terms'
                ? 'Demo bookings do not create a rental agreement. No vehicle is held and no payment is taken.'
                : 'Use sample details only. Shopping preferences and demo rentals are stored in this browser. Profile fields are held in memory.'}
            </p>
          ) : (
            <a
              href={policy === 'terms' ? '/legal/terms' : '/legal/privacy'}
              target="_blank"
              rel="noreferrer"
              className="link"
            >
              Read full document
            </a>
          )}
        </Dialog>
      )}
    </FormProvider>
  )
}
function Recovery({ token }: { token: string | null }) {
  const check = useQuery({
    queryKey: ['reset-check'],
    queryFn: () => api.checkToken(token!),
    enabled: !!token,
    gcTime: 0,
    staleTime: 0,
  })
  const send = useMutation({ mutationFn: api.recover }),
    reset = useMutation({ mutationFn: (v: string) => api.reset(token!, v) })
  const mail = useForm({ resolver: zodResolver(recover) }),
    password = useForm({ resolver: zodResolver(newPassword) })
  if (token && check.isPending) return <Skeleton />
  return (
    <>
      <h1>Reset Password</h1>
      {reset.isSuccess ? (
        <p>Password updated. You can log in now.</p>
      ) : token ? (
        check.error ? (
          <ErrorState error={check.error} retry={check.refetch} />
        ) : check.data ? (
          <FormProvider {...password}>
            <form className="stack" onSubmit={password.handleSubmit((v) => reset.mutate(v.password))}>
              <PasswordFields />
              {reset.error && <ErrorState error={reset.error} />}
              <Button disabled={reset.isPending}>Reset Password</Button>
            </form>
          </FormProvider>
        ) : (
          <p role="alert">
            Invalid or expired reset link.{' '}
            <Link className="link" to="/reset-password">
              Request another link
            </Link>
          </p>
        )
      ) : send.isSuccess ? (
        <p>
          If an account exists, reset instructions will be sent.{' '}
          {demo && 'Demo mode does not send email.'}
        </p>
      ) : (
        <FormProvider {...mail}>
          <form className="stack" noValidate onSubmit={mail.handleSubmit((v) => send.mutate(v.email))}>
            <p>Enter your email and we’ll send you a reset link.</p>
            <Field label="Email" type="email" name="email" />
            {send.error && <ErrorState error={send.error} />}
            <Button disabled={send.isPending}>Send Reset Link</Button>
          </form>
        </FormProvider>
      )}
    </>
  )
}
export default function Auth() {
  const { pathname } = useLocation(),
    [params] = useSearchParams(),
    nav = useNavigate(),
    [verify, set] = useState(false)
  const next = safeNext(params.get('next')),
    suffix = '?next=' + encodeURIComponent(next)
  async function done(user: Session | null) {
    if (!user) {
      set(true)
      return
    }
    await adoptSession(user)
    nav(next, { replace: true })
  }
  return (
    <section className="auth">
      <div>
        <Logo />
      </div>
      <div className="panel stack">
        {verify ? (
          <p>Check your email to verify your account, then log in to continue.</p>
        ) : pathname === '/login' ? (
          <Login suffix={suffix} done={done} />
        ) : pathname === '/register' ? (
          <Register done={done} />
        ) : (
          <Recovery key={params.get('token')} token={params.get('token')} />
        )}
        {pathname !== '/login' && (
          <Link className="link text-center" to={'/login' + suffix}>
            Back to Login
          </Link>
        )}
        <Link className="muted text-center" to="/cars">
          Continue as Guest
        </Link>
      </div>
    </section>
  )
}
