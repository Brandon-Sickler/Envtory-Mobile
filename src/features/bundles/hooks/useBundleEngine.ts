import { useState, useEffect, useCallback, useMemo } from "react";
import { Alert } from "react-native";
import * as Haptics from "expo-haptics";
import { db } from "../../../../database/setup";
import { calculateBoardFeet } from "../../../../utils/lumberMath";

export interface RunRow {
  id: string;
  start_time: string | null;
  end_time: string | null;
  status: string | null;
}

export interface BoardRow {
  id: string;
  run_id: string | null;
  bundle_id: string | null;
  species: string | null;
  grade: string | null;
  thickness: number | null;
  width: number | null;
  length: number | null;
  surface_measure: number | null;
  board_footage: number | null;
}

export interface BundleRow {
  id: string;
  run_id: string | null;
  load_id: string | null;
  pack_number: string | null;
  species: string | null;
  grade: string | null;
  thickness: number | null;
  total_board_footage: number | null;
  moisture_state: string | null;
}

export interface UngroupedBoard extends BoardRow {
  selected: boolean;
}

const formatThicknessQuarters = (thickness: number | null): string => {
  if (!thickness) return "4/4";
  return `${Math.round(thickness * 4)}/4`;
};

export const useBundleEngine = () => {
  const [availableRuns, setAvailableRuns] = useState<RunRow[]>([]);
  const [selectedRunId, setSelectedRunId] = useState<string | null>(null);
  const [ungroupedBoards, setUngroupedBoards] = useState<UngroupedBoard[]>([]);
  const [packs, setPacks] = useState<BundleRow[]>([]);
  const [packTagNumber, setPackTagNumber] = useState("");
  const [moistureState, setMoistureState] = useState<"GREEN" | "KILN_DRIED">(
    "GREEN",
  );
  const [isLoading, setIsLoading] = useState(false);
  const [isClosingBundle, setIsClosingBundle] = useState(false);

  const selectedRun = useMemo(
    () => availableRuns.find((r) => r.id === selectedRunId) || null,
    [availableRuns, selectedRunId],
  );

  // --- Derived Calculations ---
  const selectedBoards = useMemo(
    () => ungroupedBoards.filter((b) => b.selected),
    [ungroupedBoards],
  );

  const selectedBoardCount = selectedBoards.length;

  const getBoardBF = (b: BoardRow): number => {
    if (b.board_footage != null) return b.board_footage;
    return calculateBoardFeet(
      b.surface_measure || 0,
      formatThicknessQuarters(b.thickness),
    );
  };

  const selectedTotalBF = useMemo(
    () => Math.round(selectedBoards.reduce((sum, b) => sum + getBoardBF(b), 0)),
    [selectedBoards],
  );

  const totalUngroupedBF = useMemo(
    () =>
      Math.round(ungroupedBoards.reduce((sum, b) => sum + getBoardBF(b), 0)),
    [ungroupedBoards],
  );

  // --- Data Fetching (Local SQLite / PowerSync) ---
  const fetchAvailableRuns = useCallback(async () => {
    try {
      const rows = await db.getAll<RunRow>(
        `SELECT * FROM runs ORDER BY start_time DESC`,
      );
      setAvailableRuns(rows);
    } catch (err: any) {
      console.warn("Error fetching runs:", err.message);
    }
  }, []);

  const fetchUngroupedBoards = useCallback(async () => {
    if (!selectedRunId) return;
    setIsLoading(true);
    try {
      const rows = await db.getAll<BoardRow>(
        `SELECT * FROM lumber_boards WHERE run_id = ? AND (bundle_id IS NULL OR bundle_id = '')`,
        [selectedRunId],
      );
      setUngroupedBoards(rows.map((b) => ({ ...b, selected: false })));
    } catch (err: any) {
      console.warn("Error fetching ungrouped boards:", err.message);
    } finally {
      setIsLoading(false);
    }
  }, [selectedRunId]);

  const fetchExistingPacks = useCallback(async () => {
    if (!selectedRunId) return;
    try {
      const rows = await db.getAll<BundleRow>(
        `SELECT * FROM lumber_bundles WHERE run_id = ?`,
        [selectedRunId],
      );
      setPacks(rows);
    } catch (err: any) {
      console.warn("Error fetching bundles:", err.message);
    }
  }, [selectedRunId]);

  useEffect(() => {
    fetchAvailableRuns();
  }, [fetchAvailableRuns]);

  useEffect(() => {
    if (selectedRunId) {
      fetchUngroupedBoards();
      fetchExistingPacks();
    } else {
      setUngroupedBoards([]);
      setPacks([]);
    }
  }, [selectedRunId, fetchUngroupedBoards, fetchExistingPacks]);

  // --- Actions ---
  const toggleBoardSelection = useCallback((boardId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setUngroupedBoards((prev) =>
      prev.map((b) => (b.id === boardId ? { ...b, selected: !b.selected } : b)),
    );
  }, []);

  const selectAllBoards = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setUngroupedBoards((prev) => prev.map((b) => ({ ...b, selected: true })));
  }, []);

  const deselectAllBoards = useCallback(() => {
    setUngroupedBoards((prev) => prev.map((b) => ({ ...b, selected: false })));
  }, []);

  const generatePackTag = useCallback(() => {
    const now = new Date();
    const yy = String(now.getFullYear()).slice(-2);
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const dd = String(now.getDate()).padStart(2, "0");
    const seq = String(packs.length + 1).padStart(3, "0");
    return `PK-${yy}${mm}${dd}-${seq}`;
  }, [packs.length]);

  const closeBundle = useCallback(async () => {
    if (selectedBoards.length === 0) {
      Alert.alert(
        "No Boards Selected",
        "Select at least one board to create a pack.",
      );
      return;
    }
    if (!selectedRunId) return;

    const tag = packTagNumber.trim() || generatePackTag();
    const totalFootage = Math.round(
      selectedBoards.reduce((sum, b) => sum + getBoardBF(b), 0),
    );

    // Dominant grade & species
    const gradeCounts: Record<string, number> = {};
    const speciesCounts: Record<string, number> = {};
    selectedBoards.forEach((b) => {
      const g = b.grade || "Unknown";
      const s = b.species || "Unknown";
      gradeCounts[g] = (gradeCounts[g] || 0) + 1;
      speciesCounts[s] = (speciesCounts[s] || 0) + 1;
    });

    const dominantGrade =
      Object.entries(gradeCounts).sort((a, b) => b[1] - a[1])[0]?.[0] ||
      "Mixed";
    const dominantSpecies =
      Object.entries(speciesCounts).sort((a, b) => b[1] - a[1])[0]?.[0] ||
      "Mixed";
    const thickness = selectedBoards[0]?.thickness ?? 1.0;

    setIsClosingBundle(true);

    try {
      const uuidRow = await db.get<{ id: string }>("SELECT uuid() as id");
      const bundleId = uuidRow.id;

      await db.writeTransaction(async (tx) => {
        await tx.execute(
          `INSERT INTO lumber_bundles
            (id, run_id, pack_number, species, grade, thickness, total_board_footage, moisture_state)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            bundleId,
            selectedRunId,
            tag,
            dominantSpecies,
            dominantGrade,
            thickness,
            totalFootage,
            moistureState,
          ],
        );

        for (const board of selectedBoards) {
          await tx.execute(
            `UPDATE lumber_boards SET bundle_id = ?, run_id = ? WHERE id = ?`,
            [bundleId, selectedRunId, board.id],
          );
        }
      });

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setPackTagNumber("");
      await fetchUngroupedBoards();
      await fetchExistingPacks();
    } catch (err: any) {
      Alert.alert("Bundle Error", err.message || "Failed to close bundle.");
    } finally {
      setIsClosingBundle(false);
    }
  }, [
    selectedBoards,
    selectedRunId,
    packTagNumber,
    moistureState,
    generatePackTag,
    fetchUngroupedBoards,
    fetchExistingPacks,
  ]);

  return {
    state: {
      selectedRunId,
      selectedRun,
      ungroupedBoards,
      packs,
      packTagNumber,
      moistureState,
      isLoading,
      isClosingBundle,
      selectedBoardCount,
      selectedTotalBF,
      totalUngroupedBF,
      availableRuns,
    },
    actions: {
      setSelectedRunId,
      setPackTagNumber,
      setMoistureState,
      toggleBoardSelection,
      selectAllBoards,
      deselectAllBoards,
      closeBundle,
      refreshRuns: fetchAvailableRuns,
      refreshBoards: fetchUngroupedBoards,
    },
  };
};
