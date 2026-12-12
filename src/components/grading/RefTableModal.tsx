import React from "react";
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { EnvtoryColors } from "@/constants/envtoryTheme";

const MILL_OVERLENGTH = 0;
const REF_SM_ROWS = [6, 7, 8, 9, 10, 11, 12];
const REF_LENGTH_COLS = [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16];

const toLumberFraction = (val: number) => {
  const inch = Math.floor(val);
  const decimal = val - inch;
  let sixteenths = Math.round(decimal * 16);
  let finalInch = inch;
  if (sixteenths === 16) {
    sixteenths = 0;
    finalInch += 1;
  }
  if (sixteenths === 0)
    return { whole: finalInch, numerator: 0, denominator: 0 };
  const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
  const divisor = gcd(sixteenths, 16);
  return {
    whole: finalInch,
    numerator: sixteenths / divisor,
    denominator: 16 / divisor,
  };
};

const calculateRefValue = (targetSM: number, len: number) => {
  const effectiveLength = len + MILL_OVERLENGTH / 12;
  let raw = (targetSM * 11.64) / effectiveLength;
  if (raw < 6.0) {
    const theoreticalSM = Math.round((len * 6.0) / 12);
    if (theoreticalSM === targetSM) raw = 6.0;
    else return null;
  }
  return toLumberFraction(raw);
};

interface RefTableModalProps {
  visible: boolean;
  onClose: () => void;
}

export const RefTableModal = React.memo(
  ({ visible, onClose }: RefTableModalProps) => (
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>97% REFERENCE</Text>
              <Text style={styles.subtitle}>
                MIN WIDTH = (SM * 11.64) / LENGTH
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <MaterialCommunityIcons
                name="close"
                size={24}
                color={EnvtoryColors.text}
              />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.flex}
            contentContainerStyle={styles.scrollContent}
          >
            <ScrollView horizontal>
              <View>
                <View style={styles.headerRow}>
                  <View style={styles.cornerCell}>
                    <Text style={styles.cornerText}>SM \ LEN</Text>
                  </View>
                  {REF_LENGTH_COLS.map((len) => (
                    <View key={len} style={styles.colHeader}>
                      <Text style={styles.colHeaderText}>{len}&apos;</Text>
                    </View>
                  ))}
                </View>

                {REF_SM_ROWS.map((sm) => (
                  <View key={sm} style={styles.dataRow}>
                    <View style={styles.rowHeader}>
                      <Text style={styles.rowHeaderText}>{sm}&apos;</Text>
                    </View>
                    {REF_LENGTH_COLS.map((len) => {
                      const val = calculateRefValue(sm, len);
                      return (
                        <View
                          key={len}
                          style={[
                            styles.cell,
                            val === null && styles.emptyCell,
                          ]}
                        >
                          {val && (
                            <View style={styles.valueRow}>
                              <Text style={styles.wholeText}>{val.whole}</Text>
                              {val.numerator > 0 && (
                                <Text style={styles.fracText}>
                                  {val.numerator}/{val.denominator}
                                </Text>
                              )}
                            </View>
                          )}
                        </View>
                      );
                    })}
                  </View>
                ))}
              </View>
            </ScrollView>
          </ScrollView>

          <View style={styles.footer}>
            <TouchableOpacity style={styles.closeFooterBtn} onPress={onClose}>
              <Text style={styles.closeFooterText}>CLOSE REFERENCE</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  ),
);

RefTableModal.displayName = "RefTableModal";

const styles = StyleSheet.create({
  flex: { flex: 1 },
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.9)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: EnvtoryColors.surface,
    height: "80%",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    borderTopColor: EnvtoryColors.border,
  },
  header: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: EnvtoryColors.border,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  title: { color: EnvtoryColors.text, fontSize: 22, fontWeight: "900" },
  subtitle: { color: EnvtoryColors.textMuted, fontSize: 11, marginTop: 2 },
  closeBtn: {
    backgroundColor: EnvtoryColors.border,
    padding: 8,
    borderRadius: 20,
  },
  scrollContent: { padding: 12 },
  headerRow: { flexDirection: "row", marginBottom: 8 },
  cornerCell: {
    width: 64,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 8,
    backgroundColor: EnvtoryColors.bg,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: EnvtoryColors.surfaceLight,
  },
  cornerText: {
    color: EnvtoryColors.textMuted,
    fontWeight: "700",
    fontSize: 10,
  },
  colHeader: {
    width: 64,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: EnvtoryColors.surfaceLight,
    paddingVertical: 8,
    marginRight: 4,
    borderRadius: 6,
  },
  colHeaderText: { color: EnvtoryColors.text, fontWeight: "800" },
  dataRow: { flexDirection: "row", marginBottom: 4 },
  rowHeader: {
    width: 64,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: EnvtoryColors.surfaceLight,
    marginRight: 8,
    borderRadius: 6,
  },
  rowHeaderText: {
    color: EnvtoryColors.primary,
    fontWeight: "800",
    fontSize: 18,
  },
  cell: {
    width: 64,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    marginRight: 4,
    borderRadius: 6,
    backgroundColor: EnvtoryColors.surface,
    borderWidth: 1,
    borderColor: EnvtoryColors.border,
  },
  emptyCell: { borderColor: "transparent" },
  valueRow: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "center",
  },
  wholeText: { color: EnvtoryColors.text, fontSize: 18, fontWeight: "800" },
  fracText: { color: EnvtoryColors.textMuted, fontSize: 11, marginLeft: 2 },
  footer: {
    padding: 20,
    paddingBottom: 36,
    borderTopWidth: 1,
    borderTopColor: EnvtoryColors.border,
  },
  closeFooterBtn: {
    backgroundColor: EnvtoryColors.primary,
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
  },
  closeFooterText: { color: "#0B1117", fontWeight: "900", fontSize: 16 },
});
