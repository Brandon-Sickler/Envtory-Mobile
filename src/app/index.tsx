import React, { useCallback, useState } from "react";
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { EnvtoryColors } from "@/constants/envtoryTheme";
import { db } from "../../database/setup";
import { SafeAreaView } from "react-native-safe-area-context";

interface HubStats {
  activeRunId: string | null;
  totalBoards: number;
  totalBundles: number;
}

export default function MissionControlScreen() {
  const router = useRouter();
  const [stats, setStats] = useState<HubStats>({
    activeRunId: null,
    totalBoards: 0,
    totalBundles: 0,
  });

  useFocusEffect(
    useCallback(() => {
      let isActive = true;

      const loadStats = async () => {
        try {
          const activeRun = await db.getOptional<{ id: string }>(
            `SELECT id FROM runs WHERE status = 'ACTIVE' ORDER BY start_time DESC LIMIT 1`,
          );
          const boardCount = await db.getOptional<{ count: number }>(
            `SELECT COUNT(*) as count FROM lumber_boards`,
          );
          const bundleCount = await db.getOptional<{ count: number }>(
            `SELECT COUNT(*) as count FROM lumber_bundles`,
          );

          if (isActive) {
            setStats({
              activeRunId: activeRun?.id ?? null,
              totalBoards: boardCount?.count ?? 0,
              totalBundles: bundleCount?.count ?? 0,
            });
          }
        } catch (err: any) {
          console.warn("Hub stats error:", err.message);
        }
      };

      loadStats();
      return () => {
        isActive = false;
      };
    }, []),
  );

  const handleOpenGrading = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push("/grade");
  };

  const handleOpenBundles = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push("/bundles");
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        {/* HEADER */}
        <View style={styles.header}>
          <View>
            <Text style={styles.brandTitle}>ENVTORY</Text>
            <Text style={styles.brandSubtitle}>
              MISSION CONTROL • OFFLINE-FIRST
            </Text>
          </View>
          <View style={styles.statusBadge}>
            <View style={styles.statusDot} />
            <Text style={styles.statusText}>LOCAL DB</Text>
          </View>
        </View>

        {/* LIVE METRICS ROW */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>
              {stats.activeRunId ? "LIVE" : "IDLE"}
            </Text>
            <Text style={styles.statLabel}>RUN STATUS</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{stats.totalBoards}</Text>
            <Text style={styles.statLabel}>BOARDS</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{stats.totalBundles}</Text>
            <Text style={styles.statLabel}>BUNDLES</Text>
          </View>
        </View>

        {/* PRIMARY WORKSPACE: LIVE GRADING */}
        <TouchableOpacity
          style={[styles.moduleCard, styles.primaryCard]}
          onPress={handleOpenGrading}
          activeOpacity={0.75}
        >
          <View style={styles.moduleIconBox}>
            <MaterialCommunityIcons
              name="ruler-square"
              size={32}
              color={EnvtoryColors.primary}
            />
          </View>
          <View style={styles.moduleText}>
            <Text style={styles.moduleTitle}>Live Grading</Text>
            <Text style={styles.moduleDesc}>
              {stats.activeRunId
                ? "Resume active run • Numpad & SmartTape"
                : "Start a new run • Tally boards offline"}
            </Text>
          </View>
          <MaterialCommunityIcons
            name="chevron-right"
            size={28}
            color={EnvtoryColors.primary}
          />
        </TouchableOpacity>

        {/* SECONDARY WORKSPACE: PACKET STATION */}
        <TouchableOpacity
          style={styles.moduleCard}
          onPress={handleOpenBundles}
          activeOpacity={0.75}
        >
          <View style={[styles.moduleIconBox, styles.secondaryIconBox]}>
            <MaterialCommunityIcons
              name="package-variant-closed"
              size={32}
              color={EnvtoryColors.secondary}
            />
          </View>
          <View style={styles.moduleText}>
            <Text style={styles.moduleTitle}>Packet Station</Text>
            <Text style={styles.moduleDesc}>
              Group graded boards into tagged bundles
            </Text>
          </View>
          <MaterialCommunityIcons
            name="chevron-right"
            size={28}
            color={EnvtoryColors.textMuted}
          />
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: EnvtoryColors.bg },
  content: { padding: 20, gap: 16 },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 8,
    marginBottom: 8,
  },
  brandTitle: {
    color: EnvtoryColors.text,
    fontSize: 28,
    fontWeight: "900",
    letterSpacing: 1.5,
  },
  brandSubtitle: {
    color: EnvtoryColors.textMuted,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1,
    marginTop: 2,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: EnvtoryColors.surface,
    borderWidth: 1,
    borderColor: EnvtoryColors.border,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: EnvtoryColors.primary,
  },
  statusText: {
    color: EnvtoryColors.text,
    fontSize: 11,
    fontWeight: "800",
  },

  statsRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 8,
  },
  statCard: {
    flex: 1,
    backgroundColor: EnvtoryColors.surface,
    borderWidth: 1,
    borderColor: EnvtoryColors.border,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: "center",
  },
  statValue: {
    color: EnvtoryColors.primary,
    fontSize: 22,
    fontWeight: "900",
  },
  statLabel: {
    color: EnvtoryColors.textMuted,
    fontSize: 10,
    fontWeight: "800",
    marginTop: 4,
    letterSpacing: 0.8,
  },

  moduleCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: EnvtoryColors.surface,
    borderWidth: 1,
    borderColor: EnvtoryColors.border,
    borderRadius: 16,
    padding: 18,
    minHeight: 88,
    gap: 14,
  },
  primaryCard: {
    borderColor: EnvtoryColors.primary,
    backgroundColor: EnvtoryColors.gradeGreenBg,
  },
  moduleIconBox: {
    width: 54,
    height: 54,
    borderRadius: 14,
    backgroundColor: EnvtoryColors.bg,
    borderWidth: 1,
    borderColor: EnvtoryColors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryIconBox: {
    borderColor: EnvtoryColors.borderLight,
  },
  moduleText: { flex: 1 },
  moduleTitle: {
    color: EnvtoryColors.text,
    fontSize: 20,
    fontWeight: "900",
  },
  moduleDesc: {
    color: EnvtoryColors.textMuted,
    fontSize: 13,
    marginTop: 3,
  },
});
