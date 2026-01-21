"use client"

import { useNavigate } from "react-router-dom"
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { FiUpload } from "react-icons/fi";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip"
import { AlertTriangle } from "lucide-react";
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { ScrollArea } from "@/components/ui/scroll-area"
import { getAllPostmortems } from "@/api/postMortem"
import { getClosedIncidents } from "@/api/postMortem"
import PostmortemPDFDocument from "@/components/postMortem/PostMortemPDFDocument"
import { PDFDownloadLink } from "@react-pdf/renderer";

export default function PostMortemMainPage() {
  const [selectedIncident, setSelectedIncident] = useState<string>("")
  const [resolvedIncidents, setResolvedIncidents] = useState<any[]>([])
  const [loadingIncidents, setLoadingIncidents] = useState<boolean>(false)
  const [postmortems, setPostmortems] = useState<any[]>([])
  const [loadingPostmortems, setLoadingPostmortems] = useState(true);



  // --- Fetch existing postmortems ---
  useEffect(() => {
    async function loadPostmortems() {
      try {
        const res = await getAllPostmortems()
        if (res.success) {
          setPostmortems(res.postmortems)
        }
      } catch (error) {
        console.error("Error fetching postmortems:", error)
      }
    }
    
    loadPostmortems()
  }, []);

  const navigate = useNavigate()

  const formatIncidentCode = (id: number) =>
    `INC-${id.toString().padStart(3, "0")}`



  // --- Fetch CLOSED incidents from backend ---
useEffect(() => {
  const fetchIncidents = async () => {
    setLoadingIncidents(true);
    const incidents = await getClosedIncidents(); 
    setResolvedIncidents(incidents); 
    setLoadingIncidents(false);
  };

  fetchIncidents();
}, []);

  useEffect(() => {
  async function loadPostmortems() {
    try {
      setLoadingPostmortems(true);
      const res = await getAllPostmortems();
      if (res.success) setPostmortems(res.postmortems);
    } finally {
      setLoadingPostmortems(false);
    }
  }

  loadPostmortems();
}, []);

const PostmortemSkeleton = () => (
  <div className="border border-gray-200 rounded-2xl p-5 mb-5 bg-white shadow-sm">
    <div className="animate-pulse space-y-4">
      <div className="h-6 w-40 bg-gray-100 rounded"></div>
      <div className="h-5 w-32 bg-gray-100 rounded"></div>
      <div className="h-4 w-full bg-gray-100 rounded"></div>
      <div className="h-4 w-3/4 bg-gray-100 rounded"></div>
      <div className="h-4 w-1/2 bg-gray-100 rounded mt-4"></div>
    </div>
  </div>
);

  // --- Redirect to post-mortem creation form ---
  const handleGenerate = () => {
    if (selectedIncident) {
      navigate(`/post-mortem/create?incident=${selectedIncident}`)
    }
  }

 
  return (
    <div className="flex flex-col md:flex-row justify-center gap-8 p-10 w-full">
      
      {/* LEFT PANEL - Generate New Post-Mortem */}
      <Card className="w-full md:w-1/2 shadow-md border border-gray-200">
        <CardHeader>
          <CardTitle className="text-2xl font-semibold">
            Generate a New Post-Mortem
          </CardTitle>
        </CardHeader>

        <CardContent className="space-y-4">
          <Label htmlFor="incident">Select a Resolved Incident</Label>

          {loadingIncidents ? (
       
              <Select disabled>
                <SelectTrigger className="w-full disabled:opacity-100 disabled:text-gray-900">
                  <SelectValue placeholder="Select an Incident" >
                  </SelectValue>
                </SelectTrigger>
              </Select>
           
          ) : (
            <Select onValueChange={setSelectedIncident}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select an Incident" />
              </SelectTrigger>

              <SelectContent>
                {resolvedIncidents.length > 0 ? (
                  resolvedIncidents.map((incident) => (
                    <SelectItem key={incident.id} value= {String(incident.id)}>
                      {formatIncidentCode(incident.id)} – {incident.metric_name}
                    </SelectItem>
                  ))
                ) : (
                  <div className="p-2 text-sm text-muted-foreground">
                    No closed incidents found
                  </div>
                )}
              </SelectContent>
            </Select>
          )}

          <Tooltip>
  <TooltipTrigger asChild>
    <span className={selectedIncident ? "" : "cursor-not-allowed"}>
      <Button
        className="w-full bg-[#8EC63F] hover:bg-[#89B945] text-white"
        onClick={handleGenerate}
        disabled={!selectedIncident}
      >
        Generate Post-Mortem
      </Button>
    </span>
  </TooltipTrigger>

  {!selectedIncident && (
    <TooltipContent>
      Select an incident to generate Post-Mortem
    </TooltipContent>
  )}
</Tooltip>
        </CardContent>
      </Card>

      {/* RIGHT PANEL - Existing Post-Mortems */}
      <Card className="w-full md:w-1/2 shadow-md border border-gray-200 rounded-2xl p-6 bg-white">
        <h2 className="text-2xl font-bold mb-3">Post-Mortems</h2>

  <ScrollArea className="h-[420px]">

    {/* While loading → show 3 skeleton cards */}
    {loadingPostmortems && postmortems.length === 0 &&(
    <>
      <PostmortemSkeleton />
    </>
    )}

    {/* When NOT loading and no data */}
    {!loadingPostmortems && postmortems.length === 0 && (
      <div className="flex flex-col pt-20 items-center h-[60vh] space-y-4">
      <AlertTriangle className="h-12 w-12 text-gray-400" />

      <p className="text-lg text-gray-600/60 font-xsmall text-center">
        No Post-Mortems have being created yet.
      </p>
    </div>
    )}

    {postmortems.map((pm) => (
      <div
        key={pm.postmortem_id}
        className="border border-gray-300 rounded-2xl p-5 mb-5 bg-white shadow-sm"
      >
        <div className="flex justify-between items-center">
          <p className="text-lg font-semibold text-gray-900">
            {pm.content.reportId}
          </p>

          <PDFDownloadLink
            document={<PostmortemPDFDocument data={pm} />}
            fileName={`${pm.content.reportId}.pdf`}
            className="px-4 py-1 border rounded-lg text-sm flex items-center gap-1 hover:bg-gray-100 transition"
          >
            <FiUpload size={15} />
            Export PDF
          </PDFDownloadLink>
        </div>

        <p className="text-gray-600 mt-1 font-medium">
          Incident: {formatIncidentCode(pm.incident_id)}
        </p>

        <p className="text-gray-700 mt-3 text-sm leading-relaxed">
          {pm.content.incidentSummary}
        </p>

        <p className="text-gray-500 text-xs mt-4">
          Created: {new Date(pm.created_at).toLocaleString()} by{" "}
          {pm.created_by}
        </p>
      </div>
    ))}
    

  </ScrollArea>
</Card>
   
    </div>
  )
}
