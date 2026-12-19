import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import Papa from 'papaparse';
import {
  AdultLabRecord,
  AdultPatient,
  FollowUpRecord,
  NeonatalMeasurement,
  NeonatalPatient,
  PatientOutcome,
  PredictionRecord,
  TreatmentRecord,
} from '../types/clinical';
import { ADULT_LAB_FIELDS, formatRefRange, getLabFlag } from './referenceRanges';

export function downloadCsv(filename: string, rows: Record<string, unknown>[]) {
  const csv = Papa.unparse(rows);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function generateAdultPdfReport(params: {
  patient: AdultPatient;
  hospitalName: string;
  labs: AdultLabRecord[];
  predictions: PredictionRecord[];
  treatments: TreatmentRecord[];
  followUps: FollowUpRecord[];
  outcome?: PatientOutcome;
}) {
  const { patient, hospitalName, labs, predictions, treatments, followUps, outcome } = params;
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();

  // Header strip
  doc.setFillColor(15, 41, 66);
  doc.rect(0, 0, pageW, 64, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text('JAUNDICE CARE AI — Clinical Summary Report', 36, 30);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(`${hospitalName}  |  Generated: ${new Date().toLocaleString()}`, 36, 48);

  // Patient block
  doc.setTextColor(15, 41, 66);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text(`Adult Patient: ${patient.fullName} (${patient.patientCode})`, 36, 92);

  autoTable(doc, {
    startY: 102,
    theme: 'grid',
    styles: { fontSize: 9, cellPadding: 5 },
    headStyles: { fillColor: [13, 115, 119] },
    head: [['Field', 'Value', 'Field', 'Value']],
    body: [
      ['Age / Gender', `${patient.age} yrs / ${patient.gender}`, 'Blood Group', patient.bloodGroup],
      ['Height / Weight', `${patient.heightCm} cm / ${patient.weightKg} kg`, 'Status', patient.status.toUpperCase()],
      ['Admission Date', patient.admissionDate, 'Assigned Doctor', patient.assignedDoctor],
      ['Data Classification', patient.isDemo ? 'DEMO COHORT' : 'CLINICAL RECORD', 'Outcome', outcome ? outcome.outcome.toUpperCase() : 'Ongoing'],
    ],
  });

  const latestLab = [...labs].sort(
    (a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime()
  )[0];

  if (latestLab) {
    const startY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 18;
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text(`Latest Laboratory Panel (${new Date(latestLab.recordedAt).toLocaleString()})`, 36, startY);
    autoTable(doc, {
      startY: startY + 8,
      theme: 'striped',
      styles: { fontSize: 8.5, cellPadding: 4 },
      headStyles: { fillColor: [15, 41, 66] },
      head: [['Parameter', 'Value', 'Reference Range', 'Flag']],
      body: ADULT_LAB_FIELDS.map((m) => [
        m.label,
        `${latestLab[m.key]} ${m.unit}`,
        formatRefRange(m),
        getLabFlag(m, latestLab[m.key]).toUpperCase(),
      ]),
    });
  }

  if (predictions.length > 0) {
    const latestPred = predictions[0];
    const startY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 18;
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('Risk Assessment History', 36, startY);
    autoTable(doc, {
      startY: startY + 8,
      theme: 'grid',
      styles: { fontSize: 8, cellPadding: 4 },
      headStyles: { fillColor: [13, 115, 119] },
      head: [['Date', 'Mode', 'Risk Category', 'Score', 'Recommended Action']],
      body: predictions.slice(0, 6).map((p) => [
        new Date(p.createdAt).toLocaleDateString(),
        p.modelMode === 'fastapi_ml' ? 'Live ML API' : 'DEMO RULES',
        p.riskCategory.toUpperCase(),
        p.riskScore !== null ? `${p.riskScore}` : 'N/A',
        p.clinicalNextSteps,
      ]),
    });
    if (latestPred.modelMode === 'demo_clinical_rules') {
      const fy = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 12;
      doc.setFontSize(8);
      doc.setTextColor(180, 83, 9);
      doc.text('Note: Risk assessment above used Demo Rule Preview mode (not a clinically validated ML model).', 36, fy);
      doc.setTextColor(15, 41, 66);
    }
  }

  if (treatments.length > 0 || followUps.length > 0) {
    const startY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 22;
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('Treatments & Follow-up Summary', 36, startY);
    const rows = [
      ...treatments.map((t) => ['Treatment', t.treatmentType, `${t.medicationOrProtocol} (${t.doseOrIntensity})`, t.startDatetime.slice(0, 10)]),
      ...followUps.map((f) => ['Follow-up', f.status.toUpperCase(), f.reason, f.scheduledAt.slice(0, 10)]),
    ];
    autoTable(doc, {
      startY: startY + 8,
      theme: 'striped',
      styles: { fontSize: 8, cellPadding: 4 },
      headStyles: { fillColor: [15, 41, 66] },
      head: [['Type', 'Category/Status', 'Details', 'Date']],
      body: rows,
    });
  }

  // Footer disclaimer
  const pageH = doc.internal.pageSize.getHeight();
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    'Disclaimer: Generated by JAUNDICE CARE AI research prototype. Not a substitute for professional medical diagnosis.',
    36,
    pageH - 22
  );

  doc.save(`${patient.patientCode}_Clinical_Report.pdf`);
}

export function generateNeonatalPdfReport(params: {
  baby: NeonatalPatient;
  hospitalName: string;
  measurements: NeonatalMeasurement[];
  predictions: PredictionRecord[];
  treatments: TreatmentRecord[];
}) {
  const { baby, hospitalName, measurements, predictions, treatments } = params;
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();

  doc.setFillColor(15, 41, 66);
  doc.rect(0, 0, pageW, 64, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text('JAUNDICE CARE AI — Neonatal Summary Report', 36, 30);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(`${hospitalName}  |  Generated: ${new Date().toLocaleString()}`, 36, 48);

  doc.setTextColor(15, 41, 66);
  doc.setFontSize(12);
  doc.text(`Newborn: ${baby.babyName} (${baby.babyCode})`, 36, 92);

  autoTable(doc, {
    startY: 102,
    theme: 'grid',
    styles: { fontSize: 9, cellPadding: 5 },
    headStyles: { fillColor: [13, 115, 119] },
    head: [['Field', 'Value', 'Field', 'Value']],
    body: [
      ['Gestational Age', `${baby.gestationalAgeWeeks} weeks`, 'Birth Weight', `${baby.birthWeightG} g`],
      ['Blood Group (Baby/Mother)', `${baby.babyBloodGroup} / ${baby.motherBloodGroup}`, 'Incompatibility', baby.bloodIncompatibility ? 'Yes' : 'No'],
      ['Coombs Test', baby.coombsResult, 'Delivery Type', baby.deliveryType],
    ],
  });

  if (measurements.length > 0) {
    const startY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 18;
    autoTable(doc, {
      startY,
      theme: 'striped',
      styles: { fontSize: 8.5, cellPadding: 4 },
      headStyles: { fillColor: [15, 41, 66] },
      head: [['Age (hrs)', 'TSB (mg/dL)', 'Direct (mg/dL)', 'TcB (mg/dL)', 'Weight (g)', 'Feeds/24h']],
      body: measurements.map((m) => [
        m.ageHours,
        m.tsbMgDl,
        m.directBilirubin,
        m.tcbMgDl,
        m.currentWeightG,
        m.feedingFrequencyPerDay,
      ]),
    });
  }

  if (predictions.length > 0) {
    const startY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 18;
    autoTable(doc, {
      startY,
      theme: 'grid',
      styles: { fontSize: 8, cellPadding: 4 },
      headStyles: { fillColor: [13, 115, 119] },
      head: [['Date', 'Mode', 'Risk', 'Next Clinical Steps']],
      body: predictions.slice(0, 5).map((p) => [
        new Date(p.createdAt).toLocaleDateString(),
        p.modelMode === 'fastapi_ml' ? 'Live ML API' : 'DEMO RULES',
        p.riskCategory.toUpperCase(),
        p.clinicalNextSteps,
      ]),
    });
  }

  if (treatments.length > 0) {
    const startY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 18;
    autoTable(doc, {
      startY,
      theme: 'striped',
      styles: { fontSize: 8, cellPadding: 4 },
      headStyles: { fillColor: [15, 41, 66] },
      head: [['Protocol', 'Intensity', 'Start', 'End']],
      body: treatments.map((t) => [
        t.medicationOrProtocol,
        t.doseOrIntensity,
        t.startDatetime.slice(0, 16).replace('T', ' '),
        t.endDatetime ? t.endDatetime.slice(0, 16).replace('T', ' ') : 'Active',
      ]),
    });
  }

  doc.save(`${baby.babyCode}_Neonatal_Report.pdf`);
}
