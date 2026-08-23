import { jsPDF } from "jspdf";

import type { QuizAnswers, RecommendationResult } from "../recommendations/types";

const COLORS = {
  navy: [23, 50, 77] as const,
  teal: [45, 125, 120] as const,
  text: [23, 37, 54] as const,
  muted: [95, 111, 126] as const,
  border: [220, 228, 234] as const,
  soft: [247, 249, 251] as const,
  positive: [233, 246, 236] as const,
  warning: [255, 244, 216] as const,
};

const homeLabels = { studio: "Studio", oneBed: "1 bedroom", twoBed: "2 bedrooms", villa: "Villa" } as const;
const lifestyleLabels = { quiet: "Quiet", balanced: "Balanced", social: "Social", premium: "Premium", familyFocused: "Family-focused" } as const;
const priorityLabels = {
  savingMoney: "Saving money",
  shortCommute: "Short commute",
  publicTransport: "Public transport",
  lifestyle: "Lifestyle",
  familyFriendliness: "Family friendliness",
} as const;

function aed(value: number) {
  return `AED ${new Intl.NumberFormat("en-AE", { maximumFractionDigits: 0 }).format(value)}`;
}

function safeText(value: string) {
  return value.replace(/[–—]/g, "-").replace(/…/g, "...");
}

export function createLivingShortlistReport(answers: QuizAnswers, results: RecommendationResult[]) {
  const doc = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 16;
  const contentWidth = pageWidth - margin * 2;
  let y = 16;

  function setColor(color: readonly [number, number, number]) {
    doc.setTextColor(color[0], color[1], color[2]);
  }

  function addPageIfNeeded(height: number) {
    if (y + height > pageHeight - 18) {
      doc.addPage();
      y = 16;
      addBrandLine();
    }
  }

  function addBrandLine() {
    doc.setFillColor(...COLORS.navy);
    doc.roundedRect(margin, y, 8, 8, 2, 2, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(255, 255, 255);
    doc.text("W", margin + 4, y + 5.4, { align: "center" });
    doc.setFontSize(10);
    setColor(COLORS.navy);
    doc.text("WhereCanILive UAE", margin + 12, y + 5.6);
    y += 15;
  }

  addBrandLine();
  doc.setFont("helvetica", "bold");
  doc.setFontSize(24);
  setColor(COLORS.navy);
  doc.text("My Dubai Living Shortlist", margin, y);
  y += 9;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  setColor(COLORS.muted);
  doc.text(`Generated ${new Intl.DateTimeFormat("en-AE", { dateStyle: "long" }).format(new Date())}`, margin, y);
  y += 8;

  doc.setFillColor(...COLORS.warning);
  doc.roundedRect(margin, y, contentWidth, 16, 3, 3, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(104, 84, 30);
  doc.text("DEMO DATA", margin + 5, y + 6);
  doc.setFont("helvetica", "normal");
  doc.text("Illustrative neighbourhood values - not verified market information.", margin + 5, y + 11);
  y += 23;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  setColor(COLORS.navy);
  doc.text("Your preference summary", margin, y);
  y += 6;
  doc.setFillColor(...COLORS.soft);
  doc.roundedRect(margin, y, contentWidth, 27, 3, 3, "F");
  const summary = [
    ["Home", homeLabels[answers.homeType]],
    ["Getting around", answers.hasCar ? "Usually driving" : "No regular car access"],
    ["Commute limit", answers.maxCommuteMinutes > 60 ? "More than 60 minutes" : `${answers.maxCommuteMinutes} minutes`],
    ["Main priority", priorityLabels[answers.priority]],
    ["Lifestyle", lifestyleLabels[answers.lifestyle]],
  ];
  summary.forEach(([label, value], index) => {
    const columnWidth = contentWidth / summary.length;
    const x = margin + columnWidth * index + 4;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.7);
    setColor(COLORS.muted);
    doc.text(label.toUpperCase(), x, y + 8);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    setColor(COLORS.navy);
    const lines = doc.splitTextToSize(value, columnWidth - 7) as string[];
    doc.text(lines.slice(0, 2), x, y + 14);
  });
  y += 36;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  setColor(COLORS.navy);
  doc.text(results.length === 1 ? "Your selected area" : "Your neighbourhood matches", margin, y);
  y += 8;

  results.forEach((result, index) => {
    const cardHeight = 68;
    addPageIfNeeded(cardHeight + 6);
    const { neighbourhood } = result;
    const rent = neighbourhood.rent[answers.homeType];

    doc.setDrawColor(...COLORS.border);
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(margin, y, contentWidth, cardHeight, 4, 4, "FD");

    doc.setFillColor(...COLORS.teal);
    doc.roundedRect(margin + 5, y + 5, 12, 7, 2, 2, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.text(`#${index + 1}`, margin + 11, y + 9.8, { align: "center" });

    doc.setFontSize(15);
    setColor(COLORS.navy);
    doc.text(safeText(neighbourhood.name), margin + 21, y + 10.5);
    doc.setFontSize(15);
    setColor(COLORS.teal);
    doc.text(`${result.matchPercentage}%`, pageWidth - margin - 5, y + 10.5, { align: "right" });
    doc.setFontSize(6.5);
    setColor(COLORS.muted);
    doc.text(`${result.matchRange.low}-${result.matchRange.high}% likely range | ${result.confidence.label}`, pageWidth - margin - 5, y + 15, { align: "right" });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    setColor(COLORS.muted);
    const rentText = rent ? `${aed(rent.low)} - ${aed(rent.high)} / year` : "Selected home type unavailable";
    const monthlyText = result.estimatedMonthlyCost
      ? `${aed(result.estimatedMonthlyCost.low)} - ${aed(result.estimatedMonthlyCost.high)} / month estimated`
      : "Monthly estimate unavailable";
    doc.text(`Typical ${homeLabels[answers.homeType]} rent: ${rentText}`, margin + 5, y + 19);
    doc.text(monthlyText, margin + 5, y + 24);
    doc.text(`Transport ${neighbourhood.publicTransportScore}/10  |  Walkability ${neighbourhood.walkabilityScore}/10  |  Family fit ${neighbourhood.familyScore}/10  |  Car dependency ${neighbourhood.carDependency}`, margin + 5, y + 29);

    doc.setFillColor(...COLORS.positive);
    doc.roundedRect(margin + 5, y + 34, contentWidth - 10, 13, 2, 2, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7);
    setColor(COLORS.navy);
    doc.text("WHY IT FITS", margin + 9, y + 39);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.3);
    setColor(COLORS.text);
    doc.text((doc.splitTextToSize(safeText(result.explanation), contentWidth - 40) as string[]).slice(0, 2), margin + 31, y + 39);

    doc.setFillColor(...COLORS.warning);
    doc.roundedRect(margin + 5, y + 50, contentWidth - 10, 13, 2, 2, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7);
    setColor(COLORS.navy);
    doc.text("CONSIDER", margin + 9, y + 55);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.3);
    setColor(COLORS.text);
    doc.text((doc.splitTextToSize(safeText(result.tradeOff), contentWidth - 37) as string[]).slice(0, 2), margin + 28, y + 55);
    y += cardHeight + 6;
  });

  addPageIfNeeded(42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  setColor(COLORS.navy);
  doc.text("How to use this shortlist", margin, y);
  y += 6;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.2);
  setColor(COLORS.muted);
  const guidance = "Use these matches to focus further research. Visit at different times, verify current rent and building-level costs, and test the real journey to the places you use most.";
  doc.text(doc.splitTextToSize(guidance, contentWidth), margin, y);
  y += 14;
  doc.setFillColor(...COLORS.soft);
  doc.roundedRect(margin, y, contentWidth, 18, 3, 3, "F");
  doc.setFontSize(7.5);
  doc.text(doc.splitTextToSize("Rental data changes, commute values are approximate, and costs vary by building, usage and personal spending. This report is informational and is not financial, legal or property advice.", contentWidth - 10), margin + 5, y + 6);

  const pageCount = doc.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    doc.setPage(page);
    doc.setDrawColor(...COLORS.border);
    doc.line(margin, pageHeight - 12, pageWidth - margin, pageHeight - 12);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);
    setColor(COLORS.muted);
    doc.text("WhereCanILive UAE - My Dubai Living Shortlist", margin, pageHeight - 7);
    doc.text(`${page} / ${pageCount}`, pageWidth - margin, pageHeight - 7, { align: "right" });
  }

  return doc;
}

export function downloadLivingShortlistReport(answers: QuizAnswers, results: RecommendationResult[]) {
  const doc = createLivingShortlistReport(answers, results);
  doc.save("WhereCanILive-Dubai-Shortlist.pdf");
}
