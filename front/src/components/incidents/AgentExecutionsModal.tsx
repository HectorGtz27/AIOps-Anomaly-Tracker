import { useState } from "react"
import type { AgentExecution } from "@/api/incidents"
import { formatAgentResult } from "@/utils/formatAgentResult"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { 
  X, 
  Bot, 
  Clock, 
  Calendar, 
  Timer, 
  FileText, 
  ChevronDown, 
  ChevronRight,
  History,
  AlertCircle,
  CheckCircle,
  User
} from "lucide-react"

interface AgentExecutionsModalProps {
  isOpen: boolean
  onClose: () => void
  executions: AgentExecution[]
  incidentId: number
  loading?: boolean
}

export function AgentExecutionsModal({ 
  isOpen, 
  onClose, 
  executions, 
  incidentId, 
  loading = false 
}: AgentExecutionsModalProps) {
  const [expandedExecutions, setExpandedExecutions] = useState<Set<number>>(new Set())

  if (!isOpen) return null

  const toggleExecution = (executionId: number) => {
    const newExpanded = new Set(expandedExecutions)
    if (newExpanded.has(executionId)) {
      newExpanded.delete(executionId)
    } else {
      newExpanded.add(executionId)
    }
    setExpandedExecutions(newExpanded)
  }

  const getExecutionDuration = (startedAt: string, finishedAt: string | null) => {
    if (!finishedAt) return "En progreso..."
    
    const start = new Date(startedAt)
    const end = new Date(finishedAt)
    const diffMs = end.getTime() - start.getTime()
    
    const seconds = Math.floor(diffMs / 1000)
    const minutes = Math.floor(seconds / 60)
    const hours = Math.floor(minutes / 60)
    
    if (hours > 0) {
      return `${hours}h ${minutes % 60}m ${seconds % 60}s`
    } else if (minutes > 0) {
      return `${minutes}m ${seconds % 60}s`
    } else {
      return `${seconds}s`
    }
  }

  // This function will highlight the box with red if the execution has an error, blue if it is running and green if it is successful.
  const getExecutionStatus = (execution: AgentExecution) => {
    if (!execution.finished_at) {
      return { status: "running", icon: Clock, color: "text-blue-600", bg: "bg-blue-50", border: "border-blue-200" }
    }
    
    if (execution.result.toLowerCase().startsWith("error:") || execution.result.toLowerCase().includes("traceback")){
      return { status: "error", icon: AlertCircle, color: "text-red-600", bg: "bg-red-50", border: "border-red-200" }
    }
    
    return { status: "success", icon: CheckCircle, color: "text-green-600", bg: "bg-green-50", border: "border-green-200" }
  }


  return (
    <div className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-2" data-testid="agent-executions-modal">
      <Card className="w-full max-w-6xl max-h-[95vh] overflow-hidden bg-white shadow-2xl">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4 bg-white">
          <div className="flex items-center gap-3">
            <History className="h-6 w-6 text-blue-600" />
            <div>
              <CardTitle className="text-xl" data-testid="modal-title">Agent Execution History</CardTitle>
              <p className="text-sm text-gray-600 mt-1" data-testid="modal-incident-id">
                Incident INC-{incidentId.toString().padStart(3, '0')}
              </p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="h-8 w-8 p-0"
            data-testid="modal-close-button"
          >
            <X className="h-4 w-4" />
          </Button>
        </CardHeader>
        
        <Separator />
        
        <CardContent className="p-6 overflow-y-auto max-h-[calc(95vh-140px)] bg-white">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="flex items-center gap-3 text-gray-600">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
                <span>Loading execution history...</span>
              </div>
            </div>
          ) : executions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-gray-500">
              <Bot className="h-12 w-12 mb-4 opacity-50" />
              <h3 className="text-lg font-medium mb-2">No executions</h3>
              <p className="text-sm text-center">
                This incident has no recorded AI agent runs.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Summary */}
              <div className="bg-gray-50 p-4 rounded-lg" data-testid="executions-summary">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                  <div className="flex items-center gap-2" data-testid="total-ejecuciones">
                    <Bot className="h-4 w-4 text-blue-600" />
                    <span className="font-medium">Total Executions:</span>
                    <span className="text-gray-600">{executions.length}</span>
                  </div>
                  <div className="flex items-center gap-2" data-testid="primera-ejecucion">
                    <Calendar className="h-4 w-4 text-green-600" />
                    <span className="font-medium">First Execution:</span>
                    <span className="text-gray-600">
                      {new Date(executions[executions.length - 1]?.started_at).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="flex items-center gap-2" data-testid="ultima-ejecucion">
                    <Clock className="h-4 w-4 text-purple-600" />
                    <span className="font-medium">Last Execution:</span>
                    <span className="text-gray-600">
                      {new Date(executions[0]?.started_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              </div>

              {/* Executions List */}
              <div className="space-y-4" data-testid="executions-list">
                {executions.map((execution, index) => {
                  const isExpanded = expandedExecutions.has(execution.execution_id)
                  const statusInfo = getExecutionStatus(execution)
                  const StatusIcon = statusInfo.icon
                  
                  return (
                    <Card key={execution.execution_id} className={`${statusInfo.bg} ${statusInfo.border} border-2 shadow-sm`} data-testid={`execution-card-${execution.execution_id}`}>
                      <CardHeader 
                        className="pb-3 cursor-pointer"
                        onClick={() => toggleExecution(execution.execution_id)}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            {isExpanded ? (
                              <ChevronDown className="h-4 w-4 text-gray-500" />
                            ) : (
                              <ChevronRight className="h-4 w-4 text-gray-500" />
                            )}
                            <StatusIcon className={`h-5 w-5 ${statusInfo.color}`} />
                            <div>
                              <h4 className="font-semibold text-gray-900">
                                Execution #{execution.execution_id}
                              </h4>
                              <p className="text-sm text-gray-600">
                                {index + 1} of {executions.length} • {new Date(execution.started_at).toLocaleString()}
                              </p>
                              {execution.user_email && (
                                <div className="flex items-center gap-1 mt-1">
                                  <User className="h-3 w-3 text-gray-400" />
                                  <span className="text-xs text-gray-500">
                                    By: {execution.user_email}
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-4 text-sm">
                            <div className="flex items-center gap-1">
                              <Timer className="h-4 w-4 text-gray-500" />
                              <span className="text-gray-600">
                                {getExecutionDuration(execution.started_at, execution.finished_at)}
                              </span>
                            </div>
                          </div>
                        </div>
                      </CardHeader>
                      
                      {isExpanded && (
                        <CardContent className="pt-0 pb-6">
                          <div className="space-y-6">
                            {/* Execution Details */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                              <div>
                                <span className="font-medium text-gray-700">Started:</span>
                                <p className="text-gray-600">
                                  {new Date(execution.started_at).toLocaleString()}
                                </p>
                              </div>
                              <div>
                                <span className="font-medium text-gray-700">Finished:</span>
                                <p className="text-gray-600">
                                  {execution.finished_at 
                                    ? new Date(execution.finished_at).toLocaleString()
                                    : "En progreso..."
                                  }
                                </p>
                              </div>
                              {execution.user_email && (
                                <div className="md:col-span-2">
                                  <span className="font-medium text-gray-700">Executed by:</span>
                                  <div className="flex items-center gap-2 mt-1">
                                    <User className="h-4 w-4 text-gray-400" />
                                    <p className="text-gray-600">
                                      {execution.user_email}
                                    </p>
                                  </div>
                                </div>
                              )}
                            </div>
                            
                            <Separator />
                            
                            {/* Result */}
                            <div>
                              <div className="flex items-center gap-2 mb-2">
                                <FileText className="h-4 w-4 text-blue-600" />
                                <h5 className="font-medium text-gray-900">Agent Results</h5>
                              </div>
                              <div className="bg-white p-4 rounded border text-sm text-gray-700 max-h-80 overflow-y-auto leading-relaxed">
                                <div className="prose prose-sm max-w-none">
                                  {formatAgentResult(execution.result, 'gray')}
                                </div>
                              </div>
                            </div>
                            
                            {/* Logs */}
                            <div>
                              <div className="flex items-center gap-2 mb-2">
                                <Clock className="h-4 w-4 text-yellow-600" />
                                <h5 className="font-medium text-gray-900">Execution Logs</h5>
                              </div>
                              <div className="bg-white p-4 rounded border text-xs text-gray-600 whitespace-pre-wrap max-h-96 overflow-y-auto font-mono leading-relaxed">
                                {execution.execution_log}
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      )}
                    </Card>
                  )
                })}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
