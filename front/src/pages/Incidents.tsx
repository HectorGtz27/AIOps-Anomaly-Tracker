import { useState, useEffect } from "react"
import { useLocation } from "react-router-dom"
import { getIncidents, getIncidentById } from "@/api/incidents"
import type { Incident, PaginationInfo, IncidentFilters } from "@/api/incidents"
import { IncidentList } from "@/components/incidents/IncidentList"
import { IncidentDetails } from "@/components/incidents/IncidentDetails"
import { IncidentStatusSummary } from "@/components/incidents/IncidentStatusSummary"
import { IncidentFilters as IncidentFiltersComponent } from "@/components/incidents/IncidentFilters"
import { Pagination } from "@/components/incidents/Pagination"
import { AlertCircle } from "lucide-react"

export default function Incidents() {
  const [incidents, setIncidents] = useState<Incident[]>([])
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null)
  const [selectedIncidentId, setSelectedIncidentId] = useState<number | null>(null)
  const [pagination, setPagination] = useState<PaginationInfo | null>(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [detailsLoading, setDetailsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [statusRefreshTrigger, setStatusRefreshTrigger] = useState(0)
  const [filters, setFilters] = useState<IncidentFilters>({})
  const location = useLocation()
  const params = new URLSearchParams(location.search)
  const selectedFromURL = params.get("selected")  

  // Load incidents on component mount and when page or filters change
  useEffect(() => {
    loadIncidents(currentPage)
  }, [currentPage, filters])

    // Auto-select incident ONLY when ?selected=ID exists in URL (dashboard click)
  useEffect(() => {
    if (selectedFromURL) {
      handleSelectIncident(Number(selectedFromURL))
    }
  }, [selectedFromURL])

  const loadIncidents = async (page: number = 1) => {
    try {
      setLoading(true)
      setError(null)
      const response = await getIncidents(page, 10, filters)
      
      if (response.success) {
        setIncidents(response.incidents)
        setPagination(response.pagination)
        // Only Auto-select first incident if available and it's the first page and it's NOT coming from dashboard
        if (!selectedFromURL && response.incidents.length > 0 && page === 1) {
          handleSelectIncident(response.incidents[0].incident_id)
        }
      } else {
        setError(response.error || 'Error loading incidents. ')
      }
    } catch (err) {
      setError('Connection error while loading incidents.')
      console.error('Error loading incidents:', err)
    } finally {
      setLoading(false)
    }
  }

  const handlePageChange = (page: number) => {
    setCurrentPage(page)
    // Clear selected incident when changing pages
    setSelectedIncident(null)
    setSelectedIncidentId(null)
  }

  const handleFiltersChange = (newFilters: IncidentFilters) => {
    setFilters(newFilters)
    setCurrentPage(1) // Reset to first page when filters change
    // Clear selected incident when filters change
    setSelectedIncident(null)
    setSelectedIncidentId(null)
  }

  const handleSelectIncident = async (incidentId: number) => {
    try {
      setDetailsLoading(true)
      setSelectedIncidentId(incidentId)
      
      const response = await getIncidentById(incidentId)
      
      if (response.success) {
        // Handle both single incident and array of incidents
        if (Array.isArray(response.incident)) {
          setSelectedIncident(response.incident[0])
        } else {
          setSelectedIncident(response.incident)
        }
      } else {
        setError(response.error || 'Error al cargar los detalles del incidente')
      }
    } catch (err) {
      setError('Error de conexión al cargar los detalles del incidente')
      console.error('Error loading incident details:', err)
    } finally {
      setDetailsLoading(false)
    }
  }

  const handleIncidentUpdate = (updatedIncident: Incident) => {
    setSelectedIncident(updatedIncident)
    
    // Update the incident in the incidents list as well
    setIncidents(prevIncidents => 
      prevIncidents.map(inc => 
        inc.incident_id === updatedIncident.incident_id 
          ? updatedIncident 
          : inc
      )
    )
    
    // Trigger status summary refresh
    setStatusRefreshTrigger(prev => prev + 1)
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Error</h3>
            <p className="text-gray-600 mb-4">{error}</p>
            <button 
              onClick={() => loadIncidents(currentPage)}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
            >
              Reintentar
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="p-4">
      {/* Header */}
      <div className="mb-4">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Incidents</h1>
      </div>

      {/* Status Summary */}
      <IncidentStatusSummary refreshTrigger={statusRefreshTrigger} />

      {/* Filters */}
      <IncidentFiltersComponent
        filters={filters}
        onFiltersChange={handleFiltersChange}
        loading={loading}
      />

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-[calc(100vh-200px)]">
        {/* Left Panel - Incident List */}
        <div className="space-y-4 flex flex-col">
          <div>
            <div className="flex-1 overflow-hidden">
              <IncidentList
                incidents={incidents}
                selectedIncidentId={selectedIncidentId}
                onSelectIncident={handleSelectIncident}
                loading={loading}
              />
            </div>
            {/* Pagination */}
            {pagination && (
              <Pagination
                pagination={pagination}
                onPageChange={handlePageChange}
                loading={loading}
                filters={filters}
              />
            )}
          </div>
        </div>

        {/* Right Panel - Incident Details */}
        <div className="space-y-4">
          <div>
            <IncidentDetails
              incident={selectedIncident}
              loading={detailsLoading}
              onIncidentUpdate={handleIncidentUpdate}
            />
          </div>
        </div>
      </div>
    </div>
  )
}