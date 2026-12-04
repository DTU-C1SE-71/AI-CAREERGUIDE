export function CareerGuideMark({ className, size = 40 }: { className?: string; size?: number }) {
  return <img src={`${import.meta.env.BASE_URL}career-guide-mark.svg`} alt="" width={size} height={size} className={className} />
}
