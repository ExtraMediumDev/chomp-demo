import React, { useRef, useState, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  Image,
  TouchableOpacity,
  useWindowDimensions,
  Platform,
  StatusBar,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/RootNavigator';
import type { FeedItem } from '../data/models';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';

const MAX_CONTAINER_WIDTH = 430;

type Props = NativeStackScreenProps<RootStackParamList, 'ReelViewer'>;

// Action button component
const ActionButton: React.FC<{
  icon: string;
  label?: string;
  onPress?: () => void;
  isActive?: boolean;
}> = ({ icon, label, onPress, isActive }) => (
  <TouchableOpacity style={styles.actionButton} onPress={onPress} activeOpacity={0.7}>
    <View style={[styles.actionIcon, isActive ? styles.actionIconActive : null]}>
      <Text style={[styles.actionIconText, isActive ? styles.actionIconTextActive : null]}>
        {icon}
      </Text>
    </View>
    {label ? <Text style={styles.actionLabel}>{label}</Text> : null}
  </TouchableOpacity>
);

// Single reel item component
const ReelItem: React.FC<{
  item: FeedItem;
  isActive: boolean;
  height: number;
}> = ({ item, isActive, height }) => {
  const [isLiked, setIsLiked] = useState(false);
  const [isSaved, setIsSaved] = useState(false);

  const formatCount = (count?: number) => {
    if (!count) return '0';
    if (count >= 1000000) return `${(count / 1000000).toFixed(1)}M`;
    if (count >= 1000) return `${(count / 1000).toFixed(0)}K`;
    return count.toString();
  };

  return (
    <View style={[styles.reelContainer, { height }]}>
      {/* Background/Video placeholder */}
      <Image
        source={{ uri: item.primaryVideo.thumbnailUrl }}
        style={styles.reelBackground}
        resizeMode="cover"
      />

      {/* Gradient overlay for readability */}
      <View style={styles.gradientTop} />
      <View style={styles.gradientBottom} />

      {/* Play indicator (shown when paused - placeholder for now) */}
      {!isActive ? (
        <View style={styles.playOverlay}>
          <Text style={styles.playIcon}>▶</Text>
        </View>
      ) : null}

      {/* Right side action buttons */}
      <View style={styles.actionsContainer}>
        {/* Profile */}
        <View style={styles.profileButton}>
          <View style={styles.profileAvatar}>
            <Text style={styles.profileAvatarText}>
              {item.restaurant.name.charAt(0)}
            </Text>
          </View>
          <View style={styles.profileFollow}>
            <Text style={styles.profileFollowText}>+</Text>
          </View>
        </View>

        {/* Like */}
        <ActionButton
          icon={isLiked ? '❤️' : '🤍'}
          label={formatCount((item.primaryVideo.likeCount || 0) + (isLiked ? 1 : 0))}
          onPress={() => setIsLiked(!isLiked)}
          isActive={isLiked}
        />

        {/* Comment */}
        <ActionButton
          icon="💬"
          label={formatCount(item.primaryVideo.commentCount)}
        />

        {/* Save */}
        <ActionButton
          icon={isSaved ? '🔖' : '🏷️'}
          label={isSaved ? 'Saved' : 'Save'}
          onPress={() => setIsSaved(!isSaved)}
          isActive={isSaved}
        />

        {/* Share */}
        <ActionButton
          icon="↗️"
          label="Share"
        />
      </View>

      {/* Bottom info section */}
      <View style={styles.infoContainer}>
        {/* Restaurant name */}
        <Text style={styles.restaurantName}>
          {item.restaurant.name}
        </Text>

        {/* Dish name if available */}
        {item.dish ? (
          <Text style={styles.dishName}>
            {item.dish.name}
          </Text>
        ) : null}

        {/* Meta info */}
        <View style={styles.metaRow}>
          <Text style={styles.metaText}>
            ★ {item.restaurant.averageRating.toFixed(1)}
          </Text>
          <Text style={styles.metaDot}>·</Text>
          <Text style={styles.metaText}>{item.restaurant.priceLabel}</Text>
          <Text style={styles.metaDot}>·</Text>
          <Text style={styles.metaText}>{item.distanceLabel}</Text>
        </View>

        {/* Caption */}
        {item.primaryVideo.captionRaw ? (
          <Text style={styles.caption} numberOfLines={2}>
            {item.primaryVideo.captionRaw}
          </Text>
        ) : null}

        {/* Vibe tags */}
        <View style={styles.tagsRow}>
          {item.restaurant.vibeTags.slice(0, 3).map((tag, index) => (
            <View key={index} style={styles.tag}>
              <Text style={styles.tagText}>#{tag.replace(/\s+/g, '')}</Text>
            </View>
          ))}
        </View>

        {/* Platform indicator */}
        <View style={styles.platformRow}>
          <View style={styles.platformBadge}>
            <Text style={styles.platformIcon}>
              {item.primaryVideo.platform === 'tiktok' ? '♪' : ''}
              {item.primaryVideo.platform === 'instagram' ? '◎' : ''}
              {item.primaryVideo.platform === 'internal' ? '●' : ''}
            </Text>
            <Text style={styles.platformText}>
              {item.primaryVideo.platform === 'tiktok' ? 'TikTok' : ''}
              {item.primaryVideo.platform === 'instagram' ? 'Instagram' : ''}
              {item.primaryVideo.platform === 'internal' ? 'Chomp Original' : ''}
            </Text>
          </View>
        </View>
      </View>

      {/* AI Preview badge */}
      {item.isAiPreview ? (
        <View style={styles.aiBadge}>
          <Text style={styles.aiBadgeText}>✨ AI Preview</Text>
        </View>
      ) : null}
    </View>
  );
};

const ReelViewerScreen: React.FC<Props> = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const { items, initialIndex } = route.params;
  const flatListRef = useRef<FlatList>(null);
  const [activeIndex, setActiveIndex] = useState(initialIndex);

  // Calculate responsive dimensions
  const containerWidth = Platform.OS === 'web' 
    ? Math.min(windowWidth, MAX_CONTAINER_WIDTH) 
    : windowWidth;
  const itemHeight = windowHeight;

  // For getItemLayout to work properly with initialScrollIndex
  const getItemLayout = useCallback(
    (_: any, index: number) => ({
      length: itemHeight,
      offset: itemHeight * index,
      index,
    }),
    [itemHeight]
  );

  // Track which reel is currently visible
  const onViewableItemsChanged = useCallback(
    ({ viewableItems }: { viewableItems: any[] }) => {
      if (viewableItems.length > 0) {
        setActiveIndex(viewableItems[0].index);
      }
    },
    []
  );

  const viewabilityConfig = useRef({
    itemVisiblePercentThreshold: 50,
  }).current;

  const handleClose = () => {
    navigation.goBack();
  };

  const renderItem = useCallback(
    ({ item, index }: { item: FeedItem; index: number }) => (
      <ReelItem
        item={item}
        isActive={index === activeIndex}
        height={itemHeight}
      />
    ),
    [activeIndex, itemHeight]
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      
      <FlatList
        ref={flatListRef}
        data={items}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        pagingEnabled
        showsVerticalScrollIndicator={false}
        initialScrollIndex={initialIndex}
        getItemLayout={getItemLayout}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        decelerationRate="fast"
        snapToInterval={itemHeight}
        snapToAlignment="start"
        removeClippedSubviews={Platform.OS === 'android'}
        maxToRenderPerBatch={3}
        windowSize={5}
        initialNumToRender={2}
      />

      {/* Close button */}
      <TouchableOpacity
        style={[styles.closeButton, { top: insets.top + 10 }]}
        onPress={handleClose}
        hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
      >
        <Text style={styles.closeText}>✕</Text>
      </TouchableOpacity>

      {/* Current position indicator */}
      <View style={[styles.positionIndicator, { top: insets.top + 16 }]}>
        <Text style={styles.positionText}>
          {activeIndex + 1} / {items.length}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  reelContainer: {
    width: '100%',
    backgroundColor: '#000',
  },
  reelBackground: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },
  gradientTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 150,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  gradientBottom: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 300,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  playOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  playIcon: {
    fontSize: 60,
    color: 'rgba(255,255,255,0.8)',
  },
  closeButton: {
    position: 'absolute',
    left: spacing.md,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 100,
  },
  closeText: {
    color: '#fff',
    fontSize: 20,
  },
  positionIndicator: {
    position: 'absolute',
    right: spacing.md,
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  positionText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '500',
  },
  actionsContainer: {
    position: 'absolute',
    right: spacing.sm,
    bottom: 150,
    alignItems: 'center',
  },
  profileButton: {
    marginBottom: spacing.lg,
    alignItems: 'center',
  },
  profileAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  profileAvatarText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
  profileFollow: {
    position: 'absolute',
    bottom: -8,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileFollowText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
  actionButton: {
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  actionIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionIconActive: {
    backgroundColor: 'rgba(255,107,53,0.2)',
  },
  actionIconText: {
    fontSize: 24,
  },
  actionIconTextActive: {
    // Active state styling if needed
  },
  actionLabel: {
    color: '#fff',
    fontSize: 11,
    marginTop: 4,
    fontWeight: '500',
  },
  infoContainer: {
    position: 'absolute',
    left: spacing.md,
    right: 70,
    bottom: 100,
  },
  restaurantName: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  dishName: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 6,
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  metaText: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 13,
  },
  metaDot: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 13,
    marginHorizontal: 6,
  },
  caption: {
    color: '#fff',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 8,
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 8,
  },
  tag: {
    marginRight: 8,
    marginBottom: 4,
  },
  tagText: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 13,
    fontWeight: '500',
  },
  platformRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  platformBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  platformIcon: {
    color: '#fff',
    fontSize: 14,
    marginRight: 4,
  },
  platformText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '500',
  },
  aiBadge: {
    position: 'absolute',
    top: 60,
    left: spacing.md,
    backgroundColor: 'rgba(139, 92, 246, 0.9)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  aiBadgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
});

export default ReelViewerScreen;
