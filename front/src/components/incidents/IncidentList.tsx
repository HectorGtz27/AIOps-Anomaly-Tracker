import type { Incident } from "@/api/incidents"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { Clock } from "lucide-react"

interface IncidentListProps {
  incidents: Incident[]
  selectedIncidentId: number | null
  onSelectIncident: (incidentId: number) => void
  loading?: boolean
}

export function IncidentList({
  incidents,
  selectedIncidentId,
  onSelectIncident,
  loading = false,
}: IncidentListProps) {
  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <Card key={i} className="animate-pulse rounded-2xl">
            <CardContent className="p-4">
              <div className="h-4 bg-gray-200 rounded w-1/3 mb-2"></div>
              <div className="h-3 bg-gray-200 rounded w-2/3"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    )
  }

  if (incidents.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        <p>No hay incidentes disponibles</p>
      </div>
    )
  }

  return (
    <div className="space-y-3" data-testid="incident-list">
      {incidents.map((incident) => (
        <Card
          key={incident.incident_id}
          onClick={() => onSelectIncident(incident.incident_id)}
          className={cn(
            "cursor-pointer transition-all duration-200 rounded-2xl border shadow-sm",
            selectedIncidentId === incident.incident_id
              ? "bg-blue-50 border-blue-200 ring-2 ring-blue-200"
              : "bg-white border-gray-200 hover:bg-gray-50"
          )}
        >
          <CardContent className="p-4">
            <div className="flex items-start justify-between">
              {/* Left section */}
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <h3 className="font-bold text-gray-900 text-lg">
                    INC-{incident.incident_id.toString().padStart(3, "0")}
                  </h3>

                  {/* Status badge */}
                  <Badge
                    className={cn(
                      "text-base font-semibold px-3 py-1 rounded-full border",
                      incident.status === "Active" &&
                      "bg-red-100 text-red-700 border-red-200",
                      incident.status === "Working On" &&
                      "bg-yellow-100 text-yellow-700 border-yellow-200",
                      incident.status === "Closed" &&
                      "bg-green-100 text-green-700 border-green-200"
                    )}
                  >
                    {incident.status}
                  </Badge>

                  {/* Severity badge */}
                  <Badge
                    className={cn(
                      "text-base font-semibold px-3 py-1 rounded-full border",
                      incident.importance_level === "Critical" &&
                      "bg-red-100 text-red-700 border-red-200",
                      incident.importance_level === "Moderate" &&
                      "bg-yellow-100 text-yellow-700 border-yellow-200",
                      incident.importance_level === "Low" &&
                      "bg-green-100 text-green-700 border-green-200"
                    )}
                  >
                    {incident.importance_level}
                  </Badge>

                </div>

                <p className="text-lg font-bold text-gray-900 mb-2">
                  {incident.metric_name}
                </p>
              </div>

              {/* Right section */}
              <div className="flex items-center gap-2 text-gray-500 text-sm">
                <Clock className="h-4 w-4" />
                <span className="font-medium">
                  {new Date(incident.created_at).toLocaleDateString()}, {new Date(incident.created_at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
