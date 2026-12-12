import React from "react";
import { StyleSheet, Text, TouchableOpacity, ViewStyle } from "react-native";
import * as Haptics from "expo-haptics";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { EnvtoryColors } from "@/constants/envtoryTheme";

interface AppButtonProps {
  title: string;
  onPress: () => void;
  variant?: "primary" | "secondary" | "danger" | "ghost" | "surface";
  size?: "sm" | "md" | "lg";
  icon?: keyof typeof MaterialCommunityIcons.glyphMap;
  disabled?: boolean;
  style?: ViewStyle;
  haptic?: "light" | "medium" | "heavy" | "success" | "warning" | "none";
}

export function AppButton({
  title,
  onPress,
  variant = "surface",
  size = "md",
  icon,
  disabled = false,
  style,
  haptic = "light",
}: AppButtonProps) {
  const handlePress = () => {
    if (haptic !== "none") {
      switch (haptic) {
        case "light":
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          break;
        case "medium":
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          break;
        case "heavy":
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
          break;
        case "success":
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          break;
        case "warning":
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          break;
      }
    }
    onPress();
  };

  const iconColor =
    variant === "danger"
      ? EnvtoryColors.danger
      : variant === "ghost"
        ? EnvtoryColors.primary
        : EnvtoryColors.text;

  return (
    <TouchableOpacity
      onPress={handlePress}
      disabled={disabled}
      activeOpacity={0.75}
      style={[
        styles.base,
        styles[variant],
        styles[size],
        disabled && styles.disabled,
        style,
      ]}
    >
      {icon && (
        <MaterialCommunityIcons
          name={icon}
          size={size === "sm" ? 16 : 20}
          color={iconColor}
          style={styles.icon}
        />
      )}
      <Text
        style={[styles.text, styles[`${variant}Text`], styles[`${size}Text`]]}
      >
        {title}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    borderWidth: 1,
    minHeight: 48, // Industrial Law: 48px gloved-hand touch target
  },
  icon: { marginRight: 8 },
  disabled: { opacity: 0.5 },

  // Variants
  primary: {
    backgroundColor: EnvtoryColors.primary,
    borderColor: "transparent",
  },
  secondary: {
    backgroundColor: EnvtoryColors.secondary,
    borderColor: "transparent",
  },
  danger: {
    backgroundColor: EnvtoryColors.dangerBg,
    borderColor: EnvtoryColors.danger,
  },
  ghost: { backgroundColor: "transparent", borderColor: "transparent" },
  surface: {
    backgroundColor: EnvtoryColors.surfaceLight,
    borderColor: EnvtoryColors.border,
  },

  // Sizes
  sm: { paddingVertical: 8, paddingHorizontal: 12, minHeight: 40 },
  md: { paddingVertical: 12, paddingHorizontal: 16 },
  lg: { paddingVertical: 16, paddingHorizontal: 24 },

  // Text
  text: { fontWeight: "900" },
  primaryText: { color: "#0B1117" },
  secondaryText: { color: "#0B1117" },
  dangerText: { color: EnvtoryColors.danger },
  ghostText: { color: EnvtoryColors.primary },
  surfaceText: { color: EnvtoryColors.text },
  smText: { fontSize: 12 },
  mdText: { fontSize: 15 },
  lgText: { fontSize: 18 },
});
