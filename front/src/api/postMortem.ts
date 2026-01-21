import { authService } from "@/services/auth";

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:5000";


// Types

export interface Postmortem {
  postmortem_id: number;
  incident_id: number;
  created_by: string;      
  created_at: string;  
  content: PostmortemContent;
}
export interface PostmortemContent {
  reportId: string;
  incidentSummary: string;
  impactSummary: string;
  rootCause: string;
  resolution: string;
  preventiveActions: string[];
  timeline: Array<{
    timestamp: string;
    event: string;
  }>;
}

export interface ClosedIncident {
  id: number;
  importance_level: string;
  metric_name: string;
  resolved_at: string;
  resolved_by: string;
}

export interface GeneratedPostmortemResponse {
  success: boolean;
  incident_id: number;
  postmortem: PostmortemContent;
}


// load closed incidents

export async function getClosedIncidents(): Promise<ClosedIncident[]> {
  const res = await fetch(`${API_URL}/postmortem/closed-incidents`);
  const data = await res.json();
  return data.incidents || [];
}


// check if incident exists and is closed

export async function checkIncidentExists(incidentId: number) {
  const res = await fetch(`${API_URL}/postmortem/check/${incidentId}`);
  return res.json();
}


// generate LLM Postmortem Form Draft

export async function generatePostmortem(
  incidentId: number
): Promise<GeneratedPostmortemResponse> {
  const res = await fetch(`${API_URL}/postmortem/generate/${incidentId}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
  });

  return res.json();
}



// save Postmortem JSON 

export async function savePostmortem(
  incidentId: number,
  content: PostmortemContent
) {
  const res = await authService.authenticatedRequest(
    `${API_URL}/postmortem/save`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        incident_id: incidentId,
        content: content
      })
    }
  );

  return res.json();
}

// fetch saved postmortem 

export async function getPostmortem(incidentId: number) {
  const res = await fetch(`${API_URL}/postmortem/${incidentId}`);
  return res.json();
}

export async function getAllPostmortems(){
  const res = await fetch(`${API_URL}/postmortem/list`);
  return res.json();
}

