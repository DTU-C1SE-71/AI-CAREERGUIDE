import { expect, test, type Page } from "@playwright/test"

const adminEmail = "admin-audit@example.test"
const studentEmail = "student-audit@example.test"
const adminUser = {
  id: "00000000-0000-0000-0000-000000000099",
  email: adminEmail,
  name: "Quản trị viên",
  role: "admin",
}
const studentUser = {
  id: "00000000-0000-0000-0000-000000000002",
  email: studentEmail,
  name: "Học sinh kiểm thử",
  role: "student",
  grade_level: "Lớp 12",
}

const mockMajors = Array.from({ length: 60 }, (_, idx) => ({
  major_code: idx === 0 ? "7480101" : `74890${String(idx).padStart(2, "0")}`,
  name: idx === 0 ? "Khoa học máy tính" : `Ngành kiểm thử ${idx + 1}`,
  name_vi: idx === 0 ? "Khoa học máy tính" : `Ngành kiểm thử ${idx + 1}`,
  category: "MÁY TÍNH VÀ CÔNG NGHỆ THÔNG TIN",
  subject_blocks: ["A00", "A01", "D01"],
  careers: ["Kỹ sư phần mềm"],
}))

async function mockAdminApis(page: Page) {
  await page.route("**/api/**", async route => {
    const url = new URL(route.request().url())
    const path = url.pathname
    if (path.endsWith("/identity/login")) {
      await route.fulfill({
        json: {
          access_token: "synthetic.admin.token",
          token_type: "bearer",
          user: { ...adminUser, full_name: adminUser.name, role: "ADMIN" },
        },
      })
    } else if (path.endsWith("/identity/me")) {
      await route.fulfill({ json: { ...adminUser, full_name: adminUser.name, role: "ADMIN" } })
    } else if (path.endsWith("/rag-governance/staging")) {
      await route.fulfill({ json: [] })
    } else if (path.endsWith("/taxonomy/majors")) {
      const q = (url.searchParams.get("q") || "").toLowerCase()
      const offset = Number(url.searchParams.get("offset") || "0")
      const limit = Number(url.searchParams.get("limit") || "500")
      const filtered = q
        ? mockMajors.filter(m => m.major_code.includes(q) || m.name.toLowerCase().includes(q))
        : mockMajors
      await route.fulfill({ json: filtered.slice(offset, offset + limit) })
    } else if (path.endsWith("/admin/ai-config")) {
      await route.fulfill({
        json: {
          source: "ENV",
          active: {
            base_url: "https://api.example.test/v1",
            model: "gpt-audit-runtime",
            auth_mode: "BEARER",
            has_credential: true,
            masked_credential: "••••••••",
            reveal_supported: false,
          },
        },
      })
    } else {
      await route.fulfill({ json: {} })
    }
  })
}

test("admin navigates governance, catalog search, import, and read-only AI status on desktop and 375px mobile", async ({ page }) => {
  await mockAdminApis(page)
  await page.goto("/login")
  await page.locator('input[type="email"]').fill(adminEmail)
  await page.locator('input[type="password"]').fill("SyntheticPass123!")
  await page.locator('form button[type="submit"]').click()

  await expect(page).toHaveURL(/\/admin\/governance$/)
  await expect(page.getByText(/Chưa có dữ liệu chờ kiểm duyệt/)).toBeVisible()

  await page.getByRole("link", { name: "Danh mục ngành", exact: true }).click()
  await expect(page).toHaveURL(/\/admin\/catalog$/)
  await expect(page.getByRole("heading", { name: "Danh mục ngành", exact: true })).toBeVisible()
  await expect(page.locator("tbody tr")).toHaveCount(50)

  await page.getByLabel("Tìm ngành theo mã, tên hoặc khối thi").fill("7480101")
  await expect(page.locator("tbody tr").filter({ hasText: "7480101" })).toBeVisible()

  await page.getByRole("navigation", { name: "Điều hướng quản trị" }).getByRole("link", { name: "Nhập danh mục", exact: true }).click()
  await expect(page).toHaveURL(/\/admin\/import$/)
  await expect(page.getByLabel("Tệp dữ liệu", { exact: true })).toBeVisible()
  await expect(page.getByRole("link", { name: "Tải mẫu Excel", exact: true })).toBeVisible()

  await page.getByRole("link", { name: "Thông tin AI & API", exact: true }).click()
  await expect(page).toHaveURL(/\/admin\/ai-settings$/)
  await expect(page.getByTestId("active-base-url")).toHaveText("https://api.example.test/v1")
  await expect(page.getByTestId("active-model")).toHaveText("gpt-audit-runtime")
  await expect(page.locator("#ai-new-key")).toHaveCount(0)
  await expect(page.getByRole("button", { name: /Hiện key/i })).toHaveCount(0)

  await page.setViewportSize({ width: 375, height: 812 })
  await expect(page.getByRole("button", { name: "Làm mới", exact: true })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true)
  await page.keyboard.press("Tab")
  expect(await page.evaluate(() => document.activeElement?.tagName)).not.toBe("BODY")
})

test("login failure shows alert and never stores token or password", async ({ page }) => {
  await page.route("**/api/identity/login", route =>
    route.fulfill({
      status: 503,
      contentType: "application/json",
      body: JSON.stringify({ detail: { code: "DB_UNAVAILABLE", message: "Kết nối thử nghiệm đang gián đoạn." } }),
    }),
  )
  await page.goto("/login")
  await page.locator('input[type="email"]').fill(adminEmail)
  await page.locator('input[type="password"]').fill("synthetic-secret-password")
  await page.locator('form button[type="submit"]').click()
  await expect(page.getByRole("alert")).toContainText("gián đoạn")
  expect(await page.evaluate(() => localStorage.getItem("career-guide:token"))).toBeNull()
  expect(await page.evaluate(() => Object.values(localStorage).join(" "))).not.toContain("synthetic-secret-password")
})

test("student completes 3-step assessment with 30 RIASEC, 10 COG_V2 and subject scores", async ({ page }) => {
  let submittedBody: Record<string, unknown> | null = null
  await page.addInitScript((user) => {
    localStorage.setItem("career-guide:token", JSON.stringify("synthetic.student.token"))
    localStorage.setItem("career-guide:user", JSON.stringify(user))
  }, studentUser)

  await page.route("**/api/**", async route => {
    const path = new URL(route.request().url()).pathname
    if (path.endsWith("/identity/me")) {
      await route.fulfill({ json: { ...studentUser, full_name: studentUser.name, role: "STUDENT" } })
    } else if (path.endsWith("/assessment/submissions") || path.endsWith("/assessments/submissions")) {
      await route.fulfill({ json: [] })
    } else if (path.endsWith("/assessment/submit") || path.endsWith("/assessments/submit")) {
      submittedBody = route.request().postDataJSON()
      await route.fulfill({ json: { submission_id: "00000000-0000-0000-0000-000000000501", status: "ok" } })
    } else if (path.endsWith("/recommender/evaluate") || path.endsWith("/recommender/dashboard/overview")) {
      await route.fulfill({
        json: {
          grade_level: "Lớp 12",
          weights_applied: { w_riasec: 0.425, w_academic: 0.4, w_preference: 0.175 },
          majors: [
            {
              id: "7480101", code: "7480101", major_code: "7480101",
              name: "Khoa học máy tính", category: "MÁY TÍNH VÀ CÔNG NGHỆ THÔNG TIN",
              match: 88, feasibility: "TARGET",
              fit: { interest: 90, academic: 86, cognitive: 88 },
              explanation: "Phù hợp tốt.", gaps: [],
            },
          ],
          funnel: {
            tier1_fields: [
              {
                field_name: "MÁY TÍNH VÀ CÔNG NGHỆ THÔNG TIN",
                match: 88,
                majors_count: 1,
                majors: [
                  {
                    id: "7480101", code: "7480101", name: "Khoa học máy tính",
                    category: "MÁY TÍNH VÀ CÔNG NGHỆ THÔNG TIN",
                    match: 88, feasibility: "TARGET",
                    fit: { interest: 90, academic: 86, cognitive: 88 },
                    explanation: "Phù hợp tốt.", gaps: [],
                  },
                ],
              },
            ],
            all_majors: [],
          },
        },
      })
    } else {
      await route.fulfill({ json: {} })
    }
  })

  await page.goto("/assessment?new=true")
  await page.getByRole("button", { name: "Danh sách" }).click()
  for (const code of "RIASEC") {
    for (let number = 1; number <= 5; number++) {
      const row = page.getByTestId(`riasec-${code}${number}`)
      await row.getByRole("button", { name: code === "I" ? /Rất thích/ : /Phân vân/ }).click()
    }
  }

  await page.getByRole("button", { name: /Tiếp tục|Xem phần Tư duy/ }).click()
  await page.getByRole("button", { name: "Danh sách" }).click()
  for (let i = 1; i <= 10; i++) {
    await page.getByTestId(`cognitive-COG_V2_${i}-A`).click()
  }

  await page.getByRole("button", { name: /Tiếp tục|Xem phần Điểm số/ }).click()
  await page.getByLabel("Điểm môn Toán", { exact: true }).fill("8.5")
  await page.getByLabel("Điểm môn Vật lý", { exact: true }).fill("8.2")
  await page.getByLabel("Điểm môn Hóa học", { exact: true }).fill("8.0")

  const submitBtn = page.getByRole("button", { name: /Hoàn tất & Phân tích ngành/ })
  await expect(submitBtn).toBeEnabled()
  await submitBtn.click()

  await expect(page).toHaveURL(/\/dashboard$/)
  expect(submittedBody).not.toBeNull()
  expect(Object.keys((submittedBody as Record<string, Record<string, unknown>>).riasec_answers)).toHaveLength(30)
  expect(Object.keys((submittedBody as Record<string, Record<string, unknown>>).cognitive_answers)).toHaveLength(10)
})
