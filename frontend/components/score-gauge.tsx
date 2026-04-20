'use client'

interface ScoreGaugeProps {
  score: number
  size?: number
}

function getGrade(score: number): string {
  if (score >= 90) return 'A+'
  if (score >= 80) return 'A'
  if (score >= 70) return 'B'
  if (score >= 60) return 'C'
  if (score >= 40) return 'D'
  return 'F'
}

function getColor(score: number): string {
  if (score >= 80) return '#22C55E'
  if (score >= 60) return '#EAB308'
  if (score >= 40) return '#F97316'
  return '#EF4444'
}

function getTrackColor(score: number): string {
  if (score >= 80) return 'rgba(34,197,94,0.15)'
  if (score >= 60) return 'rgba(234,179,8,0.15)'
  if (score >= 40) return 'rgba(249,115,22,0.15)'
  return 'rgba(239,68,68,0.15)'
}

export function ScoreGauge({ score, size = 200 }: ScoreGaugeProps) {
  const clampedScore = Math.max(0, Math.min(100, score))
  const color = getColor(clampedScore)
  const trackColor = getTrackColor(clampedScore)
  const grade = getGrade(clampedScore)

  // SVG arc math
  // 270° arc: starts at 225° (bottom-left), sweeps clockwise to 315° (bottom-right)
  const cx = size / 2
  const cy = size / 2
  const r = (size / 2) * 0.78
  const strokeWidth = size * 0.09

  const startAngleDeg = 225
  const totalSweepDeg = 270
  const endAngleDeg = startAngleDeg + totalSweepDeg

  function polarToCartesian(angleDeg: number) {
    const rad = ((angleDeg - 90) * Math.PI) / 180
    return {
      x: cx + r * Math.cos(rad),
      y: cy + r * Math.sin(rad),
    }
  }

  function arcPath(startDeg: number, endDeg: number) {
    const start = polarToCartesian(startDeg)
    const end = polarToCartesian(endDeg)
    const largeArc = endDeg - startDeg > 180 ? 1 : 0
    return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 1 ${end.x} ${end.y}`
  }

  // Track arc (full 270°)
  const trackPath = arcPath(startAngleDeg, endAngleDeg)

  // Score arc
  const scoreSweep = (clampedScore / 100) * totalSweepDeg
  const scoreArcPath =
    clampedScore > 0
      ? arcPath(startAngleDeg, startAngleDeg + scoreSweep)
      : ''

  const fontSize = size * 0.175
  const gradeFontSize = size * 0.1
  const labelFontSize = size * 0.075

  return (
    <div className="flex flex-col items-center gap-2">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        aria-label={`Security score: ${clampedScore} out of 100, grade ${grade}`}
        role="img"
      >
        {/* Track */}
        <path
          d={trackPath}
          fill="none"
          stroke={trackColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />

        {/* Score arc */}
        {clampedScore > 0 && (
          <path
            d={scoreArcPath}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            style={{
              filter: `drop-shadow(0 0 ${size * 0.04}px ${color})`,
              transition: 'stroke-dashoffset 0.8s ease',
            }}
          />
        )}

        {/* Score number */}
        <text
          x={cx}
          y={cy - size * 0.03}
          textAnchor="middle"
          dominantBaseline="middle"
          fill={color}
          fontSize={fontSize}
          fontWeight="800"
          fontFamily="Inter, system-ui, sans-serif"
        >
          {clampedScore}
        </text>

        {/* /100 label */}
        <text
          x={cx}
          y={cy + fontSize * 0.6}
          textAnchor="middle"
          dominantBaseline="middle"
          fill="hsl(240 5% 65%)"
          fontSize={labelFontSize}
          fontWeight="500"
          fontFamily="Inter, system-ui, sans-serif"
        >
          / 100
        </text>

        {/* Grade */}
        <text
          x={cx}
          y={cy + size * 0.3}
          textAnchor="middle"
          dominantBaseline="middle"
          fill={color}
          fontSize={gradeFontSize}
          fontWeight="700"
          fontFamily="Inter, system-ui, sans-serif"
        >
          Grade: {grade}
        </text>
      </svg>
    </div>
  )
}
