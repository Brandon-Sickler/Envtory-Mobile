import React, { useRef, useState } from "react";
import {
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import * as Haptics from "expo-haptics";

const TICK_HEIGHT = 16;
const STEPS_PER_INCH = 16;
const MIN_INCH = 0;
const MAX_INCH = 100;
const TOTAL_STEPS = (MAX_INCH - MIN_INCH) * STEPS_PER_INCH + 1;

const TAPE_DATA = Array.from({ length: TOTAL_STEPS }, (_, i) => {
  const totalInches = MIN_INCH + i / STEPS_PER_INCH;
  const fractionIndex = i % 16;

  let type: "INCH" | "HALF" | "QUARTER" | "EIGHTH" | "SIXTEENTH" = "SIXTEENTH";
  let label = "";

  if (fractionIndex === 0) {
    type = "INCH";
    label = Math.floor(totalInches).toString();
  } else if (fractionIndex === 8) {
    type = "HALF";
    label = "½";
  } else if (fractionIndex % 4 === 0) {
    type = "QUARTER";
    label = fractionIndex === 4 ? "¼" : "¾";
  } else if (fractionIndex % 2 === 0) {
    type = "EIGHTH";
    if (fractionIndex === 2) label = "⅛";
    else if (fractionIndex === 6) label = "⅜";
    else if (fractionIndex === 10) label = "⅝";
    else if (fractionIndex === 14) label = "⅞";
  }

  return { index: i, value: totalInches, type, label };
});

const JUMP_STOPS = Array.from(
  { length: Math.floor(MAX_INCH / 3) + 1 },
  (_, i) => MIN_INCH + i * 3,
);

interface SmartTapeProps {
  width: number;
  onChange: (width: number) => void;
}

const SmartTape = React.memo(({ width, onChange }: SmartTapeProps) => {
  const listRef = useRef<FlatList>(null);
  const lastHapticIndex = useRef<number>(-1);
  const [containerHeight, setContainerHeight] = useState(0);

  const handleScroll = (event: any) => {
    const offsetY = event.nativeEvent.contentOffset.y;
    const index = Math.round(offsetY / TICK_HEIGHT);
    const safeIndex = Math.max(0, Math.min(TOTAL_STEPS - 1, index));
    const item = TAPE_DATA[safeIndex];

    if (item && safeIndex !== lastHapticIndex.current) {
      if (item.type === "INCH")
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      else if (item.type === "HALF")
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      else Haptics.selectionAsync();

      lastHapticIndex.current = safeIndex;
      onChange(item.value);
    }
  };

  const handleJump = (inch: number) => {
    const offset = (inch - MIN_INCH) * STEPS_PER_INCH * TICK_HEIGHT;
    listRef.current?.scrollToOffset({ offset, animated: true });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
  };

  const renderTick = ({ item }: { item: (typeof TAPE_DATA)[0] }) => {
    let lineWidth: `${number}%` | number = 8;
    let lineHeight = 1;

    if (item.type === "INCH") {
      lineWidth = "100%";
      lineHeight = 2;
    } else if (item.type === "HALF") {
      lineWidth = "75%";
      lineHeight = 2;
    } else if (item.type === "QUARTER") {
      lineWidth = "50%";
      lineHeight = 2;
    } else if (item.type === "EIGHTH") {
      lineWidth = "33%";
      lineHeight = 1;
    }

    return (
      <View
        style={[
          styles.tickRow,
          { height: TICK_HEIGHT, zIndex: item.type === "INCH" ? 50 : 1 },
        ]}
      >
        {/* Lane 1: Labels */}
        <View style={styles.labelLane}>
          {item.label ? (
            item.type === "INCH" ? (
              <Text style={styles.inchLabel}>{item.label}</Text>
            ) : (
              <Text
                style={[
                  styles.fractionLabel,
                  item.type === "HALF" && styles.halfLabel,
                  item.type === "QUARTER" && styles.quarterLabel,
                ]}
              >
                {item.label}
              </Text>
            )
          ) : null}
        </View>

        {/* Lane 2: Ticks */}
        <View style={styles.tickLane}>
          <View
            style={[styles.tickLine, { width: lineWidth, height: lineHeight }]}
          />
        </View>
      </View>
    );
  };

  return (
    <View style={styles.wrapper}>
      {/* 1. Jump Bar (3-Inch Increments) */}
      <View style={styles.jumpBar}>
        <FlatList
          data={JUMP_STOPS}
          keyExtractor={(i) => i.toString()}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.jumpContent}
          renderItem={({ item }) => (
            <TouchableOpacity
              onPress={() => handleJump(item)}
              style={styles.jumpButton}
            >
              <Text style={styles.jumpText}>{item}&quot;</Text>
            </TouchableOpacity>
          )}
        />
      </View>

      {/* 2. Lufkin Tape (Precision Lane) */}
      <View
        style={styles.tapeContainer}
        onLayout={(e) => {
          const h = e.nativeEvent.layout.height;
          if (h > 50) setContainerHeight(h);
        }}
      >
        {containerHeight > 0 && (
          <View
            pointerEvents="none"
            style={[styles.readoutWrapper, { top: containerHeight / 2 - 1 }]}
          >
            <View style={styles.readoutLine} />
            <View style={styles.readoutPointer} />
          </View>
        )}

        {containerHeight > 0 && (
          <FlatList
            ref={listRef}
            data={TAPE_DATA}
            keyExtractor={(item) => item.index.toString()}
            renderItem={renderTick}
            getItemLayout={(_, index) => ({
              length: TICK_HEIGHT,
              offset: TICK_HEIGHT * index,
              index,
            })}
            snapToInterval={TICK_HEIGHT}
            decelerationRate="fast"
            showsVerticalScrollIndicator={false}
            initialScrollIndex={Math.max(
              0,
              Math.min(
                TOTAL_STEPS - 1,
                Math.floor((width - MIN_INCH) * STEPS_PER_INCH),
              ),
            )}
            contentContainerStyle={{
              paddingVertical: (containerHeight - TICK_HEIGHT) / 2,
            }}
            onScroll={handleScroll}
            scrollEventThrottle={16}
            windowSize={21}
            initialNumToRender={40}
            maxToRenderPerBatch={40}
            onScrollToIndexFailed={(info) => {
              listRef.current?.scrollToOffset({
                offset: info.index * TICK_HEIGHT,
                animated: false,
              });
            }}
          />
        )}
      </View>
    </View>
  );
});

SmartTape.displayName = "SmartTape";
export default SmartTape;

const styles = StyleSheet.create({
  wrapper: { flex: 1, flexDirection: "row", alignItems: "stretch", gap: 4 },
  jumpBar: {
    width: 48,
    backgroundColor: "#E0E0D0",
    borderTopLeftRadius: 12,
    borderBottomLeftRadius: 12,
    alignItems: "center",
    paddingVertical: 8,
    borderRightWidth: 1,
    borderRightColor: "#D0D0C0",
  },
  jumpContent: { gap: 4, paddingVertical: 10 },
  jumpButton: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F5F5DC",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(0,0,0,0.12)",
    marginBottom: 4,
  },
  jumpText: { fontWeight: "800", color: "#000", fontSize: 12 },

  tapeContainer: {
    flex: 1,
    backgroundColor: "#F5F5DC",
    borderTopRightRadius: 12,
    borderBottomRightRadius: 12,
    borderWidth: 1,
    borderColor: "#8B4513",
    overflow: "hidden",
    position: "relative",
  },
  readoutWrapper: {
    position: "absolute",
    width: "100%",
    height: 2,
    zIndex: 100,
    alignItems: "center",
    justifyContent: "center",
  },
  readoutLine: { width: "100%", height: 2, backgroundColor: "#DC2626" },
  readoutPointer: {
    position: "absolute",
    right: 0,
    top: -7,
    width: 0,
    height: 0,
    borderTopWidth: 8,
    borderTopColor: "transparent",
    borderBottomWidth: 8,
    borderBottomColor: "transparent",
    borderRightWidth: 12,
    borderRightColor: "#DC2626",
  },

  tickRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
    overflow: "visible",
  },
  labelLane: {
    flex: 0.6,
    alignItems: "flex-end",
    justifyContent: "center",
    position: "relative",
    height: "100%",
  },
  tickLane: {
    flex: 0.4,
    alignItems: "flex-start",
    justifyContent: "center",
    height: "100%",
  },
  tickLine: { backgroundColor: "#000" },
  inchLabel: {
    fontSize: 34,
    fontWeight: "900",
    color: "#000",
    position: "absolute",
    right: 16,
    top: -14,
  },
  fractionLabel: {
    fontSize: 10,
    color: "#6B7280",
    textAlign: "right",
    marginRight: 12,
  },
  halfLabel: { fontSize: 14, fontWeight: "700", color: "#000" },
  quarterLabel: { fontSize: 12, fontWeight: "700", color: "#000" },
});
