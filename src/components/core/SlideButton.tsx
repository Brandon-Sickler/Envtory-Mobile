import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  PanResponder,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { EnvtoryColors } from "@/constants/envtoryTheme";

const BUTTON_HEIGHT = 60;
const BUTTON_WIDTH = Dimensions.get("window").width - 32;
const SWIPE_THRESHOLD = BUTTON_WIDTH * 0.6;

interface SlideButtonProps {
  onComplete: () => void;
  title?: string;
}

export const SlideButton = ({
  onComplete,
  title = "Slide to Submit",
}: SlideButtonProps) => {
  const pan = useRef(new Animated.ValueXY()).current;
  const [completed, setCompleted] = useState(false);

  const latestOnComplete = useRef(onComplete);
  useEffect(() => {
    latestOnComplete.current = onComplete;
  }, [onComplete]);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderMove: (_, gestureState) => {
        if (completed) return;
        if (
          gestureState.dx > 0 &&
          gestureState.dx < BUTTON_WIDTH - BUTTON_HEIGHT
        ) {
          pan.setValue({ x: gestureState.dx, y: 0 });
        }
      },
      onPanResponderRelease: (_, gestureState) => {
        if (completed) return;
        if (gestureState.dx > SWIPE_THRESHOLD) {
          Animated.spring(pan, {
            toValue: { x: BUTTON_WIDTH - BUTTON_HEIGHT - 4, y: 0 },
            useNativeDriver: false,
          }).start();
          setCompleted(true);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          latestOnComplete.current();
        } else {
          Animated.spring(pan, {
            toValue: { x: 0, y: 0 },
            useNativeDriver: false,
          }).start();
        }
      },
    }),
  ).current;

  return (
    <View style={styles.container}>
      <View style={styles.bg}>
        <Text style={styles.text}>{completed ? "Submitted!" : title}</Text>
      </View>
      <Animated.View
        style={[styles.thumb, { transform: [{ translateX: pan.x }] }]}
        {...panResponder.panHandlers}
      >
        <MaterialCommunityIcons
          name="arrow-right"
          size={24}
          color={EnvtoryColors.primaryDark}
        />
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    height: BUTTON_HEIGHT,
    width: "100%",
    backgroundColor: EnvtoryColors.gradeGreenBg,
    borderWidth: 1,
    borderColor: EnvtoryColors.primary,
    borderRadius: BUTTON_HEIGHT / 2,
    justifyContent: "center",
    overflow: "hidden",
    marginTop: 20,
  },
  bg: { position: "absolute", width: "100%", alignItems: "center" },
  text: {
    color: EnvtoryColors.gradeGreenText,
    fontSize: 18,
    fontWeight: "800",
    letterSpacing: 1,
  },
  thumb: {
    width: BUTTON_HEIGHT - 4,
    height: BUTTON_HEIGHT - 4,
    borderRadius: (BUTTON_HEIGHT - 4) / 2,
    backgroundColor: EnvtoryColors.text,
    marginLeft: 2,
    alignItems: "center",
    justifyContent: "center",
    elevation: 5,
  },
});
