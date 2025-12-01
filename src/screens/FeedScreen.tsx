import type React from "react"
import { useState, useRef } from "react"
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  Image,
  TouchableOpacity,
  useWindowDimensions,
  ScrollView,
  Platform,
  Animated,
} from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import { LinearGradient } from "expo-linear-gradient"
import { useNavigation } from "@react-navigation/native"
import type { NativeStackNavigationProp } from "@react-navigation/native-stack"
import { colors } from "../theme/colors"
import { spacing } from "../theme/spacing"
import { MOCK_FEED_ITEMS } from "../data/mockData"
import type { FeedItem } from "../data/models"
import type { RootStackParamList } from "../navigation/RootNavigator"

type NavigationProp = NativeStackNavigationProp<RootStackParamList>

const MAX_CONTAINER_WIDTH = 430
const COLUMN_GAP = 8
type FilterOption = "distance" | "rating" | "cost" | "views"

const FILTERS: { key: FilterOption; label: string }[] = [
  { key: "distance", label: "Nearby" },
  { key: "rating", label: "Top Rated" },
  { key: "cost", label: "Budget" },
  { key: "views", label: "Trending" },
]

interface FeedCardProps {
  item: FeedItem
  onPress: () => void
  cardWidth: number
  cardHeight: number
}

const FeedCard: React.FC<FeedCardProps> = ({ item, onPress, cardWidth, cardHeight }) => {
  const scaleAnim = useRef(new Animated.Value(1)).current

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.95,
      useNativeDriver: true,
    }).start()
  }

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
    }).start()
  }

  const formatViews = (count?: number) => {
    if (!count) return ""
    if (count >= 1000000) return `${(count / 1000000).toFixed(1)}M`
    if (count >= 1000) return `${(count / 1000).toFixed(0)}K`
    return count.toString()
  }

  return (
    <Animated.View style={[{ transform: [{ scale: scaleAnim }] }, { width: cardWidth, height: cardHeight }]}>
      <TouchableOpacity
        style={styles.card}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={0.95}
      >
        {/* Thumbnail with gradient overlay */}
        <Image source={{ uri: item.primaryVideo.thumbnailUrl }} style={styles.thumbnail} blurRadius={0} />

        <LinearGradient
          colors={["transparent", "rgba(0,0,0,0.7)", "rgba(0,0,0,0.9)"]}
          locations={[0, 0.6, 1]}
          style={styles.overlayGradient}
        />

        {/* AI Badge - more prominent */}
        {item.isAiPreview ? (
          <View style={styles.aiBadge}>
            <Text style={styles.aiBadgeText}>AI</Text>
          </View>
        ) : null}

        {/* Bottom content overlay with better spacing */}
        <View style={styles.contentOverlay}>
          {/* Title - improved typography */}
          <Text style={styles.cardTitle} numberOfLines={2}>
            {item.dish?.name || item.restaurant.name}
          </Text>

          {/* Restaurant name - refined */}
          {item.dish ? (
            <Text style={styles.restaurantName} numberOfLines={1}>
              {item.restaurant.name}
            </Text>
          ) : null}

          {/* Meta row - better spacing and alignment */}
          <View style={styles.metaRow}>
            <View style={styles.metaItem}>
              <Text style={styles.metaIcon}>★</Text>
              <Text style={styles.metaText}>{item.restaurant.averageRating.toFixed(1)}</Text>
            </View>
            <Text style={styles.metaDot}>·</Text>
            <Text style={styles.metaText}>{item.restaurant.priceLabel}</Text>
            {item.primaryVideo.viewCount ? (
              <>
                <Text style={styles.metaDot}>·</Text>
                <Text style={styles.metaText}>{formatViews(item.primaryVideo.viewCount)}</Text>
              </>
            ) : null}
          </View>
        </View>

        {/* Platform indicator - repositioned and refined */}
        <View style={styles.platformIndicator}>
          <Text style={styles.platformText}>
            {item.primaryVideo.platform === "tiktok" ? "▶" : ""}
            {item.primaryVideo.platform === "instagram" ? "◎" : ""}
            {item.primaryVideo.platform === "internal" ? "●" : ""}
          </Text>
        </View>
      </TouchableOpacity>
    </Animated.View>
  )
}

const FeedScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>()
  const { width: windowWidth } = useWindowDimensions()
  const [activeFilter, setActiveFilter] = useState<FilterOption>("distance")
  const filterScrollRef = useRef<ScrollView>(null)

  // Calculate responsive card dimensions
  const containerWidth = Platform.OS === "web" ? Math.min(windowWidth, MAX_CONTAINER_WIDTH) : windowWidth
  const cardWidth = (containerWidth - spacing.md * 2 - COLUMN_GAP) / 2
  const cardHeight = cardWidth * 1.35

  const handleCardPress = (item: FeedItem, index: number) => {
    navigation.navigate("ReelViewer", {
      items: MOCK_FEED_ITEMS,
      initialIndex: index,
    })
  }

  const renderHeader = () => (
    <View>
      <ScrollView
        ref={filterScrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterContainer}
        scrollEventThrottle={16}
      >
        {FILTERS.map((filter) => (
          <TouchableOpacity
            key={filter.key}
            style={[styles.filterChip, activeFilter === filter.key && styles.filterChipActive]}
            onPress={() => setActiveFilter(filter.key)}
            activeOpacity={0.7}
          >
            <Text style={[styles.filterText, activeFilter === filter.key && styles.filterTextActive]}>
              {filter.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  )

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      {/* Header - refined spacing and typography */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Chomp</Text>
        <TouchableOpacity style={styles.locationButton} activeOpacity={0.7}>
          <Text style={styles.locationText}>📍 UIUC</Text>
        </TouchableOpacity>
      </View>

      {/* Feed Grid - improved spacing and performance */}
      <FlatList
        data={MOCK_FEED_ITEMS}
        keyExtractor={(item) => item.id}
        numColumns={2}
        ListHeaderComponent={renderHeader}
        renderItem={({ item, index }) => (
          <View style={styles.cardContainer}>
            <FeedCard
              item={item}
              onPress={() => handleCardPress(item, index)}
              cardWidth={cardWidth}
              cardHeight={cardHeight}
            />
          </View>
        )}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        columnWrapperStyle={styles.columnWrapper}
        scrollEventThrottle={16}
      />
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: "700",
    color: colors.text,
    letterSpacing: -0.5,
  },
  locationButton: {
    backgroundColor: colors.surfaceLight,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: 18,
  },
  locationText: {
    fontSize: 13,
    color: colors.text,
    fontWeight: "600",
  },
  filterContainer: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
  },
  filterChip: {
    backgroundColor: colors.surfaceLight,
    paddingHorizontal: spacing.lg,
    paddingVertical: 10,
    borderRadius: 22,
  },
  filterChipActive: {
    backgroundColor: colors.text,
  },
  filterText: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.textSecondary,
  },
  filterTextActive: {
    color: colors.background,
  },
  listContent: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.lg,
  },
  columnWrapper: {
    gap: COLUMN_GAP,
  },
  cardContainer: {
    flex: 1,
  },
  card: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: 12,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 5,
  },
  thumbnail: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  overlayGradient: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: "70%",
  },
  aiBadge: {
    position: "absolute",
    top: 10,
    left: 10,
    backgroundColor: "rgba(139, 92, 246, 0.95)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  aiBadgeText: {
    color: "#fff",
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  contentOverlay: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    padding: spacing.md,
    gap: spacing.xs,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#fff",
    lineHeight: 18,
  },
  restaurantName: {
    fontSize: 12,
    color: "rgba(255,255,255,0.85)",
    fontWeight: "500",
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 2,
  },
  metaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  metaIcon: {
    color: "#FCD34D",
    fontSize: 12,
    fontWeight: "700",
  },
  metaText: {
    fontSize: 12,
    color: "rgba(255,255,255,0.8)",
    fontWeight: "500",
  },
  metaDot: {
    fontSize: 12,
    color: "rgba(255,255,255,0.4)",
    marginHorizontal: 4,
  },
  platformIndicator: {
    position: "absolute",
    top: 10,
    right: 10,
    backgroundColor: "rgba(0,0,0,0.5)",
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 6,
  },
  platformText: {
    fontSize: 13,
    color: "#fff",
    fontWeight: "600",
  },
})

export default FeedScreen
