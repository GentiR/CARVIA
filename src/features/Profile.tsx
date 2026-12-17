import { useState } from 'react'
import { useForm, FormProvider } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Link, useLocation } from 'react-router-dom'
import { UserRound, IdCard, FileText, Shield, Settings2 } from 'lucide-react'
import { api, client, useNotices, demo } from '../lib/api'
import { useUI } from '../stores/ui'
import type { Profile as Account } from '../types'
import { Title, EmptyState, ErrorState, Button, Checkbox, Skeleton, Dialog } from '../components/ui'
import { Field, PersonalFields, PasswordFields } from '../components/forms'
import { personal, license, changePassword } from '../lib/validation'
import { ThemeToggle } from '../app/shell'
function Notifications() {
  const q = useNotices(),
    mark = useMutation({ mutationFn: api.read, onSuccess: () => q.refetch() })
  return (
    <>
      <Title title="Notifications" />
      <div className="stack">
        {q.error ? (
          <ErrorState error={q.error} retry={q.refetch} />
        ) : q.isPending ? (
          <Skeleton />
        ) : !q.data.length ? (
          <EmptyState title="You're all caught up" />
        ) : (
          <>
            {q.data.some((n) => !n.read) && (
              <Button disabled={mark.isPending} onClick={() => mark.mutate()}>
                Mark all as read
              </Button>
            )}
            {mark.error && <ErrorState error={mark.error} />}
            {q.data.map((n) => (
              <section key={n.id} className="panel stack">
                {!n.read && <b className="link">Unread</b>}
                {n.message}
                {n.booking && (
                  <Link className="link" to={'/my-bookings/' + n.booking}>
                    View booking
                  </Link>
                )}
              </section>
            ))}
          </>
        )}
      </div>
    </>
  )
}
const sections = [
  ['Personal Information', UserRound],
  ["Driver's License", IdCard],
  ['Documents', FileText],
  ['Security', Shield],
  ['Preferences', Settings2],
] as const
async function refresh() {
  await Promise.all(['profile', 'session'].map((k) => client.invalidateQueries({ queryKey: [k] })))
  useUI.getState().toast('Changes saved')
}
function Editor({ user: u, section }: { user: Account; section: number }) {
  const [ask, set] = useState(false)
  const basic = useForm({
    resolver: zodResolver(personal),
    defaultValues: { first: u.first, last: u.last, email: u.email, phone: u.phone },
  })
  const permit = useForm({ resolver: zodResolver(license), defaultValues: u.license })
  const security = useForm({ resolver: zodResolver(changePassword) })
  const save = useMutation({ mutationFn: api.update, onSuccess: refresh })
  const change = useMutation({
    mutationFn: ({ current, password }: { current: string; password: string }) =>
      api.password(current, password),
    onSuccess: () => {
      security.reset()
      useUI.getState().toast('Password updated')
    },
  })
  const revoke = useMutation({
    mutationFn: api.revoke,
    onSuccess: () => {
      set(false)
      useUI.getState().toast(demo ? 'Demo session set to this tab' : 'Other sessions signed out')
    },
  })
  const upload = useMutation({
    mutationFn: ({ file, kind }: { file: File; kind: string }) => api.upload(file, kind),
    onSuccess: refresh,
  })
  function file(kind: string, label: string) {
    return (
      <label className="field">
        {label}
        <input
          type="file"
          accept={
            kind === 'photo' ? 'image/jpeg,image/png,image/webp' : 'application/pdf,image/jpeg,image/png'
          }
          disabled={upload.isPending}
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) upload.mutate({ file, kind })
          }}
        />
      </label>
    )
  }
  const error = save.error || change.error || upload.error
  return (
    <section className="panel stack">
      <h2>{sections[section][0]}</h2>
      {demo && (
        <div className="notice">
          Demo account · Use sample information only. Profile changes last until reload.
        </div>
      )}
      {section === 0 ? (
        <>
          <FormProvider {...basic}>
            <form className="stack" noValidate onSubmit={basic.handleSubmit((v) => save.mutate(v))}>
              <PersonalFields />
              <Button disabled={save.isPending}>Save Changes</Button>
            </form>
          </FormProvider>
          {file('photo', 'Profile Photograph')}
        </>
      ) : section === 1 ? (
        <FormProvider {...permit}>
          <form className="stack" onSubmit={permit.handleSubmit((license) => save.mutate({ license }))}>
            <Field label="License number" name="number" />
            <Field name="country" label="Issuing country" />
            <Field name="issue" label="Issue date" type="date" />
            <Field name="expires" label="Expiration date" type="date" />
            {u.uploads && file('license', 'License scan')}
            <Button disabled={save.isPending}>Save Changes</Button>
          </form>
        </FormProvider>
      ) : section === 2 ? (
        <>
          {u.documents.map((d) => (
            <a className="link" href={d.url} key={d.url} download>
              {d.name}
            </a>
          ))}
          {!u.documents.length && <p>No documents on file.</p>}
          {u.uploads ? (
            file('documents', 'Upload document')
          ) : (
            <p>Secure uploads are unavailable for this account.</p>
          )}
        </>
      ) : section === 3 ? (
        <>
          <FormProvider {...security}>
            <form className="stack" onSubmit={security.handleSubmit((v) => change.mutate(v))}>
              <Field
                name="current"
                label="Current Password"
                type="password"
                autoComplete="current-password"
              />
              <PasswordFields />
              <Button disabled={change.isPending}>Change Password</Button>
            </form>
          </FormProvider>
          <Button className="outline" onClick={() => set(true)}>
            Sign out other sessions
          </Button>
          {ask && (
            <Dialog title="Sign out other sessions?" close={() => set(false)}>
              {revoke.error && <ErrorState error={revoke.error} />}
              <Button disabled={revoke.isPending} onClick={() => revoke.mutate()}>
                Confirm sign out
              </Button>
            </Dialog>
          )}
        </>
      ) : (
        <>
          <h3>Appearance</h3>
          <ThemeToggle />
          <h3>Notifications</h3>
          <Checkbox
            checked={u.alerts}
            disabled={save.isPending}
            onChange={(e) => save.mutate({ alerts: e.target.checked })}
          >
            Booking updates
          </Checkbox>
        </>
      )}
      {error && <ErrorState error={error} />}
    </section>
  )
}
export default function Profile() {
  const { pathname } = useLocation(),
    [section, set] = useState(pathname === '/settings' ? 4 : 0)
  const q = useQuery({
    queryKey: ['profile'],
    queryFn: api.profile,
    enabled: pathname !== '/notifications',
    gcTime: 0,
  })
  if (pathname === '/notifications') return <Notifications />
  if (q.error) return <ErrorState error={q.error} retry={q.refetch} />
  if (!q.data) return <Skeleton />
  const u = q.data
  return (
    <>
      <Title
        title={pathname === '/settings' ? 'Settings' : 'My Profile'}
        sub="Manage your personal information and documents."
      />
      <div className="profile">
        <section className="panel stack">
          <div className="avatar">
            {u.photo ? <img src={u.photo} alt="Profile" /> : u.first[0] + u.last[0]}
          </div>
          <h2>
            {u.first} {u.last}
          </h2>
          <p>{u.email}</p>
          {sections.map(([name, Icon], i) => (
            <button key={name} className="row" aria-pressed={section === i} onClick={() => set(i)}>
              <Icon />
              {name}
            </button>
          ))}
        </section>
        <Editor key={section} section={section} user={u} />
      </div>
    </>
  )
}
