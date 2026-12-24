const { chromium } = require('playwright-core')
const path = require('node:path')

async function run() {
  const browser = await chromium.launch({ channel: 'msedge' })
  try {
    const desktop = { width: 1366, height: 768 }
    const page = await browser.newPage({ viewport: desktop })
    const fields = page.locator('form input')
    const submit = page.locator('form button[type=submit]')
    const shot = id => page.screenshot({ path: path.join(__dirname, 'evidence', id + '.png') })
    function check(id, ok, observed) {
      console.log(id, ok ? 'PASS' : 'FAIL', observed)
      if (!ok) process.exitCode = 1
    }

    console.log('Edge', browser.version())
    await page.goto('http://127.0.0.1:4273/reports')
    await fields.first().waitFor()
    check('01', page.url().endsWith('/login') && await fields.count() === 2, page.url())
    await fields.first().fill('')
    await fields.last().fill('')
    await shot('01')
    for (const i of [0, 1]) {
      await submit.click()
      const missing = await fields.nth(i).evaluate(e => e.validity.valueMissing && e === document.activeElement)
      check(i ? '03' : '02', missing, { missingAndFocused: missing })
      await fields.nth(i).fill(i ? 'dummy' : 'qa_demo')
    }
    const type = await fields.last().getAttribute('type')
    check('04', type === 'password', type)
    await shot('04')
    await page.setViewportSize({ width: 390, height: 844 })
    await shot('05')
    const width = await page.evaluate(() => document.documentElement.scrollWidth)
    const box = await submit.boundingBox()
    check('05', width === 390 && box && box.y >= 0 && box.y + box.height <= 844, { width, box })
    await page.locator('form label').first().click()
    const focused = await fields.first().evaluate(e => e === document.activeElement)
    check('06', focused, { usernameFocused: focused })
    await page.setViewportSize(desktop)
    await page.reload()
    await page.getByText('Dữ liệu mẫu (Mock)', { exact: true }).waitFor()
    await submit.click()
    await page.waitForURL('http://127.0.0.1:4273/')
    const dashboard = page.getByText('Bảng điều khiển', { exact: true }).first()
    await dashboard.waitFor()
    await page.waitForLoadState('networkidle')
    check('07', await dashboard.isVisible(), page.url())
    await shot('07')
  } finally {
    await browser.close()
  }
}
run().catch(error => {
  console.error(error)
  process.exitCode = 1
})
