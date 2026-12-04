interface LogoProps {
  className?: string
}

export default function Logo({ className }: LogoProps) {
  return (
    <svg className={className} viewBox="6 26 88 48" aria-hidden="true">
      <path
        d="M14 58 C30 34 42 34 50 50 S70 66 86 42"
        fill="none"
        stroke="currentColor"
        strokeWidth="11"
        strokeLinecap="round"
      />
    </svg>
  )
}
