import React from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { EnvtoryColors } from "@/constants/envtoryTheme";

interface AppModalProps {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  maxWidth?: number;
  keyboardAvoid?: boolean;
}

export function AppModal({
  visible,
  title,
  onClose,
  children,
  maxWidth = 400,
  keyboardAvoid = true,
}: AppModalProps) {
  const content = (
    <View style={styles.overlay}>
      <View style={[styles.card, { maxWidth }]}>
        <View style={styles.header}>
          <Text style={styles.title}>{title}</Text>
          <TouchableOpacity
            onPress={onClose}
            hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
          >
            <MaterialCommunityIcons
              name="close"
              size={24}
              color={EnvtoryColors.textMuted}
            />
          </TouchableOpacity>
        </View>
        {children}
      </View>
    </View>
  );

  return (
    <Modal visible={visible} animationType="fade" transparent>
      {keyboardAvoid ? (
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.flex}
        >
          {content}
        </KeyboardAvoidingView>
      ) : (
        content
      )}
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.8)",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  card: {
    width: "100%",
    backgroundColor: EnvtoryColors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: EnvtoryColors.border,
    padding: 24,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  title: {
    color: EnvtoryColors.text,
    fontSize: 20,
    fontWeight: "900",
  },
});
