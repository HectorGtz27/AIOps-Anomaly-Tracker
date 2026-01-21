"use client"

import { IconTrendingDown, IconTrendingUp } from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { Card, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card"
import type { Metric } from "@/api/dashboard"


// Skeleton used by Dashboard
export function MetricCardSkeletonGrid() {
  return (
    <div className="w-full">
      <div className="grid w-full max-w-[1400px] grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <div
            key={i}
            className="w-full rounded-2xl p-0 md:p-4 text-sm md:text-base shadow-sm bg-white border-l-8 border-l-[#8EC63F]/40 animate-pulse"
          >
            <div className="space-y-3 p-0">
              <div className="h-4 bg-gray-200/60 rounded w-1/2"></div>
              <div className="h-8 bg-gray-200/60 rounded w-2/3"></div>
              <div className="space-y-2 mt-2">
                <div className="h-4 bg-gray-200/60 rounded w-1/3"></div>
                <div className="h-4 bg-gray-200/60 rounded w-2/5"></div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}


export function MetricCard({ metrics }: { metrics: Metric[] }) {
  return (
    <div className="w-full flex justify-center">
      <div className="grid w-full max-w-[1400px] grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {metrics.map((metric, i) => {
          const isUp = metric.current_value > metric.previous_value
          const isDown = metric.current_value < metric.previous_value
          const percentChange = metric.percent_change?.toFixed(2) ?? "0.00"

          const trendColor = isUp
            ? "text-green-600 border-green-500"
            : isDown
            ? "text-red-600 border-red-500"
            : "text-gray-500 border-gray-300"

          const statusLabel = metric.status_label ?? "Unknown"
          const anomalyLabel = metric.anomaly_label ?? "Normal"

          const statusDotColor =
            statusLabel.includes("Warning")
              ? "bg-yellow-400"
              : statusLabel.includes("Critical")
              ? "bg-red-500"
              : "bg-gray-400"

          const anomalyDotColor = anomalyLabel.includes("Anomaly Detected")
            ? "bg-red-500"
            : "bg-gray-400"

          const anomalyText = anomalyLabel.includes("Anomaly Detected")
            ? "Anomaly detected"
            : "No anomaly detected"

          return (
            <Card
              key={i}
              className="w-full rounded-2xl p-3 md:p-4 text-sm md:text-base shadow-sm transition-transform hover:scale-[1.01] bg-white border-l-8 border-l-[#8EC63F]/50"
            >
              <CardHeader className="p-0">
                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 overflow-hidden">
                  <CardDescription className="text-gray-500 font-medium text-xs md:text-sm truncate">
                    {metric.metric_name.replaceAll("_", " ")}
                  </CardDescription>

                  <Badge
                    variant="outline"
                    className={`flex items-center gap-1 px-2 py-0.5 border ${trendColor} text-xs`}
                  >
                    {isUp && <IconTrendingUp className="w-3 h-3" />}
                    {isDown && <IconTrendingDown className="w-3 h-3" />}
                    <span>{percentChange}%</span>
                  </Badge>
                </div>

                <CardTitle className="text-2xl md:text-3xl font-semibold tabular-nums mt-0 mb-0">
                  {metric.current_value}
                </CardTitle>
              </CardHeader>

              <CardFooter className="flex-col items-start gap-2 text-xs md:text-sm text-gray-600 mt-0 mb-0 p-0">
                <div className="flex items-center gap-2">
                  <span className={`w-2.5 h-2.5 rounded-full ${statusDotColor}`} />
                  <span>{statusLabel}</span>
                </div>

                <div className="flex items-center gap-2">
                  <span className={`w-2.5 h-2.5 rounded-full ${anomalyDotColor}`} />
                  <span>{anomalyText}</span>
                </div>
              </CardFooter>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
