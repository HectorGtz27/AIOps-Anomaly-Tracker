"use client"

import { X } from "lucide-react"
import { ChartBarDefault } from "@/components/charts/ChartBarDefault"
import { ChartLineDefault } from "@/components/charts/ChartLineDefault"
import { ChartPieLabel } from "@/components/charts/ChartPieLabel"
import { ChartRadialShape } from "@/components/charts/ChartRadialShape"
import { Button } from "@/components/ui/button"
import type { ChatResponse } from "@/api/chat"

type GenerativeChartProps = {
  chartData: ChatResponse
  onRemove: () => void
}

export function GenerativeChart({ chartData, onRemove }: GenerativeChartProps) {
  const renderChart = () => {
    if (!chartData.query_results || !chartData.query_results.chartData) {
      return null
    }

    const { title, shortDescription, chartData: data } = chartData.query_results

    switch (chartData.chart) {
      case "bar":
        return (
          <ChartBarDefault
            title={title}
            shortDescription={shortDescription}
            chartData={data}
          />
        )
      case "line":
        return (
          <ChartLineDefault
            title={title}
            shortDescription={shortDescription}
            chartData={data}
          />
        )
      case "pie":
        return (
          <ChartPieLabel
            title={title}
            shortDescription={shortDescription}
            chartData={data}
          />
        )
      case "radial":
        return (
          <ChartRadialShape
            title={title}
            shortDescription={shortDescription}
            chartData={data}
          />
        )
      default:
        return null
    }
  }

  const chart = renderChart()
  
  if (!chart) {
    return null
  }

  // Render chart with remove button overlay
  // The chart components already return Cards, so we just add the remove button as an overlay
  return (
    <div className="relative group">
      {/* Remove button overlay */}
      <Button
        variant="ghost"
        size="icon"
        className="absolute top-2 right-2 z-10 h-8 w-8 text-gray-400 hover:text-gray-600 hover:bg-white/80 bg-white/60 opacity-0 group-hover:opacity-100 transition-opacity shadow-sm"
        onClick={onRemove}
      >
        <X className="h-4 w-4" />
      </Button>
      {chart}
    </div>
  )
}