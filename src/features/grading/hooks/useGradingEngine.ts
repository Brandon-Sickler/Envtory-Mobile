import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { Alert } from "react-native";
import * as Haptics from "expo-haptics";
import { db } from "../../../../database/setup";
import {
  calculateOptimizedGrades,
  OptimizerMap,
} from "../../../../utils/OptimizerEngine";
import {
  calculateSurfaceMeasure,
  calculateBoardFeet,
  parseThicknessMultiplier,
} from "../../../../utils/lumberMath";
import { Grade } from "@/components/grading/GradeButtonGrid";

export interface HistoryEntry {
  id: string;
  text: string;
  grade: string;
  bf: number;
  species: string;
  thickness: string;
}

const DEFAULT_SPECIES = [
  "Red Oak",
  "White Oak",
  "Hard Maple",
  "Walnut",
  "Cherry",
  "Poplar",
];
const DEFAULT_THICKNESSES = ["4/4", "5/4", "6/4", "8/4"];

const DEFAULT_PRICES: Record<string, number> = {
  FAS: 1500,
  F1F: 1450,
  Select: 1400,
  "1Com": 1000,
  "2A": 650,
  "2B": 500,
  "3A": 300,
  "3B": 150,
  Pallet: 100,
};

export const useGradingEngine = () => {
  // Run State
  const [activeRunId, setActiveRunId] = useState<string | null>(null);
  const [isStartingRun, setIsStartingRun] = useState(false);

  // Mode & Config
  const [inputMode, setInputMode] = useState<"NUMPAD" | "TAPE">("NUMPAD");
  const [gradingMode, setGradingMode] = useState<
    "SPEED" | "PRECISION" | "OPTIMIZER"
  >("PRECISION");
  const [currentSpecies, setCurrentSpecies] = useState("Red Oak");
  const [thickness, setThickness] = useState("4/4");

  // Board Dimensions
  const [length, setLength] = useState(10);
  const [width, setWidth] = useState(6.0);
  const [manualSM, setManualSM] = useState("");
  const [selectedGrade, setSelectedGrade] = useState("");

  // Optimizer & Undo
  const [baseGrade, setBaseGrade] = useState<string | null>(null);
  const [optimizerData, setOptimizerData] = useState<OptimizerMap | undefined>(
    undefined,
  );
  const [undoPending, setUndoPending] = useState(false);
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Tally History (most recent first)
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [isRefModalVisible, setIsRefModalVisible] = useState(false);

  // Auto-load the latest ACTIVE run on mount
  useEffect(() => {
    const loadActiveRun = async () => {
      try {
        const run = await db.getOptional<{ id: string }>(
          `SELECT id FROM runs WHERE status = 'ACTIVE' ORDER BY start_time DESC LIMIT 1`,
        );
        if (run?.id) {
          setActiveRunId(run.id);
          const boards = await db.getAll<{
            id: string;
            grade: string | null;
            species: string | null;
            thickness: number | null;
            length: number | null;
            surface_measure: number | null;
            board_footage: number | null;
          }>(
            `SELECT id, grade, species, thickness, length, surface_measure, board_footage
             FROM lumber_boards
             WHERE run_id = ?
             LIMIT 50`,
            [run.id],
          );

          setHistory(
            boards.reverse().map((b) => ({
              id: b.id,
              text: `${b.length ?? 10}' × ${Math.round(b.surface_measure ?? 0)} SM`,
              grade: b.grade || "Unknown",
              bf: Math.round(b.board_footage ?? 0),
              species: b.species || "Red Oak",
              thickness: b.thickness
                ? `${Math.round(b.thickness * 4)}/4`
                : "4/4",
            })),
          );
        }
      } catch (err: any) {
        console.warn("Error loading active run:", err.message);
      }
    };
    loadActiveRun();
  }, []);

  // Switch gradingMode automatically when toggling TAPE vs NUMPAD
  useEffect(() => {
    if (inputMode === "TAPE") {
      setGradingMode("OPTIMIZER");
    } else {
      setGradingMode("PRECISION");
      setBaseGrade(null);
      setOptimizerData(undefined);
    }
  }, [inputMode]);

  const activeGrades: Grade[] = useMemo(
    () =>
      Object.entries(DEFAULT_PRICES).map(([name, price], index) => ({
        id: String(index + 1),
        name,
        price,
      })),
    [],
  );

  const calculatedSM =
    inputMode === "NUMPAD"
      ? parseFloat(manualSM) || 0
      : calculateSurfaceMeasure(width, length);

  const displayBF = Math.round(calculateBoardFeet(calculatedSM, thickness));

  const runTotalBF = useMemo(
    () => history.reduce((sum, item) => sum + item.bf, 0),
    [history],
  );

  // --- RUN ACTIONS ---
  const startNewRun = useCallback(async () => {
    setIsStartingRun(true);
    try {
      const uuidRow = await db.get<{ id: string }>("SELECT uuid() as id");
      const now = new Date().toISOString();
      await db.execute(
        `INSERT INTO runs (id, status, start_time) VALUES (?, ?, ?)`,
        [uuidRow.id, "ACTIVE", now],
      );
      setActiveRunId(uuidRow.id);
      setHistory([]);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (err: any) {
      Alert.alert("Run Error", err.message || "Could not start a new run.");
    } finally {
      setIsStartingRun(false);
    }
  }, []);

  // --- INPUT ACTIONS ---
  const handleNumpadPress = useCallback((val: string) => {
    setManualSM((prev) => {
      const next = prev + val;
      if (next.length > 3) return prev;
      return next;
    });
  }, []);

  const handleClear = useCallback(() => {
    setManualSM("");
  }, []);

  const handleLengthIncrement = useCallback(() => {
    setLength((prev) => {
      const newLen = Math.min(prev + 1, 16);
      if (baseGrade) {
        setOptimizerData(
          calculateOptimizedGrades(width, newLen, baseGrade, activeGrades),
        );
      }
      Haptics.selectionAsync();
      return newLen;
    });
  }, [baseGrade, width, activeGrades]);

  const handleLengthDecrement = useCallback(() => {
    setLength((prev) => {
      const newLen = Math.max(prev - 1, 6);
      if (baseGrade) {
        setOptimizerData(
          calculateOptimizedGrades(width, newLen, baseGrade, activeGrades),
        );
      }
      Haptics.selectionAsync();
      return newLen;
    });
  }, [baseGrade, width, activeGrades]);

  const handleCancelOptimizer = useCallback(() => {
    setBaseGrade(null);
    setOptimizerData(undefined);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
  }, []);

  // --- SUBMIT BOARD TO POWERSYNC SQLITE ---
  const submitBoard = useCallback(
    async (gradeName: string, overrideLength?: number) => {
      if (!activeRunId) {
        Alert.alert("No Active Run", "Start a run before grading boards.");
        return;
      }

      const finalLength = overrideLength ?? length;
      const finalSM = overrideLength
        ? calculateSurfaceMeasure(width, overrideLength)
        : calculatedSM;
      const finalBF = calculateBoardFeet(finalSM, thickness);
      const roundedBF = Math.round(finalBF);

      const persistBoard = async () => {
        try {
          const uuidRow = await db.get<{ id: string }>("SELECT uuid() as id");
          const numericThickness = parseThicknessMultiplier(thickness);

          await db.execute(
            `INSERT INTO lumber_boards
              (id, run_id, species, grade, thickness, width, length, surface_measure, board_footage)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              uuidRow.id,
              activeRunId,
              currentSpecies,
              gradeName,
              numericThickness,
              inputMode === "TAPE" ? width : null,
              inputMode === "TAPE" ? finalLength : null,
              Math.round(finalSM),
              roundedBF,
            ],
          );

          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

          setHistory((prev) =>
            [
              {
                id: uuidRow.id,
                text: `${finalLength}' × ${Math.round(finalSM)} SM`,
                grade: gradeName,
                bf: roundedBF,
                species: currentSpecies,
                thickness,
              },
              ...prev,
            ].slice(0, 50),
          );

          setSelectedGrade("");
          setBaseGrade(null);
          setOptimizerData(undefined);
          if (inputMode === "NUMPAD") setManualSM("");
        } catch (err: any) {
          Alert.alert("Save Error", err.message || "Failed to save board.");
        }
      };

      if (roundedBF > 800) {
        Alert.alert(
          "High Volume Detected",
          `This board is calculated at ${roundedBF} BF. Submit anyway?`,
          [
            { text: "Cancel", style: "cancel" },
            { text: "Yes, Submit", onPress: persistBoard },
          ],
        );
        return;
      }

      await persistBoard();
    },
    [
      activeRunId,
      length,
      width,
      calculatedSM,
      thickness,
      currentSpecies,
      inputMode,
    ],
  );

  const handleGradePress = useCallback(
    (gradeName: string) => {
      if (!calculatedSM && inputMode === "NUMPAD") return;

      if (inputMode === "TAPE" && gradingMode === "OPTIMIZER") {
        if (!baseGrade) {
          setBaseGrade(gradeName);
          setOptimizerData(
            calculateOptimizedGrades(width, length, gradeName, activeGrades),
          );
          Haptics.selectionAsync();
        } else if (gradeName === baseGrade) {
          submitBoard(gradeName);
        } else if (optimizerData && optimizerData[gradeName]?.isProfitable) {
          const upgrade = optimizerData[gradeName];
          setLength(upgrade.targetLength);
          submitBoard(gradeName, upgrade.targetLength);
        } else {
          setBaseGrade(gradeName);
          setOptimizerData(
            calculateOptimizedGrades(width, length, gradeName, activeGrades),
          );
          Haptics.selectionAsync();
        }
      } else {
        setSelectedGrade(gradeName);
        submitBoard(gradeName);
      }
    },
    [
      calculatedSM,
      inputMode,
      gradingMode,
      baseGrade,
      optimizerData,
      width,
      length,
      activeGrades,
      submitBoard,
    ],
  );

  // --- 2-TAP UNDO ---
  const handleUndoLastBoard = useCallback(async () => {
    if (history.length === 0) return;

    if (undoPending) {
      if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
      setUndoPending(false);

      const lastBoard = history[0];
      try {
        await db.execute(`DELETE FROM lumber_boards WHERE id = ?`, [
          lastBoard.id,
        ]);
        setHistory((prev) => prev.slice(1));
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } catch (err: any) {
        Alert.alert(
          "Undo Error",
          err.message || "Could not delete last board.",
        );
      }
    } else {
      setUndoPending(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      undoTimerRef.current = setTimeout(() => {
        setUndoPending(false);
      }, 2000);
    }
  }, [undoPending, history]);

  return {
    state: {
      activeRunId,
      isStartingRun,
      inputMode,
      gradingMode,
      currentSpecies,
      thickness,
      length,
      width,
      manualSM,
      selectedGrade,
      baseGrade,
      optimizerData,
      undoPending,
      calculatedSM,
      displayBF,
      history,
      runTotalBF,
      activeGrades,
      isRefModalVisible,
      speciesOptions: DEFAULT_SPECIES,
      thicknessOptions: DEFAULT_THICKNESSES,
    },
    actions: {
      startNewRun,
      setInputMode,
      setCurrentSpecies,
      setThickness,
      setWidth,
      handleNumpadPress,
      handleClear,
      handleLengthIncrement,
      handleLengthDecrement,
      handleCancelOptimizer,
      handleGradePress,
      handleUndoLastBoard,
      setIsRefModalVisible,
    },
  };
};
