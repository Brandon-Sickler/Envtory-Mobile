import { Alert } from "react-native";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import { db } from "../database/setup";

const MASTER_GRADE_RANK = [
  "FAS",
  "F1F",
  "Select",
  "1Com",
  "2A",
  "2B",
  "3A",
  "3B",
  "Pallet",
];

interface ExportBoardRow {
  grade: string | null;
  species: string | null;
  thickness: number | null;
  surface_measure: number | null;
  board_footage: number | null;
}

export interface RunReportMeta {
  runId: string;
  runLabel?: string;
  vendorName?: string;
}

export const generateRunReport = async ({
  runId,
  runLabel = "Run",
  vendorName = "EnvTory Mill",
}: RunReportMeta): Promise<void> => {
  try {
    const allBoards = await db.getAll<ExportBoardRow>(
      `SELECT grade, species, thickness, surface_measure, board_footage
       FROM lumber_boards
       WHERE run_id = ?`,
      [runId],
    );

    if (!allBoards || allBoards.length === 0) {
      Alert.alert("No Data", "No graded boards to report for this run.");
      return;
    }

    const summary: Record<string, { count: number; totalBf: number }> = {};
    const speciesSet = new Set<string>();
    let grandTotalBf = 0;

    allBoards.forEach((b) => {
      const grade = b.grade || "Unknown";
      if (b.species) speciesSet.add(b.species);

      const bf =
        b.board_footage != null
          ? b.board_footage
          : (b.surface_measure || 0) * (b.thickness || 1);

      if (!summary[grade]) summary[grade] = { count: 0, totalBf: 0 };
      summary[grade].count += 1;
      summary[grade].totalBf += bf;
      grandTotalBf += bf;
    });

    const firstThickness = allBoards[0]?.thickness ?? 1;
    const thicknessLabel = `${Math.round(firstThickness * 4)}/4`;

    const metadataHeader = [
      `Vendor,${vendorName}`,
      `Run ID,${runId}`,
      `Run Label,${runLabel}`,
      `Species,${Array.from(speciesSet).join(" / ") || "Unknown"}`,
      `Thickness,${thicknessLabel}`,
      `Generated,${new Date().toISOString()}`,
      "",
    ].join("\n");

    const tableHeader = "Grade,Pieces,Total Board Feet,Percent\n";

    const sortedGrades = Object.keys(summary).sort((a, b) => {
      const idxA = MASTER_GRADE_RANK.indexOf(a);
      const idxB = MASTER_GRADE_RANK.indexOf(b);
      if (idxA !== -1 && idxB !== -1) return idxA - idxB;
      if (idxA !== -1) return -1;
      if (idxB !== -1) return 1;
      return a.localeCompare(b);
    });

    const bodyRows = sortedGrades
      .map((grade) => {
        const data = summary[grade];
        const perc =
          grandTotalBf > 0
            ? `${Math.round((data.totalBf / grandTotalBf) * 100)}%`
            : "0%";
        return `${grade},${data.count},${Math.round(data.totalBf)},${perc}`;
      })
      .join("\n");

    const footer = `\nTOTALS,${allBoards.length},${Math.round(grandTotalBf)},100%`;
    const csvContent = metadataHeader + tableHeader + bodyRows + footer;

    const safeFileName =
      `${vendorName} - ${runLabel} - Summary`.replace(/[\/\\?%*:|"<>]/g, "-") +
      ".csv";
    const fileUri = `${FileSystem.cacheDirectory}${safeFileName}`;

    await FileSystem.writeAsStringAsync(fileUri, csvContent, {
      encoding: FileSystem.EncodingType.UTF8,
    });

    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(fileUri, {
        mimeType: "text/csv",
        dialogTitle: "Export Run Report",
        UTI: "public.comma-separated-values-text",
      });
    } else {
      Alert.alert("Error", "Sharing is not available on this device.");
    }
  } catch (error: any) {
    Alert.alert("Export Error", error.message || "Could not generate report.");
  }
};
