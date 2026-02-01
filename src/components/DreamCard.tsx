import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { Calendar, Hash, ChevronRight, Trash2 } from "lucide-react-native";
import { useLocale } from "@/providers/LocaleProvider";
import { localizeCategory } from "@/constants/categories";

interface DreamCardProps {
  dream: {
    id: string;
    title: string;
    content: string;
    category: string;
    createdAt: string;
    interpretation?: string;
  };
  onPress: () => void;
  onDelete?: () => void;
}

export default function DreamCard({ dream, onPress, onDelete }: DreamCardProps) {
  const { locale, t } = useLocale();

  const truncateText = (text: string, maxLength: number) => {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + "...";
  };

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={onPress}
      testID={`dream-card-${dream.id}`}
    >
      <View style={styles.cardContent}>
        <Text style={styles.title}>{dream.title}</Text>
        <Text style={styles.content}>
          {truncateText(dream.content, 100)}
        </Text>
        
        <View style={styles.meta}>
          <View style={styles.metaItem}>
            <Calendar size={14} color="#666" />
            <Text style={styles.metaText}>
              {new Date(dream.createdAt).toLocaleDateString(locale === 'tr' ? 'tr-TR' : 'en-US')}
            </Text>
          </View>
          <View style={styles.metaItem}>
            <Hash size={14} color="#666" />
            <Text style={styles.metaText}>{localizeCategory(dream.category, locale)}</Text>
          </View>
        </View>

        {dream.interpretation && (
          <View style={styles.interpretationBadge}>
            <Text style={styles.interpretationText}>{t('interpreted')}</Text>
          </View>
        )}
      </View>
      <View style={styles.trailing}>
        {onDelete && (
          <TouchableOpacity
            onPress={(e) => {
              e.stopPropagation();
              onDelete();
            }}
            style={styles.deleteBtn}
            testID={`delete-dream-${dream.id}`}
          >
            <Trash2 size={18} color="#e94560" />
          </TouchableOpacity>
        )}
        <ChevronRight size={20} color="#666" />
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
  },
  cardContent: {
    flex: 1,
  },
  trailing: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  deleteBtn: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: "rgba(233, 69, 96, 0.1)",
  },
  title: {
    fontSize: 18,
    fontWeight: "600",
    color: "#f5f5f5",
    marginBottom: 8,
  },
  content: {
    fontSize: 14,
    color: "#a8a8a8",
    lineHeight: 20,
    marginBottom: 12,
  },
  meta: {
    flexDirection: "row",
    gap: 16,
  },
  metaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  metaText: {
    fontSize: 12,
    color: "#666",
  },
  interpretationBadge: {
    position: "absolute",
    top: 0,
    right: 0,
    backgroundColor: "rgba(233, 69, 96, 0.2)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  interpretationText: {
    fontSize: 10,
    color: "#e94560",
    fontWeight: "600",
  },
});