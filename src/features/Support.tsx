import { Mail, Phone, MessageSquare } from 'lucide-react'
import { useMutation } from '@tanstack/react-query'
import { FormProvider, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { api, demo, useCatalog } from '../lib/api'
import { contact } from '../lib/validation'
import { Field } from '../components/forms'
import { Title, Button, Accordion, ErrorState, Skeleton } from '../components/ui'
const faqs = [
  [
    'How do I make a reservation?',
    'Choose a car, select your dates and add it to the cart. Log in at checkout to confirm your reservation.',
  ],
  [
    'What documents do I need to rent a car?',
    'Bring your valid driver’s license, identification and booking confirmation. Contact the branch to check vehicle-specific requirements.',
  ],
  [
    'Can I cancel or modify my booking?',
    'Open My Bookings and select the reservation. Eligible bookings show Modify Booking and Cancel Booking actions.',
  ],
  [
    'What is the Green Card?',
    'The Green Card provides international insurance coverage. Ask support to verify coverage for your route.',
  ],
  [
    'When should I choose a European Card?',
    'This service offers extended coverage across Europe. Confirm that the countries on your itinerary are covered before booking.',
  ],
  [
    'When is payment due?',
    'Cash is due at pickup. Bank transfers remain pending until verified. Your booking details show the current payment status.',
  ],
  [
    'Where can I find branch hours?',
    'Open Locations and select an office to see its hours and directions.',
  ],
]
export default function Support() {
  const q = useCatalog(),
    form = useForm({ resolver: zodResolver(contact) }),
    action = useMutation({ mutationFn: api.contact, onSuccess: () => form.reset() })
  if (q.error) return <ErrorState error={q.error} retry={q.refetch} />
  if (!q.data) return <Skeleton />
  return (
    <>
      <Title title="Help & Support" sub="Get help, find answers, or contact our team." />
      {demo && (
        <div className="notice mb-4">
          Demo contacts · Sample addresses and phone numbers. Messages stay in this demo.
        </div>
      )}
      <div className="two contacts">
        <a className="panel stack" href={'mailto:' + q.data.email}>
          <Mail />
          <b>Email Support</b>
          <p>{q.data.email}</p>
        </a>
        <a className="panel stack" href={'tel:' + q.data.phone.replace(/ /g, '')}>
          <Phone />
          <b>Phone Support</b>
          <p>{q.data.phone}</p>
        </a>
      </div>
      <div className="split">
        <section className="stack">
          <h2>Frequently Asked Questions</h2>
          {faqs.map(([title, text]) => (
            <Accordion key={title} title={title}>
              {text}
            </Accordion>
          ))}
        </section>
        <FormProvider {...form}>
          <form className="panel stack" noValidate onSubmit={form.handleSubmit((v) => action.mutate(v))}>
            <h2 className="row">
              <MessageSquare />
              Contact Us
            </h2>
            <Field name="email" label="Email" type="email" />
            <label className="field">
              Message
              <textarea rows={6} {...form.register('message')} />
              <small>{form.formState.errors.message?.message}</small>
            </label>
            {action.error && <ErrorState error={action.error} />}
            <Button disabled={action.isPending}>{demo ? 'Submit demo request' : 'Send Message'}</Button>
            {action.isSuccess && (
              <p role="status">
                {demo ? 'Demo submitted. No message was sent.' : 'Your message has been sent.'}
              </p>
            )}
          </form>
        </FormProvider>
      </div>
    </>
  )
}
