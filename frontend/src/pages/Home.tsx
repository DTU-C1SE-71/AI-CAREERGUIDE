import { motion, useInView, useReducedMotion } from "framer-motion"
import type { Variants } from "framer-motion"
import {
  ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, Brain, CircleHelp, Compass,
  GraduationCap, ListChecks, Menu, MessageCircle, Pause, Play, Plus, Search, Sparkles, Target, X,
} from "lucide-react"
import type { CSSProperties, PointerEvent, ReactNode } from "react"
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react"
import { Link } from "react-router"
import { CareerGuideMark } from "../components/common/CareerGuideMark"
import { PageContainer } from "../components/layout/PageContainer"
import { requestJSON } from "../services/api"
import { HeroParticleField } from "./HeroParticleField"
import "./Home.css"

const landingLinks = [
  { href: "#about", label: "Cách chọn ngành", Icon: Compass },
  { href: "#ket-qua-mau", label: "Giao diện", Icon: GraduationCap },
  { href: "#video-demo", label: "Demo", Icon: Play },
  { href: "#cau-hoi", label: "FAQ", Icon: CircleHelp },
]

const situations = [
  { step: "Sở thích", question: "Em thích nhiều thứ. Đâu là hướng đáng tìm hiểu trước?", Icon: Compass },
  { step: "Phong cách tư duy", question: "Cách em học và giải quyết vấn đề hợp với môi trường nào?", Icon: Brain },
  { step: "Điểm học tập", question: "Điểm số của em phù hợp với những tổ hợp môn nào?", Icon: ListChecks },
  { step: "Danh mục ngành", question: "Hai ngành có tên gần giống nhau khác nhau ở đâu?", Icon: BookOpen },
  { step: "Hỏi Navi", question: "Em nên tìm hiểu thêm điều gì về nghề mình quan tâm?", Icon: MessageCircle },
]

const demoMedia = `${import.meta.env.BASE_URL}images/landing/`
const demoVideoUrl = `${demoMedia}demo.webm?v=2`
const productScreens = [
  { id: "assessment", title: "Bài đánh giá", alt: "Giao diện bài đánh giá sở thích nghề nghiệp với câu hỏi và các lựa chọn trả lời", Icon: ListChecks },
  { id: "recommendation", title: "Gợi ý ngành", alt: "Giao diện gợi ý ngành theo hồ sơ demo, với kết quả được nhóm theo lĩnh vực", Icon: GraduationCap },
  { id: "catalog", title: "Danh mục ngành", alt: "Giao diện danh mục ngành với bộ lọc và các thẻ ngành đào tạo", Icon: Search },
]
const previewPositions = ["front", "right", "left"] as const
const previewInterval = 3500
const nextPreview = (index: number) => (index + 1) % productScreens.length
const productScreenUrl = (id: string) => `${demoMedia}${id}.jpg?v=2`

const questions = [
  {
    title: "Bài đánh giá gồm những gì?",
    text: "Bạn lần lượt trả lời câu hỏi về sở thích nghề nghiệp theo Holland RIASEC, xử lý các tình huống về phong cách tư duy và nhập điểm học tập theo môn.",
  },
  {
    title: "Kết quả có dự đoán khả năng trúng tuyển không?",
    text: "Kết quả giúp bạn chọn ngành để tìm hiểu thêm dựa trên hồ sơ của mình. Hãy tham khảo thông tin tuyển sinh chính thức của từng trường khi quyết định nguyện vọng.",
  },
  {
    title: "Em có cần đăng nhập không?",
    text: "Bạn có thể xem trang giới thiệu và kết quả minh họa ngay tại đây. Hãy đăng nhập để làm bài đánh giá, tra cứu danh mục ngành và hỏi Navi.",
  },
  {
    title: "Em có thể hỏi Navi về điều gì?",
    text: "Bạn có thể hỏi Navi về ngành học, kỹ năng cần tìm hiểu và cách đối chiếu một nghề bạn quan tâm với hồ sơ của mình.",
  },
]

const revealEase = [0.36, 0.08, 0.32, 1] as const

const titleReveal: Variants = {
  resting: { opacity: 0, y: 22 },
  visible: { opacity: 1, y: 0, transition: { duration: 1.12, ease: revealEase } },
}

const copyReveal: Variants = {
  resting: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { delay: 0.2, duration: 1.04, ease: revealEase } },
}

const itemReveal: Variants = {
  resting: { opacity: 0, y: 16 },
  visible: (index: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: 0.16 + index * 0.12, duration: 1.06, ease: revealEase },
  }),
}

const reflectionTitleReveal: Variants = {
  resting: { opacity: 0, y: -22 },
  visible: { opacity: 1, y: 0, transition: { duration: 1.12, ease: revealEase } },
}

const reflectionCardReveal: Variants = {
  resting: (direction: number) => ({ opacity: 0, x: direction * 28 }),
  visible: (direction: number) => ({
    opacity: 1,
    x: 0,
    transition: { delay: direction < 0 ? 0.2 : 0.34, duration: 1.15, ease: revealEase },
  }),
}

const headlineAccent = "phù hợp"
const heroHeadline = `Khám phá ngành học ${headlineAccent} với bạn`
const headlineWords = Array.from(heroHeadline.matchAll(/\S+/g), ({ 0: word, index }) => ({ word, index }))
const headlineAccentStart = heroHeadline.indexOf(headlineAccent)
const headlineOpening = headlineWords.filter(({ index }) => index < headlineAccentStart)
const headlineClosing = headlineWords.filter(({ index }) => index > headlineAccentStart + headlineAccent.length)

function HeroWord({ word, start, last }: { word: string; start: number; last: boolean }) {
  return (
    <span className={`career-hero-word${last ? " career-hero-last-word" : ""}`} aria-hidden="true">
      {Array.from(word, (character, index) => (
        <span
          key={index}
          className="career-hero-character"
          style={{ "--career-glyph-index": start + index } as CSSProperties}
        ><span className="career-hero-glyph">{character}</span></span>
      ))}
    </span>
  )
}

function FaqItem({ title, text }: { title: string; text: string }) {
  const [open, setOpen] = useState(false)
  const answerId = useId()

  return (
    <div className="career-faq-item" data-open={open}>
      <button type="button" aria-expanded={open} aria-controls={answerId} onClick={() => setOpen(value => !value)}>
        {title}<Plus size={19} aria-hidden="true" />
      </button>
      <div id={answerId} className="career-faq-answer" aria-hidden={!open}>
        <div><p>{text}</p></div>
      </div>
    </div>
  )
}

function Reveal({ children }: { children: ReactNode }) {
  const reducedMotion = useReducedMotion()

  return (
    <motion.div
      initial={reducedMotion ? false : "resting"}
      whileInView={reducedMotion ? undefined : "visible"}
      viewport={{ once: true, amount: 0.18 }}
    >
      {children}
    </motion.div>
  )
}

function StudentSituations({ paused, onToggleMotion }: { paused: boolean; onToggleMotion: () => void }) {
  const rail = useRef<HTMLUListElement>(null)
  const reducedMotion = useReducedMotion()
  const quietUntil = useRef(0)
  const loops = !reducedMotion

  useEffect(() => {
    const list = rail.current
    if (!list || paused || !loops) return
    let frame = 0
    let previous = 0
    let position = list.scrollLeft
    let lastScroll = list.scrollLeft
    let cycle = 0
    const hover = window.matchMedia("(hover: hover)")

    const measure = () => {
      const first = list.children[0]
      const repeated = list.children[situations.length]
      cycle = first && repeated ? repeated.getBoundingClientRect().left - first.getBoundingClientRect().left : 0
      position = lastScroll = list.scrollLeft
    }

    const advance = (now: number) => {
      const delta = previous ? Math.min(now - previous, 32) : 0
      previous = now
      if (cycle > 0 && now >= quietUntil.current &&
        (!hover.matches || !list.matches(":hover")) &&
        !list.matches(":focus-within")) {
        if (list.scrollLeft !== lastScroll) position = list.scrollLeft
        position = (position + delta * 0.026) % cycle
        list.scrollLeft = position
        lastScroll = list.scrollLeft
      }
      frame = requestAnimationFrame(advance)
    }

    const visibility = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame)
      previous = 0
      if (entry.isIntersecting && entry.intersectionRatio >= 0.4) {
        quietUntil.current = Math.max(quietUntil.current, performance.now() + 1100)
        frame = requestAnimationFrame(advance)
      }
    }, { threshold: 0.4 })
    const size = new ResizeObserver(measure)
    size.observe(list)
    visibility.observe(list)
    measure()
    return () => {
      cancelAnimationFrame(frame)
      size.disconnect()
      visibility.disconnect()
    }
  }, [loops, paused])

  function scrollSituations(direction: number) {
    const list = rail.current
    if (!list || list.children.length < 2) return
    const first = list.children[0].getBoundingClientRect()
    const second = list.children[1].getBoundingClientRect()
    const step = second.left - first.left
    quietUntil.current = performance.now() + 1600
    if (loops && direction < 0 && list.scrollLeft < step) {
      const repeated = list.children[situations.length]
      if (repeated) list.scrollLeft += repeated.getBoundingClientRect().left - first.left
    }
    list.scrollBy({ left: direction * step, behavior: reducedMotion ? "instant" : "smooth" })
  }

  return (
    <section id="about" className="career-landing-section" aria-labelledby="career-situations-title">
      <Reveal>
        <header className="career-section-row">
          <motion.h2 id="career-situations-title" variants={titleReveal}>Bạn đang băn khoăn điều gì?</motion.h2>
          <motion.div className="career-arrows" variants={copyReveal}>
            <button type="button" aria-label="Xem tình huống trước" aria-controls="career-situations" onClick={() => scrollSituations(-1)}><ArrowLeft size={19} aria-hidden="true" /></button>
            <button type="button" aria-label="Xem tình huống tiếp theo" aria-controls="career-situations" onClick={() => scrollSituations(1)}><ArrowRight size={19} aria-hidden="true" /></button>
          </motion.div>
        </header>
        <motion.ul
          id="career-situations"
          ref={rail}
          className={`career-scenario-rail${loops ? " career-scenario-loop" : ""}`}
          aria-label="Những câu hỏi khi chọn ngành"
          tabIndex={0}
          initial={reducedMotion ? false : "resting"}
          whileInView={reducedMotion ? undefined : "visible"}
          viewport={{ once: true, amount: 0.25 }}
          onPointerDown={() => { quietUntil.current = performance.now() + 1800 }}
        >
          {(loops ? [...situations, ...situations, ...situations] : situations).map(({ step, question, Icon }, index) => (
            <motion.li
              className="career-scenario"
              key={index}
              aria-hidden={index >= situations.length || undefined}
              style={{ "--career-card-phase": `${-(index % situations.length) * 1.25}s` } as CSSProperties}
              variants={itemReveal}
              custom={index % situations.length}
            >
              <div className="career-scenario-top"><span>{step}</span><Icon size={19} aria-hidden="true" /></div>
              <p>{question}</p>
            </motion.li>
          ))}
        </motion.ul>
        {loops && (
          <motion.button className="career-motion-toggle" type="button" variants={copyReveal} onClick={onToggleMotion} aria-controls="career-hero career-situations career-product-screen">
            {paused ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}
            {paused ? "Bật chuyển động" : "Tạm dừng chuyển động"}
          </motion.button>
        )}
      </Reveal>
    </section>
  )
}

function SampleExperience({ paused }: { paused: boolean }) {
  const stageRef = useRef<HTMLDivElement>(null)
  const inView = useInView(stageRef, { amount: 0.4 })
  const reducedMotion = useReducedMotion()
  const [activeIndex, setActiveIndex] = useState(1)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const currentScreen = productScreens[activeIndex]
  const imageUrl = productScreenUrl(currentScreen.id)

  useEffect(() => {
    if (!inView || paused || reducedMotion || hovered || focused) return

    let timer: number | undefined
    function schedulePreview() {
      window.clearTimeout(timer)
      if (!document.hidden) {
        timer = window.setTimeout(() => setActiveIndex(nextPreview), previewInterval)
      }
    }

    schedulePreview()
    document.addEventListener("visibilitychange", schedulePreview)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener("visibilitychange", schedulePreview)
    }
  }, [activeIndex, focused, hovered, inView, paused, reducedMotion])

  function tiltPreview(event: PointerEvent<HTMLDivElement>) {
    if (paused || reducedMotion || event.pointerType !== "mouse" ||
      !window.matchMedia("(min-width: 768px) and (hover: hover) and (pointer: fine)").matches) return

    const stage = event.currentTarget
    const bounds = stage.getBoundingClientRect()
    const horizontal = (event.clientX - bounds.left) / bounds.width - 0.5
    const vertical = (event.clientY - bounds.top) / bounds.height - 0.5
    stage.style.setProperty("--career-preview-pitch", `${-vertical * 10}deg`)
    stage.style.setProperty("--career-preview-turn", `${horizontal * 14}deg`)
  }

  function resetTilt(event: PointerEvent<HTMLDivElement>) {
    event.currentTarget.style.removeProperty("--career-preview-pitch")
    event.currentTarget.style.removeProperty("--career-preview-turn")
  }

  return (
    <section id="ket-qua-mau" className="career-experience" aria-labelledby="career-example-title">
      <Reveal>
        <header className="career-experience-header">
          <motion.h2 id="career-example-title" variants={titleReveal}>Vì sao ngành này được gợi ý?</motion.h2>
          <motion.p variants={copyReveal}>Xem giao diện thật của AI CareerGuide qua một hồ sơ dùng dữ liệu minh họa.</motion.p>
        </header>

        <motion.div
          className="career-preview-reveal"
          variants={copyReveal}
          onPointerEnter={event => { if (event.pointerType === "mouse") setHovered(true) }}
          onPointerLeave={() => setHovered(false)}
          onPointerCancel={() => setHovered(false)}
          onFocus={event => setFocused(event.target.matches(":focus-visible"))}
          onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false) }}
        >
          <div className="career-preview-controls" aria-label="Chọn ảnh giao diện" role="group">
            {productScreens.map((screen, index) => (
              <button type="button" key={screen.id} aria-pressed={activeIndex === index} aria-controls="career-product-screen" onClick={() => setActiveIndex(index)}>
                <screen.Icon size={17} aria-hidden="true" /> {screen.title}
              </button>
            ))}
          </div>
          <div className="career-preview-stage" id="career-product-screen" ref={stageRef} onPointerMove={tiltPreview} onPointerLeave={resetTilt} onPointerCancel={resetTilt}>
            <div className="career-preview-stack">
              {productScreens.map((screen, index) => {
                const position = previewPositions[(index - activeIndex + productScreens.length) % productScreens.length]
                return (
                  <figure className="career-preview-frame" data-position={position} aria-hidden={position !== "front"} key={screen.id}>
                    <img src={productScreenUrl(screen.id)} alt={screen.alt} width={1280} height={800} loading="lazy" decoding="async" />
                  </figure>
                )
              })}
              <button
                className="career-preview-next"
                type="button"
                aria-label="Xem ảnh tiếp theo"
                aria-controls="career-product-screen"
                onClick={() => setActiveIndex(nextPreview)}
              />
              <a className="career-preview-expand" href={imageUrl} target="_blank" rel="noreferrer" aria-label={`Mở ảnh cỡ đầy đủ: ${currentScreen.title}`}>
                <ArrowUpRight size={18} aria-hidden="true" />
              </a>
            </div>
          </div>
        </motion.div>
      </Reveal>
    </section>
  )
}

function DemoVideo() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const reducedMotion = useReducedMotion()

  useEffect(() => {
    const video = videoRef.current
    if (!video || reducedMotion || !("IntersectionObserver" in window)) return

    let inView = false
    let active = false
    let resumeOnEntry = true

    function syncPlayback() {
      if (!video) return
      const shouldPlay = inView && !document.hidden
      if (shouldPlay === active) return
      active = shouldPlay
      if (active) {
        if (resumeOnEntry && !video.ended) void video.play().catch(() => {})
      } else {
        resumeOnEntry = !video.paused
        video.pause()
      }
    }

    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting && entry.intersectionRatio >= 0.5
      syncPlayback()
    }, { threshold: 0.5 })

    observer.observe(video)
    document.addEventListener("visibilitychange", syncPlayback)
    return () => {
      observer.disconnect()
      document.removeEventListener("visibilitychange", syncPlayback)
      video.pause()
    }
  }, [reducedMotion])

  return (
    <video ref={videoRef} className="career-demo-video" controls muted playsInline preload="none" poster={`${demoMedia}demo-poster.jpg`} aria-label="Video giới thiệu AI CareerGuide">
      <source src={demoVideoUrl} type="video/webm" />
      <a href={demoVideoUrl}>Mở video demo</a>
    </video>
  )
}

function LandingNavigation() {
  const navRef = useRef<HTMLElement>(null)
  const linksRef = useRef<HTMLDivElement>(null)
  const toggleRef = useRef<HTMLButtonElement>(null)
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    if (!menuOpen) return
    linksRef.current?.querySelector("a")?.focus({ preventScroll: true })

    function dismissOutside(event: globalThis.PointerEvent) {
      if (event.target instanceof Node && !navRef.current?.contains(event.target)) setMenuOpen(false)
    }

    function dismissWithEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return
      event.preventDefault()
      toggleRef.current?.focus({ preventScroll: true })
      setMenuOpen(false)
    }

    const wideLayout = window.matchMedia("(min-width: 640px)")
    const dismissOnResize = () => { if (wideLayout.matches) setMenuOpen(false) }
    document.addEventListener("pointerdown", dismissOutside)
    document.addEventListener("keydown", dismissWithEscape)
    wideLayout.addEventListener("change", dismissOnResize)
    return () => {
      document.removeEventListener("pointerdown", dismissOutside)
      document.removeEventListener("keydown", dismissWithEscape)
      wideLayout.removeEventListener("change", dismissOnResize)
    }
  }, [menuOpen])

  const MenuIcon = menuOpen ? X : Menu

  return (
    <div className="career-nav-shell">
      <nav
        ref={navRef}
        className="career-local-nav"
        aria-label="Điều hướng trong trang giới thiệu"
        onBlur={event => {
          if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setMenuOpen(false)
        }}
      >
        <a className="career-nav-brand" href="/" aria-label="AI CareerGuide, trang chủ"><CareerGuideMark size={36} /><strong>AI CareerGuide</strong></a>
        <div ref={linksRef} id="career-nav-links" className="career-nav-links" data-open={menuOpen}>
          {landingLinks.map(({ href, label, Icon }) => (
            <a href={href} key={href} onClick={() => setMenuOpen(false)}>
              <Icon size={17} strokeWidth={1.7} aria-hidden="true" />{label}
            </a>
          ))}
        </div>
        <Link to="/assessment" className="career-nav-cta">
          <span className="career-nav-cta-label">Làm bài <ArrowUpRight size={14} aria-hidden="true" /></span>
        </Link>
        <button
          ref={toggleRef}
          type="button"
          className="career-nav-menu"
          aria-label="Mục lục"
          aria-expanded={menuOpen}
          aria-controls="career-nav-links"
          onClick={() => setMenuOpen(value => !value)}
        >
          <MenuIcon size={21} strokeWidth={1.8} aria-hidden="true" />
        </button>
      </nav>
    </div>
  )
}

function ReflectionSection({ majorCount }: { majorCount: number | null }) {
  const reducedMotion = useReducedMotion()

  return (
    <motion.section
      className="career-landing-section career-reflection"
      aria-labelledby="career-reflection-title"
      initial={reducedMotion ? false : "resting"}
      whileInView={reducedMotion ? undefined : "visible"}
      viewport={{ once: true, amount: 0.25 }}
    >
      <motion.h2 id="career-reflection-title" className="career-center-title" variants={reflectionTitleReveal}>Từ gợi ý đến lựa chọn</motion.h2>
      <div className="career-reflection-grid">
        <motion.article className="career-note" custom={-1} variants={reflectionCardReveal}>
          <span className="career-note-icon"><BookOpen size={19} aria-hidden="true" /></span>
          <h3>So sánh các ngành bạn quan tâm</h3>
          <p>Đọc mô tả và kỹ năng liên quan để phân biệt các ngành có tên gần giống nhau.</p>
          {majorCount !== null && <p className="career-catalog-count">{majorCount.toLocaleString("vi-VN")} ngành trong danh mục</p>}
        </motion.article>
        <motion.article className="career-note" custom={1} variants={reflectionCardReveal}>
          <span className="career-note-icon"><MessageCircle size={19} aria-hidden="true" /></span>
          <h3>Hỏi Navi khi còn phân vân</h3>
          <p>Trên trang đánh giá, bạn có thể mở Trợ lý Cố vấn AI để hỏi về nghề mình quan tâm và những kỹ năng cần tìm hiểu.</p>
        </motion.article>
      </div>
    </motion.section>
  )
}

export function Home() {
  const hero = useRef<HTMLElement>(null)
  const heroTitle = useRef<HTMLHeadingElement>(null)
  const heroTitleInView = useInView(heroTitle, { amount: 0.5 })
  const [introStarted, setIntroStarted] = useState(false)
  const [paused, setPaused] = useState(false)
  const [majorCount, setMajorCount] = useState<number | null>(null)

  useLayoutEffect(() => {
    const hash = window.location.hash
    if (!landingLinks.some(link => link.href === hash)) return
    // Restore the initial section before the hero's visibility observer can run.
    document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "instant" })
  }, [])

  useEffect(() => {
    if (!heroTitleInView || introStarted) return

    // Let a deep link finish scrolling past the hero before starting its intro.
    const timer = window.setTimeout(() => setIntroStarted(true), 180)
    return () => window.clearTimeout(timer)
  }, [heroTitleInView, introStarted])

  useEffect(() => {
    let request: AbortController | undefined

    const refresh = async () => {
      request?.abort()
      const current = new AbortController()
      request = current
      try {
        const stats = await requestJSON<{ total_majors?: number }>("/v1/taxonomy/catalog-stats", { signal: current.signal })
        if (!current.signal.aborted && typeof stats?.total_majors === "number") {
          setMajorCount(stats.total_majors)
        }
      } catch {
        // Keep the last available count when the catalog is temporarily unavailable.
      }
    }

    const refreshIfVisible = () => {
      if (document.visibilityState === "visible") void refresh()
    }

    void refresh()
    window.addEventListener("focus", refreshIfVisible)
    document.addEventListener("visibilitychange", refreshIfVisible)

    return () => {
      request?.abort()
      window.removeEventListener("focus", refreshIfVisible)
      document.removeEventListener("visibilitychange", refreshIfVisible)
    }
  }, [])

  return (
    <div className="career-landing" data-motion-paused={paused}>
      <LandingNavigation />
      <section id="career-hero" ref={hero} className="career-hero career-hero-intro" data-intro-started={introStarted} aria-labelledby="career-hero-title">
        <div className="career-hero-atmosphere" aria-hidden="true">
          <span className="career-hero-orbit career-hero-orbit-sky" />
          <span className="career-hero-orbit career-hero-orbit-cyan" />
          <Sparkles className="career-hero-spark" size={27} strokeWidth={1.35} />
          <Compass className="career-hero-compass" size={26} strokeWidth={1.35} />
          <HeroParticleField hero={hero} paused={paused} />
        </div>
        <PageContainer>
          <div className="career-hero-copy">
            <p className="career-hero-brand"><Compass size={16} strokeWidth={2.2} aria-hidden="true" /> Hướng nghiệp cho học sinh THPT</p>
            <h1 id="career-hero-title" ref={heroTitle} aria-label={heroHeadline}>
              <span className="career-headline-line" aria-hidden="true">
                {headlineOpening.map(({ word, index }, position) => (
                  <span key={index}>{position > 0 && " "}<HeroWord word={word} start={index} last={false} /></span>
                ))}
              </span>
              <span className="career-headline-line" aria-hidden="true">
                <span className="career-headline-accent" style={{ "--career-glyph-index": headlineAccentStart } as CSSProperties}>{headlineAccent}</span>
                {headlineClosing.map(({ word, index }) => (
                  <span key={index}>{" "}<HeroWord word={word} start={index} last={index + word.length === heroHeadline.length} /></span>
                ))}
              </span>
            </h1>
            <p className="career-hero-description">Hiểu sở thích, cách tư duy và năng lực học tập. Xem lý do đằng sau mỗi gợi ý ngành.</p>
            <div className="career-landing-actions">
              <Link to="/assessment" className="career-landing-button career-landing-primary">Bắt đầu đánh giá <ArrowUpRight size={17} aria-hidden="true" /></Link>
              <a href="#ket-qua-mau" className="career-landing-button career-landing-secondary">Xem kết quả mẫu <ArrowDown size={17} aria-hidden="true" /></a>
            </div>
          </div>
        </PageContainer>
      </section>

      <PageContainer className="career-landing-body">
        <StudentSituations paused={paused} onToggleMotion={() => setPaused(value => !value)} />
        <SampleExperience paused={paused} />
        <section className="career-landing-section career-demo" id="video-demo" aria-labelledby="career-demo-title">
          <Reveal>
            <div className="career-demo-copy">
              <motion.h2 id="career-demo-title" variants={titleReveal}>Xem dự án hoạt động</motion.h2>
              <motion.p variants={copyReveal}>Video quay từ giao diện AI CareerGuide, đi qua bài đánh giá, gợi ý ngành và danh mục tra cứu.</motion.p>
            </div>
            <motion.div className="career-demo-frame" variants={copyReveal}>
              <DemoVideo />
            </motion.div>
          </Reveal>
        </section>

        <ReflectionSection majorCount={majorCount} />

        <section className="career-conversion" aria-labelledby="career-start-title">
          <Reveal>
            <motion.div className="career-conversion-icon" variants={copyReveal}><Target size={27} aria-hidden="true" /></motion.div>
            <motion.h2 id="career-start-title" variants={titleReveal}>Tìm hiểu lựa chọn của bạn</motion.h2>
            <motion.p variants={copyReveal}>Bắt đầu với bài đánh giá để nhận gợi ý theo hồ sơ của mình.</motion.p>
            <motion.div className="career-landing-actions" variants={copyReveal}>
              <Link to="/assessment" className="career-landing-button career-landing-primary">Bắt đầu đánh giá <ArrowUpRight size={17} aria-hidden="true" /></Link>
              <Link to="/majors" className="career-landing-button career-landing-secondary">Tra cứu danh mục ngành <ArrowRight size={17} aria-hidden="true" /></Link>
            </motion.div>
          </Reveal>
        </section>

        <section id="cau-hoi" className="career-landing-section career-faq" aria-labelledby="career-faq-title">
          <Reveal>
            <motion.h2 id="career-faq-title" className="career-center-title" variants={titleReveal}>Câu hỏi thường gặp</motion.h2>
            <div className="career-faq-list">
              {questions.map(({ title, text }) => (
                <FaqItem key={title} title={title} text={text} />
              ))}
            </div>
          </Reveal>
        </section>
      </PageContainer>
    </div>
  )
}
