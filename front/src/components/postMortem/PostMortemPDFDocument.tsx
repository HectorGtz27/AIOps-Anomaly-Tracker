"use client";

import { Page, Text, View, Document, StyleSheet } from "@react-pdf/renderer";
import type { Postmortem } from "@/api/postMortem";

// -----------------------------
// STYLES
// -----------------------------
const styles = StyleSheet.create({
  page: {
    padding: 40,
    fontFamily: "Helvetica",
    position: "relative",
  },

  // Blue border on every page
  pageBorder: {
    position: "absolute",
    top: 10,
    left: 10,
    right: 10,
    bottom: 10,
    borderWidth: 3,
    borderColor: "#00457C",
    borderStyle: "solid",
  },

  // Watermark Softtek
  watermark: {
    position: "absolute",
    top: "35%",
    left: "10%",
    right: 0,
    fontSize: 80,
    color: "rgba(0, 60, 113, 0.07)",
    fontWeight: "bold",
    transform: "rotate(-25deg)",
  },

  title: {
    fontSize: 26,
    fontWeight: "bold",
    color: "#00457C",
    marginBottom: 10,
  },

  subtitle: {
    fontSize: 13,
    color: "#4b4b4bff",
  },

  sectionTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#00457C",
    marginBottom: 6,
    marginTop: 12,
  },

  text: {
    fontSize: 11,
    lineHeight: 1.5,
  },
});

// -----------------------------
// COMPONENT
// -----------------------------
export default function PostmortemPDF({ data }: { data: Postmortem }) {
  const incidentCode = `INC-${data.incident_id.toString().padStart(3, "0")}`;

  return (
    <Document>
      <Page size="A4" style={styles.page}>

        {/* BLUE BORDER */}
        <View style={styles.pageBorder} />

        {/* WATERMARK */}
        <Text style={styles.watermark}>SOFTTEK</Text>

        {/* TITLE */}
        <Text style={styles.title}>
          PostMortem: {data.content.reportId}
        </Text>

        {/* META INFO */}
        <Text style={styles.subtitle}>
          Incident: {incidentCode}{"\n"}
          Created: {new Date(data.created_at).toLocaleString()} by {data.created_by}
        </Text>

        {/* SECTIONS */}
        <Text style={styles.sectionTitle}>Incident Summary</Text>
        <Text style={styles.text}>{data.content.incidentSummary}</Text>

        <Text style={styles.sectionTitle}>Impact Summary</Text>
        <Text style={styles.text}>{data.content.impactSummary}</Text>

        <Text style={styles.sectionTitle}>Root Cause</Text>
        <Text style={styles.text}>{data.content.rootCause}</Text>

        <Text style={styles.sectionTitle}>Resolution</Text>
        <Text style={styles.text}>{data.content.resolution}</Text>

        <Text style={styles.sectionTitle}>Timeline</Text>
        {data.content.timeline.map((t, i) => (
          <Text key={i} style={styles.text}>
            • {t.timestamp}: {t.event}
          </Text>
        ))}
      </Page>
    </Document>
  );
}
