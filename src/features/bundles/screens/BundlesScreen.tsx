import React from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { EnvtoryColors } from "@/constants/envtoryTheme";
import { AppButton } from "@/components/core/AppButton";
import { useBundleEngine } from "../hooks/useBundleEngine";

export default function BundlesScreen() {
  const { state, actions } = useBundleEngine();

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>PACKET STATION</Text>
        <Text style={styles.subtitle}>
          Select graded boards from a run and close them into a bundle.
        </Text>

        {/* RUN SELECTOR */}
        <Text style={styles.sectionLabel}>SELECT RUN</Text>
        {state.availableRuns.length === 0 ? (
          <View style={styles.card}>
            <Text style={styles.mutedText}>
              No runs found yet. Start a run in Live Grading first.
            </Text>
          </View>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.runRow}
          >
            {state.availableRuns.map((run) => {
              const isSelected = run.id === state.selectedRunId;
              const shortId = run.id.slice(0, 8);
              return (
                <TouchableOpacity
                  key={run.id}
                  style={[styles.runChip, isSelected && styles.runChipActive]}
                  onPress={() => actions.setSelectedRunId(run.id)}
                >
                  <Text
                    style={[
                      styles.runChipText,
                      isSelected && styles.runChipTextActive,
                    ]}
                  >
                    Run #{shortId} ({run.status || "OPEN"})
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}

        {/* BUNDLE CONTROLS */}
        {state.selectedRunId && (
          <View style={styles.card}>
            <View style={styles.summaryRow}>
              <View>
                <Text style={styles.summaryValue}>
                  {state.selectedBoardCount} pcs
                </Text>
                <Text style={styles.summaryLabel}>SELECTED</Text>
              </View>
              <View>
                <Text style={styles.summaryValue}>
                  {state.selectedTotalBF} BF
                </Text>
                <Text style={styles.summaryLabel}>BUNDLE TALLY</Text>
              </View>
              <View>
                <Text style={styles.summaryValue}>
                  {state.totalUngroupedBF} BF
                </Text>
                <Text style={styles.summaryLabel}>UNGROUPED</Text>
              </View>
            </View>

            {/* MOISTURE TOGGLE */}
            <View style={styles.moistureRow}>
              {(["GREEN", "KILN_DRIED"] as const).map((mode) => {
                const active = state.moistureState === mode;
                return (
                  <TouchableOpacity
                    key={mode}
                    style={[
                      styles.moistureBtn,
                      active && styles.moistureBtnActive,
                    ]}
                    onPress={() => actions.setMoistureState(mode)}
                  >
                    <Text
                      style={[
                        styles.moistureText,
                        active && styles.moistureTextActive,
                      ]}
                    >
                      {mode === "GREEN" ? "GREEN" : "KILN DRIED"}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* OPTIONAL TAG INPUT */}
            <TextInput
              value={state.packTagNumber}
              onChangeText={actions.setPackTagNumber}
              placeholder="Optional pack tag (auto-generates PK-...)"
              placeholderTextColor={EnvtoryColors.textMuted}
              style={styles.input}
            />

            {/* SELECTION ACTIONS */}
            <View style={styles.actionRow}>
              <AppButton
                title="SELECT ALL"
                size="sm"
                variant="surface"
                onPress={actions.selectAllBoards}
                style={styles.halfBtn}
              />
              <AppButton
                title="CLEAR"
                size="sm"
                variant="ghost"
                onPress={actions.deselectAllBoards}
                style={styles.halfBtn}
              />
            </View>

            <AppButton
              title={
                state.isClosingBundle ? "CLOSING BUNDLE..." : "CLOSE BUNDLE"
              }
              variant="primary"
              size="lg"
              icon="package-variant-closed"
              disabled={state.isClosingBundle || state.selectedBoardCount === 0}
              onPress={actions.closeBundle}
            />
          </View>
        )}

        {/* UNGROUPED BOARDS LIST */}
        {state.selectedRunId && (
          <>
            <Text style={styles.sectionLabel}>
              UNGROUPED BOARDS ({state.ungroupedBoards.length})
            </Text>
            {state.isLoading ? (
              <ActivityIndicator color={EnvtoryColors.primary} />
            ) : state.ungroupedBoards.length === 0 ? (
              <View style={styles.card}>
                <Text style={styles.mutedText}>
                  All boards in this run are bundled.
                </Text>
              </View>
            ) : (
              state.ungroupedBoards.map((board) => (
                <TouchableOpacity
                  key={board.id}
                  style={[
                    styles.boardRow,
                    board.selected && styles.boardRowSelected,
                  ]}
                  onPress={() => actions.toggleBoardSelection(board.id)}
                >
                  <MaterialCommunityIcons
                    name={
                      board.selected
                        ? "checkbox-marked"
                        : "checkbox-blank-outline"
                    }
                    size={24}
                    color={
                      board.selected
                        ? EnvtoryColors.primary
                        : EnvtoryColors.textMuted
                    }
                  />
                  <View style={styles.boardInfo}>
                    <Text style={styles.boardTitle}>
                      {board.grade || "Grade"} • {board.species || "Species"}
                    </Text>
                    <Text style={styles.boardMeta}>
                      {board.length ?? 10}&apos; • {board.surface_measure ?? 0}{" "}
                      SM
                    </Text>
                  </View>
                  <Text style={styles.boardBF}>
                    {Math.round(board.board_footage ?? 0)} BF
                  </Text>
                </TouchableOpacity>
              ))
            )}
          </>
        )}

        {/* EXISTING BUNDLES */}
        {state.packs.length > 0 && (
          <>
            <Text style={styles.sectionLabel}>
              CREATED BUNDLES ({state.packs.length})
            </Text>
            {state.packs.map((pack) => (
              <View key={pack.id} style={styles.packCard}>
                <View>
                  <Text style={styles.packTag}>
                    {pack.pack_number || "PACK"}
                  </Text>
                  <Text style={styles.boardMeta}>
                    {pack.species || "Mixed"} • {pack.grade || "Mixed"} •{" "}
                    {pack.moisture_state || "GREEN"}
                  </Text>
                </View>
                <Text style={styles.boardBF}>
                  {Math.round(pack.total_board_footage ?? 0)} BF
                </Text>
              </View>
            ))}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: EnvtoryColors.bg },
  content: { padding: 16, gap: 12 },
  title: { color: EnvtoryColors.text, fontSize: 24, fontWeight: "900" },
  subtitle: { color: EnvtoryColors.textMuted, fontSize: 13 },
  sectionLabel: {
    color: EnvtoryColors.textMuted,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1,
    marginTop: 6,
  },
  mutedText: { color: EnvtoryColors.textMuted, fontSize: 14 },
  runRow: { flexDirection: "row", marginBottom: 4 },
  runChip: {
    backgroundColor: EnvtoryColors.surface,
    borderWidth: 1,
    borderColor: EnvtoryColors.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginRight: 8,
    minHeight: 48,
    justifyContent: "center",
  },
  runChipActive: {
    backgroundColor: EnvtoryColors.gradeGreenBg,
    borderColor: EnvtoryColors.primary,
  },
  runChipText: {
    color: EnvtoryColors.textMuted,
    fontWeight: "800",
    fontSize: 13,
  },
  runChipTextActive: { color: EnvtoryColors.primary },
  card: {
    backgroundColor: EnvtoryColors.surface,
    borderWidth: 1,
    borderColor: EnvtoryColors.border,
    borderRadius: 14,
    padding: 14,
    gap: 12,
  },
  summaryRow: { flexDirection: "row", justifyContent: "space-between" },
  summaryValue: {
    color: EnvtoryColors.primary,
    fontSize: 20,
    fontWeight: "900",
  },
  summaryLabel: {
    color: EnvtoryColors.textMuted,
    fontSize: 10,
    fontWeight: "800",
    marginTop: 2,
  },
  moistureRow: { flexDirection: "row", gap: 8 },
  moistureBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: EnvtoryColors.border,
    backgroundColor: EnvtoryColors.bg,
    alignItems: "center",
    justifyContent: "center",
  },
  moistureBtnActive: {
    borderColor: EnvtoryColors.primary,
    backgroundColor: EnvtoryColors.gradeGreenBg,
  },
  moistureText: {
    color: EnvtoryColors.textMuted,
    fontWeight: "800",
    fontSize: 12,
  },
  moistureTextActive: { color: EnvtoryColors.primary },
  input: {
    backgroundColor: EnvtoryColors.bg,
    borderWidth: 1,
    borderColor: EnvtoryColors.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: EnvtoryColors.text,
    fontSize: 14,
    minHeight: 48,
  },
  actionRow: { flexDirection: "row", gap: 10 },
  halfBtn: { flex: 1 },
  boardRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: EnvtoryColors.surface,
    borderWidth: 1,
    borderColor: EnvtoryColors.border,
    borderRadius: 12,
    padding: 14,
    gap: 12,
    minHeight: 56,
  },
  boardRowSelected: {
    borderColor: EnvtoryColors.primary,
    backgroundColor: EnvtoryColors.gradeGreenBg,
  },
  boardInfo: { flex: 1 },
  boardTitle: { color: EnvtoryColors.text, fontWeight: "800", fontSize: 15 },
  boardMeta: { color: EnvtoryColors.textMuted, fontSize: 12, marginTop: 2 },
  boardBF: { color: EnvtoryColors.primary, fontWeight: "900", fontSize: 16 },
  packCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: EnvtoryColors.surface,
    borderWidth: 1,
    borderColor: EnvtoryColors.primary,
    borderRadius: 12,
    padding: 14,
  },
  packTag: { color: EnvtoryColors.text, fontWeight: "900", fontSize: 15 },
});
