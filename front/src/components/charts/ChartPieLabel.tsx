"use client"

import { Pie, PieChart } from "recharts"

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"
import type { chatChartProps } from "@/interfaces/chat-charts"

export const description = "A pie chart with a label"

export function ChartPieLabel({ title, shortDescription, chartData }: chatChartProps) {
  const colorPalette = [
    "#8EC63F",
    "#7AB136",
    "#6A9D2F",
    "#5A8A29",
    "#4A7723",
    "#3B651D",
  ];

  const chartDataWithColors = chartData.map((item, index) => ({
    ...item,
    fill: colorPalette[index % colorPalette.length],
  }));

  const chartConfig: ChartConfig = Object.fromEntries(
    chartData.map((item, index) => [
      item.title,
      {
        label: item.title,
        color: colorPalette[index % colorPalette.length],
      },
    ])
  );

  return (
    <Card className="flex flex-col">
      <CardHeader className="items-center pb-0">
        <CardTitle>Pie Chart - Label</CardTitle>
        <CardDescription>{title}</CardDescription>
      </CardHeader>
      <CardContent className="flex-1 pb-0">
        <ChartContainer
          config={chartConfig}
          className="[&_.recharts-pie-label-text]:fill-foreground mx-auto aspect-square max-h-[250px] pb-0"
        >
          <PieChart>
            <ChartTooltip content={<ChartTooltipContent hideLabel />} />
            <Pie
              data={chartDataWithColors}
              dataKey="value"
              nameKey="title"
            />
          </PieChart>
        </ChartContainer>
      </CardContent>
      <CardFooter className="flex-col gap-2 text-sm">
        <div className="text-muted-foreground leading-none">
          {shortDescription}
        </div>
      </CardFooter>
    </Card>
  );
}