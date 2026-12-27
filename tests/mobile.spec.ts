import { test, expect, type Page } from '@playwright/test'
import { synthetic } from './fixtures/panel'
async function setup(page: Page) {
  await page.goto('./')
  await page.click('#examples')
  await page.click('#save')
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
}
async function upload(page: Page) {
  await page.setInputFiles('#picker', {
    name: 'label.png',
    mimeType: 'image/png',
    buffer: Buffer.from(await page.evaluate(synthetic), 'base64'),
  })
}
test('real OCR, asset isolation and warmed offline scan', async ({
  page,
  context,
}) => {
  const unexpected: string[] = []
  page.on('request', (r) => {
    if (r.url().startsWith('blob:http://127.0.0.1:4173/')) return
    if (
      r.method() !== 'GET' ||
      !r.url().startsWith('http://127.0.0.1:4173/test-repo/') ||
      r.url().includes('?')
    )
      unexpected.push(r.url())
  })
  page.on('pageerror', (e) => unexpected.push(e.message))
  await setup(page)
  for (const offline of [false, true]) {
    await context.setOffline(offline)
    await page.reload()
    await upload(page)
    await expect(page.locator('#nprotein')).toBeVisible({ timeout: 25000 })

    for (const [g, v] of Object.entries({
      protein: '6',
      fibre: '2',
      sugars: '8',
    })) {
      await expect(page.locator('#n' + g)).toHaveValue(v)
      await page.click('#confirm' + g)
    }
    await page.click('#result')
    await expect(page.locator('h1')).toHaveText('2 of 3 goals met')
  }
  expect(unexpected).toEqual([])
})
test('all subsets', async ({ page }) => {
  for (let mask = 1; mask <= 7; mask++) {
    await page.goto('./')
    await page.evaluate(() => localStorage.clear())
    await page.reload()
    const selected = ['protein', 'fibre', 'sugars'].filter(
      (_, i) => mask & (1 << i),
    )
    for (const g of selected) await page.click('#' + g)
    await page.click('#examples')
    await page.click('#save')
    await page.reload()
    await page.click('#manual')
    await expect(page.locator('.reading')).toHaveCount(selected.length)
    for (const g of selected) await page.fill('#n' + g, '5')
    await page.click('#result')
    await expect(page.locator('.out')).toHaveCount(selected.length)
    if (mask === 4)
      await expect(page.locator('h1')).toHaveText('Sugar goal met')
  }
})
for (const [width, height] of [
  [320, 568],
  [375, 667],
  [390, 844],
  [430, 932],
])
  test('layout ' + width, async ({ page }, info) => {
    await page.setViewportSize({ width, height })
    async function shot(name: string) {
      await expect
        .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
        .toBe(width)
      await page.screenshot({
        path: info.outputPath(name + '.png'),
        fullPage: true,
      })
    }
    await page.goto('./')
    await shot('goals')
    await page.click('#examples')
    await shot('targets')
    await page.click('#save')
    await shot('ready')
    await page.click('#manual')
    await page.selectOption('#basis', 's100ml')
    await page.fill('#size', '250')
    await page.fill('#nprotein', '15')
    await page.fill('#nfibre', '3')
    await page.fill('#nsugars', '18')
    await shot('review')
    await page.click('#result')
    await shot('result')
    await page.click('#edit')
    await page.fill('#tsugars', '7,2')
    await page.click('#save')
    await expect(page.locator('h1')).toHaveText('All 3 goals met')
    await page.click('#correct')
    await expect(page.locator('#nsugars')).toHaveValue('18')
  })
test('offline cold start, recovery and manual', async ({ page, context }) => {
  await setup(page)
  await context.setOffline(true)
  await page.reload()
  await upload(page)
  await expect(page.getByRole('alert')).toContainText('Connect', {
    timeout: 10000,
  })
  await page.click('#enter')
  await page.fill('#nprotein', '0')
  await page.check('#xfibre')
  await page.fill('#nsugars', '5.001')
  await page.click('#result')
  await expect(page.locator('h1')).toHaveText('2 missed · 1 unknown')
  await expect(page.getByText('5.001 g')).toBeVisible()
})
test('denial, cancel picker and cancel reading', async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'mediaDevices', {
      value: {
        getUserMedia: async () => {
          throw new Error()
        },
      },
    }),
  )
  await setup(page)
  await page.click('#scan')
  await expect(page.getByRole('alert')).toContainText('Camera unavailable')
  const event = page.waitForEvent('filechooser')
  await page.click('#photo')
  await (await event).setFiles([])
  await expect(page.locator('#manual')).toBeVisible()
  await upload(page)
  await page.click('#close')
  await page.click('#manual')
  await expect(page.locator('#nprotein')).toHaveValue('')
})
test('blank image and crop reset', async ({ page }) => {
  await setup(page)
  const data = await page.evaluate(() => {
    const c = document.createElement('canvas')
    c.getContext('2d')!.fillRect(0, 0, 300, 150)
    return c.toDataURL().split(',')[1]
  })
  await page.setInputFiles('#picker', {
    name: 'empty.png',
    mimeType: 'image/png',
    buffer: Buffer.from(data, 'base64'),
  })
  await expect(page.getByRole('alert')).toBeVisible()
  await page.click('#crop')
  await page.click('#resetCrop')
  await page.click('#back')
  await expect(page.locator('#enter')).toBeVisible()
})
test('camera lifecycle with a canvas media stream', async ({
  page,
  browserName,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'mediaDevices', {
      value: {
        getUserMedia: async () => {
          const canvas = document.createElement('canvas')
          canvas.width = 640
          canvas.height = 960
          const stream = canvas.captureStream(10)
          const ctx = canvas.getContext('2d')!
          const timer = setInterval(() => {
            ctx.fillRect(0, 0, 640, 960)
            if (!stream.active) clearInterval(timer)
          }, 80)
          Object.assign(window, { testStream: stream })
          return stream
        },
      },
    })
  })
  await setup(page)
  const active = () =>
    page.evaluate(
      () =>
        (window as Window & { testStream?: MediaStream }).testStream?.active,
    )
  await page.click('#scan')
  await expect(page.locator('#shutter')).toBeEnabled()
  await page.click('#close')
  expect(await active()).toBe(false)
  await page.click('#scan')
  await page.click('#shutter')
  expect(await active()).toBe(false)
  await page.click('#close')
  await page.click('#manual')
  await expect(page.locator('#nprotein')).toHaveValue('')
})
test('Malay label and change basis', async ({ page }) => {
  await setup(page)
  const label = await page.evaluate(() => {
    const c = document.createElement('canvas')
    c.width = 1100
    c.height = 560
    const ctx = c.getContext('2d')!
    ctx.fillStyle = 'white'
    ctx.fillRect(0, 0, c.width, c.height)
    ctx.fillStyle = 'black'
    ctx.font = '44px Arial'
    for (const [i, row] of [
      ['Maklumat', 'Setiap 100 g'],
      ['Tenaga', '120 kcal'],
      ['Protein', '10 g'],
      ['Serat makanan', '4 g'],
      ['Jumlah gula', '5 g'],
      ['Sodium', '45 mg'],
    ].entries()) {
      ctx.fillText(row[0], 60, 80 + 80 * i)
      ctx.fillText(row[1], 670, 80 + 80 * i)
    }
    return c.toDataURL().split(',')[1]
  })
  await page.setInputFiles('#picker', {
    name: 'food.png',
    mimeType: 'image/png',
    buffer: Buffer.from(label, 'base64'),
  })
  await expect(page.locator('#switch')).toBeVisible()
  await page.click('#switch')
  await page.click('#examples')
  await page.click('#save')
  for (const [g, value] of Object.entries({
    protein: '10',
    fibre: '4',
    sugars: '5',
  })) {
    await expect(page.locator('#n' + g)).toHaveValue(value)
    await page.click('#confirm' + g)
  }
  await page.click('#result')
  await expect(page.locator('h1')).toHaveText('All 3 goals met')
})
test('manifest and icon paths, unavailable storage', async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw Error('disabled')
      },
    }),
  )
  await setup(page)
  await expect(page.locator('#live')).toContainText('session')
  const response = await page.request.get('manifest.webmanifest')
  const manifest = await response.json()
  expect(manifest.start_url).toBe('./')
  for (const path of [
    ...manifest.icons.map((icon: { src: string }) => icon.src),
    '180.png',
  ]) {
    const icon = await page.request.get(path)
    expect(icon.headers()['content-type']).toContain('image/png')
  }
})
test('invalid targets, separate bases, back and reset', async ({ page }) => {
  await page.goto('./')
  await page.click('#protein')
  for (const raw of ['', '-1', 'abc']) {
    await page.fill('#tprotein', raw)
    await expect(page.locator('#save')).toBeDisabled()
  }
  await page.fill('#tprotein', '4,5')
  await page.click('#b100g')
  await expect(page.locator('#tprotein')).toHaveValue('')
  await page.fill('#tprotein', '0')
  await page.click('#b100ml')
  await expect(page.locator('#tprotein')).toHaveValue('4,5')
  await page.click('#save')
  await page.click('#change')
  await expect(page.locator('#tprotein')).toHaveValue('0')
  await page.click('#back')
  await expect(page.locator('#change')).toBeFocused()
  await page.click('#edit')
  page.once('dialog', (d) => d.accept())
  await page.click('#reset')
  await page.reload()
  await expect(page.locator('#save')).toBeDisabled()
})
