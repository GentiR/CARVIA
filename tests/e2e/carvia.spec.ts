import { test as base, expect, type Page } from '@playwright/test'
const test = base.extend<{ monitor: void }>({
  monitor: [
    async ({ page }, use) => {
      const errors: string[] = []
      page.on('pageerror', (e) => errors.push(e.message))
      page.on('console', (e) => {
        if (e.type() === 'error') errors.push(e.text())
      })
      await page.clock.setFixedTime(new Date('2027-01-05T15:00:00Z'))
      await use()
      expect(errors).toEqual([])
    },
    { auto: true },
  ],
})
const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
const link = (p: Page, name: string) => p.getByRole('link', { name, exact: true })
const field = (p: Page, name: string) => p.getByLabel(name, { exact: true })
async function login(p: Page) {
  await field(p, 'Email').fill('guest@carvia.example')
  await p.locator('input[type=password]').fill('Drive2026')
  await button(p, 'Log In').click()
}
async function cart(p: Page) {
  await p.goto('/cars/1/booking')
  await p.getByLabel(/Green Card/).check()
  await button(p, 'Add to Cart').click()
  await expect(link(p, 'Edit rental')).toBeVisible()
}
async function checkout(p: Page) {
  await cart(p)
  await button(p, 'Proceed to Checkout').click()
  await expect(button(p, 'Confirm Payment')).toBeDisabled()
}
test('discovery, filters, sorting, gallery and favorites', async ({ page: p }) => {
  await p.goto('/')
  await expect(p.locator('article')).toHaveCount(12)
  await p.getByRole('combobox', { name: 'Car brand' }).selectOption('Mercedes')
  await expect(p.locator('article')).toHaveCount(2)
  await p.getByRole('combobox', { name: 'Car model' }).selectOption('V-Class')
  await expect(p.locator('article')).toHaveCount(1)
  await button(p, 'Reset').click()
  await p.getByRole('checkbox', { name: 'SUV' }).check()
  await field(p, 'Available vehicles only').check()
  await expect(p.locator('article')).toHaveCount(2)
  await button(p, 'Reset').click()
  await field(p, 'Sort by').selectOption('Price: low to high')
  await expect(p.locator('article').first()).toContainText('Corolla')
  await button(p, 'list view').click()
  await expect(p.locator('.vehicles')).toHaveClass(/list/)
  await field(p, 'Search vehicles').fill('BMW')
  await button(p, 'Search').click()
  await expect(p.locator('article')).toHaveCount(1)
  await p.getByRole('button', { name: /Add to favorites/ }).click()
  await expect(p).toHaveURL(/cars$/)
  await link(p, 'Favorites').click()
  await expect(p.locator('article')).toHaveCount(1)
  await p.locator('article a').click()
  await button(p, 'Next image').click()
  await expect(p.locator('.gallery')).toContainText('2 / 3')
  await link(p, 'Book This Car').click()
  await expect(button(p, 'Add to Cart')).toBeEnabled()
})
test('search dates carry through into the booking configuration', async ({ page: p }) => {
  await p.goto('/cars')
  await field(p, 'Pickup date').fill('2027-01-07')
  await field(p, 'Return date').fill('2027-01-11')
  await p.locator('article a').first().click()
  await link(p, 'Book This Car').click()
  await expect(field(p, 'Pickup date')).toHaveValue('2027-01-07')
  await expect(field(p, 'Return date')).toHaveValue('2027-01-11')
})
test('rental date validation and extra services', async ({ page: p }) => {
  await p.goto('/cars/1/booking')
  await expect(p.locator('.total')).toContainText('$387')
  await p.getByLabel(/Green Card/).check()
  await expect(p.locator('.total')).toContainText('$412')
  await p.getByLabel(/European Card/).check()
  await expect(p.locator('.total')).toContainText('$452')
  await field(p, 'Pickup date').fill('2027-01-01')
  await expect(button(p, 'Add to Cart')).toBeDisabled()
  await field(p, 'Pickup date').fill('2027-01-10')
  await expect(p.getByRole('alert')).toContainText('after pickup')
  await field(p, 'Return date').fill('2027-01-14')
  await expect(p.getByRole('alert')).toContainText('overlaps')
  await expect(button(p, '2027-01-13 booked')).toBeDisabled()
  await field(p, 'Return date').fill('2027-01-12')
  await expect(button(p, 'Add to Cart')).toBeEnabled()
  await expect(p.locator('.total')).toContainText('$323')
})
test('guest cart persists, edits, supports multiple vehicles and removal', async ({ page: p }) => {
  await cart(p)
  await p.reload()
  await expect(p.locator('.total').last()).toContainText('$412')
  await link(p, 'Edit rental').click()
  await field(p, 'Return date').fill('2027-01-10')
  await p.getByLabel(/European Card/).check()
  await button(p, 'Save Changes').click()
  await expect(p.locator('.total').last()).toContainText('$581')
  await p.goto('/cars/3/booking')
  await button(p, 'Add to Cart').click()
  await expect(p.locator('.total').last()).toContainText('$911')
  for (let i = 0; i < 2; i++) {
    await button(p, 'Remove').first().click()
    await button(p, 'Confirm removal').click()
    await expect(p.getByRole('dialog')).toHaveCount(0)
  }
  await expect(p.getByText('Your shopping cart is empty')).toBeVisible()
})
test('guest preview, payment methods, login return, single submission and management', async ({
  page: p,
}) => {
  await checkout(p)
  await expect(field(p, 'Card Number')).toBeDisabled()
  for (const method of ['Bank Transfer', 'Cash on Pickup']) {
    await p.getByLabel(method).check()
    await expect(field(p, 'Card Number')).toHaveCount(0)
    await expect(button(p, 'Confirm Payment')).toBeDisabled()
  }
  await link(p, 'Log In').click()
  await login(p)
  await expect(p).toHaveURL(/checkout$/)
  await expect(p.locator('.total')).toContainText('$412')
  await expect(p.getByLabel('Cash on Pickup')).toBeChecked()
  await expect(button(p, 'Confirm Reservation')).toBeDisabled()
  await p.getByLabel(/I accept the rental/).check()
  await button(p, 'Confirm Reservation').dblclick()
  await expect(p.getByText('Booking Confirmed!')).toBeVisible()
  await expect(p.getByText('Due on pickup')).toBeVisible()
  await link(p, 'View Booking Details').click()
  await link(p, 'Modify Booking').click()
  await field(p, 'Return date').fill('2027-01-10')
  await button(p, 'Update Booking').click()
  await button(p, 'Confirm changes').click()
  await expect(p.locator('.total')).toContainText('$541')
  await link(p, 'My Bookings').first().click()
  await button(p, 'Upcoming').click()
  await expect(p.locator('.reservation')).toHaveCount(1)
  await p.locator('.reservation').click()
  await button(p, 'Cancel Booking').click()
  await button(p, 'Confirm cancellation').click()
  await expect(p.locator('.badge').first()).toHaveText('Cancelled')
  await expect(button(p, 'Cancel Booking')).toHaveCount(0)
})
test('registration keeps bank transfer pending and preserves guest cart', async ({ page: p }) => {
  await checkout(p)
  await p.getByLabel('Bank Transfer').check()
  await link(p, 'Create Account').click()
  for (const [name, value] of Object.entries({
    first: 'Ada',
    last: 'Jones',
    email: 'ada@example.com',
    phone: '5551234567',
    password: 'Example1234',
    confirm: 'Example1234',
  }))
    await p.locator('input[name=' + name + ']').fill(value)
  for (const input of await p.getByRole('checkbox').all()) await input.check()
  await button(p, 'Create Account').click()
  await expect(p).toHaveURL(/checkout$/)
  await expect(p.getByLabel('Bank Transfer')).toBeChecked()
  await expect(p.locator('.total')).toContainText('$412')
  await p.getByLabel(/I accept the rental/).check()
  await button(p, 'Reserve with Bank Transfer').click()
  await expect(p.getByText('Pending transfer', { exact: true })).toBeVisible()
})
test('protected routes, account tools, history and support', async ({ page: p }) => {
  for (const url of [
    '/profile',
    '/my-bookings',
    '/booking-confirmation/no',
    '/my-bookings/no',
    '/settings',
    '/notifications',
  ]) {
    await p.goto(url)
    await expect(p).toHaveURL(/login\?next=/)
  }
  await login(p)
  await button(p, 'Mark all as read').click()
  await expect(button(p, 'Mark all as read')).toHaveCount(0)
  await link(p, 'Settings').click()
  await expect(p.getByText('Appearance')).toBeVisible()
  await link(p, 'My Profile').click()
  await field(p, 'First Name').fill('Sam')
  await button(p, 'Save Changes').click()
  await expect(p.locator('header')).toContainText('Sam Carter')
  await link(p, 'My Bookings').click()
  await button(p, 'Completed').click()
  await expect(p.locator('.reservation')).toContainText('Paid')
  await link(p, 'Help & Support').click()
  await p.locator('summary').first().click()
  await expect(p.locator('details[open]')).toHaveCount(1)
  await button(p, 'Logout').click()
  await expect(p.locator('header')).toContainText('Guest')
})
test('recovery handles unknown email and invalid or valid tokens', async ({ page: p }) => {
  await p.goto('/reset-password')
  await field(p, 'Email').fill('unknown@example.com')
  await button(p, 'Send Reset Link').click()
  await expect(p.getByText(/If an account exists/)).toBeVisible()
  await p.goto('/reset-password?token=invalid')
  await expect(p.getByRole('alert')).toContainText('Invalid')
  await p.goto('/reset-password?token=sample-reset')
  await p.locator('[name=password]').fill('NewSample123')
  await p.locator('[name=confirm]').fill('NewSample123')
  await button(p, 'Reset Password').click()
  await expect(p.getByText(/Password updated/)).toBeVisible()
})
test('interactive offices and directions', async ({ page: p }) => {
  await p.goto('/locations')
  await expect(p.locator('.marker')).toHaveCount(4)
  for (const [name, coords] of [
    ['Airport Office', '40.6446,-73.7797'],
    ['Brooklyn Office', '40.7033,-73.992'],
    ['Queens Office', '40.7501,-73.9399'],
    ['Main Branch', '40.7484,-73.9857'],
  ]) {
    await p.getByTitle(name).click()
    await expect(p.getByRole('heading', { name })).toBeVisible()
    await expect(link(p, 'Open in Google Maps')).toHaveAttribute(
      'href',
      'https://www.google.com/maps/dir/?api=1&destination=' + coords,
    )
    await expect(link(p, 'Open in Apple Maps')).toHaveAttribute(
      'href',
      'https://maps.apple.com/?daddr=' + coords + '&dirflg=d',
    )
  }
})
test('theme persistence, shared shell and responsive layouts', async ({ page: p }) => {
  await p.goto('/cars')
  await button(p, 'Dark Mode').click()
  await p.reload()
  await expect(p.locator('html')).toHaveAttribute('data-theme', 'dark')
  await expect(p.locator('article')).toHaveCount(12)
  const rail = await p.locator('.rail').boundingBox(),
    head = await p.locator('header').boundingBox()
  for (const url of [
    '/cars/1',
    '/cars/1/booking',
    '/favorites',
    '/cart',
    '/support',
    '/login',
    '/register',
    '/reset-password',
  ]) {
    await p.goto(url)
    await expect(p.locator('main h1,main h2').first()).toBeVisible()
    expect(await p.locator('.rail').boundingBox()).toEqual(rail)
    expect(await p.locator('header').boundingBox()).toEqual(head)
  }
  for (const width of [375, 768, 1024]) {
    await p.setViewportSize({ width, height: 800 })
    for (const url of ['/cars', '/cars/1', '/cars/1/booking', '/register', '/support']) {
      await p.goto(url)
      await expect(p.locator('main h1')).toBeVisible()
      expect(await p.evaluate(() => document.documentElement.scrollWidth), url).toBeLessThanOrEqual(
        width,
      )
    }
  }
  await p.setViewportSize({ width: 375, height: 800 })
  await button(p, 'Open navigation').click()
  await link(p, 'Explore Cars').click()
  await button(p, 'Filters').click()
  await p.getByRole('checkbox', { name: 'SUV' }).check()
  await button(p, 'Show 3 cars').click()
  await expect(p.locator('article')).toHaveCount(3)
})
for (const theme of ['light', 'dark'])
  test('visual regression ' + theme, async ({ page: p }) => {
    await p.goto('/cars')
    await button(p, theme === 'dark' ? 'Dark Mode' : 'Light Mode').click()
    for (const [url, name] of [
      ['/cars', 'explore'],
      ['/cars/1', 'details'],
      ['/cars/1/booking', 'booking'],
      ['/login', 'auth'],
      ['/support', 'support'],
    ]) {
      await p.goto(url)
      await expect(p.locator('main h1')).toBeVisible()
      await p.evaluate(() => document.fonts.ready)
      await expect(p).toHaveScreenshot(name + '-' + theme + '.png')
    }
    await cart(p)
    await expect(p).toHaveScreenshot('cart-' + theme + '.png')
    await button(p, 'Proceed to Checkout').click()
    await expect(button(p, 'Confirm Payment')).toBeDisabled()
    await expect(p).toHaveScreenshot('checkout-' + theme + '.png')
  })
