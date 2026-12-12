import { useEffect, useState } from "react";
import { Button, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { db } from "../../database/setup";

export default function HomeScreen() {
  const [status, setStatus] = useState(db.currentStatus);
  const [runCount, setRunCount] = useState<number>(0);
  const [log, setLog] = useState("Ready to test.");

  const refreshRunCount = async () => {
    try {
      const result = await db.get<{ count: number }>(
        "SELECT COUNT(*) as count FROM runs",
      );
      setRunCount(result.count);
    } catch (err: any) {
      setLog(`Count error: ${err.message}`);
    }
  };

  useEffect(() => {
    refreshRunCount();

    const unregister = db.registerListener({
      statusChanged: (newStatus) => {
        setStatus(newStatus);
        console.log("PowerSync status:", JSON.stringify(newStatus));
        refreshRunCount();
      },
    });
    return () => unregister();
  }, []);

  const runSmokeTest = async () => {
    try {
      setLog("Inserting test run into local SQLite...");
      const now = new Date().toISOString();
      await db.execute(
        "INSERT INTO runs (id, start_time, status) VALUES (uuid(), ?, ?)",
        [now, "ACTIVE"],
      );
      await refreshRunCount();
      setLog("Saved locally! Check Spring Boot terminal for POST /api/runs.");
    } catch (err: any) {
      setLog(`Error: ${err.message}`);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>EnvTory Sync Diagnostics</Text>

      <View style={styles.card}>
        <Text style={styles.line}>
          Connected: {status.connected ? "YES" : "NO"}
        </Text>
        <Text style={styles.line}>
          Has Synced: {status.hasSynced ? "YES" : "NO"}
        </Text>
        <Text style={styles.line}>
          Last Synced:{" "}
          {status.lastSyncedAt
            ? status.lastSyncedAt.toLocaleTimeString()
            : "Never"}
        </Text>
        <Text style={styles.line}>Local Runs in SQLite: {runCount}</Text>
        <Text style={styles.line}>
          Upload Error: {status.dataFlowStatus?.uploadError?.message ?? "None"}
        </Text>
        <Text style={styles.line}>
          Download Error:{" "}
          {status.dataFlowStatus?.downloadError?.message ?? "None"}
        </Text>
      </View>

      <Button
        title="Insert Test Run (Smoke Test)"
        color="#10B981"
        onPress={runSmokeTest}
      />
      <Text style={styles.log}>{log}</Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: "#0B1117",
    justifyContent: "center",
    gap: 16,
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: "#10B981",
    textAlign: "center",
  },
  card: { backgroundColor: "#161F2C", padding: 16, borderRadius: 12, gap: 8 },
  line: { color: "#E2E8F0", fontSize: 15 },
  log: { color: "#94A3B8", textAlign: "center", marginTop: 8 },
});
