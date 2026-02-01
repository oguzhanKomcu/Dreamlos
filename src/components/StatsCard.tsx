import React from "react";
import { View, Text, StyleSheet } from "react-native";

interface StatsCardProps {
  icon: React.ReactNode;
  title: string;
  value: string;
}

export default function StatsCard({ icon, title, value }: StatsCardProps) {
  return (
    <View style={styles.card}>
      <View style={styles.iconContainer}>{icon}</View>
      <Text style={styles.value}>{value}</Text>
      <Text style={styles.title}>{title}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderRadius: 16,
    padding: 16,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
  },
  iconContainer: {
    marginBottom: 8,
  },
  value: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#f5f5f5",
    marginBottom: 4,
  },
  title: {
    fontSize: 12,
    color: "#a8a8a8",
  },
});