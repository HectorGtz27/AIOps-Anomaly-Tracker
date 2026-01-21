import { useState, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { AlertTriangle, Settings, Folder, Loader2 } from "lucide-react"
import { getIncidentStatusCounts } from "@/api/incidents"
import type { IncidentStatusCounts } from "@/api/incidents"

interface IncidentStatusSummaryProps {
  refreshTrigger?: number
}

export function IncidentStatusSummary({ refreshTrigger }: IncidentStatusSummaryProps) {
  const [counts, setCounts] = useState<IncidentStatusCounts | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchStatusCounts = async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await getIncidentStatusCounts()
      
      if (response.success) {
        setCounts(response.counts)
      } else {
        setError(response.error || 'Error al cargar los conteos de estado')
      }
    } catch (err) {
      setError('Error de conexión al cargar los conteos de estado')
      console.error('Error loading status counts:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchStatusCounts()
  }, [refreshTrigger])

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        {[1, 2, 3].map((i) => (
          <Card key={i} className="border border-gray-200">
            <CardContent className="p-6">
              <div className="flex items-center justify-center">
                <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    )
  }

  if (error) {
    return (
      <div className="mb-8">
        <Card className="border border-red-200 bg-red-50">
          <CardContent className="p-4">
            <p className="text-red-700 text-sm">{error}</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (!counts) {
    return null
  }

  const statusCards = [
    {
      title: "Active",
      count: counts.active,
      icon: AlertTriangle,
      borderColor: "border-red-200",
      bgColor: "bg-white",
      textColor: "text-gray-900",
      countColor: "text-gray-900"
    },
    {
      title: "Working On",
      count: counts.working_on,
      icon: Settings,
      borderColor: "border-orange-200",
      bgColor: "bg-white",
      textColor: "text-gray-900",
      countColor: "text-gray-900"
    },
    {
      title: "Closed",
      count: counts.closed,
      icon: Folder,
      borderColor: "border-green-200",
      bgColor: "bg-white",
      textColor: "text-gray-900",
      countColor: "text-gray-900"
    }
  ]

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
      {statusCards.map((card) => {
        const IconComponent = card.icon
        return (
          <Card key={card.title} className={`${card.borderColor} ${card.bgColor} shadow-sm`}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className={`text-sm font-medium ${card.textColor} mb-1`}>
                    {card.title}
                  </p>
                  <p className={`text-3xl font-bold ${card.countColor}`}>
                    {card.count}
                  </p>
                </div>
                <div className="flex items-center justify-center w-12 h-12 rounded-full bg-gray-100">
                  <IconComponent className="h-6 w-6 text-gray-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
