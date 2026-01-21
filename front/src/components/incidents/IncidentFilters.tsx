import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Filter, X, Search } from "lucide-react"
import { cn } from "@/lib/utils"
import type { IncidentFilters } from "@/api/incidents"

interface IncidentFiltersProps {
  filters: IncidentFilters
  onFiltersChange: (filters: IncidentFilters) => void
  loading?: boolean
}

const IMPORTANCE_LEVELS = [
  { value: "Critical", label: "Critical", color: "bg-red-100 text-red-700 border-red-200" },
  { value: "Moderate", label: "Moderate", color: "bg-yellow-100 text-yellow-700 border-yellow-200" },
  { value: "Low", label: "Low", color: "bg-green-100 text-green-700 border-green-200" }
]

const STATUS_OPTIONS = [
  { value: "Active", label: "Active", color: "bg-red-100 text-red-700 border-red-200" },
  { value: "Working On", label: "Working On", color: "bg-yellow-100 text-yellow-700 border-yellow-200" },
  { value: "Closed", label: "Closed", color: "bg-green-100 text-green-700 border-green-200" }
]

export function IncidentFilters({ filters, onFiltersChange, loading = false }: IncidentFiltersProps) {
  const handleImportanceLevelChange = (level: string) => {
    const newFilters = { ...filters }
    if (filters.importance_level === level) {
      // Remove filter if already selected
      delete newFilters.importance_level
    } else {
      // Set new filter
      newFilters.importance_level = level
    }
    onFiltersChange(newFilters)
  }

  const handleStatusChange = (status: string) => {
    const newFilters = { ...filters }
    if (filters.status === status) {
      // Remove filter if already selected
      delete newFilters.status
    } else {
      // Set new filter
      newFilters.status = status
    }
    onFiltersChange(newFilters)
  }

  const handleIncidentIdChange = (value: string) => {
    const newFilters = { ...filters }
    const incidentId = value.trim()
    
    if (incidentId === '') {
      // Remove filter if input is empty
      delete newFilters.incident_id
    } else {
      const id = parseInt(incidentId, 10)
      if (!isNaN(id) && id > 0) {
        // Set new filter if valid number
        newFilters.incident_id = id
      } else {
        // Don't update if invalid number
        return
      }
    }
    onFiltersChange(newFilters)
  }

  const clearAllFilters = () => {
    onFiltersChange({})
  }

  const hasActiveFilters = filters.importance_level || filters.status || filters.incident_id

  return (
    <Card className="mb-6" data-testid="incident-filters-card">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Filters
          </CardTitle>
          {hasActiveFilters && (
            <Button
              variant="outline"
              size="sm"
              onClick={clearAllFilters}
              disabled={loading}
              className="flex items-center gap-1"
              data-testid="clear-filters-button"
            >
              <X className="h-4 w-4" />
              Clear
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Incident ID Filter */}
        <div>
          <h4 className="font-medium text-gray-900 mb-2">Search incident by ID</h4>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              type="number"
              placeholder="Ex: 123"
              value={filters.incident_id || ''}
              onChange={(e) => handleIncidentIdChange(e.target.value)}
              disabled={loading}
              className="pl-10"
              min="1"
              data-testid="incident-id-filter-input"
            />
          </div>
          {filters.incident_id && (
            <p className="text-xs text-gray-500 mt-1" data-testid="incident-id-filter-message">
              Mostrando solo el incidente #{filters.incident_id}
            </p>
          )}
        </div>

        {/* Importance Level Filter */}
        <div>
          <h4 className="font-medium text-gray-900 mb-2">Importance Level</h4>
          <div className="flex flex-wrap gap-2" data-testid="importance-level-filters">
            {IMPORTANCE_LEVELS.map((level) => (
              <Badge
                key={level.value}
                className={cn(
                  "cursor-pointer transition-all duration-200 text-sm font-semibold px-3 py-1 rounded-full border",
                  level.color,
                  filters.importance_level === level.value && "ring-2 ring-blue-300 ring-offset-1"
                )}
                onClick={() => handleImportanceLevelChange(level.value)}
                data-testid={`importance-filter-${level.value.toLowerCase()}`}
              >
                {level.label}
              </Badge>
            ))}
          </div>
        </div>

        {/* Status Filter */}
        <div>
          <h4 className="font-medium text-gray-900 mb-2">Status</h4>
          <div className="flex flex-wrap gap-2" data-testid="status-filters">
            {STATUS_OPTIONS.map((status) => (
              <Badge
                key={status.value}
                className={cn(
                  "cursor-pointer transition-all duration-200 text-sm font-semibold px-3 py-1 rounded-full border",
                  status.color,
                  filters.status === status.value && "ring-2 ring-blue-300 ring-offset-1"
                )}
                onClick={() => handleStatusChange(status.value)}
                data-testid={`status-filter-${status.value.toLowerCase().replace(' ', '-')}`}
              >
                {status.label}
              </Badge>
            ))}
          </div>
        </div>

        {/* Active Filters Summary */}
        {hasActiveFilters && (
          <div className="pt-2 border-t border-gray-200" data-testid="active-filters-summary">
            <p className="text-sm text-gray-600 mb-2">Active Filters:</p>
            <div className="flex flex-wrap gap-2" data-testid="active-filters-badges">
              {filters.incident_id && (
                <Badge variant="secondary" className="text-xs" data-testid="active-filter-incident-id">
                  ID: #{filters.incident_id}
                </Badge>
              )}
              {filters.importance_level && (
                <Badge variant="secondary" className="text-xs" data-testid="active-filter-importance">
                  Importance: {filters.importance_level}
                </Badge>
              )}
              {filters.status && (
                <Badge variant="secondary" className="text-xs" data-testid="active-filter-status">
                  Status: {filters.status}
                </Badge>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
