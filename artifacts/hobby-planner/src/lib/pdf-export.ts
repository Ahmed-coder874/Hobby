import jsPDF from "jspdf";

interface Hobby {
  name: string;
  category: string;
  totalHours: number;
  score: number;
}

interface ProgressEntry {
  hobbyName: string;
  hoursSpent: number;
  tasksCompleted: number;
  date: string;
  notes?: string | null;
}

interface Summary {
  totalHobbies: number;
  totalHours: number;
  totalTasks: number;
  streakDays: number;
  longestStreak: number;
  mostActiveHobby?: string | null;
}

interface Insight {
  title: string;
  description: string;
  value: string;
}

interface ReportData {
  email: string;
  summary: Summary;
  hobbies: Hobby[];
  recentProgress: ProgressEntry[];
  insights: Insight[];
}

export function generatePDFReport(data: ReportData) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const margin = 18;
  const contentW = pageW - margin * 2;

  let y = 0;

  const primary = [30, 90, 60] as [number, number, number];
  const accent = [230, 160, 30] as [number, number, number];
  const muted = [100, 110, 105] as [number, number, number];
  const light = [245, 248, 246] as [number, number, number];
  const dark = [25, 45, 35] as [number, number, number];

  function addPage() {
    doc.addPage();
    y = 20;
  }

  function checkPage(needed: number) {
    if (y + needed > 270) addPage();
  }

  // --- HEADER ---
  doc.setFillColor(...primary);
  doc.rect(0, 0, pageW, 45, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(22);
  doc.setFont("helvetica", "bold");
  doc.text("HobbyTracker", margin, 18);

  doc.setFontSize(11);
  doc.setFont("helvetica", "normal");
  doc.text("Progress Report", margin, 27);

  doc.setFontSize(9);
  doc.setTextColor(200, 230, 215);
  doc.text(`Generated on ${new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}`, margin, 36);
  doc.text(`User: ${data.email}`, pageW - margin, 36, { align: "right" });

  y = 58;

  // --- SUMMARY STATS ---
  doc.setTextColor(...dark);
  doc.setFontSize(13);
  doc.setFont("helvetica", "bold");
  doc.text("Overview", margin, y);
  y += 6;

  doc.setFillColor(...light);
  doc.roundedRect(margin, y, contentW, 30, 3, 3, "F");

  const stats = [
    { label: "Total Hours", value: data.summary.totalHours.toFixed(1) + "h" },
    { label: "Tasks Done", value: String(data.summary.totalTasks) },
    { label: "Active Streak", value: data.summary.streakDays + " days" },
    { label: "Longest Streak", value: data.summary.longestStreak + " days" },
    { label: "Hobbies", value: String(data.summary.totalHobbies) },
  ];

  const colW = contentW / stats.length;
  stats.forEach((s, i) => {
    const x = margin + i * colW + colW / 2;
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...primary);
    doc.text(s.value, x, y + 12, { align: "center" });
    doc.setFontSize(8);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...muted);
    doc.text(s.label, x, y + 20, { align: "center" });
  });
  y += 38;

  if (data.summary.mostActiveHobby) {
    doc.setFontSize(9);
    doc.setFont("helvetica", "italic");
    doc.setTextColor(...muted);
    doc.text(`Most active hobby: ${data.summary.mostActiveHobby}`, margin, y);
    y += 8;
  }

  // --- HOBBIES & SCORES ---
  y += 4;
  checkPage(60);
  doc.setTextColor(...dark);
  doc.setFontSize(13);
  doc.setFont("helvetica", "bold");
  doc.text("Hobby Skill Scores", margin, y);
  y += 8;

  data.hobbies.forEach((hobby) => {
    checkPage(18);
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...dark);
    doc.text(hobby.name, margin, y + 4);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...muted);
    doc.text(`${hobby.category} · ${hobby.totalHours.toFixed(1)}h`, margin + 70, y + 4);

    const barX = margin;
    const barY = y + 8;
    const barW = contentW * 0.75;
    const barH = 4;
    const scoreW = (hobby.score / 100) * barW;
    const scoreColor: [number, number, number] = hobby.score >= 70 ? primary : hobby.score >= 40 ? [230, 160, 30] : [180, 80, 60];

    doc.setFillColor(220, 230, 225);
    doc.roundedRect(barX, barY, barW, barH, 1, 1, "F");
    if (scoreW > 0) {
      doc.setFillColor(...scoreColor);
      doc.roundedRect(barX, barY, scoreW, barH, 1, 1, "F");
    }

    doc.setFontSize(9);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...scoreColor);
    doc.text(`${hobby.score}/100`, margin + barW + 4, barY + 3.5);

    y += 16;
  });

  // --- INSIGHTS ---
  if (data.insights.length > 0) {
    y += 4;
    checkPage(50);
    doc.setTextColor(...dark);
    doc.setFontSize(13);
    doc.setFont("helvetica", "bold");
    doc.text("Key Insights", margin, y);
    y += 8;

    data.insights.slice(0, 4).forEach((insight) => {
      checkPage(22);
      doc.setFillColor(...light);
      doc.roundedRect(margin, y, contentW, 18, 2, 2, "F");

      doc.setFillColor(...accent);
      doc.roundedRect(margin, y, 3, 18, 1, 1, "F");

      doc.setFontSize(9);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(...dark);
      doc.text(insight.title, margin + 7, y + 6);

      doc.setFontSize(8);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(...muted);
      const wrapped = doc.splitTextToSize(insight.description, contentW - 14);
      doc.text(wrapped[0] || "", margin + 7, y + 13);

      doc.setFont("helvetica", "bold");
      doc.setTextColor(...primary);
      doc.text(insight.value, pageW - margin, y + 6, { align: "right" });

      y += 22;
    });
  }

  // --- RECENT PROGRESS ---
  if (data.recentProgress.length > 0) {
    y += 4;
    checkPage(50);
    doc.setTextColor(...dark);
    doc.setFontSize(13);
    doc.setFont("helvetica", "bold");
    doc.text("Recent Sessions (Last 10)", margin, y);
    y += 6;

    const colDefs = [
      { header: "Date", w: 28 },
      { header: "Hobby", w: 48 },
      { header: "Hours", w: 22 },
      { header: "Tasks", w: 22 },
      { header: "Notes", w: contentW - 120 },
    ];

    doc.setFillColor(...primary);
    doc.rect(margin, y, contentW, 7, "F");
    let cx = margin;
    colDefs.forEach((col) => {
      doc.setFontSize(8);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(255, 255, 255);
      doc.text(col.header, cx + 2, y + 5);
      cx += col.w;
    });
    y += 7;

    data.recentProgress.slice(0, 10).forEach((entry, i) => {
      checkPage(8);
      if (i % 2 === 0) {
        doc.setFillColor(...light);
        doc.rect(margin, y, contentW, 7, "F");
      }
      cx = margin;
      const rowData = [
        entry.date,
        entry.hobbyName,
        `${entry.hoursSpent}h`,
        String(entry.tasksCompleted),
        entry.notes ? entry.notes.substring(0, 35) : "-",
      ];
      colDefs.forEach((col, ci) => {
        doc.setFontSize(8);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(...dark);
        const txt = doc.splitTextToSize(rowData[ci] || "", col.w - 2);
        doc.text(txt[0] || "", cx + 2, y + 5);
        cx += col.w;
      });
      y += 7;
    });
  }

  // --- FOOTER ---
  const totalPages = (doc.internal as any).getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setDrawColor(...(primary as [number, number, number]));
    doc.setLineWidth(0.3);
    doc.line(margin, 285, pageW - margin, 285);
    doc.setFontSize(7);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...muted);
    doc.text("HobbyTracker — Your Personal Skill Tracker", margin, 290);
    doc.text(`Page ${i} of ${totalPages}`, pageW - margin, 290, { align: "right" });
  }

  doc.save(`HobbyTracker_Report_${new Date().toISOString().split("T")[0]}.pdf`);
}
