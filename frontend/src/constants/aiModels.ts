export interface AIModelChoice {
  id: string
  label: string
  symbol: "sol" | "astra"
  badges: string[]
  description: string
}

/** Danh mục model Free trên xKiro và mô tả hiển thị khi Admin bấm chọn trên trang cấu hình AI. */
export const AI_MODEL_CHOICES: readonly AIModelChoice[] = [
  {
    id: "cohere/command-a",
    label: "Command A",
    symbol: "sol",
    badges: ["Free", "288K context", "8K output", "Tools", "Trả lời thẳng"],
    description:
      "Model Free khuyến nghị mặc định cho Chat Navi và phân tích kỹ năng/nguyện vọng. Không tốn thời gian suy luận ẩn nên phản hồi nhanh, ổn định và hạn chế lỗi JSON/timeout.",
  },
  {
    id: "cohere/command-a-plus",
    label: "Command A+",
    symbol: "astra",
    badges: ["Free", "436K context", "64K output", "Vision", "Tools", "Reasoning"],
    description:
      "Model Free có cửa sổ ngữ cảnh lớn nhất (436K), xử lý tiếng Việt và tài liệu RAG dài rất tốt. Hợp cho tác vụ phân tích chuyên sâu nhiều dữ liệu.",
  },
  {
    id: "sensenova/sensenova-6.8-flash-lite",
    label: "SenseNova 6.8 Flash-Lite",
    symbol: "astra",
    badges: ["Free", "262K context", "64K output", "Vision", "Tools", "Reasoning"],
    description:
      "Model Free hỗ trợ đầy đủ các mức reasoning_effort (none/low/medium/high) cùng Vision và output 64K, phù hợp khi cần linh hoạt mức độ lập luận.",
  },
  {
    id: "cohere/command-a-vision",
    label: "Command A Vision",
    symbol: "sol",
    badges: ["Free", "128K context", "8K output", "Vision", "Trả lời thẳng"],
    description:
      "Model Vision Free ổn định của Cohere dùng cho xử lý ảnh và các tác vụ đa phương thức.",
  },
  {
    id: "cohere/command-a-reasoning",
    label: "Command A Reasoning",
    symbol: "astra",
    badges: ["Free", "288K context", "32K output", "Tools", "Reasoning"],
    description:
      "Model Free chuyên sâu về lập luận và so sánh logic, phù hợp đánh giá nguyện vọng nghề nghiệp và giải thích XAI chi tiết.",
  },
] as const
