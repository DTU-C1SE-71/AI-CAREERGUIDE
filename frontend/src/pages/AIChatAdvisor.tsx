import { AnimatePresence, motion } from "framer-motion"
import {
  ArrowUp,
  BotMessageSquare,
  Brain,
  Check,
  ChevronDown,
  Clock,
  Compass,
  GraduationCap,
  History,
  Info,
  LoaderCircle,
  Lock,
  LogIn,
  Maximize2,
  MessageSquare,
  Minimize2,
  Paperclip,
  Search,
  Sparkles,
  Square,
  SquarePen,
  Trash2,
  User,
  X,
} from "lucide-react"
import { type FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react"
import Markdown from "react-markdown"
import { useNavigate } from "react-router-dom"
import remarkGfm from "remark-gfm"
import { useSelectedAssessment } from "../hooks/useSelectedAssessment"
import { useAIConnection } from "../context/AIConnectionContext"
import { useAuth } from "../context/AuthContext"
import { buildEvaluateProfilePayload } from "../utils/assessmentPayload"
import {
  activeChatStorageKey,
  parsePersistedActiveChat,
  serializePersistedActiveChat,
} from "../utils/chatSessionState"
import { MOET_435_MAJORS } from "../data/moetMajors435"
import { AIDisclaimerNote } from "../components/common/AIDisclaimerNote"
import { ApiError, apiStreamFetch, requestJSON } from "../services/api"

interface AIChatAdvisorProps {
  open: boolean
  onClose: () => void
}

type ReasoningEffort = "auto" | "low" | "medium" | "high" | "extra_high"
type ResponseLengthMode = "short" | "medium" | "detailed" | "extra_high"

interface AdvisorMessage {
  id: string
  role: "assistant" | "user"
  content: string
  source?: "verified_guidance" | "offline_guidance"
  lengthMode?: ResponseLengthMode
  createdAt?: string
}

interface ChatSessionItem {
  id: string
  title: string
  major_code?: string | null
  message_count: number
  last_message_preview: string
  created_at: string
  updated_at: string
  localMessages?: AdvisorMessage[]
}

interface ChatSessionDetailResponse {
  id: string
  title: string
  major_code?: string | null
  created_at: string
  updated_at: string
  messages: Array<{
    id: string
    role: "user" | "assistant"
    content: string
    response_source?: string | null
    created_at: string
  }>
}

const CHAT_TIMEOUT_MS = 330_000
const GUEST_CHAT_HISTORY_KEY = "career-guide:chat-history:guest"
const MAX_GUEST_SESSIONS = 20
const MAX_GUEST_MESSAGES = 40

const EFFORT_OPTIONS: Array<{
  value: ReasoningEffort
  label: string
}> = [
  { value: "auto", label: "Tự động" },
  { value: "low", label: "Thấp" },
  { value: "medium", label: "Trung bình" },
  { value: "high", label: "Cao" },
  { value: "extra_high", label: "Rất cao" },
]

const LENGTH_MODE_LABELS: Record<ResponseLengthMode, string> = {
  short: "Thấp",
  medium: "Trung bình",
  detailed: "Cao",
  extra_high: "Rất cao",
}

function normalizeSearchText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "d")
    .toLowerCase()
    .trim()
}

const initialMessages: AdvisorMessage[] = [
  {
    id: "welcome",
    role: "assistant",
    content: `### Chào bạn, mình là Trợ lý Cố vấn AI

Bạn cần tư vấn về ngành học, điểm số, sở thích, bài học THPT hay lộ trình học tập cứ hỏi mình nhé.`,
  },
]

const quickPrompts = [
  "Cách dùng AI CareerGuide",
  "Hồ sơ còn thiếu gì?",
  "So sánh CNTT & AI",
  "Ngành ATTT học gì?",
]

const unavailableReply =
  "Mình chưa nhận được phản hồi tư vấn lúc này. Bạn kiểm tra lại kết nối rồi gửi lại câu hỏi cho mình nhé."

function makePreview(text: string): string {
  const clean = text.replace(/[#*`>_]/g, "").replace(/\s+/g, " ").trim()
  return clean.length > 110 ? `${clean.slice(0, 107).trimEnd()}...` : clean
}

function makeTitle(text: string): string {
  const clean = text.replace(/\s+/g, " ").trim()
  if (!clean) return "Cuộc trò chuyện hướng nghiệp"
  return clean.length > 80 ? `${clean.slice(0, 77).trimEnd()}...` : clean
}

function formatSessionTime(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ""
  const now = new Date()
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate()
  if (sameDay) {
    return date.toLocaleTimeString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
    })
  }
  return date.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" })
}

function readGuestSessions(): ChatSessionItem[] {
  try {
    const raw = localStorage.getItem(GUEST_CHAT_HISTORY_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeGuestSessions(sessions: ChatSessionItem[]) {
  try {
    const bounded = sessions.slice(0, MAX_GUEST_SESSIONS).map((s) => ({
      ...s,
      localMessages: s.localMessages?.slice(-MAX_GUEST_MESSAGES),
    }))
    localStorage.setItem(GUEST_CHAT_HISTORY_KEY, JSON.stringify(bounded))
  } catch {
    // Ignore storage quota errors for guest cache
  }
}

function mapResponseSource(
  source?: string | null,
): AdvisorMessage["source"] {
  if (source === "offline_guidance") return "offline_guidance"
  if (source === "verified_guidance") return "verified_guidance"
  return undefined
}

export function AIChatAdvisor({ open, onClose }: AIChatAdvisorProps) {
  const navigate = useNavigate()
  const assessment = useSelectedAssessment()
  const { user, token } = useAuth()
  const isAuthenticated = Boolean(user && token)
  const accountKey = isAuthenticated ? `u:${user?.id || user?.email}` : "guest"
  const prevAccountKeyRef = useRef(accountKey)

  const initialPersisted = useMemo(() => {
    try {
      return parsePersistedActiveChat(
        window.sessionStorage.getItem(activeChatStorageKey(accountKey)),
      )
    } catch {
      return null
    }
    // Hydrate once at mount for the mounted login session
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const [messages, setMessages] = useState<AdvisorMessage[]>(
    () => initialPersisted?.messages || initialMessages,
  )
  const [input, setInput] = useState("")
  const [typing, setTyping] = useState(false)
  const [streamingMsgId, setStreamingMsgId] = useState<string | null>(null)
  const [fullscreen, setFullscreen] = useState(false)
  const [context, setContext] = useState(() => initialPersisted?.context || "")
  const [effort, setEffort] = useState<ReasoningEffort>(
    () => initialPersisted?.effort || "auto",
  )
  const [effortMenuOpen, setEffortMenuOpen] = useState(false)
  const [effortInfoOpen, setEffortInfoOpen] = useState(false)

  const [historyOpen, setHistoryOpen] = useState(false)
  const [sessions, setSessions] = useState<ChatSessionItem[]>(() =>
    isAuthenticated ? [] : readGuestSessions(),
  )
  const [sessionsLoading, setSessionsLoading] = useState(false)
  const [loadingSessionId, setLoadingSessionId] = useState<string | null>(null)
  const [activeSessionId, setActiveSessionId] = useState<string | null>(
    () => initialPersisted?.sessionId || null,
  )
  const [confirmClearAll, setConfirmClearAll] = useState(false)
  const [majorMenuOpen, setMajorMenuOpen] = useState(false)
  const [majorSearch, setMajorSearch] = useState("")

  const requestVersion = useRef(0)
  const activeRequest = useRef<AbortController | null>(null)
  const chatBusy = useRef(false)
  const messageSequence = useRef(1)
  const endRef = useRef<HTMLDivElement | null>(null)
  const inputRef = useRef<HTMLTextAreaElement | null>(null)
  const effortMenuRef = useRef<HTMLDivElement | null>(null)
  const majorMenuRef = useRef<HTMLDivElement | null>(null)
  const majorSearchInputRef = useRef<HTMLInputElement | null>(null)

  const focusInput = useCallback(() => {
    window.requestAnimationFrame(() => {
      inputRef.current?.focus({ preventScroll: true })
    })
  }, [])

  const [activePrompts, setActivePrompts] = useState<string[]>(
    () => initialPersisted?.activePrompts || quickPrompts,
  )
  const { connection, checkConnection, markOffline } = useAIConnection()

  const loadSessions = useCallback(async () => {
    if (!isAuthenticated) {
      setSessions(readGuestSessions())
      return
    }
    setSessionsLoading(true)
    try {
      const data = await requestJSON<ChatSessionItem[]>(
        "/rag-governance/chat/sessions",
        { method: "GET" },
        20_000,
      )
      setSessions(Array.isArray(data) ? data : [])
    } catch {
      // Keep current list on transient failure
    } finally {
      setSessionsLoading(false)
    }
  }, [isAuthenticated])

  // Clear and switch active thread only when changing account (login / logout / switch user),
  // preserving conversation across closing/reopening chat, page transitions, and reloads.
  useEffect(() => {
    if (prevAccountKeyRef.current === accountKey) {
      return
    }
    const previousKey = prevAccountKeyRef.current
    prevAccountKeyRef.current = accountKey
    try {
      window.sessionStorage.removeItem(activeChatStorageKey(previousKey))
    } catch {
      // Ignore storage errors
    }

    requestVersion.current += 1
    activeRequest.current?.abort()
    chatBusy.current = false
    setInput("")
    setTyping(false)
    setConfirmClearAll(false)

    let restored = null
    try {
      restored = parsePersistedActiveChat(
        window.sessionStorage.getItem(activeChatStorageKey(accountKey)),
      )
    } catch {
      restored = null
    }
    setActiveSessionId(restored?.sessionId || null)
    setMessages(restored?.messages || initialMessages)
    setContext(restored?.context || "")
    setEffort(restored?.effort || "auto")
    setActivePrompts(restored?.activePrompts || quickPrompts)
    setSessions(isAuthenticated ? [] : readGuestSessions())
  }, [accountKey, isAuthenticated])

  useEffect(() => {
    const handleLogout = () => {
      try {
        window.sessionStorage.removeItem(activeChatStorageKey(accountKey))
      } catch {
        // Ignore storage errors
      }
      requestVersion.current += 1
      activeRequest.current?.abort()
      chatBusy.current = false
      setActiveSessionId(null)
      setMessages(initialMessages)
      setContext("")
      setEffort("auto")
      setActivePrompts(quickPrompts)
      setInput("")
      setTyping(false)
      setConfirmClearAll(false)
    }
    window.addEventListener("career-guide:logout", handleLogout)
    return () => {
      window.removeEventListener("career-guide:logout", handleLogout)
    }
  }, [accountKey])

  useEffect(() => {
    const isDefaultEmpty =
      activeSessionId === null &&
      context === "" &&
      effort === "auto" &&
      messages.length === 1 &&
      messages[0]?.id === "welcome"
    try {
      const storageKey = activeChatStorageKey(accountKey)
      if (isDefaultEmpty) {
        window.sessionStorage.removeItem(storageKey)
      } else {
        window.sessionStorage.setItem(
          storageKey,
          serializePersistedActiveChat({
            sessionId: activeSessionId,
            messages,
            context,
            effort,
            activePrompts,
          }),
        )
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [accountKey, activeSessionId, messages, context, effort, activePrompts])

  useEffect(() => {
    return () => {
      requestVersion.current += 1
      activeRequest.current?.abort()
      chatBusy.current = false
    }
  }, [])

  useEffect(() => {
    if (!open) return
    const timer = window.setTimeout(() => {
      void loadSessions()
    }, 0)
    return () => {
      window.clearTimeout(timer)
    }
  }, [open, loadSessions])

  useEffect(() => {
    const el = inputRef.current
    if (!el) return
    el.style.height = "auto"
    el.style.height = `${Math.min(el.scrollHeight, 112)}px`
  }, [input])

  useEffect(() => {
    if (open && !typing) {
      focusInput()
    }
  }, [open, typing, focusInput])

  useEffect(() => {
    if (!effortMenuOpen) return
    const handlePointerDown = (event: MouseEvent) => {
      if (
        effortMenuRef.current &&
        !effortMenuRef.current.contains(event.target as Node)
      ) {
        setEffortMenuOpen(false)
        setEffortInfoOpen(false)
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setEffortMenuOpen(false)
        setEffortInfoOpen(false)
      }
    }
    document.addEventListener("mousedown", handlePointerDown)
    document.addEventListener("keydown", handleKeyDown)
    return () => {
      document.removeEventListener("mousedown", handlePointerDown)
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [effortMenuOpen])

  const selectedMajor = useMemo(
    () => MOET_435_MAJORS.find((m) => m.major_code === context) || null,
    [context],
  )

  const filteredMajors = useMemo(() => {
    const query = normalizeSearchText(majorSearch)
    if (!query) return MOET_435_MAJORS
    return MOET_435_MAJORS.filter((major) => {
      const name = normalizeSearchText(major.name_vi)
      const category = normalizeSearchText(major.category)
      const code = major.major_code.toLowerCase()
      return name.includes(query) || category.includes(query) || code.includes(query)
    })
  }, [majorSearch])

  useEffect(() => {
    if (!open) {
      setMajorMenuOpen(false)
      setMajorSearch("")
    }
  }, [open])

  useEffect(() => {
    if (!majorMenuOpen) return
    const frameId = window.requestAnimationFrame(() => {
      majorSearchInputRef.current?.focus({ preventScroll: true })
    })
    const handlePointerDown = (event: MouseEvent) => {
      if (
        majorMenuRef.current &&
        !majorMenuRef.current.contains(event.target as Node)
      ) {
        setMajorMenuOpen(false)
        setMajorSearch("")
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMajorMenuOpen(false)
        setMajorSearch("")
      }
    }
    document.addEventListener("mousedown", handlePointerDown)
    document.addEventListener("keydown", handleKeyDown)
    return () => {
      window.cancelAnimationFrame(frameId)
      document.removeEventListener("mousedown", handlePointerDown)
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [majorMenuOpen])

  const startNewChat = () => {
    try {
      window.sessionStorage.removeItem(activeChatStorageKey(accountKey))
    } catch {
      // Ignore storage errors
    }
    requestVersion.current += 1
    activeRequest.current?.abort()
    chatBusy.current = false
    setActiveSessionId(null)
    setMessages(initialMessages)
    setActivePrompts(quickPrompts)
    setInput("")
    setTyping(false)
    setConfirmClearAll(false)
    if (!fullscreen) setHistoryOpen(false)
    focusInput()
  }

  const changeTopic = (code: string) => {
    setContext(code)
  }

  const handleSelectMajor = (code: string) => {
    changeTopic(code)
    setMajorMenuOpen(false)
    setMajorSearch("")
  }

  const selectSession = async (session: ChatSessionItem) => {
    if (loadingSessionId === session.id) return
    requestVersion.current += 1
    activeRequest.current?.abort()
    chatBusy.current = false
    setTyping(false)
    setConfirmClearAll(false)

    if (!isAuthenticated) {
      setActiveSessionId(session.id)
      setContext(session.major_code || "")
      setMessages(
        session.localMessages && session.localMessages.length > 0
          ? session.localMessages
          : initialMessages,
      )
      if (!fullscreen) setHistoryOpen(false)
      focusInput()
      return
    }

    setLoadingSessionId(session.id)
    try {
      const detail = await requestJSON<ChatSessionDetailResponse>(
        `/rag-governance/chat/sessions/${session.id}`,
        { method: "GET" },
        20_000,
      )
      setActiveSessionId(detail.id)
      setContext(detail.major_code || "")
      const loaded: AdvisorMessage[] = detail.messages.map((m) => ({
        id: m.id,
        role: m.role,
        content: m.content,
        source: mapResponseSource(m.response_source),
        createdAt: m.created_at,
      }))
      setMessages(loaded.length > 0 ? loaded : initialMessages)
      if (!fullscreen) setHistoryOpen(false)
      focusInput()
    } catch {
      // Keep current state if loading failed
    } finally {
      setLoadingSessionId(null)
    }
  }

  const deleteSession = async (sessionId: string) => {
    if (!isAuthenticated) {
      const next = sessions.filter((s) => s.id !== sessionId)
      setSessions(next)
      writeGuestSessions(next)
      if (activeSessionId === sessionId) startNewChat()
      return
    }
    try {
      await requestJSON<void>(
        `/rag-governance/chat/sessions/${sessionId}`,
        { method: "DELETE" },
        20_000,
      )
      setSessions((prev) => prev.filter((s) => s.id !== sessionId))
      if (activeSessionId === sessionId) startNewChat()
    } catch {
      // Ignore transient error
    }
  }

  const clearAllSessions = async () => {
    setConfirmClearAll(false)
    if (!isAuthenticated) {
      setSessions([])
      localStorage.removeItem(GUEST_CHAT_HISTORY_KEY)
      startNewChat()
      return
    }
    try {
      await requestJSON<{ deleted: number }>(
        "/rag-governance/chat/sessions",
        { method: "DELETE" },
        20_000,
      )
      setSessions([])
      startNewChat()
    } catch {
      // Ignore transient error
    }
  }

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages, typing])

  const send = async (text: string) => {
    const trimmed = text.trim()
    if (
      !isAuthenticated ||
      !trimmed ||
      trimmed.length > 4000 ||
      typing ||
      chatBusy.current ||
      connection.state !== "online"
    ) {
      return
    }

    const nowIso = new Date().toISOString()
    const userMsg: AdvisorMessage = {
      id: `local-u-${++messageSequence.current}-${Date.now()}`,
      role: "user",
      content: trimmed,
      createdAt: nowIso,
    }
    const baseMessages =
      messages.length === 1 && messages[0].id === "welcome" ? [] : messages
    const nextWithUser = [...messages, userMsg]
    setMessages(nextWithUser)
    setInput("")
    setTyping(true)
    setStreamingMsgId(null)
    chatBusy.current = true
    focusInput()
    const version = ++requestVersion.current
    const controller = new AbortController()
    activeRequest.current = controller

    type ChatTurnPayload = {
      reply: string
      suggested_followups?: string[]
      context_major_code?: string | null
      session_id?: string | null
      session_title?: string | null
      response_length_mode?: ResponseLengthMode | null
      is_ai_generated: boolean
      is_fallback: boolean
      response_source?: string
      connection_available: boolean
      connection_revision?: string | null
      connection_checked_at?: string | null
    }

    const assistantMsgId = `local-a-${++messageSequence.current}-${Date.now()}`
    let streamedText = ""

    try {
      const history = baseMessages.slice(-10).map((m) => ({
        role: m.role,
        content: m.content.slice(0, 4000),
      }))

      const requestPayload = {
        ...buildEvaluateProfilePayload(assessment),
        message: trimmed,
        major_code: context || null,
        session_id: isAuthenticated ? activeSessionId : null,
        history,
        connection_revision: connection.revisionToken,
        response_length: effort,
      }

      let response: ChatTurnPayload | null = null
      const streamRes = await apiStreamFetch(
        "/rag-governance/chat/stream",
        {
          method: "POST",
          signal: controller.signal,
          body: JSON.stringify(requestPayload),
        },
        CHAT_TIMEOUT_MS,
      )

      if (streamRes.status === 404 || streamRes.status === 405 || !streamRes.body) {
        response = await requestJSON<ChatTurnPayload>(
          "/rag-governance/chat",
          {
            method: "POST",
            signal: controller.signal,
            body: JSON.stringify(requestPayload),
          },
          CHAT_TIMEOUT_MS,
        )
      } else if (!streamRes.ok) {
        const errData = await streamRes.json().catch(() => null)
        const detail = errData && typeof errData === "object" && "detail" in errData ? errData.detail : null
        const msg =
          typeof detail === "string"
            ? detail
            : detail && typeof detail === "object" && "message" in detail
              ? String(detail.message)
              : `Không thể hoàn tất yêu cầu (HTTP ${streamRes.status}).`
        throw new ApiError(msg, streamRes.status, `HTTP_${streamRes.status}`)
      } else {
        const reader = streamRes.body.getReader()
        const decoder = new TextDecoder("utf-8")
        let buffer = ""

        const processFrame = (frame: string) => {
          const lines = frame.split(/\r?\n/)
          const dataLines: string[] = []
          for (const line of lines) {
            if (line.startsWith("data:")) {
              dataLines.push(line.slice(5).trimStart())
            }
          }
          if (dataLines.length === 0) return
          const rawJson = dataLines.join("\n").trim()
          if (!rawJson || rawJson === "[DONE]") return
          let parsed: { type?: string; content?: string; data?: ChatTurnPayload; status?: number; message?: string }
          try {
            parsed = JSON.parse(rawJson)
          } catch {
            return
          }
          if (parsed.type === "delta" && typeof parsed.content === "string" && parsed.content) {
            streamedText += parsed.content
            const currentText = streamedText
            setStreamingMsgId(assistantMsgId)
            setMessages((prev) => {
              const exists = prev.some((m) => m.id === assistantMsgId)
              if (exists) {
                return prev.map((m) =>
                  m.id === assistantMsgId ? { ...m, content: currentText } : m,
                )
              }
              return [
                ...prev,
                {
                  id: assistantMsgId,
                  role: "assistant",
                  content: currentText,
                  createdAt: new Date().toISOString(),
                },
              ]
            })
          } else if (parsed.type === "done" && parsed.data) {
            response = parsed.data
          } else if (parsed.type === "error") {
            throw new ApiError(
              parsed.message || "Đã xảy ra lỗi khi truyền phản hồi AI.",
              parsed.status || 500,
            )
          }
        }

        while (true) {
          const { done, value } = await reader.read()
          if (version !== requestVersion.current || controller.signal.aborted) {
            try {
              await reader.cancel()
            } catch {
              // ignore cancel error
            }
            return
          }
          if (value) {
            buffer += decoder.decode(value, { stream: !done })
            const frames = buffer.split(/\r?\n\r?\n/)
            buffer = frames.pop() ?? ""
            for (const frame of frames) {
              processFrame(frame)
            }
          }
          if (done) {
            buffer += decoder.decode()
            if (buffer.trim()) {
              processFrame(buffer)
            }
            break
          }
        }
      }

      if (version !== requestVersion.current || controller.signal.aborted) {
        return
      }
      const finalReply = response?.reply?.trim() || streamedText.trim()
      if (!finalReply) {
        throw new Error("Missing guidance response")
      }
      const nextMajorCode = response?.context_major_code || context || ""
      setContext(nextMajorCode)
      if (
        response &&
        !response.connection_available &&
        (response.is_ai_generated || response.is_fallback)
      ) {
        markOffline("Mình chưa nhận được phản hồi AI. Bạn kiểm tra lại kết nối nhé.")
      }

      if (
        response?.suggested_followups &&
        response.suggested_followups.length > 0
      ) {
        setActivePrompts(response.suggested_followups.slice(0, 3))
      }

      const replyIso = new Date().toISOString()
      const assistantMsg: AdvisorMessage = {
        id: assistantMsgId,
        role: "assistant",
        content: finalReply,
        source: response?.is_fallback
          ? "offline_guidance"
          : response && !response.is_ai_generated
            ? "verified_guidance"
            : undefined,
        lengthMode: response?.response_length_mode || undefined,
        createdAt: replyIso,
      }
      const finalMessages = [...nextWithUser, assistantMsg]
      setMessages(finalMessages)
      setStreamingMsgId(null)

      // Update session history immediately
      if (isAuthenticated && response?.session_id) {
        const sid = response.session_id
        setActiveSessionId(sid)
        setSessions((prev) => {
          const existing = prev.find((s) => s.id === sid)
          const updatedItem: ChatSessionItem = {
            id: sid,
            title:
              response?.session_title ||
              existing?.title ||
              makeTitle(trimmed),
            major_code: nextMajorCode || existing?.major_code || null,
            message_count: (existing?.message_count || 0) + 2,
            last_message_preview: makePreview(finalReply),
            created_at: existing?.created_at || nowIso,
            updated_at: replyIso,
          }
          return [updatedItem, ...prev.filter((s) => s.id !== sid)]
        })
      }
    } catch (error) {
      if (version !== requestVersion.current || controller.signal.aborted) {
        return
      }
      if (error instanceof ApiError && error.status === 409) {
        markOffline(
          "Kết nối AI đã thay đổi. Bạn kiểm tra lại trước khi gửi câu hỏi tiếp theo nhé.",
        )
      } else {
        markOffline(unavailableReply)
      }
      if (!streamedText.trim()) {
        setMessages((prev) => [
          ...prev,
          {
            id: `local-err-${++messageSequence.current}-${Date.now()}`,
            role: "assistant",
            content: unavailableReply,
          },
        ])
      }
    } finally {
      if (version === requestVersion.current) {
        chatBusy.current = false
        setTyping(false)
        setStreamingMsgId(null)
      }
    }
  }

  const stopGeneration = () => {
    if (!typing && !chatBusy.current) return
    const hadStreamedContent = Boolean(streamingMsgId)
    requestVersion.current += 1
    activeRequest.current?.abort()
    activeRequest.current = null
    chatBusy.current = false
    setTyping(false)
    setStreamingMsgId(null)
    if (!hadStreamedContent) {
      setMessages((prev) => [
        ...prev,
        {
          id: `local-stop-${++messageSequence.current}-${Date.now()}`,
          role: "assistant",
          content:
            "Đã dừng trả lời câu hỏi này. Bạn có thể gửi câu hỏi mới bất cứ lúc nào nhé.",
        },
      ])
    }
    focusInput()
  }

  const connectionLabel =
    connection.state === "checking"
      ? "Đang kiểm tra"
      : connection.state === "online"
        ? "Đang hoạt động"
        : "Chưa kết nối"

  const attachStudentProfile = () => {
    const scores = assessment.scores || []
    const summary = scores
      .map((s) => `${s.subject}: ${s.score}đ`)
      .join(", ")
    setInput(
      (prev) =>
        `${prev ? `${prev} ` : ""}Điểm số của mình: ${summary || "chưa có điểm được nhập"}`,
    )
    focusInput()
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!isAuthenticated || typing || chatBusy.current || connection.state !== "online") return
    void send(input)
  }

  const currentEffortOption =
    EFFORT_OPTIONS.find((item) => item.value === effort) || EFFORT_OPTIONS[0]

  const historySidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-2 border-b border-slate-200/80 px-4 py-3">
        <div className="flex items-center gap-2">
          <History size={15} className="text-sky-600" />
          <h3 className="text-xs font-bold uppercase tracking-wide text-slate-700">
            Lịch sử ({sessions.length})
          </h3>
        </div>
        <button
          type="button"
          onClick={startNewChat}
          className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-sky-700"
        >
          <SquarePen size={12} />
          Chat mới
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-2.5">
        {sessionsLoading ? (
          <div className="flex items-center justify-center gap-2 py-8 text-xs text-slate-500">
            <LoaderCircle size={15} className="animate-spin text-sky-600" />
            <span>Đang tải lịch sử...</span>
          </div>
        ) : sessions.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-4 py-10 text-center">
            <span className="mb-2.5 grid size-10 place-items-center rounded-2xl bg-slate-100 text-slate-400">
              <MessageSquare size={18} />
            </span>
            <p className="text-xs font-semibold text-slate-600">
              Chưa có cuộc trò chuyện nào
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
              {isAuthenticated
                ? "Các cuộc trò chuyện của bạn sẽ tự động được lưu vào tài khoản."
                : "Các cuộc trò chuyện tạm được lưu trên trình duyệt này."}
            </p>
          </div>
        ) : (
          <div className="space-y-1.5">
            {sessions.map((session) => {
              const isActive = activeSessionId === session.id
              const isLoading = loadingSessionId === session.id
              return (
                <div
                  key={session.id}
                  onClick={() => void selectSession(session)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault()
                      void selectSession(session)
                    }
                  }}
                  className={`group relative flex cursor-pointer items-start justify-between gap-2 rounded-xl border p-2.5 transition ${
                    isActive
                      ? "border-sky-200 bg-sky-50/90 text-sky-950 shadow-2xs"
                      : "border-transparent bg-white/70 text-slate-700 hover:border-slate-200 hover:bg-white"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold leading-snug">
                      {session.title}
                    </p>
                    {session.last_message_preview && (
                      <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-500">
                        {session.last_message_preview}
                      </p>
                    )}
                    <div className="mt-1.5 flex items-center gap-2 text-[10px] font-medium text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Clock size={10} />
                        {formatSessionTime(session.updated_at)}
                      </span>
                      <span>·</span>
                      <span>{session.message_count} tin</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      void deleteSession(session.id)
                    }}
                    title="Xóa cuộc trò chuyện"
                    aria-label="Xóa cuộc trò chuyện"
                    className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg text-slate-400 opacity-70 transition hover:bg-rose-50 hover:text-rose-600 group-hover:opacity-100"
                  >
                    {isLoading ? (
                      <LoaderCircle size={13} className="animate-spin text-sky-600" />
                    ) : (
                      <Trash2 size={13} />
                    )}
                  </button>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {sessions.length > 0 && (
        <div className="border-t border-slate-200/80 p-2.5">
          {confirmClearAll ? (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-2 text-xs">
              <span className="font-semibold text-rose-800">Xóa tất cả?</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(false)}
                  className="rounded-lg px-2 py-1 text-[11px] font-semibold text-slate-600 hover:bg-white"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  onClick={() => void clearAllSessions()}
                  className="rounded-lg bg-rose-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-rose-700"
                >
                  Xóa hết
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmClearAll(true)}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
            >
              <Trash2 size={13} />
              Xóa toàn bộ lịch sử
            </button>
          )}
        </div>
      )}
    </div>
  )

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="fixed inset-0 z-[80] bg-slate-950/30 backdrop-blur-xs"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.section
            className={`glass-chat fixed z-[90] flex flex-col overflow-hidden ${
              fullscreen
                ? "inset-3 rounded-3xl"
                : "bottom-3 right-3 top-3 w-[min(760px,calc(100vw-24px))] rounded-3xl"
            }`}
            initial={{ opacity: 0, x: 80, scale: 0.98 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 80, scale: 0.98 }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
          >
            {/* Header */}
            <header className="relative z-20 border-b border-slate-200/80 bg-white/85 px-4 py-3 backdrop-blur-md sm:px-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="navi-glass-mark grid size-9 shrink-0 place-items-center rounded-2xl sm:size-10">
                    <BotMessageSquare size={20} strokeWidth={1.7} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex min-w-0 items-center gap-2">
                      <h2 className="truncate text-sm font-bold text-slate-900 sm:text-base">
                        Trợ lý Cố vấn AI
                      </h2>
                      <span
                        role="status"
                        aria-live="polite"
                        aria-label={connectionLabel}
                        title={connectionLabel}
                        className={`inline-block size-2.5 shrink-0 rounded-full ${
                          connection.state === "online"
                            ? "bg-emerald-500 ring-4 ring-emerald-500/20"
                            : connection.state === "checking"
                              ? "animate-pulse bg-slate-400 ring-4 ring-slate-400/20"
                              : "bg-rose-500 ring-4 ring-rose-500/20"
                        }`}
                      />
                    </div>
                    <p className="truncate text-[11px] font-medium text-slate-500">
                      Đồng hành cùng bạn về ngành học, bài học THPT &amp; lộ trình tương lai
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setHistoryOpen((v) => !v)}
                    title={
                      sessions.length > 0
                        ? `Lịch sử trò chuyện (${sessions.length})`
                        : "Lịch sử trò chuyện"
                    }
                    aria-label={
                      sessions.length > 0
                        ? `Lịch sử trò chuyện (${sessions.length})`
                        : "Lịch sử trò chuyện"
                    }
                    aria-pressed={historyOpen}
                    className={`sidebar-icon-button relative ${
                      historyOpen ? "!border-sky-300 !bg-sky-50 !text-sky-700" : ""
                    }`}
                  >
                    <History size={17} />
                    {sessions.length > 0 && (
                      <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-sky-600 px-1 text-[9px] font-bold leading-none text-white ring-2 ring-white">
                        {sessions.length > 99 ? "99+" : sessions.length}
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={startNewChat}
                    title="Cuộc trò chuyện mới"
                    aria-label="Cuộc trò chuyện mới"
                    className="sidebar-icon-button"
                  >
                    <SquarePen size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setFullscreen((v) => !v)}
                    className="sidebar-icon-button hidden sm:grid"
                    aria-label={fullscreen ? "Thu nhỏ" : "Toàn màn hình"}
                  >
                    {fullscreen ? (
                      <Minimize2 size={17} />
                    ) : (
                      <Maximize2 size={17} />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="sidebar-icon-button"
                    aria-label="Đóng chat"
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>

              {connection.state === "offline" && (
                <div
                  role="status"
                  className="mt-2.5 flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800"
                >
                  <span>{connection.message}</span>
                  <button
                    type="button"
                    onClick={() => void checkConnection({ force: true })}
                    className="inline-flex shrink-0 items-center gap-1.5 font-semibold underline underline-offset-2"
                    aria-label="Kiểm tra lại kết nối AI"
                  >
                    Kiểm tra lại
                  </button>
                </div>
              )}

              <div ref={majorMenuRef} className="relative mt-2.5">
                <div
                  className={`flex items-center rounded-2xl border transition-[border-color,background-color,box-shadow] duration-200 ${
                    majorMenuOpen
                      ? "border-sky-400 bg-white ring-4 ring-sky-500/10"
                      : "border-slate-200/90 bg-slate-50/75 hover:border-sky-300/80 hover:bg-white"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setMajorMenuOpen((v) => !v)}
                    aria-expanded={majorMenuOpen}
                    aria-haspopup="listbox"
                    aria-label="Chọn ngành tư vấn"
                    className="group flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 px-2.5 py-1.5 text-left"
                  >
                    <span
                      className={`grid size-7 shrink-0 place-items-center rounded-xl transition-colors ${
                        selectedMajor
                          ? "bg-sky-100/90 text-sky-600"
                          : "bg-white text-slate-500 shadow-xs ring-1 ring-slate-200/70 group-hover:text-sky-600"
                      }`}
                    >
                      {selectedMajor ? (
                        <GraduationCap size={15} />
                      ) : (
                        <Compass size={15} />
                      )}
                    </span>
                    <span className="flex min-w-0 flex-1 items-center gap-1.5 text-xs">
                      <span className="shrink-0 font-medium text-slate-500">
                        Ngành:
                      </span>
                      <span className="truncate font-bold text-slate-800">
                        {selectedMajor ? selectedMajor.name_vi : "Hướng nghiệp chung"}
                      </span>
                      {selectedMajor && (
                        <span className="hidden shrink-0 rounded-md bg-sky-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-sky-700 ring-1 ring-sky-200/80 sm:inline">
                          {selectedMajor.major_code}
                        </span>
                      )}
                    </span>
                    <ChevronDown
                      size={15}
                      className={`shrink-0 text-slate-400 transition-transform duration-200 ${
                        majorMenuOpen ? "rotate-180 text-sky-600" : "group-hover:text-slate-600"
                      }`}
                    />
                  </button>
                  {selectedMajor && (
                    <button
                      type="button"
                      onClick={() => handleSelectMajor("")}
                      title="Quay về Hướng nghiệp chung"
                      aria-label="Bỏ chọn ngành"
                      className="mr-1.5 grid size-6 shrink-0 cursor-pointer place-items-center rounded-lg text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700"
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>

                <AnimatePresence>
                  {majorMenuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -6, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -6, scale: 0.98 }}
                      transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                      className="absolute left-0 right-0 top-[calc(100%+8px)] z-30 overflow-hidden rounded-2xl border border-slate-200/90 bg-white/98 shadow-xl shadow-slate-900/12 backdrop-blur-md"
                    >
                      <div className="border-b border-slate-100 bg-slate-50/70 p-2">
                        <div className="flex items-center gap-2 rounded-xl border border-slate-200/90 bg-white px-2.5 py-1.5 focus-within:border-sky-400 focus-within:ring-2 focus-within:ring-sky-500/15">
                          <Search size={14} className="shrink-0 text-slate-400" />
                          <input
                            ref={majorSearchInputRef}
                            type="text"
                            value={majorSearch}
                            onChange={(e) => setMajorSearch(e.target.value)}
                            placeholder="Tìm tên ngành, mã 7 số hoặc lĩnh vực..."
                            aria-label="Tìm kiếm ngành đào tạo"
                            className="w-full min-w-0 bg-transparent text-xs text-slate-800 placeholder:text-slate-400 outline-none"
                          />
                          {majorSearch && (
                            <button
                              type="button"
                              onClick={() => setMajorSearch("")}
                              aria-label="Xóa từ khóa tìm kiếm"
                              className="grid size-5 shrink-0 cursor-pointer place-items-center rounded-md text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                            >
                              <X size={12} />
                            </button>
                          )}
                        </div>
                      </div>

                      <div role="listbox" aria-label="Danh sách ngành đào tạo" className="max-h-72 overflow-y-auto p-1.5">
                        {!majorSearch.trim() && (
                          <>
                            <button
                              type="button"
                              role="option"
                              aria-selected={context === ""}
                              onClick={() => handleSelectMajor("")}
                              className={`flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-xl px-2.5 py-2 text-left transition ${
                                context === ""
                                  ? "bg-sky-50 text-sky-900"
                                  : "text-slate-700 hover:bg-slate-50"
                              }`}
                            >
                              <span className="flex min-w-0 items-center gap-2.5">
                                <span
                                  className={`grid size-7 shrink-0 place-items-center rounded-lg ${
                                    context === ""
                                      ? "bg-sky-100 text-sky-600"
                                      : "bg-slate-100 text-slate-500"
                                  }`}
                                >
                                  <Compass size={14} />
                                </span>
                                <span className="min-w-0">
                                  <span className="block truncate text-xs font-bold">
                                    Hướng nghiệp chung
                                  </span>
                                  <span className="block truncate text-[11px] text-slate-500">
                                    Tư vấn tổng quát theo hồ sơ &amp; sở thích
                                  </span>
                                </span>
                              </span>
                              {context === "" && (
                                <Check size={15} className="shrink-0 text-sky-600" />
                              )}
                            </button>
                            <div className="my-1 border-t border-slate-100" />
                          </>
                        )}

                        {filteredMajors.length === 0 ? (
                          <div className="px-3 py-6 text-center text-xs text-slate-500">
                            Không tìm thấy ngành phù hợp với &ldquo;{majorSearch.trim()}&rdquo;.
                          </div>
                        ) : (
                          filteredMajors.map((major) => {
                            const active = context === major.major_code
                            return (
                              <button
                                key={major.major_code}
                                type="button"
                                role="option"
                                aria-selected={active}
                                onClick={() => handleSelectMajor(major.major_code)}
                                className={`flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-xl px-2.5 py-2 text-left transition ${
                                  active
                                    ? "bg-sky-50 text-sky-900"
                                    : "text-slate-700 hover:bg-slate-50"
                                }`}
                              >
                                <span className="min-w-0 flex-1">
                                  <span className="block truncate text-xs font-semibold">
                                    {major.name_vi}
                                  </span>
                                  <span className="block truncate text-[11px] text-slate-400">
                                    {major.category}
                                  </span>
                                </span>
                                <span className="flex shrink-0 items-center gap-1.5">
                                  <span
                                    className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                                      active
                                        ? "bg-sky-100 text-sky-700"
                                        : "bg-slate-100 text-slate-500"
                                    }`}
                                  >
                                    {major.major_code}
                                  </span>
                                  {active && (
                                    <Check size={15} className="shrink-0 text-sky-600" />
                                  )}
                                </span>
                              </button>
                            )
                          })
                        )}
                      </div>

                      <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-3 py-1.5 text-[11px] text-slate-400">
                        <span>
                          {majorSearch.trim()
                            ? `Hiển thị ${filteredMajors.length} / ${MOET_435_MAJORS.length} ngành`
                            : `${MOET_435_MAJORS.length} ngành đào tạo`}
                        </span>
                        <span>ESC để đóng</span>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </header>

            {/* Body with collapsible History Panel */}
            <div className="relative flex min-h-0 flex-1 overflow-hidden">
              {/* Fullscreen docked History Sidebar */}
              <AnimatePresence initial={false}>
                {historyOpen && fullscreen && (
                  <motion.aside
                    initial={{ width: 0, opacity: 0 }}
                    animate={{ width: 288, opacity: 1 }}
                    exit={{ width: 0, opacity: 0 }}
                    transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                    className="h-full shrink-0 overflow-hidden border-r border-slate-200/80 bg-slate-50/90"
                  >
                    <div className="h-full w-72">{historySidebarContent}</div>
                  </motion.aside>
                )}
              </AnimatePresence>

              {/* Drawer History Overlay when not fullscreen */}
              <AnimatePresence>
                {historyOpen && !fullscreen && (
                  <>
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      onClick={() => setHistoryOpen(false)}
                      className="absolute inset-0 z-10 bg-slate-900/20 backdrop-blur-[1px]"
                    />
                    <motion.aside
                      initial={{ x: -300, opacity: 0 }}
                      animate={{ x: 0, opacity: 1 }}
                      exit={{ x: -300, opacity: 0 }}
                      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                      className="absolute inset-y-0 left-0 z-20 w-[min(300px,86%)] border-r border-slate-200 bg-white/95 shadow-xl backdrop-blur-md"
                    >
                      {historySidebarContent}
                    </motion.aside>
                  </>
                )}
              </AnimatePresence>

              {/* Messages + Footer Column */}
              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-6">
                  <div
                    className={`mx-auto space-y-5 ${
                      fullscreen ? "max-w-4xl" : "max-w-2xl"
                    }`}
                  >
                    {messages.map((message) => (
                      <motion.div
                        key={message.id}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.2 }}
                        className={`flex gap-3.5 ${
                          message.role === "user" ? "flex-row-reverse" : ""
                        }`}
                      >
                        <span
                          className={`grid size-9 shrink-0 place-items-center rounded-xl text-xs font-bold ${
                            message.role === "assistant"
                              ? "bg-sky-100 text-sky-700"
                              : "bg-sky-600 text-white"
                          }`}
                        >
                          {message.role === "assistant" ? (
                            <Sparkles size={16} />
                          ) : (
                            <User size={15} />
                          )}
                        </span>
                        <div
                          className={`min-w-0 max-w-[85%] overflow-hidden rounded-2xl px-4 py-3 text-sm leading-relaxed break-words ${
                            message.role === "assistant"
                              ? "rounded-tl-md border border-slate-200/80 bg-white text-slate-800 shadow-xs"
                              : "rounded-tr-md bg-sky-600 text-white shadow-sm"
                          }`}
                        >
                          {message.role === "assistant" ? (
                            <>
                              {(message.source || message.lengthMode) && (
                                <div className="mb-2 flex flex-wrap items-center gap-1.5">
                                  {message.source && (
                                    <span
                                      className={`text-[11px] font-semibold ${
                                        message.source === "offline_guidance"
                                          ? "text-amber-700"
                                          : "text-slate-500"
                                      }`}
                                    >
                                      {message.source === "offline_guidance"
                                        ? "Hướng dẫn có sẵn — AI chưa kết nối"
                                        : "Hướng dẫn từ dữ liệu hệ thống"}
                                    </span>
                                  )}
                                  {message.lengthMode && (
                                    <span
                                      title="Mức độ suy luận"
                                      className="inline-flex items-center gap-1 rounded-full border border-sky-200/80 bg-sky-50 px-2 py-0.5 text-[10px] font-semibold text-sky-700"
                                    >
                                      <Brain size={10} />
                                      {LENGTH_MODE_LABELS[message.lengthMode]}
                                    </span>
                                  )}
                                </div>
                              )}
                              <div className="markdown advisor-markdown min-w-0 max-w-full">
                                <Markdown
                                  remarkPlugins={[remarkGfm]}
                                  components={{
                                    pre: ({ children }) => (
                                      <div className="my-2.5 max-w-full overflow-x-auto rounded-xl border border-slate-200/90 bg-slate-900 text-slate-100 shadow-2xs">
                                        <pre className="m-0 w-max min-w-full p-3.5 font-mono text-xs leading-relaxed">
                                          {children}
                                        </pre>
                                      </div>
                                    ),
                                    code: ({
                                      className,
                                      children,
                                      ...props
                                    }) => (
                                      <code className={className} {...props}>
                                        {children}
                                      </code>
                                    ),
                                    table: ({ children }) => (
                                      <div className="my-3 max-w-full overflow-x-auto rounded-xl border border-slate-200/80">
                                        <table className="w-full min-w-max border-collapse text-xs sm:text-sm">
                                          {children}
                                        </table>
                                      </div>
                                    ),
                                  }}
                                >
                                  {message.content}
                                </Markdown>
                                {streamingMsgId === message.id && typing && (
                                  <span
                                    aria-hidden="true"
                                    className="ml-0.5 inline-block h-4 w-1.5 animate-pulse rounded-xs bg-sky-500 align-middle"
                                  />
                                )}
                              </div>
                            </>
                          ) : (
                            <span className="whitespace-pre-wrap break-words">
                              {message.content}
                            </span>
                          )}
                        </div>
                      </motion.div>
                    ))}

                    {typing && !streamingMsgId && (
                      <div className="flex items-center gap-3">
                        <span className="grid size-9 place-items-center rounded-xl bg-sky-100 text-sky-700">
                          <Sparkles size={16} />
                        </span>
                        <span className="flex items-center gap-1.5 rounded-2xl rounded-tl-md border border-slate-200/80 bg-white px-4 py-3 shadow-xs">
                          {[0, 1, 2].map((i) => (
                            <motion.span
                              key={i}
                              className="size-2 rounded-full bg-sky-500"
                              animate={{
                                y: [0, -5, 0],
                                opacity: [0.4, 1, 0.4],
                              }}
                              transition={{
                                duration: 0.7,
                                repeat: Infinity,
                                delay: i * 0.12,
                              }}
                            />
                          ))}
                        </span>
                      </div>
                    )}
                    <div ref={endRef} />
                  </div>
                </div>

                {/* Footer Input */}
                <div className="border-t border-slate-200/80 bg-white/90 px-3 py-2.5 backdrop-blur-md sm:px-4 sm:py-3">
                  <div
                    className={`mx-auto ${fullscreen ? "max-w-4xl" : "max-w-2xl"}`}
                  >
                    <div className="mb-2 flex gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                      {activePrompts.map((prompt) => (
                        <button
                          key={prompt}
                          type="button"
                          onClick={() => void send(prompt)}
                          disabled={!isAuthenticated || connection.state !== "online" || typing}
                          className="shrink-0 rounded-full border border-sky-200/80 bg-sky-50/70 px-3 py-1 text-xs font-semibold text-sky-800 transition hover:bg-sky-100 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {prompt}
                        </button>
                      ))}
                    </div>

                    {!isAuthenticated ? (
                      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-slate-200 bg-slate-50/90 px-3.5 py-2.5 shadow-2xs">
                        <div className="flex min-w-0 items-center gap-2 text-xs font-medium text-slate-600 sm:text-sm">
                          <Lock size={15} className="shrink-0 text-sky-600" />
                          <span>Vui lòng đăng nhập để trò chuyện với cố vấn AI.</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            onClose()
                            navigate("/login")
                          }}
                          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-sky-700 cursor-pointer"
                        >
                          <LogIn size={14} />
                          Đăng nhập
                        </button>
                      </div>
                    ) : (
                      <form
                        onSubmit={submit}
                        className="flex items-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-2.5 py-1.5 shadow-2xs transition focus-within:border-sky-500 focus-within:ring-2 focus-within:ring-sky-500/15"
                      >
                        <button
                          type="button"
                          onClick={attachStudentProfile}
                          title="Đính kèm điểm học tập"
                          aria-label="Đính kèm điểm học tập"
                          className="grid size-8 shrink-0 place-items-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-sky-600"
                        >
                          <Paperclip size={16} />
                        </button>

                        <div ref={effortMenuRef} className="relative shrink-0">
                          <AnimatePresence>
                            {effortMenuOpen && (
                              <motion.div
                                initial={{ opacity: 0, y: 6, scale: 0.97 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: 4, scale: 0.97 }}
                                transition={{
                                  duration: 0.15,
                                  ease: [0.22, 1, 0.36, 1],
                                }}
                                role="menu"
                                aria-label="Mức độ suy luận"
                                className="absolute bottom-full left-0 z-30 mb-2 w-56 rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-xl ring-1 ring-slate-900/5"
                              >
                                <div className="flex items-center justify-between px-3 py-2 text-xs font-semibold text-slate-500">
                                  <span>Mức độ suy luận</span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setEffortInfoOpen((v) => !v)
                                    }
                                    aria-label="Thông tin mức độ suy luận"
                                    className="grid size-5 place-items-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-sky-600"
                                  >
                                    <Info size={13} />
                                  </button>
                                </div>
                                {effortInfoOpen && (
                                  <p className="mx-1.5 mb-1.5 rounded-xl bg-sky-50 px-2.5 py-2 text-[11px] leading-relaxed text-sky-900">
                                    Tự động điều chỉnh theo câu hỏi, hoặc chọn
                                    cố định từ Thấp đến Rất cao.
                                  </p>
                                )}
                                <div className="space-y-0.5">
                                  {EFFORT_OPTIONS.map((opt) => {
                                    const selected = effort === opt.value
                                    return (
                                      <button
                                        key={opt.value}
                                        type="button"
                                        role="menuitemradio"
                                        aria-checked={selected}
                                        onClick={() => {
                                          setEffort(opt.value)
                                          setEffortMenuOpen(false)
                                          setEffortInfoOpen(false)
                                          focusInput()
                                        }}
                                        className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition ${
                                          selected
                                            ? "bg-sky-50/90 font-bold text-slate-900"
                                            : "font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                                        }`}
                                      >
                                        <span>{opt.label}</span>
                                        {selected && (
                                          <Check
                                            size={15}
                                            className="text-sky-600"
                                          />
                                        )}
                                      </button>
                                    )
                                  })}
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>

                          <button
                            type="button"
                            onClick={() => {
                              setEffortMenuOpen((v) => !v)
                              setEffortInfoOpen(false)
                            }}
                            aria-haspopup="menu"
                            aria-expanded={effortMenuOpen}
                            title="Mức độ suy luận của AI"
                            className={`inline-flex h-8 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-semibold transition ${
                              effortMenuOpen
                                ? "border-sky-300 bg-sky-50 text-sky-800"
                                : "border-slate-200/90 bg-slate-50/80 text-slate-700 hover:border-sky-200 hover:bg-sky-50/60 hover:text-sky-800"
                            }`}
                          >
                            <Brain size={14} className="text-sky-600" />
                            <span>{currentEffortOption.label}</span>
                            <ChevronDown
                              size={13}
                              className={`text-slate-400 transition-transform duration-150 ${
                                effortMenuOpen ? "rotate-180" : ""
                              }`}
                            />
                          </button>
                        </div>

                        <textarea
                          ref={inputRef}
                          rows={1}
                          maxLength={4000}
                          aria-label="Câu hỏi hướng nghiệp"
                          value={input}
                          onChange={(e) => setInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (
                              e.key === "Enter" &&
                              !e.shiftKey &&
                              !e.nativeEvent.isComposing
                            ) {
                              e.preventDefault()
                              if (
                                isAuthenticated &&
                                !typing &&
                                !chatBusy.current &&
                                connection.state === "online" &&
                                input.trim()
                              ) {
                                void send(input)
                              }
                            }
                          }}
                          placeholder="Bạn muốn hỏi mình điều gì hôm nay?"
                          className="max-h-28 min-h-8 min-w-0 flex-1 resize-none bg-transparent px-1.5 py-1 text-sm leading-6 text-slate-800 outline-none placeholder:text-slate-400"
                        />

                        {typing ? (
                          <button
                            type="button"
                            onClick={stopGeneration}
                            title="Dừng câu hỏi"
                            aria-label="Dừng câu hỏi"
                            className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-xl bg-sky-600 text-white transition hover:bg-sky-700"
                          >
                            <Square size={13} className="fill-current" />
                          </button>
                        ) : (
                          <button
                            type="submit"
                            disabled={!input.trim() || connection.state !== "online"}
                            title="Gửi tin nhắn"
                            aria-label="Gửi tin nhắn"
                            className="grid size-8 shrink-0 place-items-center rounded-xl bg-sky-600 text-white transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-45"
                          >
                            <ArrowUp size={17} />
                          </button>
                        )}
                      </form>
                    )}
                    <AIDisclaimerNote variant="chat" compact className="mt-2 px-1" />
                  </div>
                </div>
              </div>
            </div>
          </motion.section>
        </>
      )}
    </AnimatePresence>
  )
}
