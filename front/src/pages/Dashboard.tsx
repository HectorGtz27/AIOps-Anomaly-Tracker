"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { AlertCircle, GripVertical, MessageSquare, X } from "lucide-react";

import { MetricCard, MetricCardSkeletonGrid } from "@/components/dashboard/MetricCard";
import { GraphProcessTime, GraphProcessTimeSkeleton } from "@/components/dashboard/GraphProcessTime";
import { GraphAnomaliesByMetric, GraphAnomaliesSkeleton } from "@/components/dashboard/GraphAnomaliesByMetric";
import { ActiveIncidentsTable, ActiveIncidentsSkeleton } from "@/components/dashboard/ActiveIncidentsTable";
import { ChatBox } from "@/components/chatbox/ChatBox";
import { GenerativeChart } from "@/components/dashboard/GenerativeChart";

import type { Metric, Incident, AnomalyMetric, ProcessMetric } from "@/api/dashboard"
import { getDashboardMetrics, getActiveIncidents, getAnomaliesByMetric, getProcessTime, getUserCharts, saveChart, deleteChart } from "@/api/dashboard"
import type { ChatResponse, ChatChartResponse } from "@/api/chat";

type ChartItem = {
  id: string;
  chart_id?: number; // Backend chart_id for deletion
  data: ChatResponse;
  timestamp: Date;
};

// Widget types for dashboard customization
type WidgetType = 
  | 'processTime' 
  | 'anomaliesByMetric' 
  | 'activeIncidents' 
  | 'generativeChart';

type WidgetPosition = {
  id: string;
  type: WidgetType;
  col: number; // Grid column (1-2 for 2-column layout)
  row: number; // Grid row (auto-incremented)
  colSpan?: number; // Column span (default 1)
  rowSpan?: number; // Row span (default 1)
  order?: number; // Display order
};

type DashboardLayout = {
  widgets: WidgetPosition[];
  lastRow: number;
};

export default function Dashboard() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // States for all dashboard data
  const [metrics, setMetrics] = useState<Metric[]>([]);
  const [activeIncidents, setActiveIncidents] = useState<Incident[]>([]);
  const [anomaliesData, setAnomaliesData] = useState<AnomalyMetric[]>([]);
  const [processTimeData, setProcessTimeData] = useState<ProcessMetric[]>([]);

  // State for AI-generated charts (now persisted in backend)
  const [generatedCharts, setGeneratedCharts] = useState<ChartItem[]>([]);
  const [chartsLoaded, setChartsLoaded] = useState(false);

  // Dashboard layout state
  const [layout, setLayout] = useState<DashboardLayout>(() => {
    const saved = localStorage.getItem('dashboard-layout');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        // Fall through to default
      }
    }
    // Default layout
    return {
      widgets: [
        { id: 'processTime', type: 'processTime', col: 1, row: 1, colSpan: 1, rowSpan: 1, order: 1 },
        { id: 'anomaliesByMetric', type: 'anomaliesByMetric', col: 2, row: 1, colSpan: 1, rowSpan: 1, order: 2 },
        { id: 'activeIncidents', type: 'activeIncidents', col: 1, row: 2, colSpan: 2, rowSpan: 1, order: 3 },
      ],
      lastRow: 3,
    };
  });

  const [draggedWidget, setDraggedWidget] = useState<string | null>(null);
  const [dragOverWidget, setDragOverWidget] = useState<string | null>(null);
  const [isEditMode, setIsEditMode] = useState(false);

  // Resize functionality for chatbox
  const [chatboxWidth, setChatboxWidth] = useState(() => {
    // Load saved width from localStorage or use default
    const saved = localStorage.getItem('chatbox-width');
    return saved ? parseInt(saved, 10) : 500; // Default: 500px (xl:w-[500px])
  });
  const [isChatboxVisible, setIsChatboxVisible] = useState(() => {
    // Load saved visibility from localStorage or use default (true)
    const saved = localStorage.getItem('chatbox-visible');
    return saved !== null ? saved === 'true' : true;
  });
  const [isResizing, setIsResizing] = useState(false);
  const [isLargeScreen, setIsLargeScreen] = useState(false);
  const resizeRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Check if screen is large (lg breakpoint: 1024px)
  useEffect(() => {
    const checkScreenSize = () => {
      setIsLargeScreen(window.innerWidth >= 1024);
    };
    
    checkScreenSize();
    window.addEventListener('resize', checkScreenSize);
    
    return () => window.removeEventListener('resize', checkScreenSize);
  }, []);

  // Save width to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('chatbox-width', chatboxWidth.toString());
  }, [chatboxWidth]);

  // Save chatbox visibility to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('chatbox-visible', isChatboxVisible.toString());
  }, [isChatboxVisible]);

  // Save layout to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('dashboard-layout', JSON.stringify(layout));
  }, [layout]);

  // Initialize layout with generated charts when they're added
  // This effect preserves existing chart positions from localStorage
  useEffect(() => {
    // Only sync layout after charts have been loaded (to avoid removing widgets during initial load)
    if (!chartsLoaded) return;

    setLayout((prev) => {
      const chartIds = generatedCharts.map(c => c.id);
      const existingChartWidgets = prev.widgets.filter(w => w.type === 'generativeChart');
      const existingChartIds = existingChartWidgets.map(w => w.id);
      
      // Remove widgets for charts that no longer exist (only after charts are loaded)
      const filteredWidgets = prev.widgets.filter(
        w => w.type !== 'generativeChart' || chartIds.includes(w.id)
      );
      
      // Find charts that need to be added (don't exist in layout yet)
      const newCharts = generatedCharts.filter(chart => !existingChartIds.includes(chart.id));
      
      // Preserve existing chart positions - don't recalculate them
      const preservedChartWidgets = existingChartWidgets.filter(w => chartIds.includes(w.id));
      
      // Only add new charts with default positions
      const newChartWidgets = newCharts.map((chart, index) => {
        const maxOrder = Math.max(...filteredWidgets.map(w => w.order || 0), 0);
        // Calculate position based on existing widgets
        const lastRow = Math.max(...filteredWidgets.map(w => (w.row || 0) + (w.rowSpan || 1) - 1), 0);
        return {
          id: chart.id,
          type: 'generativeChart' as WidgetType,
          col: (index % 2) + 1,
          row: lastRow + Math.floor(index / 2) + 1,
          colSpan: 1,
          rowSpan: 1,
          order: maxOrder + index + 1,
        };
      });

      // Combine: non-chart widgets + preserved chart widgets + new chart widgets
      return {
        widgets: [...filteredWidgets.filter(w => w.type !== 'generativeChart'), ...preservedChartWidgets, ...newChartWidgets],
        lastRow: prev.lastRow,
      };
    });
  }, [generatedCharts, chartsLoaded]);

  // Handle widget drag start
  const handleDragStart = useCallback((widgetId: string) => {
    setDraggedWidget(widgetId);
  }, []);

  // Handle widget drag over
  const handleDragOver = useCallback((e: React.DragEvent, widgetId: string) => {
    e.preventDefault();
    if (draggedWidget && draggedWidget !== widgetId) {
      setDragOverWidget(widgetId);
    }
  }, [draggedWidget]);

  // Handle widget drop
  const handleDrop = useCallback((e: React.DragEvent, targetWidgetId: string) => {
    e.preventDefault();
    if (!draggedWidget || draggedWidget === targetWidgetId) {
      setDraggedWidget(null);
      setDragOverWidget(null);
      return;
    }

    setLayout((prev) => {
      const dragged = prev.widgets.find(w => w.id === draggedWidget);
      const target = prev.widgets.find(w => w.id === targetWidgetId);
      
      if (!dragged || !target) return prev;

      // Swap order values to reorder widgets
      const draggedOrder = dragged.order || 0;
      const targetOrder = target.order || 0;

      const newWidgets = prev.widgets.map(w => {
        if (w.id === draggedWidget) {
          return { ...w, order: targetOrder };
        }
        if (w.id === targetWidgetId) {
          return { ...w, order: draggedOrder };
        }
        return w;
      });

      return { ...prev, widgets: newWidgets };
    });

    setDraggedWidget(null);
    setDragOverWidget(null);
  }, [draggedWidget]);

  // Handle drag end
  const handleDragEnd = useCallback(() => {
    setDraggedWidget(null);
    setDragOverWidget(null);
  }, []);

  // Handle resize mouse events
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizing(true);
  }, []);

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!isResizing || !containerRef.current) return;

    const containerRect = containerRef.current.getBoundingClientRect();
    const newWidth = containerRect.right - e.clientX;

    // Constrain width between 300px and 800px
    const minWidth = 300;
    const maxWidth = 800;
    const constrainedWidth = Math.max(minWidth, Math.min(maxWidth, newWidth));

    setChatboxWidth(constrainedWidth);
  }, [isResizing]);

  const handleMouseUp = useCallback(() => {
    setIsResizing(false);
  }, []);

  // Set up global mouse event listeners for resizing
  useEffect(() => {
    if (isResizing) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = 'ew-resize';
      document.body.style.userSelect = 'none';
    } else {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
  }, [isResizing, handleMouseMove, handleMouseUp]);

  // Load saved charts from backend (charts are regenerated dynamically with fresh data)
  const loadSavedCharts = async () => {
    try {
      const savedCharts = await getUserCharts();
      
      // Convert saved charts to ChartItem format
      // Note: savedCharts already contain fresh data from backend re-execution
      const chartItems: ChartItem[] = savedCharts.map((chart) => ({
        id: chart.id,
        chart_id: chart.chart_id,
        data: chart.data,
        timestamp: chart.timestamp ? new Date(chart.timestamp) : new Date(),
      }));
      
      setGeneratedCharts(chartItems);
      setChartsLoaded(true);
    } catch (err) {
      console.error("Error loading saved charts:", err);
      // Don't show error to user, just log it - charts are optional
      setChartsLoaded(true); // Mark as loaded even on error to prevent infinite waiting
    }
  };

  // Callback for ChatBox → adds chart to dashboard and saves to backend
  const addChartToDashboard = async (chartData: ChatChartResponse) => {
    // Convert ChatChartResponse to ChatResponse (add sql_query if missing)
    const chatResponse: ChatResponse = {
      ...chartData,
      sql_query: (chartData as any).sql_query || undefined,
    };
    if (chatResponse.chart && chatResponse.chart !== "none") {
      // Check if SQL query is available (required for dynamic charts)
      if (!chatResponse.sql_query) {
        console.warn("Chart data missing SQL query, cannot save as dynamic chart");
        // Still add to UI but it won't be saved
        const newChart: ChartItem = {
          id: `chart-${Date.now()}`,
          data: chatResponse,
          timestamp: new Date(),
        };
        setGeneratedCharts((prev) => [...prev, newChart]);
        return;
      }

      try {
        // Save to backend with SQL query for efficient dynamic regeneration
        const savedChart = await saveChart(chatResponse, chatResponse.chart, generatedCharts.length);
        
        // Add to local state using the original chartData (which has full data)
        // The savedChart.data from backend only has metadata, not the actual chartData
        const newChart: ChartItem = {
          id: savedChart.id,
          chart_id: savedChart.chart_id,
          data: chatResponse, // Use converted chatResponse with full query_results.chartData
          timestamp: savedChart.timestamp ? new Date(savedChart.timestamp) : new Date(),
        };
        
        setGeneratedCharts((prev) => [...prev, newChart]);
      } catch (err) {
        console.error("Error saving chart:", err);
        // Still add to UI even if save fails (graceful degradation)
        const newChart: ChartItem = {
          id: `chart-${Date.now()}`,
          data: chatResponse,
          timestamp: new Date(),
        };
        setGeneratedCharts((prev) => [...prev, newChart]);
      }
    }
  };

  // Remove chart from dashboard and delete from backend
  const removeChart = async (chartId: string, backendChartId?: number) => {
    // Remove from layout
    setLayout((prev) => ({
      ...prev,
      widgets: prev.widgets.filter(w => w.id !== chartId),
    }));
    
    // Optimistically remove from UI
    setGeneratedCharts((prev) => prev.filter((c) => c.id !== chartId));
    
    // Delete from backend if we have a backend chart_id
    if (backendChartId) {
      try {
        await deleteChart(backendChartId);
      } catch (err) {
        console.error("Error deleting chart from backend:", err);
        // Reload charts to restore state if deletion failed
        loadSavedCharts();
      }
    }
  };

  // Draggable Widget Wrapper Component
  const DraggableWidget = ({
    widgetId,
    children,
    className = "",
  }: {
    widgetId: string;
    children: React.ReactNode;
    className?: string;
  }) => {
    const widget = layout.widgets.find(w => w.id === widgetId);
    const isDragging = draggedWidget === widgetId;
    const isDragOver = dragOverWidget === widgetId;

    if (!widget) return <>{children}</>;

    // Determine grid column span
    const colSpan = widget.colSpan || 1;
    const rowSpan = widget.rowSpan || 1;

    return (
      <div
        draggable={isEditMode}
        onDragStart={(e) => {
          if (isEditMode) {
            handleDragStart(widgetId);
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', widgetId);
          }
        }}
        onDragOver={(e) => {
          if (isEditMode) {
            handleDragOver(e, widgetId);
          }
        }}
        onDrop={(e) => {
          if (isEditMode) {
            handleDrop(e, widgetId);
          }
        }}
        onDragEnd={handleDragEnd}
        className={`
          relative group
          ${isEditMode ? (isDragging ? 'opacity-50 cursor-grabbing' : 'cursor-grab') : ''}
          ${isDragOver ? 'ring-2 ring-[#8EC63F] ring-offset-2 rounded-lg' : ''}
          ${className}
        `}
        style={{
          ...(colSpan > 1 && { gridColumn: `span ${colSpan}` }),
          ...(rowSpan > 1 && { gridRow: `span ${rowSpan}` }),
        }}
      >
        {isEditMode && (
          <div className="absolute -top-2 -left-2 z-10 bg-[#8EC63F] text-white p-1.5 rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-opacity cursor-grab active:cursor-grabbing">
            <GripVertical className="h-4 w-4" />
          </div>
        )}
        {children}
      </div>
    );
  };

  // Load dashboard data from backend
  const loadDashboard = async () => {
    try {
      setLoading(true);
      setError(null);

      const [
        metricsJson,
        incidentsJson,
        anomaliesJson,
        processJson
      ] = await Promise.all([
        getDashboardMetrics(),
        getActiveIncidents(),
        getAnomaliesByMetric(),
        getProcessTime(),
      ]);

      setMetrics(metricsJson ?? []);
      setActiveIncidents(incidentsJson.incidents || []);
      setAnomaliesData(anomaliesJson.data || []);
      setProcessTimeData(processJson.data || []);
    } catch (err) {
      console.error("Error loading dashboard:", err);
      setError("Error de conexión al cargar el dashboard");
    } finally {
      setLoading(false);
    }
  };

  // Load on mount
  useEffect(() => {
    loadDashboard();
    loadSavedCharts();
  }, []);

  //  Global error state
  if (error) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[500px]">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Error</h3>
          <p className="text-gray-600 mb-4">{error}</p>

          <button
            onClick={loadDashboard}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
          >
            Reintentar
          </button>
        </div>
      </div>
    );
  }

  // Loading state
  if (loading) {
    return (
      <div className="p-6 space-y-4">
        <MetricCardSkeletonGrid />

        <div className="grid w-full max-w-[1400px] grid-cols-1 lg:grid-cols-2 gap-4 mx-auto">
          <div>
            <GraphProcessTimeSkeleton />
          </div>
          <div>
            <GraphAnomaliesSkeleton />
          </div>
          <div className="lg:col-span-2">
            <ActiveIncidentsSkeleton />
          </div>
        </div>
      </div>
    );
  }

  // Get sorted widgets by order
  const sortedWidgets = [...layout.widgets].sort((a, b) => (a.order || 0) - (b.order || 0));

  // Render widget based on type
  const renderWidget = (widget: WidgetPosition) => {
    switch (widget.type) {
      case 'processTime':
        return <GraphProcessTime data={processTimeData} />;
      case 'anomaliesByMetric':
        return <GraphAnomaliesByMetric data={anomaliesData} />;
      case 'activeIncidents':
        return <ActiveIncidentsTable data={activeIncidents} />;
      case 'generativeChart':
        const chart = generatedCharts.find(c => c.id === widget.id);
        if (!chart) return null;
        return (
          <GenerativeChart
            chartData={chart.data}
            onRemove={() => removeChart(chart.id, chart.chart_id)}
          />
        );
      default:
        return null;
    }
  };

  // Dashboard content
// Dashboard content
return (
  <div 
    ref={containerRef}
    className="h-[calc(100vh-8rem)] flex flex-col lg:flex-row gap-0"
  >

    {/* LEFT SIDE */}
    <div className="flex-1 overflow-y-auto pr-0 lg:pr-4">

      {/* Sticky Header */}
      <div
        className="
          sticky top-0 z-30 
          bg-white/90 backdrop-blur-sm 
          pt-4 pb-3 
          flex items-center justify-between 
          border-b border-gray-200
        "
      >
        <h1 className="text-xl font-semibold text-gray-900 ml-1">Dashboard</h1>

        <div className="flex items-center gap-3 mr-2">
          <button
            onClick={() => setIsChatboxVisible(!isChatboxVisible)}
            className={`
              px-4 py-1 rounded-lg transition-colors flex items-center gap-2
              ${isChatboxVisible 
                ? 'bg-gray-200 text-gray-700 hover:bg-gray-300' 
                : 'bg-[#8EC63F] text-white hover:bg-[#7BB836]'
              }
            `}
          >
            {isChatboxVisible ? (
              <>
                <X className="h-4 w-4" />
                <span className="hidden sm:inline">Hide Chat</span>
              </>
            ) : (
              <>
                <MessageSquare className="h-4 w-4" />
                <span className="hidden sm:inline">Show Chat</span>
              </>
            )}
          </button>

          <button
            onClick={() => setIsEditMode(!isEditMode)}
            className={`
              px-4 py-1 rounded-lg transition-colors
              ${isEditMode 
                ? 'bg-[#8EC63F] text-white hover:bg-[#7BB836]' 
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }
            `}
          >
            {isEditMode ? 'Done Editing' : 'Customize Layout'}
          </button>
        </div>
      </div>

      {/* Spacing below sticky header */}
      <div className="mt-4"></div>

      {/* Top Metrics */}
      <div className="mb-4">
        <MetricCard metrics={metrics} />
      </div>

      {/* Main Graphs - Customizable Grid */}
      <div className="w-full">
        {isEditMode && (
          <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-sm text-blue-800">
              <strong>Edit Mode:</strong> Drag widgets by the grip icon to reorder them. Click "Done Editing" when finished.
            </p>
          </div>
        )}

        <div className="grid w-full grid-cols-1 lg:grid-cols-2 gap-4 auto-rows-min">
          {sortedWidgets.map((widget) => {
            const widgetComponent = renderWidget(widget);
            if (!widgetComponent) return null;
            
            return (
              <DraggableWidget
                key={widget.id}
                widgetId={widget.id}
                className="min-h-[200px]"
              >
                {widgetComponent}
              </DraggableWidget>
            );
          })}
        </div>
      </div>
    </div>

    {/* Resize Handle */}
    {isChatboxVisible && (
      <div
        ref={resizeRef}
        onMouseDown={handleMouseDown}
        className={`
          hidden lg:flex items-center justify-center w-2 bg-gray-200 hover:bg-[#8EC63F] cursor-ew-resize
          transition-colors duration-200 relative group ml-2
          ${isResizing ? 'bg-[#8EC63F]' : ''}
        `}
        style={{ minWidth: '8px' }}
      >
        <div className="flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <div className="w-1 h-1 rounded-full bg-white" />
          <div className="w-1 h-1 rounded-full bg-white" />
          <div className="w-1 h-1 rounded-full bg-white" />
        </div>
      </div>
    )}

    {/* Chatbox */}
    {isChatboxVisible && (
      <div 
        className="w-full lg:flex-shrink-0 transition-all duration-300"
        style={isLargeScreen ? { 
          width: `${chatboxWidth}px`,
          minWidth: '300px',
          maxWidth: '800px'
        } : {}}
      >
        <div className="h-full">
          <ChatBox onAddChartToDashboard={addChartToDashboard} />
        </div>
      </div>
    )}

  </div>
);
}