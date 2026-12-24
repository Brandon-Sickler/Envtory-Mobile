import React from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { EnvtoryColors } from "@/constants/envtoryTheme";
import { AppButton } from "@/components/core/AppButton";
import Numpad from "@/components/grading/Numpad";
import SmartTape from "@/components/grading/SmartTape";
import GradeButtonGrid from "@/components/grading/GradeButtonGrid";
import { RefTableModal } from "@/components/grading/RefTableModal";
import { useGradingEngine } from "../hooks/useGradingEngine";
import { generateRunReport } from "../../../../utils/exportReport";
import { SafeAreaView } from 'react-native-safe-area-context';

export default function GradingScreen() {
  const { state, actions } = useGradingEngine();

  if (!state.activeRunId) {
    return (
      <SafeAreaView style={styles.emptyContainer}>
        <MaterialCommunityIcons
          name="pine-tree"
          size={64}
          color={EnvtoryColors.primary}
        />
        <Text style={styles.emptyTitle}>EnvTory Grader</Text>
        <Text style={styles.emptySubtitle}>
          Start a new production run to begin tallying boards offline.
        </Text>
        <AppButton
          title={state.isStartingRun ? "STARTING RUN..." : "START NEW RUN"}
          variant="primary"
          size="lg"
          icon="play"
          disabled={state.isStartingRun}
          onPress={actions.startNewRun}
          style={styles.startBtn}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* TOP BAR: Species, Thickness, Totals, Tools */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.speciesTitle}>{state.currentSpecies}</Text>
          <Text style={styles.runMeta}>
            {state.thickness} • {state.history.length} pcs • {state.runTotalBF}{" "}
            BF
          </Text>
        </View>

        <View style={styles.headerActions}>
          <TouchableOpacity
            style={styles.iconBtn}
            onPress={() => actions.setIsRefModalVisible(true)}
          >
            <MaterialCommunityIcons
              name="table"
              size={22}
              color={EnvtoryColors.text}
            />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.iconBtn}
            onPress={() =>
              generateRunReport({
                runId: state.activeRunId!,
                runLabel: `${state.currentSpecies}-${state.thickness}`,
              })
            }
          >
            <MaterialCommunityIcons
              name="export-variant"
              size={22}
              color={EnvtoryColors.primary}
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* MODE & DIMENSION STRIP */}
      <View style={styles.controlStrip}>
        <View style={styles.segmentGroup}>
          <TouchableOpacity
            style={[
              styles.segmentBtn,
              state.inputMode === "NUMPAD" && styles.segmentActive,
            ]}
            onPress={() => actions.setInputMode("NUMPAD")}
          >
            <Text
              style={[
                styles.segmentText,
                state.inputMode === "NUMPAD" && styles.segmentTextActive,
              ]}
            >
              NUMPAD
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.segmentBtn,
              state.inputMode === "TAPE" && styles.segmentActive,
            ]}
            onPress={() => actions.setInputMode("TAPE")}
          >
            <Text
              style={[
                styles.segmentText,
                state.inputMode === "TAPE" && styles.segmentTextActive,
              ]}
            >
              SMART TAPE
            </Text>
          </TouchableOpacity>
        </View>

        {/* Live Readout */}
        <View style={styles.readoutPill}>
          <Text style={styles.readoutValue}>
            {state.inputMode === "NUMPAD"
              ? `${state.manualSM || "0"} SM`
              : `${state.width.toFixed(2)}" × ${state.length}'`}
          </Text>
          <Text style={styles.readoutBF}>{state.displayBF} BF</Text>
        </View>
      </View>

      {/* LENGTH STEPPER (visible in SmartTape mode) */}
      {state.inputMode === "TAPE" && (
        <View style={styles.lengthRow}>
          <AppButton
            title="- 1'"
            size="sm"
            variant="surface"
            onPress={actions.handleLengthDecrement}
          />
          <Text style={styles.lengthLabel}>LENGTH: {state.length}&apos;</Text>
          <AppButton
            title="+ 1'"
            size="sm"
            variant="surface"
            onPress={actions.handleLengthIncrement}
          />
          {state.baseGrade && (
            <AppButton
              title="CANCEL OPT"
              size="sm"
              variant="danger"
              onPress={actions.handleCancelOptimizer}
            />
          )}
        </View>
      )}

      {/* MAIN WORKSPACE: Left Input (Numpad / SmartTape) + Right Grades */}
      <View style={styles.workspace}>
        <View style={styles.inputPane}>
          {state.inputMode === "NUMPAD" ? (
            <Numpad
              onPress={actions.handleNumpadPress}
              onClear={actions.handleClear}
              onUndo={actions.handleUndoLastBoard}
              undoPending={state.undoPending}
            />
          ) : (
            <SmartTape width={state.width} onChange={actions.setWidth} />
          )}
        </View>

        <ScrollView
          style={styles.gradePane}
          showsVerticalScrollIndicator={false}
        >
          <GradeButtonGrid
            selectedGrade={state.selectedGrade}
            baseGrade={state.baseGrade}
            onSelect={actions.handleGradePress}
            gradingMode={state.gradingMode}
            optimizerData={state.optimizerData}
            activeGrades={state.activeGrades}
          />
        </ScrollView>
      </View>

      {/* RECENT TALLY TICKER */}
      {state.history.length > 0 && (
        <View style={styles.ticker}>
          <Text style={styles.tickerLabel}>LAST:</Text>
          <Text style={styles.tickerText} numberOfLines={1}>
            {state.history[0].grade} • {state.history[0].text} (
            {state.history[0].bf} BF)
          </Text>
        </View>
      )}

      <RefTableModal
        visible={state.isRefModalVisible}
        onClose={() => actions.setIsRefModalVisible(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: EnvtoryColors.bg },
  emptyContainer: {
    flex: 1,
    backgroundColor: EnvtoryColors.bg,
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
  },
  emptyTitle: {
    color: EnvtoryColors.text,
    fontSize: 28,
    fontWeight: "900",
    marginTop: 16,
  },
  emptySubtitle: {
    color: EnvtoryColors.textMuted,
    fontSize: 15,
    textAlign: "center",
    marginTop: 8,
    marginBottom: 28,
  },
  startBtn: { width: "100%" },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: EnvtoryColors.border,
    backgroundColor: EnvtoryColors.surface,
  },
  headerLeft: { flex: 1 },
  speciesTitle: { color: EnvtoryColors.text, fontSize: 20, fontWeight: "900" },
  runMeta: { color: EnvtoryColors.textMuted, fontSize: 12, marginTop: 2 },
  headerActions: { flexDirection: "row", gap: 8 },
  iconBtn: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: EnvtoryColors.surfaceLight,
    borderWidth: 1,
    borderColor: EnvtoryColors.border,
    alignItems: "center",
    justifyContent: "center",
  },

  controlStrip: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
  },
  segmentGroup: {
    flexDirection: "row",
    backgroundColor: EnvtoryColors.surface,
    borderRadius: 10,
    padding: 3,
    borderWidth: 1,
    borderColor: EnvtoryColors.border,
  },
  segmentBtn: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  segmentActive: { backgroundColor: EnvtoryColors.primary },
  segmentText: {
    color: EnvtoryColors.textMuted,
    fontWeight: "800",
    fontSize: 12,
  },
  segmentTextActive: { color: "#0B1117" },

  readoutPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: EnvtoryColors.surface,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: EnvtoryColors.border,
  },
  readoutValue: { color: EnvtoryColors.text, fontWeight: "900", fontSize: 15 },
  readoutBF: { color: EnvtoryColors.primary, fontWeight: "900", fontSize: 15 },

  lengthRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingBottom: 8,
    gap: 8,
  },
  lengthLabel: { color: EnvtoryColors.text, fontWeight: "900", fontSize: 15 },

  workspace: { flex: 1, flexDirection: "row", paddingHorizontal: 8, gap: 8 },
  inputPane: { flex: 0.48 },
  gradePane: { flex: 0.52 },

  ticker: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: EnvtoryColors.surface,
    borderTopWidth: 1,
    borderTopColor: EnvtoryColors.border,
  },
  tickerLabel: {
    color: EnvtoryColors.primary,
    fontWeight: "900",
    fontSize: 12,
  },
  tickerText: {
    color: EnvtoryColors.text,
    fontWeight: "700",
    fontSize: 13,
    flex: 1,
  },
});
