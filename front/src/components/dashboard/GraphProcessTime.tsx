"use client"

import { CartesianGrid, Line, LineChart, XAxis, YAxis, ResponsiveContainer } from "recharts"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"

const chartConfig: ChartConfig = {
  value: {
    label: "Average Time (ms)",
    color: "#00457C",
  },
}

type ChartData = {
  title: string
  value: number
  anomaly: number
}

// Skeleton
export function GraphProcessTimeSkeleton() {
  return (
    <Card className="w-full rounded-2xl p-3 md:p-4 bg-white shadow-sm animate-pulse">
      <div className="space-y-2 mb-4">
        <div className="h-4 bg-gray-200/60 rounded w-1/3"></div>
        <div className="h-3 bg-gray-200/60 rounded w-1/2"></div>
      </div>
      <div className="h-[140px] sm:h-[160px] bg-gray-200/50 rounded-xl"></div>
    </Card>
  )
}

export function GraphProcessTime({ data }: { data: ChartData[] }) {
  return (
    <Card className="w-full rounded-2xl p-3 md:p-4 text-sm md:text-base shadow-sm bg-white">
      <CardHeader className="p-2 pb-0">
        <CardTitle className="text-sm font-semibold">Average Processing Time</CardTitle>
        <CardDescription className="text-xs">
          Hourly average with highlighted detected anomalies
        </CardDescription>
      </CardHeader>

      <CardContent className="flex-1 pl-0">
        <div className="w-full h-[140px] sm:h-[160px]">
          <ChartContainer config={chartConfig} className="w-full h-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={data}
                margin={{ left: 8, right: 8, top: 4, bottom: 4 }}
              >
                <CartesianGrid vertical={false} strokeDasharray="3 3" />

                <XAxis
                  dataKey="title"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={2}
                />

                <YAxis
                  domain={[0, "auto"]}
                  tickLine={false}
                  axisLine={false}
                  tickMargin={2}
                />

                <ChartTooltip cursor={false} content={<ChartTooltipContent />} />

                <Line
                  type="monotone"
                  dataKey="value"
                  stroke={chartConfig.value.color}
                  strokeWidth={2}
                  dot={(props: any) => {
                    const { cx, cy, payload, index } = props
                    return (
                      <circle
                        key={`dot-${index}-${payload?.title}`}
                        cx={cx}
                        cy={cy}
                        r={payload?.anomaly === 1 ? 5 : 3}
                        fill={payload?.anomaly === 1 ? "#d33a3aff" : "white"}
                        stroke={payload?.anomaly === 1 ? "#d33a3aff" : "#00457C"}
                        strokeWidth={1.5}
                      />
                    )
                  }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </ChartContainer>
        </div>
      </CardContent>
    </Card>
  )
}
