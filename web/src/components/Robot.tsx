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
    <svg className={className} viewBox="60 20 1040 1020" role="img" aria-label="Snappo ЖИ">
      <defs>
        <filter id={`${id}plastic`} x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceAlpha" stdDeviation="22" result="blur" />
          <feDiffuseLighting in="blur" surfaceScale="9" diffuseConstant="1.18" lightingColor="#ffffff" result="diffuse">
            <feDistantLight azimuth="235" elevation="48" />
          </feDiffuseLighting>
          <feComposite in="SourceGraphic" in2="diffuse" operator="arithmetic" k1="1" result="lit" />
          <feSpecularLighting
            in="blur"
            surfaceScale="9"
            specularConstant="0.75"
            specularExponent="26"
            lightingColor="#ffffff"
            result="specular"
          >
            <feDistantLight azimuth="235" elevation="52" />
          </feSpecularLighting>
          <feComposite in="specular" in2="SourceAlpha" operator="in" result="shine" />
          <feComposite in="lit" in2="shine" operator="arithmetic" k2="1" k3="0.9" result="shaded" />
          <feComposite in="shaded" in2="SourceAlpha" operator="in" />
        </filter>
        <filter id={`${id}soft`} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="16" />
        </filter>
        <filter id={`${id}glow`} x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="10" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <clipPath id={`${id}screen`}>
          <rect x="340" y="393" width="480" height="349" rx="118" />
        </clipPath>
        <radialGradient id={`${id}visor`} cx="45%" cy="30%" r="80%">
          <stop offset="0" stopColor="#3a393e" />
          <stop offset="0.55" stopColor="#1d1c20" />
          <stop offset="1" stopColor="#0b0a0c" />
        </radialGradient>
        <linearGradient id={`${id}gloss`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.38" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${id}pad`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#3b3a3e" />
          <stop offset="0.5" stopColor="#141316" />
          <stop offset="1" stopColor="#2a292d" />
        </linearGradient>
      </defs>

      <g filter={url('plastic')}>
        {CORNERS.map((d) => (
          <path key={d} d={d} fill="none" stroke="#f4f3f1" strokeWidth="76" strokeLinecap="round" />
        ))}
      </g>

      <g filter={url('plastic')}>
        <rect x="552" y="185" width="56" height="150" rx="28" fill="#f4f3f1" />
        <circle cx="262" cy="575" r="80" fill="#f4f3f1" />
        <circle cx="898" cy="575" r="80" fill="#f4f3f1" />
      </g>

      <rect x="258" y="482" width="34" height="186" rx="17" fill={url('pad')} />
      <rect x="868" y="482" width="34" height="186" rx="17" fill={url('pad')} />

      <rect x="300" y="330" width="560" height="510" rx="200" fill="#000" opacity="0.28" filter={url('soft')} />

      <g filter={url('plastic')}>
        <rect x="290" y="305" width="580" height="530" rx="200" fill="#f4f3f1" />
      </g>

      <rect x="326" y="381" width="508" height="373" rx="129" fill="#000" opacity="0.18" filter={url('soft')} />
      <rect x="330" y="385" width="500" height="365" rx="125" fill="#09080a" />
      <rect x="340" y="393" width="480" height="349" rx="118" fill={url('visor')} />
      <g clipPath={url('screen')}>
        <rect x="340" y="393" width="480" height="349" rx="118" fill="none" stroke="#000" strokeWidth="26" opacity="0.55" filter={url('soft')} />
        <path d="M360 560 Q360 420 470 408 Q560 400 640 404" fill="none" stroke={url('gloss')} strokeWidth="30" strokeLinecap="round" />
      </g>
      <path d="M392 470 Q404 428 452 416" fill="none" stroke="#ffffff" strokeOpacity="0.55" strokeWidth="12" strokeLinecap="round" />

      <g data-eyes="" filter={url('glow')}>
        <rect data-eye="" x="452" y="520" width="50" height="92" rx="25" fill="#ffffff" />
        <rect data-eye="" x="666" y="520" width="50" height="92" rx="25" fill="#ffffff" />
      </g>
    </svg>
  )
}
