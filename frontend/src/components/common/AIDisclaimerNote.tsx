import { Info } from "lucide-react"

export type AIDisclaimerVariant = "chat" | "recommendation" | "admin"

const AI_DISCLAIMER_TEXT: Record<AIDisclaimerVariant, string> = {
  chat: "Lưu ý: Phản hồi của trợ lý AI Navi chỉ mang tính chất tham khảo, không thay thế tư vấn tuyển sinh chính thức của nhà trường hoặc Bộ GD&ĐT. Học sinh cần đối chiếu thông tin tuyển sinh mới nhất trước khi quyết định.",
  recommendation:
    "Lưu ý: Kết quả phân tích và gợi ý từ AI chỉ mang tính chất tham khảo định hướng, không thay thế kết quả xét tuyển thực tế, tư vấn hướng nghiệp chuyên sâu hay chẩn đoán tâm lý.",
  admin:
    "Lưu ý: Nội dung do AI tổng hợp chỉ mang tính gợi ý đầu vào, bắt buộc cần Quản trị viên kiểm chứng nguồn tin chính thống trước khi phê duyệt xuất bản.",
}

export interface AIDisclaimerNoteProps {
  variant: AIDisclaimerVariant
  compact?: boolean
  className?: string
}

/**
 * Subtle, non-intrusive AI disclaimer note rendered across Navi Chat,
 * student XAI recommendations, and admin HITL/Trend Agent workspaces.
 */
export function AIDisclaimerNote({
  variant,
  compact = false,
  className = "",
}: AIDisclaimerNoteProps) {
  const layoutClass = compact
    ? "gap-1.5 leading-snug"
    : "gap-2 rounded-xl border border-sky-200/75 bg-sky-50/55 px-3.5 py-2.5 leading-relaxed"

  return (
    <div
      role="note"
      data-ai-disclaimer={variant}
      className={`flex items-start text-xs text-slate-500 ${layoutClass} ${className}`.trim()}
    >
      <Info
        size={compact ? 13 : 14}
        aria-hidden="true"
        className="mt-0.5 shrink-0 text-sky-600/80"
      />
      <p className="min-w-0">{AI_DISCLAIMER_TEXT[variant]}</p>
    </div>
  )
}
