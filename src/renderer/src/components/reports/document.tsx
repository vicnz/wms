import { Document, Page, View, Text } from '@react-pdf/renderer'
import { tw } from './styles'
import { GroupedBarChart, GroupedBarItem } from './bar-chart'
import { DonutPieChart, PieSlice } from './pie-chart'
import { PropsWithChildren } from 'react'
import DataTable from './table'

export interface ReportData {
  title: string
  subtitle: string
  date: string
  description?: string
  kpis: Array<{
    label: string
    value: string
    delta: string
    isUp: boolean
  }>
  sections: Array<{
    title: string
    subtitle?: string
    description?: string
    chart?:
      | {
          type: 'bar'
          data: GroupedBarItem[]
          caption?: string
        }
      | {
          type: 'pie'
          data: PieSlice
          caption?: string
        }
    table?: {
      head: Array<string>
      body: Array<Array<string>>
    }
  }>
}

interface DocumentContentProps {
  data: ReportData
}

export function DocumentContent({ data }: DocumentContentProps) {
  return (
    <Document>
      <Page size="A4" style={tw('bg-[#ffffff] text-[#111111] p-[18pt] w-full')}>
        <View
          style={tw('flex-row items-baseline justify-between border-b-2 border-[#c62828] pb-[6pt]')}
        >
          <View>
            <Text style={tw('font-helvetica-bold text-[24pt] tracking-[-0.5pt]')}>
              {data.title}
            </Text>
            <Text style={tw('text-[10pt]')}>{data.date}</Text>
          </View>
          <Text style={tw('text-[5.5pt] text-[#666666]')}>{data.subtitle}</Text>
        </View>
        <View style={{ height: 10 }}></View>
        <Text style={tw(`text-[10pt]`)}>{data.description}</Text>
        <Section title="KPIs">
          <View style={tw('flex-row mt-[7pt]')}>
            {data?.kpis?.map((kpi, idx) => (
              <View key={idx} style={tw('flex-1')}>
                <Text style={tw('text-[8pt]  text-[#666666]')}>{kpi.label}</Text>
                <Text style={tw('font-helvetica-bold text-[18pt] mt-[3pt]')}>{kpi.value}</Text>
                <Text
                  style={tw(kpi.isUp ? 'text-[8pt] text-[#1f7a4d]' : 'text-[8pt] text-[#c62828]')}
                >
                  {kpi.delta}
                </Text>
              </View>
            ))}
          </View>
        </Section>

        <View>
          {data?.sections?.map((item, idx) => (
            <Section title={item.title} key={idx} subtitle={item.subtitle}>
              {item.chart && item.chart.type === 'bar' && (
                <View>
                  <GroupedBarChart data={item.chart.data as any} />
                </View>
              )}
              {item.chart && item.chart.type === 'pie' && (
                <View style={{ width: 'auto', alignSelf: 'center' }}>
                  <DonutPieChart data={item.chart.data as any} centerLabel="Ratio" sizePt={150} />
                </View>
              )}
              {item.table?.body && item.table?.head && (
                <>
                  <DataTable body={item?.table.body} head={item?.table?.head as string[]} />
                  {/* <View>
                    <View
                      style={tw(`border-b border-slate-200 flex-row items-center`)}
                      wrap={false}
                    >
                      {item.table.head?.map((item) => (
                        <Text style={tw('p-2 font-semibold text-[11pt] capitalize')} key={item}>
                          {item}
                        </Text>
                      ))}
                    </View>
                    <View>
                      {item.table.body.map((row, index) => {
                        //@ts-ignore
                        const isLast = index === item.table?.body?.length - 1
                        return (
                          <View
                            key={index}
                            wrap={false}
                            style={tw(
                              `flex-row items-center ${!isLast ? 'border-b border-slate-200' : ''} ${
                                index % 2 === 1 ? 'bg-slate-50' : 'bg-white'
                              }`
                            )}
                          >
                            {row.map((item, subIdx) => (
                              <Text key={subIdx} style={tw('p-2 text-[10pt]')}>
                                {item}
                              </Text>
                            ))}
                          </View>
                        )
                      })}
                    </View>
                  </View> */}
                </>
              )}
              <Text style={tw('mt-[8pt] text-[10pt] text-[#666666]')}>{item.description}</Text>
            </Section>
          ))}
        </View>
      </Page>
    </Document>
  )
}

function Section(props: PropsWithChildren<{ title: string; subtitle?: string }>) {
  return (
    <View style={tw(`mb-[6pt] mt-[6pt]`)}>
      <Text
        style={tw(
          'text-[14pt] tracking-[1.6pt] text-[#666666] border-b-[0.5pt] border-[#e0e0e0] pb-[3pt] mb-[6pt] font-bold'
        )}
      >
        {props.title}
      </Text>
      {props.subtitle && <Text style={tw('text-[11pt] text-[#666666]')}>{props.subtitle}</Text>}
      {props.children}
    </View>
  )
}
