import { View, Text, Svg, Path, Circle } from '@react-pdf/renderer'
import { tw } from './styles' // your createTw instance

export interface PieSlice {
  label: string
  value: number
  color: string
}

interface DonutPieChartProps {
  data: PieSlice[]
  sizePt?: number // diameter in pt (e.g. 90)
  donutRatio?: number // 0 = full pie, 0.55 = donut (inner radius / outer radius)
  centerLabel?: string
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad)
  }
}

function describeSlice(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  const start = polarToCartesian(cx, cy, r, endAngle)
  const end = polarToCartesian(cx, cy, r, startAngle)
  const largeArcFlag = endAngle - startAngle > 180 ? 1 : 0

  return [
    `M ${cx} ${cy}`,
    `L ${start.x} ${start.y}`,
    `A ${r} ${r} 0 ${largeArcFlag} 0 ${end.x} ${end.y}`,
    'Z'
  ].join(' ')
}

export function DonutPieChart({
  data,
  sizePt = 90,
  donutRatio = 0.58,
  centerLabel
}: DonutPieChartProps) {
  const total = data.reduce((sum, d) => sum + Math.max(0, d.value), 0)
  const cx = sizePt / 2
  const cy = sizePt / 2
  const r = sizePt / 2
  const holeR = donutRatio > 0 ? r * Math.min(0.9, Math.max(0, donutRatio)) : 0

  let currentAngle = 0

  return (
    <View style={{ width: '100%', flexDirection: 'row', alignItems: 'center' }}>
      {/* Chart SVG */}
      <View style={{ width: `${sizePt}pt`, height: `${sizePt}pt` }}>
        <Svg width={sizePt} height={sizePt} viewBox={`0 0 ${sizePt} ${sizePt}`}>
          {total > 0 &&
            data.map((slice, idx) => {
              const val = Math.max(0, slice.value)
              if (val === 0) return null

              const sweep = (val / total) * 360
              const startAngle = currentAngle
              const endAngle = currentAngle + sweep
              currentAngle = endAngle

              // Full 360-degree single slice fallback
              if (sweep >= 359.99) {
                return <Circle key={idx} cx={cx} cy={cy} r={r} fill={slice.color} />
              }

              return (
                <Path
                  key={idx}
                  d={describeSlice(cx, cy, r, startAngle, endAngle)}
                  fill={slice.color}
                />
              )
            })}

          {/* Donut Cutout */}
          {holeR > 0 && (
            <Circle
              cx={cx}
              cy={cy}
              r={holeR}
              fill="#ffffff" // match your page/card background color
            />
          )}
        </Svg>

        {/* Optional Centered Donut Label */}
        {holeR > 0 && centerLabel && (
          <View style={[tw('absolute inset-0 items-center justify-center')]}>
            <Text style={tw('text-[7.5pt] font-helvetica-bold text-[#222222]')}>{centerLabel}</Text>
          </View>
        )}
      </View>

      {/* Legend Using Your Existing Layout Pattern */}
      <View style={{ marginLeft: 14, flexGrow: 1, flexShrink: 1 }}>
        {data.map((slice) => {
          const pct = total > 0 ? Math.round((slice.value / total) * 100) : 0
          return (
            <View key={slice.label} style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View
                style={{
                  width: 7,
                  height: 7,
                  marginRight: 6,
                  flexShrink: 0,
                  backgroundColor: slice.color
                }}
              />

              <Text style={{ flexGrow: 1, flexShrink: 1, minWidth: 80, fontSize: 8 }}>
                {slice.label}
              </Text>

              <Text style={{ width: 42, flexShrink: 0, fontSize: 8 }}>{slice.value}</Text>

              <Text style={{ width: 26, flexShrink: 0, textAlign: 'right', fontSize: 7.5 }}>
                {pct}%
              </Text>
            </View>
          )
        })}
      </View>
    </View>
  )
}
