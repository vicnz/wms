import { View, Text } from '@react-pdf/renderer'
import { createTw } from '@react-pdf/tailwind'

const tw = createTw({
  ptPerRem: 12
})

function computeColumnWeights(head = [], body = []) {
  const colCount = head.length
  if (colCount === 0) return []

  // Measure longest/average text weight per column across header and body
  const weights = head.map((heading, colIndex) => {
    const headerLen = String(heading ?? '').trim().length

    let maxCellLen = headerLen
    let totalCellLen = headerLen
    let count = 1

    for (const row of body) {
      const text = String(row?.[colIndex] ?? '').trim()
      const len = text.length
      if (len > maxCellLen) maxCellLen = len
      totalCellLen += len
      count += 1
    }

    const avgLen = totalCellLen / count
    // Blend peak length and average length, with a floor so short columns don't collapse
    const score = Math.max(4, maxCellLen * 0.65 + avgLen * 0.35)
    return score
  })

  // Normalize weights to clean integers for flexGrow
  const minWeight = Math.min(...weights)
  return weights.map((w) => Math.max(1, Math.round(w / minWeight)))
}

export default function DataTable({
  head = [],
  body = []
}: {
  head: string[]
  body: Array<string[]>
}) {
  const colCount = head.length
  if (colCount === 0) return null

  const colWeights = computeColumnWeights(head as any, body as any)

  return (
    <View style={tw('w-full flex-col border border-gray-300 rounded')}>
      {/* Header Row */}
      <View
        style={tw('flex-row items-center bg-gray-100 border-b border-gray-300 py-2.5 px-3')}
        wrap={false}
      >
        {head.map((heading, colIndex) => {
          const weight = colWeights[colIndex] ?? 1

          return (
            <View
              key={colIndex}
              style={{ ...tw('min-w-0 shrink px-2'), flexGrow: weight, flexBasis: 0 }}
            >
              <Text
                style={tw(
                  'text-[9.5px] font-bold uppercase tracking-wider text-gray-700 text-left'
                )}
              >
                {heading}
              </Text>
            </View>
          )
        })}
      </View>

      {/* Body Rows */}
      {body.map((rowCells, rowIndex) => {
        const isLast = rowIndex === body.length - 1

        return (
          <View
            key={rowIndex}
            style={tw(
              `flex-row items-start py-2.5 px-3 ${isLast ? '' : 'border-b border-gray-200'}`
            )}
            wrap={false}
          >
            {head.map((_, colIndex) => {
              const weight = colWeights[colIndex] ?? 1
              const cellValue = String(rowCells?.[colIndex] ?? '')
              const isLongToken = !/\s/.test(cellValue) && cellValue.length > 24

              return (
                <View
                  key={colIndex}
                  style={{ ...tw('min-w-0 shrink px-2'), flexGrow: weight, flexBasis: 0 }}
                >
                  <Text
                    style={tw(
                      `text-[10px] leading-normal text-gray-900 text-left ${
                        isLongToken ? 'break-all' : ''
                      }`
                    )}
                  >
                    {cellValue}
                  </Text>
                </View>
              )
            })}
          </View>
        )
      })}
    </View>
  )
}
