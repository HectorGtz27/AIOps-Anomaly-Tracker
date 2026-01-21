"use client"

import { useEffect, useRef, useState } from "react"
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, ResponsiveContainer } from "recharts"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"

const chartConfig = {
  value: {
    label: "Number of Anomalies",
    color: "#00457C",
  },
} satisfies ChartConfig

// Skeleton (lo usa el Dashboard)
export function GraphAnomaliesSkeleton() {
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

type AnomalyMetric = {
  title: string
  value: number
}


export function GraphAnomaliesByMetric({ data }: { data: AnomalyMetric[] }) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [fontSize, setFontSize] = useState(10)

  // Dynamic font-size scaling 
  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    const obs = new ResizeObserver(() => {
      const width = el.offsetWidth
      if (width > 1000) setFontSize(14)
      else if (width > 800) setFontSize(12)
      else if (width > 600) setFontSize(10)
      else if (width > 400) setFontSize(9)
      else setFontSize(6)
    })

    obs.observe(el)
    return () => obs.disconnect()
  }, [])

  return (
    <Card
      ref={containerRef}
      className="w-full rounded-2xl p-3 md:p-4 text-sm md:text-base shadow-sm bg-white"
    >
      <CardHeader className="p-2 pb-0">
        <CardTitle className="text-sm font-semibold">Anomalies per Metric</CardTitle>
        <CardDescription className="text-xs">
          Count of anomalies detected for each metric
        </CardDescription>
      </CardHeader>

      <CardContent className="flex-1 pl-0">
        <div className="w-full h-[140px] sm:h-[160px]">
          <ChartContainer config={chartConfig} className="w-full h-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data}
                margin={{ top: 4, right: 8, left: 0, bottom: 4 }}
              >
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis
                  dataKey="title"
                  tickLine={false}
                  axisLine={false}
                  interval={0}
                  tick={{
                    fontSize,
                    fill: "#000",
                    style: { whiteSpace: "nowrap" },
                  }}
                  tickMargin={4}
                />
                <YAxis
                  domain={[0, "auto"]}
                  tickLine={false}
                  axisLine={false}
                  tickMargin={2}
                  tick={{ fontSize: 12, fill: "#6B7280" }}
                />
                <ChartTooltip
                  cursor={{ fill: "rgba(0,0,0,0.04)" }}
                  content={<ChartTooltipContent />}
                />
                <Bar
                  dataKey="value"
                  fill={chartConfig.value.color}
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </ChartContainer>
        </div>
      </CardContent>
    </Card>
  )
}
