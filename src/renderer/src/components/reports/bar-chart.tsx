import { View, Text } from '@react-pdf/renderer'
import { tw } from './styles'

export interface BarSeries {
  /** X-axis label, for example: "Jan". */
  label: string
  value: number
  color: string
}

/**
 * One metric rendered across multiple x-axis labels.
 *
 * Example: `{ category: 'Balance', data: [{ label: 'Jan', value: 1200, color: '#c62828' }] }`
 */
export interface GroupedBarItem {
  category: string
  data: BarSeries[]
}

interface GroupedBarChartProps {
  data: GroupedBarItem[]
  maxValue?: number // defaults to auto-scaled max
  chartHeightPt?: number // plotting area height in pt (e.g. 95)
  gridLines?: number // number of horizontal guide lines (e.g. 4)
  formatValue?: (v: number) => string
}

export function GroupedBarChart({
  data,
  maxValue,
  chartHeightPt = 95,
  gridLines = 4,
  formatValue = (v) => `PHP ${v}`
}: GroupedBarChartProps) {
  // Input is series-first (Balance, Collected), while the chart is drawn
  // label-first (Jan, Feb, ...). Collect and transpose the labels here.
  const labels = [...new Set(data.flatMap((series) => series.data.map((item) => item.label)))]
  const computedMax =
    maxValue ?? Math.max(1, ...data.flatMap((series) => series.data.map((item) => item.value)))

  // Leave room above the tallest bar for its value label (~14pt)
  const usableHeightPt = Math.max(24, chartHeightPt - 14)

  return (
    <View style={tw('w-full')}>
      {/* Plot Area */}
      <View
        style={[
          tw('relative flex-row items-end justify-around px-[8pt]'),
          { height: `${chartHeightPt}pt` }
        ]}
      >
        {/* Horizontal Gridlines */}
        {Array.from({ length: gridLines }).map((_, idx) => {
          const topPct = (idx / Math.max(1, gridLines - 1)) * 100
          return (
            <View
              key={idx}
              style={[
                tw('absolute left-0 right-0 border-t-[0.5pt] border-[#eceff1]'),
                { top: `${topPct}%` }
              ]}
            />
          )
        })}

        {/* Label Groups (Jan, Feb, ...) */}
        {labels.map((label) => (
          <View key={label} style={tw('flex-1 flex-row items-end justify-center h-full z-10')}>
            {data.map((series) => {
              const bar = series.data.find((item) => item.label === label)
              const value = bar?.value ?? 0
              const barHeightPt = Math.max(0, (value / computedMax) * usableHeightPt)

              return (
                <View key={series.category} style={tw('items-center mx-[2pt]')}>
                  {/* Value Label Above Bar */}
                  {value > 0 && (
                    <Text style={tw('text-[7pt] text-[#333333] mb-[2pt]')}>
                      {formatValue(value)}
                    </Text>
                  )}

                  {/* Bar */}
                  <View
                    style={[
                      tw('w-[34pt]'),
                      {
                        height: `${barHeightPt}pt`,
                        backgroundColor: bar?.color ?? '#d1d5db'
                      }
                    ]}
                  />
                </View>
              )
            })}
          </View>
        ))}
      </View>

      {/* X-Axis Baseline & Category Labels */}
      <View style={tw('flex-row border-t-[0.5pt] border-[#e0e4e8] pt-[4pt]')}>
        {labels.map((label) => (
          <View key={label} style={tw('flex-1 items-center')}>
            <Text style={tw('text-[7.5pt] text-[#666666]')}>{label}</Text>
          </View>
        ))}
      </View>

      {/* Series Legend */}
      <View style={tw('flex-row justify-center mt-[6pt]')}>
        {data.map((series) => (
          <View key={series.category} style={tw('flex-row items-center mx-[5pt]')}>
            <View
              style={[
                tw('w-[7pt] h-[7pt] mr-[3pt]'),
                { backgroundColor: series.data[0]?.color ?? '#d1d5db' }
              ]}
            />
            <Text style={tw('text-[7pt] text-[#666666]')}>{series.category}</Text>
          </View>
        ))}
      </View>
    </View>
  )
}
