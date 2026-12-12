import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { EnvtoryColors } from "@/constants/envtoryTheme";

interface NumpadProps {
  onPress: (val: string) => void;
  onUndo: () => void;
  onClear: () => void;
  undoPending?: boolean;
}

const KEYS = [
  ["1", "2", "3"],
  ["4", "5", "6"],
  ["7", "8", "9"],
  ["CLR", "0", "UNDO"],
];

const Numpad: React.FC<NumpadProps> = React.memo(
  ({ onPress, onUndo, onClear, undoPending }) => {
    const handlePress = (key: string) => {
      if (key === "UNDO") {
        onUndo();
      } else if (key === "CLR") {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onClear();
      } else {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress(key);
      }
    };

    return (
      <View style={styles.container}>
        {KEYS.map((row, rowIndex) => (
          <View key={rowIndex} style={styles.row}>
            {row.map((key) => {
              const isUndo = key === "UNDO";
              const isClr = key === "CLR";

              return (
                <TouchableOpacity
                  key={key}
                  onPress={() => handlePress(key)}
                  activeOpacity={0.7}
                  style={[
                    styles.key,
                    isUndo &&
                      (undoPending ? styles.undoPendingKey : styles.undoKey),
                    isClr && styles.clearKey,
                  ]}
                >
                  {isUndo ? (
                    <View style={styles.undoContent}>
                      <MaterialCommunityIcons
                        name="undo-variant"
                        size={28}
                        color={
                          undoPending
                            ? EnvtoryColors.danger
                            : EnvtoryColors.textMuted
                        }
                      />
                      {undoPending && (
                        <Text style={styles.confirmText}>CONFIRM</Text>
                      )}
                    </View>
                  ) : isClr ? (
                    <Text style={styles.clearText}>CLR</Text>
                  ) : (
                    <Text style={styles.digitText}>{key}</Text>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        ))}
      </View>
    );
  },
);

Numpad.displayName = "Numpad";
export default Numpad;

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "space-between", gap: 6 },
  row: { flex: 1, flexDirection: "row", gap: 6 },
  key: {
    flex: 1,
    minHeight: 56,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    backgroundColor: EnvtoryColors.surfaceLight,
    borderWidth: 1,
    borderColor: EnvtoryColors.border,
  },
  undoKey: { backgroundColor: EnvtoryColors.surface },
  undoPendingKey: {
    backgroundColor: EnvtoryColors.dangerBg,
    borderColor: EnvtoryColors.danger,
  },
  clearKey: {
    backgroundColor: EnvtoryColors.clearBg,
    borderColor: "transparent",
  },
  undoContent: { alignItems: "center" },
  confirmText: {
    color: EnvtoryColors.danger,
    fontSize: 10,
    fontWeight: "800",
    marginTop: 2,
  },
  clearText: { color: EnvtoryColors.danger, fontSize: 20, fontWeight: "800" },
  digitText: { color: EnvtoryColors.text, fontSize: 32, fontWeight: "800" },
});
