import { z } from 'zod'
const required = z.string().trim().min(1, 'Required')
export const email = z.email('Enter a valid email address.')
export const personal = z.object({
  first: required,
  last: required,
  email,
  phone: z
    .string()
    .regex(/^\+?[\d ()-]{7,22}$/, 'Enter a valid phone number.')
    .refine((v) => v.replace(/\D/g, '').length >= 7, 'Enter at least seven digits.'),
})
const password = z
  .string()
  .min(8, 'Use at least 8 characters.')
  .regex(/[A-Za-z]/, 'Include a letter.')
  .regex(/\d/, 'Include a number.')
const passwords = z.object({ password, confirm: required })
const same = (v: { password: string; confirm: string }) => v.password === v.confirm
const mismatch = { path: ['confirm'], message: 'Passwords do not match.' }
export const signup = personal
  .extend({
    ...passwords.shape,
    terms: z.boolean().refine(Boolean, 'Accept the terms.'),
    privacy: z.boolean().refine(Boolean, 'Accept the privacy policy.'),
  })
  .refine(same, mismatch)
export const newPassword = passwords.refine(same, mismatch)
export const changePassword = passwords.extend({ current: required }).refine(same, mismatch)
export const login = z.object({ email, password: required, remember: z.boolean() })
export const recover = z.object({ email })
export const license = z
  .object({ number: required, country: required, issue: required, expires: required })
  .refine((v) => v.issue < v.expires, {
    path: ['expires'],
    message: 'Expiration must follow the issue date.',
  })
export const contact = z.object({
  email,
  message: z.string().trim().min(10, 'Please enter at least 10 characters.'),
})
export function safeNext(value: string | null) {
  return value &&
    /^\/(cars|cart|checkout|my-bookings|booking-confirmation|favorites|profile|settings|notifications|locations|support)([/?][^\\#]*)?$/.test(
      value,
    )
    ? value
    : '/cars'
}
