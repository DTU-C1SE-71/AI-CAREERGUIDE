import { expect, test, type Locator } from "@playwright/test"

const navName = "Điều hướng trong trang giới thiệu"

async function translation(locator: Locator) {
  return locator.evaluate(element => {
    const transform = getComputedStyle(element).transform
    const matrix = new DOMMatrixReadOnly(transform === "none" ? undefined : transform)
    return { x: matrix.m41, y: matrix.m42 }
  })
}

test.beforeEach(async ({ page }) => {
  await page.route("**/api/**", route => route.fulfill({ json: {} }))
})

test("sticky navigation and section anchors fit phones and tablets", async ({ page }) => {
  for (const width of [320, 390, 768, 1024]) {
    await page.setViewportSize({ width, height: 850 })
    await page.goto("/")
    const nav = page.getByRole("navigation", { name: navName })
    const mobile = width < 640
    const menu = nav.getByRole("button", { name: "Mục lục" })
    await expect(nav.getByRole("link")).toHaveCount(mobile ? 2 : 6)
    const navBounds = (await nav.boundingBox())!
    if (mobile) expect(navBounds.height).toBeLessThan(55)
    const controls = nav.getByRole("link").or(menu)
    for (const control of await controls.all()) {
      const bounds = await control.boundingBox()
      expect(bounds?.x).toBeGreaterThanOrEqual(0)
      expect((bounds?.x ?? width) + (bounds?.width ?? 1)).toBeLessThanOrEqual(width)
      expect(bounds?.height).toBeGreaterThanOrEqual(44)
    }
    const initialTop = navBounds.y

    if (mobile) {
      await menu.click()
      await expect(menu).toHaveAttribute("aria-expanded", "true")
      await expect(nav.getByRole("link")).toHaveCount(6)
    }

    await nav.getByRole("link", { name: "Demo", exact: true }).click()
    if (mobile) await expect(menu).toHaveAttribute("aria-expanded", "false")
    await expect(page).toHaveURL(/#video-demo$/)
    const demo = page.getByRole("heading", { name: "Xem dự án hoạt động" })
    await expect.poll(async () => {
      const [section, navigation] = await Promise.all([demo.boundingBox(), nav.boundingBox()])
      return !!section && !!navigation && section.y >= navigation.y + navigation.height && section.y < 425
    }).toBe(true)
    expect(Math.abs((await nav.boundingBox())!.y - initialTop)).toBeLessThan(2)

    const notes = page.getByRole("region", { name: "Từ gợi ý đến lựa chọn" }).getByRole("article")
    const [left, right] = await Promise.all([notes.nth(0).boundingBox(), notes.nth(1).boundingBox()])
    expect(right!.y > left!.y + left!.height).toBe(width < 640)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
  }
})

test("mobile contents menu dismisses with Escape and taps outside", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 })
  await page.goto("/")
  const nav = page.getByRole("navigation", { name: navName })
  const menu = nav.getByRole("button", { name: "Mục lục" })

  await menu.focus()
  await page.keyboard.press("Enter")
  await expect(nav.getByRole("link", { name: "Cách chọn ngành" })).toBeFocused()
  await page.keyboard.press("Escape")
  await expect(menu).toBeFocused()
  await expect(menu).toHaveAttribute("aria-expanded", "false")

  await menu.click()
  await page.locator(".career-hero").click({ position: { x: 24, y: 200 } })
  await expect(menu).toHaveAttribute("aria-expanded", "false")
  await expect(nav.getByRole("link", { name: "Cách chọn ngành" })).toHaveCount(0)
})

test("reflection heading descends and cards enter from opposite sides with reduced-motion support", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto("/")
  const title = page.getByRole("heading", { name: "Từ gợi ý đến lựa chọn" })
  const section = page.getByRole("region", { name: "Từ gợi ý đến lựa chọn" })
  const cards = section.getByRole("article")

  await expect.poll(async () => (await translation(title)).y).toBeLessThan(0)
  expect((await translation(cards.nth(0))).x).toBeLessThan(0)
  expect((await translation(cards.nth(1))).x).toBeGreaterThan(0)

  await section.scrollIntoViewIfNeeded()
  await expect.poll(() => translation(title)).toEqual({ x: 0, y: 0 })
  await expect.poll(() => translation(cards.nth(0))).toEqual({ x: 0, y: 0 })
  await expect.poll(() => translation(cards.nth(1))).toEqual({ x: 0, y: 0 })

  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/")
  await expect(title).toHaveCSS("opacity", "1")
  expect(await translation(title)).toEqual({ x: 0, y: 0 })
  expect(await translation(cards.nth(0))).toEqual({ x: 0, y: 0 })
  expect(await translation(cards.nth(1))).toEqual({ x: 0, y: 0 })
})

test("hero extends behind the header and text and cards fade in gradually", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" })
  await page.setViewportSize({ width: 1440, height: 760 })
  await page.goto("/", { waitUntil: "domcontentloaded" })
  const nav = page.getByRole("navigation", { name: navName })
  const atmosphere = page.locator(".career-hero-atmosphere")
  const lastGlyph = page.locator(".career-hero-glyph").last()
  await expect(lastGlyph).toHaveCSS("animation-duration", "0.42s")
  await expect.poll(async () => {
    const [header, background] = await Promise.all([nav.boundingBox(), atmosphere.boundingBox()])
    return !!header && !!background && background.y < 1 && background.y < header.y
  }).toBe(true)
  await expect(lastGlyph).toHaveCSS("opacity", "1")

  const section = page.getByRole("region", { name: "Bạn đang băn khoăn điều gì?" })
  const card = section.locator(".career-scenario").first()
  await expect(card).toHaveCSS("opacity", "0")
  await section.scrollIntoViewIfNeeded()
  await expect.poll(() => card.evaluate(element => {
    const opacity = Number(getComputedStyle(element).opacity)
    return opacity > 0 && opacity < 1
  })).toBe(true)
  await expect(card).toHaveCSS("opacity", "1")
})

test("stacked screenshots rotate and the demo starts and stops with scrolling on mobile", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto("/#ket-qua-mau")

  const stack = page.locator("#career-product-screen")
  await stack.scrollIntoViewIfNeeded()
  await expect(stack.locator("figure")).toHaveCount(3)
  const front = stack.locator('figure[data-position="front"] img')
  const initialImage = await front.getAttribute("src")
  await expect.poll(() => front.getAttribute("src"), { timeout: 6000 }).not.toBe(initialImage)

  const rotatedImage = await front.getAttribute("src")
  await stack.getByRole("button", { name: "Xem ảnh tiếp theo" }).click()
  await expect.poll(() => front.getAttribute("src")).not.toBe(rotatedImage)

  const video = page.locator("video.career-demo-video")
  await video.scrollIntoViewIfNeeded()
  await expect.poll(() => video.evaluate(element => (
    element instanceof HTMLVideoElement && !element.paused && element.currentTime > 0
  )), { timeout: 12000 }).toBe(true)
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }))
  await expect.poll(() => video.evaluate(element => element instanceof HTMLVideoElement && element.paused)).toBe(true)
})
