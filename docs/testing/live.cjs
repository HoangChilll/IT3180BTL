const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

async function run() {
  assert(process.env.QA_PASSWORD && process.env.QA_CREATE_RECEIPT === 'QA01',
    'Chỉ chạy trên CSDL thử riêng với QA_PASSWORD và QA_CREATE_RECEIPT=QA01')
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bluemoon-live-'))
  console.log(dir)
  // Mặc định dùng Edge; đặt BROWSER_PATH để chạy bằng Chrome hoặc Chromium
  const browser = await chromium.launch(process.env.BROWSER_PATH ? { executablePath: process.env.BROWSER_PATH } : { channel: 'msedge' })
  const page = await browser.newPage({
    baseURL: 'http://127.0.0.1:5173', viewport: { width: 1440, height: 900 }, timezoneId: 'Asia/Ho_Chi_Minh',
  })
  page.setDefaultTimeout(12000)
  const rows = page.locator('tbody tr')
  const qa = rows.filter({ hasText: 'QA01' })
  const button = name => page.getByRole('button', { name, exact: true })
  const text = name => page.getByText(name, { exact: true })
  const shot = id => page.screenshot({ fullPage: true, animations: 'disabled', path: path.join(dir, id + '.png') })
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date())
  const period = today.slice(0, 7)

  async function test(id, check) {
    try {
      const result = await check()
      const line = 'UI-' + id + ' PASS ' + JSON.stringify(result)
      console.log(line)
      fs.appendFileSync(path.join(dir, 'live.txt'), line + '\n')
    } catch (error) {
      console.error('UI-' + id, error.message)
      process.exitCode = 1
    }
  }

  async function login(user) {
    if (await button('Đăng xuất').isVisible()) {
      await button('Đăng xuất').click()
      await page.waitForURL('/login')
    }
    await page.goto('/login')
    await button('Dùng dữ liệu mẫu').waitFor()
    await page.locator('input[autocomplete=username]').fill(user)
    await page.locator('input[type=password]').fill(process.env.QA_PASSWORD)
    await button('Đăng nhập').click()
    await page.waitForURL(user === 'tq.lananh' ? '/collections/counter' : '/')
  }

  async function selectQA() {
    await page.getByRole('combobox', { name: 'Tất cả căn hộ' }).fill('QA01')
    await page.getByRole('option', { name: /QA01/ }).click()
    await page.waitForFunction(() => document.querySelectorAll('tbody tr').length === 1)
    await qa.waitFor()
  }

  async function report() {
    await page.goto('/reports')
    await page.locator('input[type=month]').first().fill(period)
    // Dòng "Đang tải" cũng là một hàng, nên đợi đến khi ô cuối là số tiền
    await page.waitForFunction(() => {
      const found = document.querySelectorAll('tbody tr')
      return found.length === 1 && /đ$/.test(found[0].lastElementChild.textContent)
    })
    const cells = await rows.locator('td').allInnerTexts()
    const value = cells.at(-1)
    assert.match(value, /^[\d.]+ đ$/)
    return Number(value.replace(/\D/g, ''))
  }

  let before, receipt
  try {
    await test('08', async () => {
      await login('admin.quan')
      await page.goto('/admin/staff')
      await rows.getByText('admin.quan', { exact: true }).waitFor()
      await shot('08')
      return { staff: await rows.count(), account: 'admin.quan' }
    })
    await test('09', async () => {
      await button('Đăng xuất').click()
      await page.waitForURL('/login')
      await page.goto('/admin/staff')
      await button('Dùng dữ liệu mẫu').waitFor()
      assert.equal(new URL(page.url()).pathname, '/login')
      assert.equal(await rows.count(), 0)
      const me = await page.request.get('/api/v1/auth/me')
      assert.equal(me.status(), 401)
      return { path: '/login', me: me.status() }
    })
    await test('10', async () => {
      await login('tq.lananh')
      const denied = []
      for (const route of ['/reports', '/admin/staff']) {
        await page.goto(route)
        await text('Bạn không có quyền xem trang này').waitFor()
        assert.equal(await rows.count(), 0)
        denied.push(route)
      }
      return { denied }
    })
    await test('11', async () => {
      await login('dc.hoangnam')
      await page.goto('/residency/apartments')
      await page.getByPlaceholder('Tìm theo mã căn, ví dụ P501').fill('QA01')
      await rows.getByRole('link', { name: 'QA01', exact: true }).click()
      await text('Căn hộ QA01').waitFor()
      await button('Sổ hộ khẩu và thành viên').click()
      await rows.getByText('Cư dân QA', { exact: true }).waitFor()
      assert.equal(await rows.count(), 1)
      await shot('11')
      return { apartment: 'QA01', members: await rows.count(), name: 'Cư dân QA' }
    })
    await test('12', async () => {
      await login('kt.thuha')
      await page.goto('/billing/invoices')
      await selectQA()
      const cells = await qa.locator('td').allInnerTexts()
      assert.equal(cells[1], period.split('-').reverse().join('/'))
      assert.equal(cells[3], 'Phí gửi xe QA01')
      assert.deepEqual(cells.slice(4, 7), ['100.000 đ', '0 đ', '100.000 đ'])
      await shot('12')
      before = await report()
      await shot('12-report')
      return { invoice: cells.slice(0, 7), cashBefore: before }
    })
    await test('13', async () => {
      assert.ok(Number.isFinite(before), 'Cần số liệu trước thu')
      await login('tq.lananh')
      await page.getByPlaceholder('VD: P501').fill('QA01')
      await button('Tra công nợ').click()
      await rows.filter({ hasText: 'Phí gửi xe QA01' }).waitFor()
      assert.equal(await page.locator('tbody input[type=checkbox]:checked').count(), 1)
      assert.equal(await page.locator('tbody input[type=number]').inputValue(), '100000')
      await page.getByLabel('Người nộp tiền').fill('Cư dân QA')
      const pending = page.waitForResponse(r => r.url().endsWith('/api/v1/receipts') && r.request().method() === 'POST')
      await button('Thu tiền và lập phiếu').click()
      const response = await pending
      assert.equal(response.status(), 201)
      receipt = await response.json()
      assert.equal(receipt.apartmentCode, 'QA01')
      assert.equal(receipt.totalAmount, 100000)
      assert.equal(receipt.paymentMethod, 'CASH')
      assert.ok(receipt.receiptNo)
      await page.getByText(/Căn hộ đã hoàn thành toàn bộ khoản nợ bắt buộc/).waitFor()
      return { status: response.status(), receipt: receipt.receiptNo, amount: receipt.totalAmount, debt: 0 }
    })
    await test('14', async () => {
      assert.ok(receipt?.receiptNo, 'Cần mã phiếu')
      await page.goto('/collections/receipts')
      await page.reload()
      const search = page.getByPlaceholder('Mã phiếu thu (PT-...)')
      await search.fill(receipt.receiptNo)
      await page.waitForFunction(() => document.querySelectorAll('tbody tr').length === 1)
      await qa.getByText(receipt.receiptNo).waitFor()
      assert.equal(await rows.count(), 1)
      await qa.getByRole('button', { name: 'Chi tiết' }).click()
      await text('Chi tiết phiếu thu ' + receipt.receiptNo).waitFor()
      await rows.filter({ hasText: 'Phí gửi xe QA01' }).getByText('100.000 đ', { exact: true }).waitFor()
      await shot('14')
      await button('Đóng').last().click()
      await search.fill('')
      await selectQA()
      await page.getByTitle('Từ ngày').fill(today)
      await page.getByTitle('Đến ngày').fill(today)
      await qa.waitFor()
      assert.equal(await rows.count(), 1)
      const cells = await qa.locator('td').allInnerTexts()
      assert.deepEqual(cells.slice(0, 4), [receipt.receiptNo, 'QA01', 'Cư dân QA', 'Tiền mặt'])
      assert.equal(cells[6], '100.000 đ')
      return { receipt: cells[0], date: today, count: await rows.count(), method: cells[3], total: cells[6] }
    })
    await test('15', async () => {
      assert.ok(Number.isFinite(before) && receipt?.receiptNo, 'Cần dữ liệu trước thu và mã phiếu')
      await login('kt.thuha')
      const after = await report()
      assert.equal(after - before, 100000)
      await shot('15-report')
      await button('Công nợ theo căn hộ').click()
      await qa.waitFor()
      const cells = await qa.locator('td').allInnerTexts()
      assert.deepEqual(cells.slice(3, 6), ['100.000 đ', '100.000 đ', '0 đ'])
      await shot('15')
      return { cashBefore: before, cashAfter: after, balance: cells }
    })
  } finally {
    await browser.close()
  }
}
run().catch(error => { console.error(error); process.exitCode = 1 })
