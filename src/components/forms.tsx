import { useFormContext, type FieldValues, type Path } from 'react-hook-form'
import { Input } from './ui'
export function Field<T extends FieldValues = FieldValues>({
  name,
  label,
  type = 'text',
  autoComplete,
}: {
  name: Path<T>
  label: string
  type?: string
  autoComplete?: string
}) {
  const {
    register,
    formState: { errors },
  } = useFormContext<T>()
  const error = errors[name]?.message
  return (
    <Input
      label={label}
      type={type}
      autoComplete={autoComplete}
      error={error ? String(error) : undefined}
      {...register(name)}
    />
  )
}
export function PersonalFields() {
  return (
    <>
      <div className="two">
        <Field name="first" label="First Name" autoComplete="given-name" />
        <Field name="last" label="Last Name" autoComplete="family-name" />
      </div>
      <Field name="email" label="Email" type="email" autoComplete="email" />
      <Field name="phone" label="Phone Number" type="tel" autoComplete="tel" />
    </>
  )
}
export function PasswordFields() {
  return (
    <>
      <Field name="password" label="New Password" type="password" autoComplete="new-password" />
      <Field name="confirm" label="Confirm New Password" type="password" autoComplete="new-password" />
    </>
  )
}
