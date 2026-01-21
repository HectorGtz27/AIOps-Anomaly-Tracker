import type { Incident, AgentExecution } from "@/api/incidents"
import { fixIncidentWithAgent, getAgentExecutions, updateIncidentStatus, escalateIncident } from "@/api/incidents"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Clock, AlertTriangle, CheckCircle, Bot, Loader2, History, MessageSquare, User } from "lucide-react"
import { useState, useEffect } from "react"
import { AgentExecutionsModal } from "./AgentExecutionsModal"
import { formatAgentResult } from "@/utils/formatAgentResult"
import { cn } from "@/lib/utils"
import { useUserRoles } from "@/hooks/useUserRoles"

interface IncidentDetailsProps {
  incident: Incident | null
  loading?: boolean
  onIncidentUpdate?: (updatedIncident: Incident) => void
}

export function IncidentDetails({ incident, loading = false, onIncidentUpdate }: IncidentDetailsProps) {
  const [agentLoading, setAgentLoading] = useState(false)
  const [agentResponse, setAgentResponse] = useState<any>(null)
  const [agentError, setAgentError] = useState<string | null>(null)
  const [agentExecutions, setAgentExecutions] = useState<AgentExecution[]>([])
  const [executionsLoading, setExecutionsLoading] = useState(false)
  const [isExecutionsModalOpen, setIsExecutionsModalOpen] = useState(false)
  const [slackLoading, setSlackLoading] = useState(false)
  const [responseIncidentId, setResponseIncidentId] = useState<number | null>(null)
  
  // Get user roles to check permissions
  const { hasRoleId } = useUserRoles()
  const isAnalista = hasRoleId(2) // role_id 2 = analista

  // Fetch agent executions when incident changes
  useEffect(() => {
    const fetchExecutions = async () => {
      if (!incident) {
        setAgentExecutions([])
        return
      }

      // Don't fetch executions if there's an active agent execution for a different incident
      if (agentLoading && responseIncidentId && responseIncidentId !== incident.incident_id) {
        return
      }

      setExecutionsLoading(true)
      try {
        const response = await getAgentExecutions(incident.incident_id)
        setAgentExecutions(response.executions)
      } catch (error) {
        console.error('Failed to fetch agent executions:', error)
        setAgentExecutions([])
      } finally {
        setExecutionsLoading(false)
      }
    }

    fetchExecutions()
  }, [incident, agentLoading, responseIncidentId])


  // Clear agent response when incident changes
  useEffect(() => {
    setAgentResponse(null)
    setAgentError(null)
    setResponseIncidentId(null)
  }, [incident])


  const handleSolveIncident = async () => {
    if (!incident) return

    setAgentLoading(true)
    setAgentResponse(null)
    setAgentError(null)
    const incidentId = incident.incident_id

    try {
      // Update incident status to "Working On" when starting analysis
      await updateIncidentStatus(incident.incident_id, 'Working On')

      // Update the incident object to reflect the status change
      const updatedIncident = { ...incident, status: 'Working On' }
      onIncidentUpdate?.(updatedIncident)

      const response = await fixIncidentWithAgent(incident)
      
      // Set the response and mark which incident it belongs to
      setAgentResponse(response)
      setResponseIncidentId(incidentId)

      // Only refresh the executions list if we're still viewing the incident that initiated the execution
      if (incident?.incident_id === incidentId) {
        const executionsResponse = await getAgentExecutions(incident.incident_id)
        setAgentExecutions(executionsResponse.executions)
      }
    } catch (error) {
      setAgentError(error instanceof Error ? error.message : 'Failed to run agent')
      setResponseIncidentId(incidentId)
    } finally {
      setAgentLoading(false)
    }
  }

  const handleCloseIncident = async () => {
    if (!incident) return

    try {
      // Update incident status to "Closed"
      await updateIncidentStatus(incident.incident_id, 'Closed')

      // Fetch the updated incident to get resolved_by_email and other updated fields
      const { getIncidentById } = await import('@/api/incidents')
      const updatedIncidentResponse = await getIncidentById(incident.incident_id)
      
      if (updatedIncidentResponse.success && updatedIncidentResponse.incident) {
        // Handle both single incident and array responses
        const updatedIncident = Array.isArray(updatedIncidentResponse.incident) 
          ? updatedIncidentResponse.incident[0] 
          : updatedIncidentResponse.incident
        
        onIncidentUpdate?.(updatedIncident as Incident)
      } else {
        // Fallback: Update locally with current user's email if available
        const { authService } = await import('@/services/auth')
        const currentUser = authService.getCurrentUser()
        const updatedIncident = {
          ...incident,
          status: 'Closed',
          resolved_at: new Date().toISOString(),
          resolved_by_email: currentUser?.email || null
        }
        onIncidentUpdate?.(updatedIncident)
      }
    } catch (error) {
      console.error('Failed to close incident:', error)
      // You could add a toast notification here if you have one
    }
  }

  const handleEscalateToSlack = async () => {
    if (!incident) return

    setSlackLoading(true)
    const incidentId = incident.incident_id
    
    try {
      const response = await escalateIncident(incident)
      
      // Show success message with the generated Slack message
      alert(`Incidente INC-${incident.incident_id.toString().padStart(3, '0')} escalado a Slack exitosamente\n\nMensaje enviado al canal #incident-response`)
      
      // Set the response and mark which incident it belongs to
      setAgentResponse(response)
      setResponseIncidentId(incidentId)
      
      // Only refresh agent executions if we're still viewing the incident that initiated the execution
      if (incident?.incident_id === incidentId) {
        const executionsResponse = await getAgentExecutions(incident.incident_id)
        setAgentExecutions(executionsResponse.executions)
      }
      
    } catch (error) {
      console.error('Failed to escalate to Slack:', error)
      const errorMessage = error instanceof Error ? error.message : 'Error desconocido'
      alert(`Error al generar mensaje de escalación:\n\n${errorMessage}`)
    } finally {
      setSlackLoading(false)
    }
  }

  if (loading) {
    return (
      <Card className="h-full">
        <CardHeader>
          <div className="h-6 bg-gray-200 rounded w-1/2 animate-pulse"></div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="h-4 bg-gray-200 rounded w-3/4 animate-pulse"></div>
          <div className="h-4 bg-gray-200 rounded w-1/2 animate-pulse"></div>
          <div className="h-4 bg-gray-200 rounded w-2/3 animate-pulse"></div>
        </CardContent>
      </Card>
    )
  }

  if (!incident) {
    return (
      <Card className="h-full flex items-center justify-center">
        <CardContent className="text-center">
          <AlertTriangle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-500">Select an incident to view more details.</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="h-full">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-xl">
            INC-{incident.incident_id.toString().padStart(3, '0')}
          </CardTitle>
          <Badge
            className={cn(
              "flex items-center gap-1 text-xs font-semibold px-3 py-1 rounded-full border",
              incident.status === "Active" &&
              "bg-red-100 text-red-700 border-red-200",
              incident.status === "Working On" &&
              "bg-yellow-100 text-yellow-700 border-yellow-200",
              incident.status === "Closed" &&
              "bg-green-100 text-green-700 border-green-200"
            )}
            data-testid="incident-status-badge"
          >
            {incident.status === "Active" && (
              <AlertTriangle className="h-3 w-3 text-red-600" />
            )}
            {incident.status === "Working On" && (
              <AlertTriangle className="h-3 w-3 text-yellow-600" />
            )}
            {incident.status === "Closed" && (
              <CheckCircle className="h-3 w-3 text-green-600" />
            )}
            {incident.status}
          </Badge>

        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        <div className="space-y-4">
          <div>
            <h4 className="font-medium text-gray-900 mb-2">Metric</h4>
            <p className="text-gray-600">
              {incident.metric_name}
            </p>
          </div>

          <Separator />

          <div>
            <h4 className="font-medium text-gray-900 mb-2">Importance Level</h4>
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

          <Separator />

          <div>
            <h4 className="font-medium text-gray-900 mb-1">Row Key</h4>
            <span className="text-sm text-gray-600 font-mono">{incident.row_key}</span>
          </div>

          <Separator />

          <div className="grid grid-cols-2 gap-4">
            <div>
              <h4 className="font-medium text-gray-900 mb-1">Detected</h4>
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-gray-500" />
                <span className="text-sm text-gray-600">
                  {new Date(incident.created_at).toLocaleString()}
                </span>
              </div>
            </div>

            {incident.resolved_at && (
              <div>
                <h4 className="font-medium text-gray-900 mb-1">Resolved</h4>
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-green-500" />
                  <span className="text-sm text-gray-600">
                    {new Date(incident.resolved_at).toLocaleString()}
                  </span>
                </div>
                {incident.resolved_by_email && (
                  <div className="flex items-center gap-1 mt-1 ml-6">
                    <User className="h-3 w-3 text-gray-400" />
                    <span className="text-xs text-gray-500">
                      By: {incident.resolved_by_email}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          {incident.resolved_at && (
            <>
              <Separator />
              <div className="space-y-2">
                <div>
                  <h4 className="font-medium text-gray-900 mb-1">Resolution Time</h4>
                  <span className="text-sm text-gray-600">
                    {getResolutionTime(incident.created_at, incident.resolved_at)}
                  </span>
                </div>
                {incident.resolved_by_email && (
                  <div>
                    <h4 className="font-medium text-gray-900 mb-1">Closed by</h4>
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4 text-gray-400" />
                      <span className="text-sm text-gray-600">
                        {incident.resolved_by_email}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}

          <Separator />

          {/* Agent Executions Summary */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <History className="h-4 w-4 text-gray-600" />
                <h4 className="font-medium text-gray-900">Agent Execution History</h4>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsExecutionsModalOpen(true)}
                disabled={executionsLoading}
                className="flex items-center gap-2"
                data-testid="ver-historial-button"
              >
                {executionsLoading ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <History className="h-3 w-3" />
                )}
                View History
                {agentExecutions.length > 0 && (
                  <Badge variant="secondary" className="ml-1 text-xs">
                    {agentExecutions.length}
                  </Badge>
                )}
              </Button>
            </div>

            {executionsLoading ? (
              <div className="p-3 bg-gray-50 rounded-md">
                <div className="flex items-center gap-2 text-gray-600">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span className="text-sm">Loading History...</span>
                </div>
              </div>
            ) : agentExecutions.length === 0 ? (
              <div className="p-3 bg-gray-50 rounded-md">
                <p className="text-sm text-gray-600">“No agent runs for this incident.</p>
              </div>
            ) : (
              <div className="p-3 bg-blue-50 border border-blue-200 rounded-md">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Bot className="h-4 w-4 text-blue-600" />
                    <div>
                      <p className="text-sm font-medium text-blue-900">
                        {agentExecutions.length} execution{agentExecutions.length !== 1 ? 's' : ''} registered{agentExecutions.length !== 1 ? '' : ''}
                      </p>
                      <p className="text-xs text-blue-700">
                        Last Execution: {new Date(agentExecutions[0].started_at).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-blue-600">
                      Average Duration: {
                        Math.round(
                          agentExecutions
                            .filter(e => e.finished_at)
                            .reduce((acc, e) => {
                              const duration = new Date(e.finished_at!).getTime() - new Date(e.started_at).getTime()
                              return acc + duration
                            }, 0) / agentExecutions.filter(e => e.finished_at).length / 1000
                        ) || 0
                      }s
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          <Separator />

          <div className="space-y-3">
            {/* Hide "Resolver con IA" button if user has role_id 2 (analista) */}
            {!isAnalista && (
              <Button
                onClick={handleSolveIncident}
                disabled={agentLoading || incident.status === 'Closed'}
                className="w-full"
                variant="outline"
                data-testid="resolver-con-ia-button"
              >
                {agentLoading ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Bot className="h-4 w-4 mr-2" />
                )}
                {agentLoading ? 'Analizyng...' : 'Resolve with AI'}
              </Button>
            )}

            <Button
              onClick={handleEscalateToSlack}
              disabled={slackLoading || incident.status === 'Closed'}
              className="w-full bg-purple-500 hover:bg-purple-600 text-white border-purple-500"
              variant="default"
              data-testid="escalar-incidente-button"
            >
              {slackLoading ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <MessageSquare className="h-4 w-4 mr-2" />
              )}
              {slackLoading ? 'Escalating...' : 'Escalate Incident'}
            </Button>

            {/* Hide "Cerrar Incidente" button if user has role_id 2 (analista) */}
            {incident.status !== 'Closed' && !isAnalista && (
              <Button
                onClick={handleCloseIncident}
                disabled={agentLoading || slackLoading}
                className="w-full bg-green-500 hover:bg-green-600 text-white border-green-500"
                variant="default"
                data-testid="cerrar-incidente-button"
              >
                <CheckCircle className="h-4 w-4 mr-2" />
                Close incident
              </Button>
            )}
          </div>

          {(agentResponse || agentError) && responseIncidentId === incident?.incident_id && (
            <>
              <Separator />
              <div>
                <h4 className="font-medium text-gray-900 mb-2" data-testid="respuesta-completa-agente">View Full JSON Response</h4>
                {agentError ? (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-md">
                    <div className="flex items-center gap-2 text-red-800 mb-2">
                      <AlertTriangle className="h-4 w-4" />
                      <span className="font-medium">Error</span>
                    </div>
                    <p className="text-red-700 text-sm">{agentError}</p>
                  </div>
                ) : agentResponse ? (
                  <div className="space-y-4">
                    {/* Result Section */}
                    <div className="p-3 bg-blue-50 border border-blue-200 rounded-md" data-testid="resultado-section">
                      <div className="flex items-center gap-2 text-blue-800 mb-2">
                        <Bot className="h-4 w-4" />
                        <span className="font-medium">Resultado</span>
                      </div>
                      <div className="text-blue-700 text-sm" data-testid="resultado-content">
                        {formatAgentResult(agentResponse.result, 'blue')}
                      </div>
                    </div>

                    {/* Execution Info */}
                    <div className="p-3 bg-gray-50 border border-gray-200 rounded-md" data-testid="informacion-ejecucion-section">
                      <div className="flex items-center gap-2 text-gray-800 mb-2">
                        <Clock className="h-4 w-4" />
                        <span className="font-medium">Execution Information</span>
                      </div>
                      <div className="space-y-1 text-sm text-gray-700">
                        <div><strong>Started:</strong> {new Date(agentResponse.started_at).toLocaleString()}</div>
                        <div><strong>Finished:</strong> {new Date(agentResponse.finished_at).toLocaleString()}</div>
                        <div><strong>Saved in DB:</strong>
                          <span className={`ml-1 ${agentResponse.execution_saved ? 'text-green-600' : 'text-red-600'}`}>
                            {agentResponse.execution_saved ? 'Sí' : 'No'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Logs Section */}
                    <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-md" data-testid="logs-ejecucion-section">
                      <div className="flex items-center gap-2 text-yellow-800 mb-2">
                        <AlertTriangle className="h-4 w-4" />
                        <span className="font-medium">Execution Logs</span>
                      </div>
                      <div className="text-yellow-700 text-xs whitespace-pre-wrap max-h-40 overflow-y-auto">
                        {agentResponse.logs}
                      </div>
                    </div>

                    {/* Stdout Section */}
                    {agentResponse.stdout && (
                      <div className="p-3 bg-green-50 border border-green-200 rounded-md">
                        <div className="flex items-center gap-2 text-green-800 mb-2">
                          <CheckCircle className="h-4 w-4" />
                          <span className="font-medium">Standard Output</span>
                        </div>
                        <div className="text-green-700 text-xs whitespace-pre-wrap max-h-32 overflow-y-auto">
                          {agentResponse.stdout}
                        </div>
                      </div>
                    )}

                    {/* Stderr Section */}
                    {agentResponse.stderr && (
                      <div className="p-3 bg-red-50 border border-red-200 rounded-md">
                        <div className="flex items-center gap-2 text-red-800 mb-2">
                          <AlertTriangle className="h-4 w-4" />
                          <span className="font-medium">Errors</span>
                        </div>
                        <div className="text-red-700 text-xs whitespace-pre-wrap max-h-32 overflow-y-auto">
                          {agentResponse.stderr}
                        </div>
                      </div>
                    )}

                    {/* Raw JSON Response */}
                    <details className="p-3 bg-gray-100 border border-gray-300 rounded-md">
                      <summary className="cursor-pointer text-gray-800 font-medium mb-2">
                        View Full JSON Response
                      </summary>
                      <pre className="text-xs text-gray-600 whitespace-pre-wrap max-h-40 overflow-y-auto">
                        {JSON.stringify(agentResponse, null, 2)}
                      </pre>
                    </details>
                  </div>
                ) : null}
              </div>
            </>
          )}
        </div>
      </CardContent>

      {/* Agent Executions Modal */}
      <AgentExecutionsModal
        isOpen={isExecutionsModalOpen}
        onClose={() => setIsExecutionsModalOpen(false)}
        executions={agentExecutions}
        incidentId={incident.incident_id}
        loading={executionsLoading}
      />
    </Card>
  )
}


function getResolutionTime(createdAt: string, resolvedAt: string): string {
  const created = new Date(createdAt)
  const resolved = new Date(resolvedAt)
  const diffMs = resolved.getTime() - created.getTime()

  const hours = Math.floor(diffMs / (1000 * 60 * 60))
  const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60))

  if (hours > 0) {
    return `${hours}h ${minutes}m`
  } else {
    return `${minutes}m`
  }
}
