import React from 'react'

/**
 * VehicleCardVisual - Clean automotive side-profile studio preview for /cars catalog cards.
 * Adapts chassis silhouette (Sedan, Track GT, Supercar, Coupé) and factory body paint color.
 */
export default function VehicleCardVisual({ car, isDark = true }) {
  const slug = (car?.slug || car?.id || '').toLowerCase()
  const paint = car?.defaultBody || car?.accentColor || '#0066CC'
  const rim = car?.defaultRim || '#CCCCCC'
  const strokeOutline = isDark ? 'rgba(255,255,255,0.34)' : 'rgba(15,23,42,0.32)'
  const glassTop = isDark ? '#cbd5e1' : '#64748b'
  const glassBottom = isDark ? '#1e293b' : '#1e293b'
  const bodyEndStop = isDark ? '#1e293b' : '#334155'

  let profileKey = 'coupe'
  if (slug.includes('f30') || slug.includes('sedan') || /sedan/i.test(car?.bodyType || '')) {
    profileKey = 'sedan'
  } else if (slug.includes('porsche') || slug.includes('gt3')) {
    profileKey = 'track_gt'
  } else if (slug.includes('ferrari') || slug.includes('lamborghini') || slug.includes('mclaren')) {
    profileKey = 'supercar'
  } else if (slug.includes('gtr')) {
    profileKey = 'gtr'
  }

  return (
    <div
      className={`relative w-full h-40 overflow-hidden flex items-center justify-center select-none ${
        isDark
          ? 'bg-gradient-to-b from-[#1e2336] via-[#141724] to-[#0b0d14]'
          : 'bg-gradient-to-b from-[#e4e8f0] via-[#eef2f6] to-[#d5dce8]'
      }`}
    >
      {/* Studio Overhead Glow */}
      <div
        className={`absolute -top-10 left-1/2 -translate-x-1/2 w-56 h-28 rounded-full blur-2xl transition-opacity duration-300 ${
          isDark ? 'opacity-45 group-hover:opacity-70' : 'opacity-25 group-hover:opacity-45'
        }`}
        style={{ backgroundColor: paint }}
      />
      {/* Floor Reflection Strip */}
      <div className={`absolute bottom-0 inset-x-0 h-10 bg-gradient-to-t to-transparent ${isDark ? 'from-black/65' : 'from-slate-400/35'}`} />
      <div className={`absolute bottom-4 left-1/2 -translate-x-1/2 w-56 h-2 rounded-full blur-sm ${isDark ? 'bg-black/80' : 'bg-slate-800/35'}`} />

      <svg
        viewBox="0 0 360 130"
        className={`w-[88%] max-w-[290px] h-auto transition-transform duration-300 group-hover:scale-[1.04] ${
          isDark ? 'drop-shadow-[0_12px_18px_rgba(0,0,0,0.85)]' : 'drop-shadow-[0_10px_14px_rgba(15,23,42,0.28)]'
        }`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`paint-${slug || 'car'}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={paint} stopOpacity="1" />
            <stop offset="65%" stopColor={paint} stopOpacity="0.95" />
            <stop offset="100%" stopColor={bodyEndStop} stopOpacity="0.92" />
          </linearGradient>
          <linearGradient id={`glass-${slug || 'car'}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={glassTop} stopOpacity="0.65" />
            <stop offset="100%" stopColor={glassBottom} stopOpacity="0.92" />
          </linearGradient>
        </defs>

        {profileKey === 'sedan' && (
          <g>
            {/* F30 4-Door Sports Sedan Silhouette */}
            <path
              d="M36,88 L42,66 Q48,58 72,56 L112,52 L144,33 Q175,26 218,30 L262,48 L314,54 Q332,57 334,72 L334,88 L302,88 A25,25 0 0,0 252,88 L118,88 A25,25 0 0,0 68,88 Z"
              fill={`url(#paint-${slug})`}
              stroke={strokeOutline}
              strokeWidth="1.4"
            />
            <path d="M122,51 L150,36 Q180,31 215,34 L250,49 Z" fill={`url(#glass-${slug})`} />
            <line x1="184" y1="33" x2="184" y2="51" stroke="#0f172a" strokeWidth="2.5" />
            <path d="M40,68 L52,65 L48,74 L38,74 Z" fill="#e0f2fe" opacity="0.85" />
            <path d="M326,59 L333,60 L333,68 L322,68 Z" fill="#ef4444" opacity="0.9" />
          </g>
        )}

        {profileKey === 'track_gt' && (
          <g>
            {/* 911 GT3 RS + Swan Neck Wing */}
            <path d="M294,48 L322,30 L328,33 L305,53 Z" fill="#18181b" stroke={strokeOutline} strokeWidth="0.9" />
            <rect x="296" y="25" width="38" height="5" rx="2" fill="#18181b" stroke={strokeOutline} strokeWidth="0.9" />
            <path
              d="M30,88 L36,68 Q50,55 96,52 L134,34 Q172,24 218,31 L278,52 L322,56 Q334,62 332,88 L300,88 A25,25 0 0,0 250,88 L114,88 A25,25 0 0,0 64,88 Z"
              fill={`url(#paint-${slug})`}
              stroke={strokeOutline}
              strokeWidth="1.4"
            />
            <path d="M138,50 L158,34 Q188,28 220,34 L258,50 Z" fill={`url(#glass-${slug})`} />
            <path d="M38,68 L54,62 L48,72 L36,72 Z" fill="#e0f2fe" opacity="0.85" />
            <path d="M318,62 L331,62 L331,67 L315,67 Z" fill="#ef4444" opacity="0.9" />
          </g>
        )}

        {profileKey === 'supercar' && (
          <g>
            {/* Mid-Engine Wedge Supercar Silhouette */}
            <path
              d="M24,88 L30,72 Q52,55 112,48 L158,31 Q198,27 242,40 L316,50 Q336,56 334,88 L300,88 A26,26 0 0,0 248,88 L116,88 A26,26 0 0,0 64,88 Z"
              fill={`url(#paint-${slug})`}
              stroke={strokeOutline}
              strokeWidth="1.4"
            />
            <path d="M132,48 L166,34 Q200,31 232,42 L248,49 Z" fill={`url(#glass-${slug})`} />
            <path d="M210,56 L244,54 L238,73 L206,72 Z" fill="#090a0f" opacity="0.7" />
            <path d="M34,70 L56,61 L48,72 L32,73 Z" fill="#e0f2fe" opacity="0.85" />
            <path d="M322,57 L334,58 L333,66 L318,66 Z" fill="#ef4444" opacity="0.9" />
          </g>
        )}

        {(profileKey === 'gtr' || profileKey === 'coupe') && (
          <g>
            {/* Widebody Coupé / R35 GT-R Silhouette */}
            {profileKey === 'gtr' && (
              <path d="M300,48 L328,35 L330,41 L306,53 Z" fill="#18181b" stroke={strokeOutline} strokeWidth="0.9" />
            )}
            <path
              d="M32,88 L38,67 Q48,55 96,52 L138,32 Q182,27 224,33 L272,49 L320,53 Q334,59 332,88 L300,88 A25,25 0 0,0 250,88 L116,88 A25,25 0 0,0 66,88 Z"
              fill={`url(#paint-${slug})`}
              stroke={strokeOutline}
              strokeWidth="1.4"
            />
            <path d="M136,50 L158,35 Q192,31 224,36 L256,50 Z" fill={`url(#glass-${slug})`} />
            <path d="M38,67 L55,61 L50,72 L36,72 Z" fill="#e0f2fe" opacity="0.85" />
            <path d="M320,58 L332,59 L331,67 L316,67 Z" fill="#ef4444" opacity="0.9" />
          </g>
        )}

        {/* Front & Rear Tires + Multi-Spoke Wheels */}
        {[93, 275].map((cx) => (
          <g key={cx}>
            <circle cx={cx} cy="88" r="22" fill="#0d0e12" stroke="#334155" strokeWidth="2" />
            <circle cx={cx} cy="88" r="15.5" fill="none" stroke={rim} strokeWidth="2.4" opacity="0.95" />
            <circle cx={cx} cy="88" r="12" fill="#161822" />
            {/* Rotor + Red Caliper Hint */}
            <circle cx={cx} cy="88" r="10.5" fill="none" stroke="#94a3b8" strokeWidth="2" opacity="0.65" />
            <path d={`M${cx - 9},83 A10,10 0 0,0 ${cx - 9},93`} fill="none" stroke="#dc2626" strokeWidth="3" strokeLinecap="round" />
            {/* Spokes */}
            {[0, 45, 90, 135].map((deg) => (
              <line
                key={deg}
                x1={cx - 14 * Math.cos((deg * Math.PI) / 180)}
                y1={88 - 14 * Math.sin((deg * Math.PI) / 180)}
                x2={cx + 14 * Math.cos((deg * Math.PI) / 180)}
                y2={88 + 14 * Math.sin((deg * Math.PI) / 180)}
                stroke={rim}
                strokeWidth="1.6"
                opacity="0.92"
              />
            ))}
            <circle cx={cx} cy="88" r="3" fill={rim} />
          </g>
        ))}
      </svg>
    </div>
  )
}
