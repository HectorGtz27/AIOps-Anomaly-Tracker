"use client"

import { useNavigate } from "react-router-dom"
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card"

type Incident = {
  incident_id: number
  metric_name: string
  importance_level: string
}

// 🔥 Severity badge component
function SeverityBadge({ level }: { level: string }) {
  const base = "px-3 py-1 rounded-full text-xs font-medium"

  const colors: Record<string, string> = {
    Critical: "bg-red-100 text-red-700 border border-red-200",
    Moderate: "bg-yellow-100 text-yellow-700 border border-yellow-200",
    Low: "bg-green-100 text-green-700 border border-green-200",
  }

  return (
    <span className={`${base} ${colors[level] || "bg-gray-100 text-gray-600"}`}>
      {level}
    </span>
  )
}

// Skeleton loader (Dashboard lo usa mientras carga)
export function ActiveIncidentsSkeleton() {
  return (
    <Card className="w-full h-full rounded-2xl p-4 bg-white shadow-sm animate-pulse flex flex-col">
      <CardHeader className="p-0 mb-3">
        <div className="h-4 bg-gray-200/60 rounded w-1/3 mb-2" />
        <div className="h-3 bg-gray-200/60 rounded w-1/2" />
      </CardHeader>
      <CardContent className="p-0 flex-1">
        <div className="space-y-2">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-6 bg-gray-200/50 rounded" />
          ))}
        </div>
      </CardContent>
    </Card>
  )
}


export function ActiveIncidentsTable({ data }: { data: Incident[] }) {
  const navigate = useNavigate()
  const incidents = data 

  const formatIncidentCode = (id: number) =>
    `INC-${id.toString().padStart(3, "0")}`

  return (
    <Card className="w-full h-full rounded-2xl p-4 bg-white shadow-sm flex flex-col">
      <CardHeader className="p-0 mb-3">
        <CardTitle className="text-sm font-semibold">Active Incidents</CardTitle>
        <CardDescription className="text-xs text-gray-500">
          List of currently active incidents detected by the system
        </CardDescription>
      </CardHeader>

      <CardContent className="p-0 flex-1 overflow-y-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-xs text-gray-500">
              <th className="py-2 text-left">ID</th>
              <th className="py-2 text-left">Metric</th>
              <th className="py-2 text-left">Severity</th>
            </tr>
          </thead>

          <tbody>
            {incidents.map((row) => (
              <tr key={row.incident_id}
                  className="group border-b last:border-none cursor-pointer hover:bg-gray-50 transition-all"
                  onClick={() => navigate(`/incidents?selected=${row.incident_id}`)}
              >
                <td className="py-2 font-medium ">
                  {formatIncidentCode(row.incident_id)}
                  <span className="opacity-0 group-hover:opacity-100 transition-opacity text-gray-500 pl-2">
                    →
                  </span>
                </td>

                <td className="py-2">{row.metric_name}</td>

                <td className="py-2">
                  <SeverityBadge level={row.importance_level} />
                </td>
              </tr>
            ))}

            {incidents.length === 0 && (
              <tr>
                <td colSpan={3} className="py-4 text-center text-gray-500">
                  No active incidents found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </CardContent>
    </Card>
  )
}
