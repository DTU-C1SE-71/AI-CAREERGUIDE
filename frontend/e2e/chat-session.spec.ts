import { expect, test, type Page } from "@playwright/test"

const studentUser = {
  id: "00000000-0000-0000-0000-000000000081",
  email: "chat-student@example.test",
  name: "Học sinh Navi",
  role: "student",
}

async function seedAuthenticatedStudent(page: Page) {
  await page.addInitScript((user) => {
    localStorage.setItem("career-guide:token", JSON.stringify("synthetic.chat.token"))
    localStorage.setItem("career-guide:user", JSON.stringify(user))
  }, studentUser)
}

test("landing hides app navigation and Navi until the assessment opens", async ({ page }) => {
  await page.route("**/api/**", route => route.fulfill({ json: {} }))

  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto("/#ket-qua-mau")
    await expect(page.getByRole("heading", { name: "Khám phá ngành học phù hợp với bạn", exact: true, level: 1 })).toBeVisible()
    await expect(page.locator("aside")).toHaveCount(0)
    await expect(page.getByRole("button", { name: "Mở thanh điều hướng" })).toHaveCount(0)
    await expect(page.getByRole("button", { name: /^Mở Trợ lý Cố vấn AI/ })).toHaveCount(0)
    await expect.poll(() => page.locator(".career-landing").evaluate(element => {
      const bounds = element.getBoundingClientRect()
      return bounds.left === 0 && bounds.width === document.documentElement.clientWidth
    })).toBe(true)

    await page.getByRole("link", { name: "Bắt đầu đánh giá", exact: true }).first().click()
    await expect(page).toHaveURL(/\/assessment$/)
    await expect(page.getByRole("button", { name: /^Mở Trợ lý Cố vấn AI/ })).toBeVisible()
  }
})

test("landing headline animation starts when the hero becomes visible after a deep link reload", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" })
  await page.route("**/api/**", route => route.fulfill({ json: {} }))
  await page.addInitScript(() => {
    document.addEventListener("animationstart", event => {
      if (event.animationName !== "career-write-accent") return
      const root = document.documentElement
      root.dataset.headlineStarts = String(Number(root.dataset.headlineStarts ?? 0) + 1)
    })
  })

  await page.goto("/")
  await expect(page.locator("html")).toHaveAttribute("data-headline-starts", "1")

  await page.goto("/#ket-qua-mau")
  const headline = page.locator("#career-hero-title")
  const headlineBottom = () => headline.evaluate(element => element.getBoundingClientRect().bottom)
  await expect.poll(headlineBottom).toBeLessThan(0)
  await page.reload()
  await expect.poll(headlineBottom).toBeLessThan(0)
  const glyph = headline.locator(".career-hero-glyph").first()
  await expect(glyph).toHaveCSS("animation-play-state", "paused")

  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }))
  await expect(page.locator("html")).toHaveAttribute("data-headline-starts", "1")
  await expect(glyph).toHaveCSS("opacity", "1")

  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/")
  await expect(glyph).toHaveCSS("animation-name", "none")
  await expect(glyph).toHaveCSS("opacity", "1")
})

test("guest user sees login gate inside Navi chat drawer", async ({ page }) => {
  await page.route("**/api/**", async route => {
    const path = new URL(route.request().url()).pathname
    if (path.endsWith("/taxonomy/catalog-stats")) {
      await route.fulfill({ json: { total_majors: 435, total_categories: 23, total_groups: 77 } })
    } else if (path.endsWith("/rag-governance/chat/connection")) {
      await route.fulfill({ json: { available: false, code: "UNAUTHENTICATED", message: "Cần đăng nhập", checked_at: new Date().toISOString(), latency_ms: 1 } })
    } else {
      await route.fulfill({ json: {} })
    }
  })

  await page.goto("/assessment")
  await page.getByRole("button", { name: /^Mở Trợ lý Cố vấn AI/ }).click()
  await expect(page.getByText("Vui lòng đăng nhập để trò chuyện với cố vấn AI.", { exact: true })).toBeVisible()
  await expect(page.getByLabel("Câu hỏi hướng nghiệp", { exact: true })).toHaveCount(0)
})

test("authenticated student probes connection, chats with Navi, and can retry on 409 error", async ({ page }) => {
  let probes = 0
  let messages = 0
  let failNextChat = false
  await seedAuthenticatedStudent(page)

  await page.route("**/api/**", async route => {
    const path = new URL(route.request().url()).pathname
    if (path.endsWith("/identity/me")) {
      await route.fulfill({ json: { ...studentUser, full_name: studentUser.name, role: "STUDENT" } })
    } else if (path.endsWith("/taxonomy/catalog-stats")) {
      await route.fulfill({ json: { total_majors: 435, total_categories: 23, total_groups: 77 } })
    } else if (path.endsWith("/rag-governance/chat/sessions")) {
      await route.fulfill({ json: [] })
    } else if (path.endsWith("/rag-governance/chat/connection")) {
      probes += 1
      await route.fulfill({
        json: {
          available: true,
          code: "OK",
          message: "Đã kết nối",
          checked_at: new Date().toISOString(),
          latency_ms: 1,
          revision_token: "synthetic-chat-session-receipt-000000",
        },
      })
    } else if (path.endsWith("/rag-governance/chat/stream")) {
      await route.fulfill({ status: 404, json: { detail: "Use JSON fallback in test" } })
    } else if (path.endsWith("/rag-governance/chat")) {
      messages += 1
      if (failNextChat) {
        await route.fulfill({ status: 409, json: { detail: "Cấu hình đã thay đổi" } })
        return
      }
      expect(route.request().postDataJSON().connection_revision).toBe("synthetic-chat-session-receipt-000000")
      await route.fulfill({
        json: {
          session_id: "00000000-0000-0000-0000-000000000901",
          reply: "Bạn hãy hỏi rõ hơn về hướng nghiệp hoặc học tập.",
          suggested_followups: [],
          context_major_code: null,
          is_ai_generated: false,
          is_fallback: false,
          response_source: "verified_guidance",
          connection_available: true,
        },
      })
    } else {
      await route.fulfill({ json: {} })
    }
  })

  await page.goto("/assessment")
  await page.getByRole("button", { name: /^Mở Trợ lý Cố vấn AI/ }).click()
  const input = page.getByLabel("Câu hỏi hướng nghiệp", { exact: true })
  await expect(input).toBeVisible()
  expect(probes).toBe(1)

  await input.fill("Em muốn tìm hiểu ngành Khoa học máy tính")
  await page.getByRole("button", { name: "Gửi tin nhắn", exact: true }).click()
  await expect(page.getByText("Bạn hãy hỏi rõ hơn về hướng nghiệp hoặc học tập.", { exact: true })).toBeVisible()
  expect(messages).toBe(1)

  failNextChat = true
  await input.fill("Câu hỏi thứ hai gặp 409")
  await page.getByRole("button", { name: "Gửi tin nhắn", exact: true }).click()
  const retryButton = page.getByRole("button", { name: "Kiểm tra lại kết nối AI", exact: true })
  await expect(retryButton).toBeVisible()
  await retryButton.click()
  expect(probes).toBe(2)
})
