export interface Incident {
  incident_id: number
  row_key: string
  status: string
  importance_level: string
  resolved_at: string | null
  resolved_by?: number | null
  resolved_by_email?: string | null
  metric_name: string
  created_at: string
}

export interface PaginationInfo {
  page: number
  limit: number
  total_count: number
  total_pages: number
  has_next: boolean
  has_prev: boolean
}

export interface IncidentResponse {
  success: boolean
  incidents: Incident[]
  pagination: PaginationInfo
  error?: string
}

export interface IncidentDetailResponse {
  success: boolean
  incident: Incident | Incident[]
  count: number
  error?: string
}

export interface AgentResponse {
  result: string
  logs: string
  stdout: string
  stderr: string
  execution_saved: boolean
  started_at: string
  finished_at: string
}

export interface AgentErrorResponse {
  error: string
}

export interface AgentExecution {
  execution_id: number
  incident_id: number
  execution_log: string
  result: string
  started_at: string
  finished_at: string
  escalated: boolean
  user_id?: number | null
  user_email?: string | null
}

export interface AgentExecutionsResponse {
  success: boolean
  executions: AgentExecution[]
  error?: string
}

export interface IncidentStatusCounts {
  active: number
  working_on: number
  closed: number
}

export interface IncidentStatusResponse {
  success: boolean
  counts: IncidentStatusCounts
  error?: string
}

const API_URL = import.meta.env.VITE_API_URL

export interface IncidentFilters {
  importance_level?: string
  status?: string
  incident_id?: number
}

export async function getIncidents(
  page: number = 1, 
  limit: number = 10, 
  filters?: IncidentFilters
): Promise<IncidentResponse> {
  const params = new URLSearchParams({
    page: page.toString(),
    limit: limit.toString()
  })
  
  if (filters?.importance_level) {
    params.append('importance_level', filters.importance_level)
  }
  
  if (filters?.status) {
    params.append('status', filters.status)
  }
  
  if (filters?.incident_id) {
    params.append('incident_id', filters.incident_id.toString())
  }
  
  const response = await fetch(`${API_URL}/incidents/list?${params.toString()}`)
  const data = await response.json()
  return data
}

export async function getIncidentById(incidentId: number): Promise<IncidentDetailResponse> {
  const response = await fetch(`${API_URL}/incidents/${incidentId}`)
  const data = await response.json()
  return data
}

export async function fixIncidentWithAgent(incident: Incident): Promise<AgentResponse> {
  const prompt = `Analyze and see where is the problem of the incident:
  
Incident ID: INC-${incident.incident_id.toString().padStart(3, '0')}
Metric: ${incident.metric_name}
Row Key: ${incident.row_key}
Status: ${incident.status}
Created: ${new Date(incident.created_at).toLocaleString()}

REMEBER THAT YOU HAVE ACCESS TO THE SERVER FILES. Please analyze the incident, check relevant configuration files, logs. DONT EDIT THE TXT FILES. DONT ASK QUESTIONS JUST TRY AND SEE WHERE IS THE PROBLEM.`

  // Import authService dynamically to avoid circular dependencies
  const { authService } = await import('@/services/auth')
  
  const response = await authService.authenticatedRequest(`${API_URL}/incidents_agent/run-agent`, {
    method: 'POST',
    body: JSON.stringify({ 
      prompt,
      incident_id: incident.incident_id
    }),
  })

  if (!response.ok) {
    const errorData: AgentErrorResponse = await response.json()
    throw new Error(errorData.error || 'Failed to run agent')
  }

  const data: AgentResponse = await response.json()
  return data
}

export async function escalateIncident(incident: Incident): Promise<AgentResponse> {
  const prompt = `You are an automated incident-response assistant.
Create a clear, well-formatted Slack message to alert the engineering or SRE team about an incident. Send the message to the channel #incident-response.
The message should include key metadata (ID, metric, status, importance, etc.), use emojis and bold labels, and finish with an Incident Analysis Sumary and Next Steps.
  
Incident ID: INC-${incident.incident_id.toString().padStart(3, '0')}
Metric: ${incident.metric_name}
Row Key: ${incident.row_key}
Status: ${incident.status}
Importance Level: ${incident.importance_level}
Created: ${new Date(incident.created_at).toLocaleString()}

REMEBER THAT YOU HAVE ACCESS TO THE SERVER FILES. Check relevant configuration files, logs. DONT EDIT THE TXT FILES. DONT ASK QUESTIONS JUST CREATE A GOOD MESSAGE IN SLACK TO MAKE ENGINERS UNDERSTAND WHATS HAPPENING.`

  // Import authService dynamically to avoid circular dependencies
  const { authService } = await import('@/services/auth')
  
  const response = await authService.authenticatedRequest(`${API_URL}/incidents_agent/run-agent`, {
    method: 'POST',
    body: JSON.stringify({ 
      prompt,
      incident_id: incident.incident_id,
      escalated: true  // Mark this execution as an escalation
    }),
  })

  if (!response.ok) {
    const errorData: AgentErrorResponse = await response.json()
    throw new Error(errorData.error || 'Failed to run agent')
  }

  const data: AgentResponse = await response.json()
  return data
}

export async function getAgentExecutions(incidentId: number): Promise<AgentExecutionsResponse> {
  const response = await fetch(`${API_URL}/incidents_agent/executions/${incidentId}`)
  
  if (!response.ok) {
    throw new Error('Failed to fetch agent executions')
  }
  
  const data: AgentExecutionsResponse = await response.json()
  return data
}

export async function getIncidentStatusCounts(): Promise<IncidentStatusResponse> {
  const response = await fetch(`${API_URL}/incidents/status-counts`)
  
  if (!response.ok) {
    throw new Error('Failed to fetch incident status counts')
  }
  
  const data: IncidentStatusResponse = await response.json()
  return data
}

export interface UpdateStatusResponse {
  success: boolean
  message: string
  incident_id: number
  status: string
  error?: string
}

export async function updateIncidentStatus(incidentId: number, status: string): Promise<UpdateStatusResponse> {
  // Import authService dynamically to avoid circular dependencies
  const { authService } = await import('@/services/auth')
  
  const response = await authService.authenticatedRequest(`${API_URL}/incidents/${incidentId}/status`, {
    method: 'PUT',
    body: JSON.stringify({ status }),
  })
  
  if (!response.ok) {
    const errorData = await response.json()
    throw new Error(errorData.error || 'Failed to update incident status')
  }
  
  const data: UpdateStatusResponse = await response.json()
  return data
}