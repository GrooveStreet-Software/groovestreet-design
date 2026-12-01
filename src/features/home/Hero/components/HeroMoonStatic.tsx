"use client";

const craters = [
  { cx: 120, cy: 110, r: 26 },
  { cx: 250, cy: 92, r: 16 },
  { cx: 302, cy: 168, r: 22 },
  { cx: 92, cy: 214, r: 18 },
  { cx: 160, cy: 262, r: 34 },
  { cx: 256, cy: 248, r: 20 },
  { cx: 322, cy: 284, r: 12 },
  { cx: 200, cy: 332, r: 14 },
  { cx: 72, cy: 318, r: 10 },
  { cx: 210, cy: 150, r: 12 },
];

export function HeroMoonStatic() {
  return (
    <div className="relative flex h-full w-full items-center justify-center">
      <div className="pointer-events-none absolute inset-0 rounded-full bg-[radial-gradient(circle_at_32%_28%,rgba(214,224,238,0.30),transparent_62%)] blur-3xl" />

      <svg
        viewBox="0 0 400 400"
        role="img"
        aria-label="Stylised moon"
        className="relative h-full w-full drop-shadow-[0_0_70px_rgba(120,140,170,0.22)]"
      >
        <defs>
          <radialGradient id="moonSphere" cx="34%" cy="30%" r="78%">
            <stop offset="0%" stopColor="#eef0f4" />
            <stop offset="22%" stopColor="#c9ccd3" />
            <stop offset="48%" stopColor="#9a9da5" />
            <stop offset="72%" stopColor="#5c5f67" />
            <stop offset="90%" stopColor="#2a2c31" />
            <stop offset="100%" stopColor="#0d0e11" />
          </radialGradient>
          <radialGradient id="moonShadow" cx="72%" cy="76%" r="72%">
            <stop offset="0%" stopColor="rgba(0,0,0,0)" />
            <stop offset="58%" stopColor="rgba(0,0,0,0.15)" />
            <stop offset="100%" stopColor="rgba(0,0,0,0.82)" />
          </radialGradient>
          <radialGradient id="craterDark">
            <stop offset="0%" stopColor="rgba(16,18,24,0.55)" />
            <stop offset="70%" stopColor="rgba(16,18,24,0.12)" />
            <stop offset="100%" stopColor="rgba(16,18,24,0)" />
          </radialGradient>
          <filter
            id="moonTexture"
            x="-20%"
            y="-20%"
            width="140%"
            height="140%"
          >
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.8"
              numOctaves="3"
              seed="7"
              result="noise"
            />
            <feColorMatrix
              in="noise"
              type="saturate"
              values="0"
              result="gray"
            />
            <feComponentTransfer in="gray">
              <feFuncA type="linear" slope="0.16" />
            </feComponentTransfer>
          </filter>
          <clipPath id="moonClip">
            <circle cx="200" cy="200" r="186" />
          </clipPath>
        </defs>

        <circle cx="200" cy="200" r="186" fill="url(#moonSphere)" />

        <g clipPath="url(#moonClip)">
          <ellipse cx="150" cy="140" rx="80" ry="60" fill="rgba(40,42,50,0.22)" />
          <ellipse cx="260" cy="110" rx="50" ry="40" fill="rgba(40,42,50,0.18)" />
          <ellipse cx="110" cy="262" rx="60" ry="70" fill="rgba(40,42,50,0.20)" />
          <ellipse cx="290" cy="240" rx="46" ry="52" fill="rgba(40,42,50,0.14)" />

          {craters.map(({ cx, cy, r }) => (
            <g key={`${cx}-${cy}`}>
              <ellipse cx={cx} cy={cy} rx={r} ry={r} fill="url(#craterDark)" />
              <ellipse
                cx={cx - r * 0.14}
                cy={cy - r * 0.14}
                rx={r * 0.82}
                ry={r * 0.82}
                fill="none"
                stroke="rgba(255,255,255,0.16)"
                strokeWidth={Math.max(1, r * 0.14)}
              />
            </g>
          ))}

          <rect
            x="0"
            y="0"
            width="400"
            height="400"
            filter="url(#moonTexture)"
            style={{ mixBlendMode: "overlay" }}
          />

          <circle cx="200" cy="200" r="186" fill="url(#moonShadow)" />
          <circle
            cx="200"
            cy="200"
            r="185"
            fill="none"
            stroke="rgba(255,255,255,0.16)"
            strokeWidth="1.5"
          />
        </g>
      </svg>
    </div>
  );
}
