"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { useLocation, useNavigate } from "react-router-dom"
import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Form, FormControl, FormField, FormItem, FormLabel
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Loader2 } from "lucide-react";
import { AlertTriangle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { useUserRoles } from "@/hooks/useUserRoles";

// API
import {
  checkIncidentExists,
  generatePostmortem,
  savePostmortem
} from "@/api/postMortem.ts"

// ------------------ SCHEMA ------------------
const postMortemSchema = z.object({
  incidentId: z.string().min(1, "Incident ID is required"),
  incidentSummary: z.string().min(5, "Please describe the incident briefly"),
  impactSummary: z.string().min(5, "Please describe the impact of the incident"),
  timeline: z.string().min(5, "Timeline is required"),
  rootCause: z.string().min(3, "Root cause required"),
  resolution: z.string().min(3, "Resolution required"),
})

type PostMortemFormValues = z.infer<typeof postMortemSchema>

// ------------------ COMPONENT ------------------
export default function PostMortemForm() {
  const location = useLocation()
  const navigate = useNavigate()

  const searchParams = new URLSearchParams(location.search)
  const incidentParam = searchParams.get("incident") || ""

  // Validation state
  const [isValidIncident, setIsValidIncident] = useState<null | boolean>(null)
  const [isLoading, setIsLoading] = useState(true)

  // Validate incident exists
  useEffect(() => {
    const validate = async () => {
      if (!incidentParam) {
        setIsValidIncident(false)
        return
      }

      try {
        const data = await checkIncidentExists(Number(incidentParam))
        setIsValidIncident(data.exists)
      } catch {
        setIsValidIncident(false)
      }
    }

    validate()
  }, [incidentParam])

  // Format IncidentId
  const formatIncidentCode = (id: number | string) =>
    `INC-${id.toString().padStart(3, "0")}`
  
  // Get user email
  const { profile } = useUserRoles();
  const createdByEmail = profile?.user?.email ?? "";

  

  // React Hook Form
  const form = useForm<PostMortemFormValues>({
    resolver: zodResolver(postMortemSchema),
    defaultValues: {
      incidentId: incidentParam,      
      incidentSummary: "",
      impactSummary: "",
      timeline: "",
      rootCause: "",
      resolution: "",
    },
  })

  // Load generated postmortem from LLM
  useEffect(() => {
    const fetchPostmortem = async () => {
      if (!incidentParam) return
      setIsLoading(true)

      try {
        const data = await generatePostmortem(Number(incidentParam))

        if (data.success && data.postmortem) {
          const pm = data.postmortem

          form.reset({
            incidentId: incidentParam,
            incidentSummary: pm.incidentSummary || "",
            impactSummary: pm.impactSummary || "",
            timeline: pm.timeline
              ? pm.timeline.map((t: any) => `${t.timestamp} - ${t.event}`).join("\n")
              : "",
            rootCause: pm.rootCause || "",
            resolution: pm.resolution || "",
          })
        }
      } catch (err) {
        console.error("Error fetching postmortem:", err)
      } finally {
        setIsLoading(false)
      }
    }

    fetchPostmortem()
  }, [incidentParam, form])

  // LOADING STATE
  if (isValidIncident === null) {
  return (
    <div className="flex justify-center items-center h-[50vh]">
      <Loader2 className="h-8 w-8 animate-spin text-gray-500" />
    </div>
  );
}
  // INVALID INCIDENT
if (isValidIncident === false) {
  return (
    <div className="flex flex-col justify-center items-center h-[60vh] space-y-4">
      <AlertTriangle className="h-12 w-12 text-gray-400" />

      <p className="text-lg text-gray-600 font-medium text-center">
        Incident not found or it is not yet eligible for Post-Mortem creation.
      </p>
    </div>
  );
}
  // ------------------ SUBMIT ------------------
  async function onSubmit(data: PostMortemFormValues) {
    const timelineArray = data.timeline.split("\n").map((line) => {
      const [timestamp, event] = line.split(" - ")
      return { timestamp, event }
    })

    const content = {
      createdBy: createdByEmail,
      reportId: "",
      incidentSummary: data.incidentSummary,
      impactSummary: data.impactSummary,
      rootCause: data.rootCause,
      resolution: data.resolution,
      preventiveActions: [],
      timeline: timelineArray,
    }

    const result = await savePostmortem(Number(data.incidentId), content)

    if (result.success) {
      alert("Post-Mortem Saved!")
      navigate("/post-mortem")
    } else {
      alert("Error: " + result.error)
    }
  }

  // SKELETON WRAPPER
  const FieldSkeleton = ({ height = "h-20" }) => (
    <Skeleton className={`${height} w-full`} />
  )

  
  return (
    <div className="flex justify-center py-10">
      <Card className="w-[90%] shadow-md">
        <CardHeader>
          <CardTitle className="text-2xl font-semibold">Create Post-Mortem</CardTitle>
          <p className="text-sm text-muted-foreground">
            Incident analysis and documented learnings
          </p>
        </CardHeader>

        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">

              {/* ID fields */}
            

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
                {/* Incident ID */}
                <FormField
                  control={form.control}
                  name="incidentId"
                  render={({ field }) => (
                    <FormItem className="w-full flex flex-col">
                      <FormLabel>Incident ID</FormLabel>
                      <FormControl>
                        {isLoading ? (
                          <FieldSkeleton height="h-10" />
                        ) : (
                          <Input 
                            {...field}
                            className="w-full" 
                            value={formatIncidentCode(field.value ?? "")}
                            disabled 
                          />
                        )}
                      </FormControl>
                    </FormItem>
                  )}
                />

          

                {/* Created By */}
                <FormItem className="w-full flex flex-col">
                  <FormLabel>Created By</FormLabel>
                  <FormControl>
                    {isLoading ? (
                          <FieldSkeleton height="h-10" />
                        ) : (
                    <Input className="w-full" value={createdByEmail} disabled />
                    )}
                  </FormControl>
                </FormItem>

              </div>

     

              {/* Incident Summary */}
              <FormField
                control={form.control}
                name="incidentSummary"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Incident Summary</FormLabel>
                    <FormControl>
                      {isLoading ? (
                        <FieldSkeleton height="h-24" />
                      ) : (
                        <Textarea {...field} className="resize-none" />
                      )}
                    </FormControl>
                  </FormItem>
                )}
              />

              {/* Impact Summary */}
              <FormField
                control={form.control}
                name="impactSummary"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Impact Summary</FormLabel>
                    <FormControl>
                      {isLoading ? (
                        <FieldSkeleton height="h-24" />
                      ) : (
                        <Textarea {...field} className="resize-none" />
                      )}
                    </FormControl>
                  </FormItem>
                )}
              />

              {/* Timeline */}
              <FormField
                control={form.control}
                name="timeline"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Timeline</FormLabel>
                    <FormControl>
                      {isLoading ? (
                        <FieldSkeleton height="h-32" />
                      ) : (
                        <Textarea {...field} className="resize-none" />
                      )}
                    </FormControl>
                  </FormItem>
                )}
              />

              {/* Root Cause */}
              <FormField
                control={form.control}
                name="rootCause"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Root Cause</FormLabel>
                    <FormControl>
                      {isLoading ? (
                        <FieldSkeleton height="h-24" />
                      ) : (
                        <Textarea {...field} className="resize-none" />
                      )}
                    </FormControl>
                  </FormItem>
                )}
              />

              {/* Resolution */}
              <FormField
                control={form.control}
                name="resolution"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Resolution</FormLabel>
                    <FormControl>
                      {isLoading ? (
                        <FieldSkeleton height="h-24" />
                      ) : (
                        <Textarea {...field} className="resize-none" />
                      )}
                    </FormControl>
                  </FormItem>
                )}
              />

              {/* Buttons */}
              <div className="flex justify-end gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate("/post-mortem")}
                >
                  ← Back
                </Button>

                <Button type="submit" className="px-6">
                  Save
                </Button>
              </div>

            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  )
}
