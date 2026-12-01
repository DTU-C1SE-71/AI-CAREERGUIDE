import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { createRequire } from "node:module"
import path from "node:path"
import vm from "node:vm"
import { fileURLToPath } from "node:url"
import React from "react"
import { renderToStaticMarkup } from "react-dom/server"
import ts from "typescript"

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const frontendRoot = path.resolve(__dirname, "..")
const componentPath = path.join(frontendRoot, "src/components/common/AIDisclaimerNote.tsx")

interface LoadedDisclaimerModule {
  AIDisclaimerNote: React.ComponentType<{
    variant: "chat" | "recommendation" | "admin"
    compact?: boolean
    className?: string
  }>
}

function loadDisclaimerModule(): LoadedDisclaimerModule {
  const source = readFileSync(componentPath, "utf8")
  const { outputText } = ts.transpileModule(source, {
    fileName: componentPath,
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2023,
      jsx: ts.JsxEmit.ReactJSX,
      esModuleInterop: true,
    },
  })
  const cjsRequire = createRequire(componentPath)
  const moduleObj = { exports: {} as LoadedDisclaimerModule }
  const wrapped = new vm.Script(
    `(function(exports, require, module, __filename, __dirname) {\n${outputText}\n})`,
    { filename: componentPath },
  ).runInThisContext() as (
    exports: LoadedDisclaimerModule,
    require: NodeRequire,
    module: { exports: LoadedDisclaimerModule },
    __filename: string,
    __dirname: string,
  ) => void
  wrapped(moduleObj.exports, cjsRequire, moduleObj, componentPath, path.dirname(componentPath))
  return moduleObj.exports
}

const EXPECTED_TEXTS = {
  chat: "Lưu ý: Phản hồi của trợ lý AI Navi chỉ mang tính chất tham khảo, không thay thế tư vấn tuyển sinh chính thức của nhà trường hoặc Bộ GD&ĐT. Học sinh cần đối chiếu thông tin tuyển sinh mới nhất trước khi quyết định.",
  recommendation:
    "Lưu ý: Kết quả phân tích và gợi ý từ AI chỉ mang tính chất tham khảo định hướng, không thay thế kết quả xét tuyển thực tế, tư vấn hướng nghiệp chuyên sâu hay chẩn đoán tâm lý.",
  admin:
    "Lưu ý: Nội dung do AI tổng hợp chỉ mang tính gợi ý đầu vào, bắt buộc cần Quản trị viên kiểm chứng nguồn tin chính thống trước khi phê duyệt xuất bản.",
} as const

test("AIDisclaimerNote renders all 3 variants with role='note', subtle icon, and exact copy", () => {
  const { AIDisclaimerNote } = loadDisclaimerModule()

  for (const variant of ["chat", "recommendation", "admin"] as const) {
    const html = renderToStaticMarkup(React.createElement(AIDisclaimerNote, { variant }))
    assert.match(html, /role="note"/)
    assert.match(html, new RegExp(`data-ai-disclaimer="${variant}"`))
    assert.match(html, /\btext-xs\b/)
    assert.match(html, /\btext-slate-500\b/)
    assert.match(html, /<svg[^>]*aria-hidden="true"/)
    // Unescape HTML entities (&amp;) before exact text check
    const plainText = html.replace(/<[^>]+>/g, "").replaceAll("&amp;", "&")
    assert.equal(plainText, EXPECTED_TEXTS[variant])
  }
})

test("AIDisclaimerNote supports compact and custom className props", () => {
  const { AIDisclaimerNote } = loadDisclaimerModule()
  const compactHtml = renderToStaticMarkup(
    React.createElement(AIDisclaimerNote, {
      variant: "chat",
      compact: true,
      className: "mt-2 px-1",
    }),
  )
  assert.match(compactHtml, /role="note"/)
  assert.match(compactHtml, /\btext-xs\b/)
  assert.match(compactHtml, /\btext-slate-500\b/)
  assert.match(compactHtml, /\bmt-2 px-1\b/)
  assert.doesNotMatch(compactHtml, /bg-sky-50\/55/)
})

test("AI surfaces integrate exactly one AIDisclaimerNote per screen without stacking", () => {
  const expectedPlacements = [
    { file: "src/pages/AIChatAdvisor.tsx", variant: "chat" },
    { file: "src/pages/Dashboard.tsx", variant: "recommendation" },
    { file: "src/pages/MajorDetail.tsx", variant: "recommendation" },
    { file: "src/pages/AdminHITLDashboard.tsx", variant: "admin" },
    { file: "src/components/admin/TrendAgentPanel.tsx", variant: "admin" },
  ]

  for (const { file, variant } of expectedPlacements) {
    const content = readFileSync(path.join(frontendRoot, file), "utf8")
    const matches = content.match(/<AIDisclaimerNote\b[^>]*>/g) ?? []
    assert.equal(matches.length, 1, `${file} should render exactly 1 AIDisclaimerNote`)
    assert.match(matches[0], new RegExp(`variant="${variant}"`))
  }

  const excludedFiles = [
    "src/components/layout/Footer.tsx",
    "src/components/xai/ExplanationBox.tsx",
    "src/components/xai/GapAnalysisCard.tsx",
    "src/components/xai/SkillAnalysisCard.tsx",
    "src/components/xai/AspirationAlignmentCard.tsx",
    "src/components/xai/TwoTierFunnelRecommendation.tsx",
    "src/components/admin/LLMConnectionPanel.tsx",
  ]

  for (const file of excludedFiles) {
    const content = readFileSync(path.join(frontendRoot, file), "utf8")
    assert.doesNotMatch(
      content,
      /<AIDisclaimerNote\b/,
      `${file} must not duplicate AIDisclaimerNote`,
    )
  }
})
