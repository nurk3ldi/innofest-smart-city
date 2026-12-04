import { useId } from 'react'

const CORNERS = [
  'M140 300 V215 Q140 95 260 95 H360',
  'M1020 300 V215 Q1020 95 900 95 H800',
  'M140 760 V845 Q140 965 260 965 H360',
  'M1020 760 V845 Q1020 965 900 965 H800',
]

export default function Robot({ className }: { className?: string }) {
  const id = useId().replace(/:/g, '')
  const url = (name: string) => `url(#${id}${name})`
  return (
    <svg className={className} viewBox="60 20 1040 1020" role="img" aria-label="Aiqala ЖИ">
      <defs>
        <linearGradient id={`${id}white`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.6" stopColor="#f1f0ef" />
          <stop offset="1" stopColor="#d6d4d2" />
        </linearGradient>
        <radialGradient id={`${id}head`} cx="38%" cy="25%" r="90%">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.6" stopColor="#f0efee" />
          <stop offset="1" stopColor="#cfccca" />
        </radialGradient>
        <linearGradient id={`${id}visor`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2d2c30" />
          <stop offset="1" stopColor="#141316" />
        </linearGradient>
        <linearGradient id={`${id}gloss`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.5" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <filter id={`${id}glow`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="9" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {CORNERS.map((d) => (
        <path key={d} d={d} fill="none" stroke={url('white')} strokeWidth="76" strokeLinecap="round" />
      ))}

      <rect x="552" y="185" width="56" height="150" rx="28" fill={url('white')} />

      <circle cx="268" cy="575" r="78" fill={url('white')} />
      <circle cx="892" cy="575" r="78" fill={url('white')} />
      <rect x="262" y="485" width="26" height="180" rx="13" fill="#1b1a1d" />
      <rect x="872" y="485" width="26" height="180" rx="13" fill="#1b1a1d" />

      <rect x="290" y="305" width="580" height="530" rx="200" fill={url('head')} />
      <rect x="330" y="385" width="500" height="365" rx="125" fill="#0d0c0e" />
      <rect x="340" y="393" width="480" height="349" rx="118" fill={url('visor')} />
      <path d="M380 470 Q395 415 460 405" fill="none" stroke={url('gloss')} strokeWidth="16" strokeLinecap="round" />

      <g data-eyes="" filter={url('glow')}>
        <rect data-eye="" x="452" y="520" width="50" height="92" rx="25" fill="#ffffff" />
        <rect data-eye="" x="666" y="520" width="50" height="92" rx="25" fill="#ffffff" />
      </g>
    </svg>
  )
}
