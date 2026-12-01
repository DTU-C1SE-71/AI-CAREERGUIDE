// @blast-radius: ui — recommendation context comes strictly from the saved grade level (gender-neutral HA-GAE v3.1).
import { expect, test, type Page } from "@playwright/test"

const email = "profile-banner@example.test"
const userId = "00000000-0000-0000-0000-000000000071"
const major = {
  id: "7480107", code: "7480107", name: "Trí tuệ nhân tạo", category: "Máy tính",
  university: "Chương trình kiểm thử", match: 80, feasibility: "NEED_ACADEMIC_DATA",
  fit: { interest: 80, academic: null, cognitive: null },
  explanation: "Gợi ý khám phá theo dữ liệu kiểm thử.", gaps: [],
}

async function mockProfileDashboard(page: Page, profile: { grade_level?: string; gender?: string }) {
  const requests: Record<string, unknown>[] = []
  const profileWrites: string[] = []
  const user = { id: userId, email, name: "Học sinh kiểm thử", role: "student", grade_level: profile.grade_level, gender: profile.gender }
  await page.addInitScript(({ user, email }) => {
    const riasec: Record<string, number> = {}
    for (const g of "RIASEC") {
      for (let i = 1; i <= 5; i++) riasec[`${g}${i}`] = g === "I" ? 5 : 3
    }
    const cog: Record<string, string> = {}
    for (let i = 1; i <= 10; i++) cog[`COG_V2_${i}`] = "A"
    localStorage.setItem("career-guide:token", JSON.stringify("synthetic.profile.token"))
    localStorage.setItem("career-guide:user", JSON.stringify(user))
    localStorage.setItem("career-guide:profile:grade_level", "Đã tốt nghiệp cấp 3")
    localStorage.setItem(`career-guide:assessment:${email}`, JSON.stringify({
      step: 3,
      answers: riasec,
      cognitive: cog,
      scores: [
        { subject: "Toán", score: 8.5, zScore: null },
        { subject: "Vật lý", score: 8.2, zScore: null },
        { subject: "Hóa học", score: 8.0, zScore: null },
      ],
      completed: true,
    }))
  }, { user, email })
  await page.route("**/api/**", async route => {
    const path = new URL(route.request().url()).pathname
    if (path.endsWith("/identity/me")) {
      await route.fulfill({ json: { ...user, full_name: user.name, role: "STUDENT" } })
    } else if (path.endsWith("/identity/profile")) {
      profileWrites.push(route.request().method())
      await route.fulfill({ json: { ...user, full_name: user.name } })
    } else if (path.endsWith("/recommender/evaluate") || path.endsWith("/recommender/dashboard/overview")) {
      if (route.request().method() === "POST") {
        const payload = route.request().postDataJSON()
        if (payload) requests.push(payload)
      }
      await route.fulfill({ json: {
        grade_level: profile.grade_level,
        weights_applied: { w_riasec: 0.5, w_academic: 0.25, w_preference: 0.25 },
        majors: [major], funnel: { tier1_fields: [{
          field_name: "Máy tính", match: 80, majors_count: 1, majors: [major],
        }], all_majors: [major] },
      } })
    } else if (path.includes("/taxonomy/majors")) {
      await route.fulfill({ json: [] })
    } else {
      await route.fulfill({ json: null })
    }
  })
  await page.goto("/dashboard")
  await expect(page.getByText("Lĩnh vực để tìm hiểu", { exact: true })).toBeVisible()
  return { requests, profileWrites }
}

for (const profile of [
  { grade_level: "Lớp 10", gender: "Nam", grade: /lớp 10/i },
  { grade_level: "Lớp 12", gender: "Nữ", grade: /lớp 12/i },
]) {
  test(`saved profile ${profile.grade_level} explains grade-aware recommendations without gender selectors`, async ({ page }) => {
    const { requests, profileWrites } = await mockProfileDashboard(page, profile)
    expect(requests.length).toBeGreaterThan(0)
    for (const payload of requests) {
      expect(payload.grade_level).toBe(profile.grade_level)
      expect(payload.gender).toBeUndefined()
    }
    for (const name of ["Lớp 10", "Lớp 11", "Lớp 12", "Đã tốt nghiệp", "Nam", "Nữ", "Khác"]) {
      await expect(page.getByRole("button", { name, exact: true })).toHaveCount(0)
    }
    const banner = page.getByTestId("profile-recommendation-context")
    await expect(banner).toContainText(profile.grade)
    await expect(banner).toContainText(/Sở thích/)
    await expect(banner).toContainText(/Học lực/)
    expect(profileWrites).toEqual([])
  })
}

test("missing grade_level prompts profile completion without inventing a grade", async ({ page }) => {
  const { requests, profileWrites } = await mockProfileDashboard(page, {})
  expect(requests.length).toBeGreaterThan(0)
  for (const payload of requests) {
    expect(payload.grade_level).toBeUndefined()
    expect(payload.gender).toBeUndefined()
  }
  const banner = page.getByTestId("profile-recommendation-context")
  await expect(banner).toContainText(/cập nhật|chưa có khối lớp/i)
  await expect(banner).not.toContainText(/đang học lớp 12/i)
  for (const name of ["Lớp 10", "Lớp 11", "Lớp 12", "Nam", "Nữ", "Khác"]) {
    await expect(page.getByRole("button", { name, exact: true })).toHaveCount(0)
  }
  expect(profileWrites).toEqual([])
})
