const { chromium } = require('playwright-core')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

async function run() {
  const output = fs.mkdtempSync(path.join(os.tmpdir(), 'bluemoon-ui-'))
  console.log('Evidence:', output)
  function log(line) {
    console.log(line)
    fs.appendFileSync(path.join(output, 'run.txt'), line + '\n')
  }

  // Mặc định dùng Edge; đặt BROWSER_PATH để chạy bằng Chrome hoặc Chromium
  const browser = await chromium.launch(process.env.BROWSER_PATH ? { executablePath: process.env.BROWSER_PATH } : { channel: 'msedge' })
  try {
    const desktop = { width: 1366, height: 768 }
    const page = await browser.newPage({ viewport: desktop, baseURL: 'http://127.0.0.1:4273' })
    page.setDefaultTimeout(8000)
    const mock = page.getByRole('button', { name: 'Dùng dữ liệu máy chủ', exact: true })
    const rows = page.locator('tbody tr')
    const fields = page.locator('form input')
    const submit = page.locator('form button[type=submit]')
    const shot = id => page.screenshot({ animations: 'disabled', path: path.join(output, id + '.png') })
    function check(id, ok, observed) {
      log(`UI-${id} ${ok ? 'PASS' : 'FAIL'} ${JSON.stringify(observed)}`)
      if (!ok) process.exitCode = 1
    }

    async function logout() {
      await page.getByRole('button', { name: 'Đăng xuất', exact: true }).click()
      await mock.waitFor()
    }
    async function login(username, landing) {
      await mock.waitFor()
      await page.getByText(username, { exact: true }).click()
      await submit.click()
      await page.waitForURL(landing)
    }

    log(`Trình duyệt ${browser.version()} | Node ${process.version} | playwright-core ${require('playwright-core/package.json').version}`)
    await page.goto('/reports')
    await mock.waitFor()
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
    await fields.last().focus()
    await page.getByText('Tên đăng nhập', { exact: true }).click()
    const focus = await fields.first().evaluate(e => ({
      usernameFocused: e === document.activeElement,
      activeTag: document.activeElement.tagName,
    }))
    check('06', focus.usernameFocused, focus)
    await shot('06')
    await page.setViewportSize(desktop)
    await page.reload()
    await mock.waitFor()
    await submit.click()
    await page.waitForURL('/')
    const dashboard = page.getByText('Bảng điều khiển', { exact: true }).first()
    await dashboard.waitFor()
    await page.waitForLoadState('networkidle')
    check('07', await dashboard.isVisible(), page.url())
    await shot('07')

    // UI-08–15 cần API thật và dữ liệu riêng.
    await page.goto('/admin/staff')
    const admin = rows.getByText('admin.quan', { exact: true })
    await admin.first().waitFor()
    check('16', await admin.count() === 1, { adminRows: await admin.count() })
    await logout()
    await page.goto('/admin/staff')
    await mock.waitFor()
    check('17', page.url().endsWith('/login') && await rows.count() === 0, page.url())

    await fields.first().fill('qa_demo')
    await fields.last().fill('dummy')
    await submit.click()
    const error = page.locator('form').getByText('Sai tên đăng nhập hoặc mật khẩu.', { exact: true })
    await error.waitFor()
    check('18', page.url().endsWith('/login'), await error.innerText())

    await login('tq.lananh', '/collections/counter')
    const denied = []
    for (const url of ['/reports', '/admin/staff']) {
      await page.goto(url)
      await page.getByRole('heading', { name: 'Bạn không có quyền xem trang này' }).waitFor()
      if (await rows.count() === 0) denied.push(url)
    }
    check('19', denied.length === 2, { denied })
    await shot('19')

    await page.goto('/collections/receipts')
    const receiptNo = 'PT-202612-0001'
    await page.getByPlaceholder('Mã phiếu thu (PT-...)').fill(receiptNo)
    await rows.filter({ hasText: receiptNo }).first().waitFor()
    const receipt = await rows.first().locator('td').allInnerTexts()
    check('20', await rows.count() === 1 && receipt[0] === receiptNo &&
      receipt[1] === 'A-1201' && receipt[6] === '1.712.250 đ', [receipt[0], receipt[1], receipt[6]])
    await shot('20')

    await logout()
    await login('dc.hoangnam', '/')
    await page.goto('/residency/apartments')
    await page.getByPlaceholder('Tìm theo mã căn, ví dụ P501').fill('A-1201')
    await rows.getByRole('link', { name: 'A-1201', exact: true }).click()
    await page.waitForURL('/residency/apartments/101')
    await page.getByRole('heading', { name: 'Căn hộ A-1201', exact: true }).waitFor()
    const title = await page.locator('h1.bm-page-title').innerText()
    const details = await page.locator('h1.bm-page-title').locator('../..').locator('p').innerText()
    check('21', title === 'Căn hộ A-1201' && /Tầng 12, .*78,5 m²/.test(details), { title, details })

    await logout()
    await login('kt.thuha', '/')
    await page.goto('/billing/invoices')
    await page.locator('input[type=month]').fill('2026-12')
    const invoice = rows.filter({ hasText: 'A-1201' }).filter({ hasText: 'Phí quản lý tháng 12/2026' })
    await invoice.waitFor()
    const cells = await invoice.locator('td').allInnerTexts()
    check('22', cells[1] === '12/2026' && cells[4] === '588.750 đ' && cells[5] === '300.000 đ' &&
      cells[6] === '288.750 đ' && cells[7] === 'Thanh toán một phần', cells.slice(0, 8))
    await shot('22')

    // Giả lập bản deploy mới: file của trang chưa mở không còn trên máy chủ ở lần gọi đầu
    let missing = 0
    await page.route('**/assets/FeeRatesPage-*.js', route =>
      missing++ === 0 ? route.fulfill({ status: 404, body: '' }) : route.continue())
    await page.getByRole('link', { name: 'Đơn giá', exact: true }).click()
    await page.getByRole('heading', { name: 'Đơn giá', exact: true }).waitFor()
    check('23', missing === 2 && page.url().endsWith('/billing/fee-rates'), { requests: missing })
  } finally {
    await browser.close()
  }
}
run().catch(error => {
  console.error(error)
  process.exitCode = 1
})
