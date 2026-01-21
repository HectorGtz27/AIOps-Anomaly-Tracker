import { authService } from '@/services/auth';
import type { ChatResponse } from '@/api/chat';

export interface Metric {
  metric_name: string
  current_value: number
  previous_value: number
  trend: string
  percent_change: number
  status_label: string
  anomaly_label: string
}

export interface Incident {
  incident_id: number
  metric_name: string
  importance_level: string
}

export interface AnomalyMetric {
  title: string
  value: number
}

export interface ProcessMetric {
  title: string
  value: number
  anomaly: number
}

export interface SavedChart {
  id: string;
  chart_id: number;
  data: ChatResponse;
  timestamp: string | null;
}

export interface ChartsResponse {
  success: boolean;
  charts: SavedChart[];
  error?: string;
}

export interface SaveChartResponse {
  success: boolean;
  message?: string;
  chart?: SavedChart;
  error?: string;
}
const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:5000'

export async function getDashboardMetrics(): Promise<Metric[]> {
  const response = await fetch(`${API_URL}/dashboard/main-metrics`)
  const data = await response.json()
  return data.metrics
}

export async function getActiveIncidents() {
  const res = await fetch(`${API_URL}/dashboard/active-incidents`);
  return res.json();
}

export async function getAnomaliesByMetric() {
  const res = await fetch(`${API_URL}/dashboard/anomalies-by-metric`);
  return res.json();
}

export async function getProcessTime() {
  const res = await fetch(`${API_URL}/dashboard/process-time`);
  return res.json();
}

export async function getUserCharts(): Promise<SavedChart[]> {
  const response = await fetch(`${API_URL}/dashboard/charts`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${authService.getJwtToken()}` || ''
    },
  })

  if (!response.ok) {
    const errorData = await response.json()
    throw new Error(errorData.error || 'Failed to fetch charts')
  }

  const data: ChartsResponse = await response.json()
  return data.charts || []
}

export async function saveChart(
  chartData: ChatResponse, 
  chartType: string, 
  position: number = 0
): Promise<SavedChart> {
  // Extract SQL query and chart metadata from chartData
  const sqlQuery = chartData.sql_query || '';
  const chartMetadata = {
    title: chartData.query_results?.title || 'Chart',
    shortDescription: chartData.query_results?.shortDescription || 'Chart visualization',
    title_column: 'title', // Default column name for chart labels
    value_column: 'value', // Default column name for chart values
    response: chartData.response || 'Chart data'
  };

  const response = await fetch(`${API_URL}/dashboard/charts`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${authService.getJwtToken()}` || ''
    },
    body: JSON.stringify({
      chart_type: chartType,
      sql_query: sqlQuery,
      chart_metadata: chartMetadata,
      position: position
    }),
  })

  if (!response.ok) {
    const errorData: SaveChartResponse = await response.json()
    throw new Error(errorData.error || 'Failed to save chart')
  }

  const data: SaveChartResponse = await response.json()
  if (!data.chart) {
    throw new Error('Invalid response from server')
  }
  return data.chart
}

export async function deleteChart(chartId: number): Promise<void> {
  const response = await fetch(`${API_URL}/dashboard/charts/${chartId}`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${authService.getJwtToken()}` || ''
    },
  })

  if (!response.ok) {
    const errorData = await response.json()
    throw new Error(errorData.error || 'Failed to delete chart')
  }
}
