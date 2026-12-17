import { useState, useRef, useEffect, type ReactNode, type ComponentProps } from 'react'
import { AlertCircle, CarFront, ChevronDown, LoaderCircle, X, Eye, EyeOff } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useUI } from '../stores/ui'
type Children = { children: ReactNode }
export function Button({ className = '', ...props }: ComponentProps<'button'>) {
  return <button className={'btn ' + className} {...props} />
}
export function Input({
  label,
  error,
  ...props
}: ComponentProps<'input'> & { label: string; error?: string }) {
  const [show, toggle] = useState(false)
  return (
    <label className="field">
      {label}
      <span className="relative block">
        <input {...props} type={show ? 'text' : props.type} aria-invalid={!!error} />
        {props.type === 'password' && (
          <button
            type="button"
            className="reveal"
            aria-label={show ? 'Hide password' : 'Show password'}
            onClick={() => toggle(!show)}
          >
            {show ? <EyeOff /> : <Eye />}
          </button>
        )}
      </span>
      {error && <small role="alert">{error}</small>}
    </label>
  )
}
export function Select({
  label,
  options,
  ...props
}: ComponentProps<'select'> & { label: string; options: (string | number)[] }) {
  return (
    <label className="field">
      {label}
      <select {...props}>
        <option value="">All</option>
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    </label>
  )
}
export function Checkbox({ children, ...props }: ComponentProps<'input'>) {
  return (
    <label className="check">
      <input type="checkbox" {...props} />
      <span>{children}</span>
    </label>
  )
}
export function RadioGroup({ title, children }: Children & { title: string }) {
  return (
    <fieldset className="panel stack">
      <legend className="sr-only">{title}</legend>
      <h2>{title}</h2>
      {children}
    </fieldset>
  )
}
export function Tooltip({ text, children }: Children & { text: string }) {
  return (
    <div className="tip">
      {children}
      <span aria-hidden>{text}</span>
    </div>
  )
}
export function Dropdown({ trigger, children }: Children & { trigger: ReactNode }) {
  const [open, set] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    function close(e: MouseEvent) {
      if (e.target instanceof Node && !ref.current?.contains(e.target)) set(false)
    }
    document.addEventListener('click', close)
    return () => document.removeEventListener('click', close)
  }, [])
  return (
    <div
      ref={ref}
      className="relative"
      onKeyDown={(e) => {
        if (e.key === 'Escape') set(false)
      }}
    >
      <button aria-expanded={open} className="row account" onClick={() => set(!open)}>
        {trigger}
        <ChevronDown size={16} />
      </button>
      {open && (
        <div className="dropdown" onClick={() => set(false)}>
          {children}
        </div>
      )}
    </div>
  )
}
export function Dialog({ title, close, children }: Children & { title: string; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog aria-label={title} onCancel={close} ref={ref}>
      <div className="between mb-4">
        <h2>{title}</h2>
        <button aria-label="Close" onClick={close}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  )
}
export function Accordion({ title, children }: Children & { title: string }) {
  return (
    <details>
      <summary className="between">
        {title}
        <ChevronDown />
      </summary>
      <p>{children}</p>
    </details>
  )
}
export function Tabs({
  options,
  active,
  select,
}: {
  options: string[]
  active: string
  select: (s: string) => void
}) {
  return (
    <div className="tabs">
      {options.map((o) => (
        <button key={o} aria-pressed={active === o} onClick={() => select(o)}>
          {o}
        </button>
      ))}
    </div>
  )
}
export function LoadingIndicator() {
  return <LoaderCircle className="animate-spin" aria-label="Loading" />
}
export function Skeleton() {
  return (
    <div role="status" className="stack p-6">
      <span className="sr-only">Loading</span>
      {[1, 2, 3].map((i) => (
        <div className="skeleton" key={i} />
      ))}
    </div>
  )
}
export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <section className="panel empty">
      <CarFront size={42} />
      <h2>{title}</h2>
      {children ?? (
        <Link to="/cars" className="btn">
          Explore Cars
        </Link>
      )}
    </section>
  )
}
export function ErrorState({ error, retry }: { error: Error; retry?: () => void }) {
  return (
    <div role="alert" className="error row">
      <AlertCircle />
      {error.message}
      {retry && (
        <button className="link" onClick={retry}>
          Retry
        </button>
      )}
    </div>
  )
}
export function Toast() {
  const { message, toast } = useUI()
  useEffect(() => {
    if (message) {
      const id = setTimeout(() => toast(''), 4000)
      return () => clearTimeout(id)
    }
  }, [message, toast])
  return message ? (
    <button role="status" className="toast row" onClick={() => toast('')}>
      {message}
      <X size={17} />
    </button>
  ) : null
}
export function Title({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="title">
      <h1>{title}</h1>
      {sub && <p>{sub}</p>}
    </div>
  )
}
