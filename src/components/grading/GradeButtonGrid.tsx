import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { EnvtoryColors } from "@/constants/envtoryTheme";
import { OptimizerMap } from "../../../utils/OptimizerEngine";

export interface Grade {
  id: string;
  name: string;
  price: number;
}

interface GradeButtonGridProps {
  selectedGrade: string;
  baseGrade?: string | null;
  onSelect: (grade: string) => void;
  gradingMode: "SPEED" | "PRECISION" | "OPTIMIZER";
  optimizerData?: OptimizerMap;
  activeGrades?: Grade[];
  onAddCustom?: () => void;
  onDeleteCustom?: (gradeName: string) => void;
  customGradeNames?: string[];
}

const GREEN_GRADES = ["FAS", "F1F"];
const AMBER_GRADES = ["1Com"];
const ORANGE_GRADES = ["2A", "2B", "Select"];
const RED_GRADES = ["3A", "3B", "Pallet"];

const GradeButtonGrid = React.memo(
  ({
    selectedGrade,
    baseGrade,
    onSelect,
    gradingMode,
    optimizerData,
    activeGrades = [],
    onAddCustom,
    onDeleteCustom,
    customGradeNames = [],
  }: GradeButtonGridProps) => {
    return (
      <View style={styles.grid}>
        {activeGrades.map((gradeObj) => {
          const grade = gradeObj.name;
          const isCustom = customGradeNames.includes(grade);

          let backgroundColor: string = EnvtoryColors.surfaceLight;
          let borderColor: string = EnvtoryColors.borderLight;
          let textColor: string = EnvtoryColors.text;
          let borderWidth = 1;
          let opacity = 1;
          let hint: { text: string; color: string } | null = null;

          // Traffic Light defaults
          if (isCustom) {
            backgroundColor = EnvtoryColors.gradeCustomBg;
            borderColor = EnvtoryColors.gradeCustomBorder;
            textColor = EnvtoryColors.gradeCustomText;
          } else if (GREEN_GRADES.includes(grade)) {
            backgroundColor = EnvtoryColors.gradeGreenBg;
            borderColor = EnvtoryColors.gradeGreenBorder;
            textColor = EnvtoryColors.gradeGreenText;
          } else if (AMBER_GRADES.includes(grade)) {
            backgroundColor = EnvtoryColors.gradeAmberBg;
            borderColor = EnvtoryColors.gradeAmberBorder;
            textColor = EnvtoryColors.gradeAmberText;
          } else if (ORANGE_GRADES.includes(grade)) {
            backgroundColor = EnvtoryColors.gradeOrangeBg;
            borderColor = EnvtoryColors.gradeOrangeBorder;
            textColor = EnvtoryColors.gradeOrangeText;
          } else if (RED_GRADES.includes(grade)) {
            backgroundColor = EnvtoryColors.gradeRedBg;
            borderColor = EnvtoryColors.gradeRedBorder;
            textColor = EnvtoryColors.gradeRedText;
          } else {
            backgroundColor = EnvtoryColors.gradeCustomBg;
            borderColor = EnvtoryColors.gradeCustomBorder;
            textColor = EnvtoryColors.gradeCustomText;
          }

          if (selectedGrade === grade) {
            backgroundColor = EnvtoryColors.primary;
            borderColor = EnvtoryColors.text;
            textColor = "#0B1117";
          }

          if (gradingMode === "OPTIMIZER" && optimizerData && baseGrade) {
            const data = optimizerData[grade];
            if (grade === baseGrade) {
              borderColor = EnvtoryColors.secondary;
              borderWidth = 3;
              backgroundColor = EnvtoryColors.gradeCustomBg;
              textColor = EnvtoryColors.text;
              hint = { text: "CURRENT", color: EnvtoryColors.secondary };
            } else if (data?.isProfitable) {
              borderColor = EnvtoryColors.primary;
              borderWidth = 2;
              backgroundColor = EnvtoryColors.gradeGreenBg;
              textColor = EnvtoryColors.text;
              hint = {
                text: data.instruction,
                color: EnvtoryColors.gradeGreenText,
              };
            } else {
              opacity = 0.4;
              hint = { text: "LOSS", color: EnvtoryColors.danger };
            }
          }

          return (
            <View key={gradeObj.id} style={[styles.cell, { opacity }]}>
              <TouchableOpacity
                style={[
                  styles.button,
                  { backgroundColor, borderColor, borderWidth },
                ]}
                onPress={() => onSelect(grade)}
                onLongPress={
                  isCustom && onDeleteCustom
                    ? () => onDeleteCustom(grade)
                    : undefined
                }
                activeOpacity={0.7}
              >
                <Text style={[styles.gradeText, { color: textColor }]}>
                  {grade}
                </Text>
                {hint && (
                  <Text style={[styles.hintText, { color: hint.color }]}>
                    {hint.text}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          );
        })}

        {onAddCustom && (
          <View style={styles.cell}>
            <TouchableOpacity
              style={[
                styles.button,
                {
                  backgroundColor: EnvtoryColors.gradeCustomBg,
                  borderColor: EnvtoryColors.gradeCustomBorder,
                },
              ]}
              onPress={onAddCustom}
              activeOpacity={0.7}
            >
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                style={[
                  styles.gradeText,
                  { color: EnvtoryColors.gradeCustomText },
                ]}
              >
                + CUSTOM
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    );
  },
);

GradeButtonGrid.displayName = "GradeButtonGrid";
export default GradeButtonGrid;

const styles = StyleSheet.create({
  grid: {
    width: "100%",
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  cell: { width: "48%", marginBottom: 12 },
  button: {
    width: "100%",
    height: 86,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8,
  },
  gradeText: { fontSize: 22, fontWeight: "900" },
  hintText: { fontSize: 11, fontWeight: "800", marginTop: 4 },
});
