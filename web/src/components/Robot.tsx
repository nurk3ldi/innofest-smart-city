import { useId } from 'react'

export default function Robot({ className }: { className?: string }) {
  const id = useId().replace(/:/g, '')
  const ref = (name: string) => `url(#${id}${name})`
  return (
    <svg className={className} viewBox="0 0 200 220" role="img" aria-label="Aiqala ЖИ">
      <defs>
        <radialGradient id={`${id}shell`} cx="35%" cy="28%" r="80%">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.45" stopColor="#e9e6e4" />
          <stop offset="0.8" stopColor="#b9b3b0" />
          <stop offset="1" stopColor="#8d8682" />
        </radialGradient>
        <radialGradient id={`${id}body`} cx="40%" cy="25%" r="85%">
          <stop offset="0" stopColor="#fbfaf9" />
          <stop offset="0.55" stopColor="#d9d4d1" />
          <stop offset="1" stopColor="#8a8380" />
        </radialGradient>
        <linearGradient id={`${id}visor`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2b2a2e" />
          <stop offset="1" stopColor="#0d0c0e" />
        </linearGradient>
        <radialGradient id={`${id}glow`} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#f4ffb0" />
          <stop offset="0.5" stopColor="#c6f135" />
          <stop offset="1" stopColor="#c6f135" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}orb`} cx="35%" cy="30%" r="70%">
          <stop offset="0" stopColor="#ffd2a8" />
          <stop offset="0.5" stopColor="#ff7a2a" />
          <stop offset="1" stopColor="#b8410a" />
        </radialGradient>
        <linearGradient id={`${id}shine`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <ellipse cx="100" cy="210" rx="52" ry="7" fill="#000" opacity="0.28" />
      <line x1="100" y1="22" x2="100" y2="44" stroke="#9d9692" strokeWidth="5" strokeLinecap="round" />
      <circle cx="100" cy="18" r="10" fill={ref('orb')} />
      <circle cx="96" cy="14" r="3" fill="#fff" opacity="0.8" />
      <rect x="22" y="78" width="16" height="38" rx="8" fill={ref('body')} />
      <rect x="162" y="78" width="16" height="38" rx="8" fill={ref('body')} />
      <rect x="34" y="40" width="132" height="104" rx="46" fill={ref('shell')} />
      <path d="M52 56 Q70 46 100 46" stroke={ref('shine')} strokeWidth="7" strokeLinecap="round" fill="none" />
      <rect x="50" y="66" width="100" height="56" rx="28" fill={ref('visor')} />
      <rect x="56" y="70" width="60" height="10" rx="5" fill="#fff" opacity="0.08" />
      <circle cx="80" cy="94" r="16" fill={ref('glow')} opacity="0.55" />
      <circle cx="120" cy="94" r="16" fill={ref('glow')} opacity="0.55" />
      <rect data-eye="" x="73" y="86" width="14" height="16" rx="7" fill="#e6ff7a" />
      <rect data-eye="" x="113" y="86" width="14" height="16" rx="7" fill="#e6ff7a" />
      <path d="M92 110 Q100 115 108 110" stroke="#e6ff7a" strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.9" />
      <rect x="84" y="142" width="32" height="10" rx="5" fill="#8d8682" />
      <path
        d="M56 160 Q56 150 70 150 H130 Q144 150 144 160 L138 196 Q136 204 126 204 H74 Q64 204 62 196 Z"
        fill={ref('body')}
      />
      <path d="M68 158 Q80 154 100 154" stroke={ref('shine')} strokeWidth="5" strokeLinecap="round" fill="none" />
      <circle cx="100" cy="176" r="11" fill={ref('visor')} />
      <circle cx="100" cy="176" r="5" fill="#ff7a2a" />
    </svg>
  )
}
