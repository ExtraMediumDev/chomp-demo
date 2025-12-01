import React, { useState, useRef, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Animated,
  Dimensions,
  ScrollView,
  FlatList,
  Alert,
  Platform,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MapView, Marker, isMapSupported } from '../components/MapViewWrapper';
import * as Location from 'expo-location';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { MOCK_MAP_PINS, MOCK_FEED_ITEMS } from '../data/mockData';
import type { MapRestaurantPin } from '../data/models';
import type { RootStackParamList } from '../navigation/RootNavigator';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const PANEL_HEIGHT = 240;

// UIUC Campus center
const UIUC_CENTER = {
  latitude: 40.1100,
  longitude: -88.2300,
  latitudeDelta: 0.035,
  longitudeDelta: 0.035,
};

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;
type ViewMode = 'map' | 'list';

// Color based on rating tiers
const getRatingColor = (rating: number): string => {
  if (rating >= 4.5) {
    // Bright green for excellent
    return '#22C55E';
  } else if (rating >= 4.0) {
    // Yellow-green for very good
    return '#84CC16';
  } else if (rating >= 3.5) {
    // Yellow/amber for good
    return '#EAB308';
  } else if (rating >= 3.0) {
    // Orange for average
    return '#F97316';
  } else {
    // Red for below average
    return '#EF4444';
  }
};

const ListCard: React.FC<{ pin: MapRestaurantPin; onPress: () => void }> = ({ pin, onPress }) => {
  const pinColor = getRatingColor(pin.restaurant.averageRating);
  
  return (
    <TouchableOpacity style={styles.listCard} onPress={onPress} activeOpacity={0.8}>
      <View style={[styles.listCardIndicator, { backgroundColor: pinColor }]} />
      <View style={styles.listCardContent}>
        <View style={styles.listCardHeader}>
          <Text style={styles.listCardName} numberOfLines={1}>
            {pin.restaurant.name}
          </Text>
          <View style={styles.priceTag}>
            <Text style={styles.priceText}>{pin.restaurant.priceLabel}</Text>
          </View>
        </View>
        
        <Text style={styles.listCardAddress} numberOfLines={1}>
          {pin.restaurant.addressLine1}
        </Text>
        
        <View style={styles.listCardMeta}>
          <Text style={[styles.ratingText, { color: pinColor }]}>
            ★ {pin.restaurant.averageRating.toFixed(1)}
          </Text>
          <Text style={styles.metaDot}>·</Text>
          <Text style={styles.distanceText}>{pin.distanceLabel}</Text>
          {pin.hasVideos ? (
            <>
              <Text style={styles.metaDot}>·</Text>
              <Text style={styles.videoCount}>{pin.videoCount} videos</Text>
            </>
          ) : null}
        </View>

        {pin.topDishNames.length > 0 ? (
          <Text style={styles.listCardDishes} numberOfLines={1}>
            Try: {pin.topDishNames.join(', ')}
          </Text>
        ) : null}
      </View>
    </TouchableOpacity>
  );
};

const MapScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const [viewMode, setViewMode] = useState<ViewMode>('map');
  const [selectedPin, setSelectedPin] = useState<MapRestaurantPin | null>(null);
  const [userLocation, setUserLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [locationLoading, setLocationLoading] = useState(false);
  const panelAnim = useRef(new Animated.Value(PANEL_HEIGHT)).current;
  const mapRef = useRef<any>(null);
  const markerPressedRef = useRef(false);

  useEffect(() => {
    requestLocation();
  }, []);

  const requestLocation = async () => {
    setLocationLoading(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setLocationLoading(false);
        return;
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      
      setUserLocation({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      });
    } catch (error) {
      console.log('Location error:', error);
    }
    setLocationLoading(false);
  };

  const openPanel = () => {
    Animated.spring(panelAnim, {
      toValue: 0,
      useNativeDriver: true,
      tension: 100,
      friction: 15,
    }).start();
  };

  const closePanel = () => {
    Animated.timing(panelAnim, {
      toValue: PANEL_HEIGHT,
      duration: 200,
      useNativeDriver: true,
    }).start();
  };

  const hidePanel = () => {
    closePanel();
    setTimeout(() => {
      setSelectedPin(null);
    }, 200);
  };

  const handleMarkerPress = (pin: MapRestaurantPin) => {
    // Set flag to prevent handleMapPress from firing
    markerPressedRef.current = true;
    setTimeout(() => {
      markerPressedRef.current = false;
    }, 100);

    // Update selected pin and show panel
    setSelectedPin(pin);
    openPanel();
    
    // Center on the pin
    mapRef.current?.animateToRegion({
      latitude: pin.restaurant.location.lat - 0.003,
      longitude: pin.restaurant.location.lng,
      latitudeDelta: 0.015,
      longitudeDelta: 0.015,
    }, 300);
  };

  const handleViewReels = () => {
    if (!selectedPin) return;
    
    const matchingItems = MOCK_FEED_ITEMS.filter(
      item => item.restaurant.id === selectedPin.restaurant.id
    );
    
    if (matchingItems.length > 0) {
      const initialIndex = MOCK_FEED_ITEMS.findIndex(
        item => item.restaurant.id === selectedPin.restaurant.id
      );
      
      hidePanel();
      navigation.navigate('ReelViewer', {
        items: MOCK_FEED_ITEMS,
        initialIndex: Math.max(0, initialIndex),
      });
    } else {
      Alert.alert('No Reels', 'No videos available for this restaurant yet.');
    }
  };

  const handleNavigate = () => {
    if (!selectedPin) return;
    
    const { lat, lng } = selectedPin.restaurant.location;
    const label = encodeURIComponent(selectedPin.restaurant.name);
    const address = encodeURIComponent(selectedPin.restaurant.addressLine1);
    
    // Open in default maps app
    const url = Platform.select({
      ios: `maps:0,0?q=${label}@${lat},${lng}`,
      android: `geo:${lat},${lng}?q=${lat},${lng}(${label})`,
    });
    
    if (url) {
      Linking.openURL(url).catch(() => {
        // Fallback to Google Maps web
        Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&destination_place_id=${address}`);
      });
    }
  };

  const handleMapPress = () => {
    // Ignore if a marker was just pressed
    if (markerPressedRef.current) {
      return;
    }
    if (selectedPin) {
      hidePanel();
    }
  };

  const handleListItemPress = (pin: MapRestaurantPin) => {
    setViewMode('map');
    setTimeout(() => {
      handleMarkerPress(pin);
    }, 100);
  };

  const fitAllMarkers = () => {
    if (mapRef.current && MOCK_MAP_PINS.length > 0) {
      const coordinates = MOCK_MAP_PINS.map(pin => ({
        latitude: pin.restaurant.location.lat,
        longitude: pin.restaurant.location.lng,
      }));
      
      mapRef.current.fitToCoordinates(coordinates, {
        edgePadding: { top: 120, right: 50, bottom: 280, left: 50 },
        animated: true,
      });
    }
  };

  const centerOnUser = () => {
    if (userLocation && mapRef.current) {
      mapRef.current.animateToRegion({
        ...userLocation,
        latitudeDelta: 0.015,
        longitudeDelta: 0.015,
      }, 500);
    } else {
      requestLocation();
    }
  };

  return (
    <View style={styles.container}>
      {viewMode === 'map' ? (
        <>
          <MapView
            ref={mapRef}
            style={styles.map}
            initialRegion={UIUC_CENTER}
            onPress={handleMapPress}
            customMapStyle={darkMapStyle}
            showsUserLocation={true}
            showsMyLocationButton={false}
            showsPointsOfInterest={false}
          >
            {MOCK_MAP_PINS.map((pin) => {
              const pinColor = getRatingColor(pin.restaurant.averageRating);
              
              return (
                <Marker
                  key={pin.restaurant.id}
                  identifier={pin.restaurant.id}
                  coordinate={{
                    latitude: pin.restaurant.location.lat,
                    longitude: pin.restaurant.location.lng,
                  }}
                  title={pin.restaurant.name}
                  description={`★ ${pin.restaurant.averageRating} · ${pin.restaurant.priceLabel}`}
                  onPress={() => handleMarkerPress(pin)}
                  pinColor={pinColor}
                />
              );
            })}
          </MapView>

          {isMapSupported ? (
            <View style={styles.mapControls}>
              <TouchableOpacity 
                style={styles.mapButton} 
                onPress={fitAllMarkers}
                activeOpacity={0.8}
              >
                <Text style={styles.mapButtonText}>⊞</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.mapButton, locationLoading ? styles.mapButtonLoading : null]} 
                onPress={centerOnUser}
                activeOpacity={0.8}
              >
                <Text style={styles.mapButtonText}>◎</Text>
              </TouchableOpacity>
            </View>
          ) : null}
        </>
      ) : (
        <FlatList
          data={MOCK_MAP_PINS}
          keyExtractor={(item) => item.restaurant.id}
          renderItem={({ item }) => (
            <ListCard pin={item} onPress={() => handleListItemPress(item)} />
          )}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ItemSeparatorComponent={() => <View style={styles.listSeparator} />}
        />
      )}

      {/* Header */}
      <SafeAreaView style={styles.headerOverlay} edges={['top']} pointerEvents="box-none">
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Explore</Text>
          
          <View style={styles.viewToggle}>
            <TouchableOpacity
              style={[styles.toggleButton, viewMode === 'map' ? styles.toggleButtonActive : null]}
              onPress={() => setViewMode('map')}
            >
              <Text style={[styles.toggleText, viewMode === 'map' ? styles.toggleTextActive : null]}>
                Map
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.toggleButton, viewMode === 'list' ? styles.toggleButtonActive : null]}
              onPress={() => setViewMode('list')}
            >
              <Text style={[styles.toggleText, viewMode === 'list' ? styles.toggleTextActive : null]}>
                List
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {viewMode === 'map' ? (
          <View style={styles.legend}>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#22C55E' }]} />
              <Text style={styles.legendText}>4.5+</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#84CC16' }]} />
              <Text style={styles.legendText}>4.0+</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#EAB308' }]} />
              <Text style={styles.legendText}>3.5+</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#F97316' }]} />
              <Text style={styles.legendText}>&lt;3.5</Text>
            </View>
          </View>
        ) : null}
      </SafeAreaView>

      {/* Bottom Panel */}
      {viewMode === 'map' ? (
        <Animated.View
          style={[
            styles.panel,
            { transform: [{ translateY: panelAnim }] },
          ]}
        >
          {selectedPin ? (
            <View style={styles.panelContent}>
              <View style={styles.dragHandle} />
              
              <View style={styles.panelHeader}>
                <View style={styles.panelTitleRow}>
                  <Text style={styles.panelTitle} numberOfLines={1}>
                    {selectedPin.restaurant.name}
                  </Text>
                  <View style={styles.priceTag}>
                    <Text style={styles.priceText}>{selectedPin.restaurant.priceLabel}</Text>
                  </View>
                </View>
                
                <View style={styles.panelMeta}>
                  <Text style={[styles.ratingText, { color: getRatingColor(selectedPin.restaurant.averageRating) }]}>
                    ★ {selectedPin.restaurant.averageRating.toFixed(1)}
                  </Text>
                  <Text style={styles.metaDot}>·</Text>
                  <Text style={styles.distanceText}>{selectedPin.distanceLabel}</Text>
                  {selectedPin.hasVideos ? (
                    <>
                      <Text style={styles.metaDot}>·</Text>
                      <Text style={styles.videoCount}>{selectedPin.videoCount} videos</Text>
                    </>
                  ) : null}
                </View>

                <Text style={styles.addressText} numberOfLines={1}>
                  {selectedPin.restaurant.addressLine1}, {selectedPin.restaurant.city}
                </Text>
              </View>

              {selectedPin.topDishNames.length > 0 ? (
                <ScrollView 
                  horizontal 
                  showsHorizontalScrollIndicator={false}
                  style={styles.dishesScroll}
                  contentContainerStyle={styles.dishesContainer}
                >
                  {selectedPin.topDishNames.map((dish, i) => (
                    <View key={i} style={styles.dishTag}>
                      <Text style={styles.dishText}>{dish}</Text>
                    </View>
                  ))}
                </ScrollView>
              ) : null}

              <View style={styles.panelActions}>
                <TouchableOpacity 
                  style={styles.viewReelsButton}
                  onPress={handleViewReels}
                  activeOpacity={0.8}
                >
                  <Text style={styles.viewReelsText}>View Reels</Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={styles.navigateButton}
                  onPress={handleNavigate}
                  activeOpacity={0.8}
                >
                  <Text style={styles.navigateText}>Navigate</Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={styles.closeButton}
                  onPress={hidePanel}
                  activeOpacity={0.8}
                >
                  <Text style={styles.closeText}>✕</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : null}
        </Animated.View>
      ) : null}
    </View>
  );
};

const darkMapStyle = [
  { elementType: 'geometry', stylers: [{ color: '#212121' }] },
  { elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#757575' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#212121' }] },
  { featureType: 'administrative', elementType: 'geometry', stylers: [{ color: '#757575' }] },
  { featureType: 'poi', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#181818' }] },
  { featureType: 'road', elementType: 'geometry.fill', stylers: [{ color: '#2c2c2c' }] },
  { featureType: 'road', elementType: 'labels.text.fill', stylers: [{ color: '#8a8a8a' }] },
  { featureType: 'road.arterial', elementType: 'geometry', stylers: [{ color: '#373737' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#3c3c3c' }] },
  { featureType: 'road.local', elementType: 'labels.text.fill', stylers: [{ color: '#616161' }] },
  { featureType: 'transit', elementType: 'labels.text.fill', stylers: [{ color: '#757575' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#000000' }] },
  { featureType: 'water', elementType: 'labels.text.fill', stylers: [{ color: '#3d3d3d' }] },
];

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  map: {
    flex: 1,
  },
  headerOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.text,
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  viewToggle: {
    flexDirection: 'row',
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: 20,
    padding: 3,
  },
  toggleButton: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 17,
  },
  toggleButtonActive: {
    backgroundColor: colors.text,
  },
  toggleText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  toggleTextActive: {
    color: colors.background,
  },
  legend: {
    flexDirection: 'row',
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignSelf: 'flex-start',
    marginLeft: spacing.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: 12,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: spacing.sm,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 4,
  },
  legendText: {
    fontSize: 10,
    color: colors.text,
  },
  mapControls: {
    position: 'absolute',
    right: spacing.md,
    bottom: 260,
  },
  mapButton: {
    width: 44,
    height: 44,
    backgroundColor: colors.card,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  mapButtonLoading: {
    opacity: 0.5,
  },
  mapButtonText: {
    fontSize: 20,
    color: colors.text,
  },
  // List styles
  listContent: {
    paddingTop: 120,
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xl,
  },
  listSeparator: {
    height: spacing.sm,
  },
  listCard: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    borderRadius: 12,
    overflow: 'hidden',
  },
  listCardIndicator: {
    width: 4,
  },
  listCardContent: {
    flex: 1,
    padding: spacing.md,
  },
  listCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  listCardName: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    flex: 1,
    marginRight: spacing.sm,
  },
  listCardAddress: {
    fontSize: 13,
    color: colors.muted,
    marginBottom: spacing.xs,
  },
  listCardMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  listCardDishes: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  // Panel styles
  panel: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: PANEL_HEIGHT,
    backgroundColor: colors.card,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  panelContent: {
    flex: 1,
    padding: spacing.md,
  },
  dragHandle: {
    width: 40,
    height: 4,
    backgroundColor: colors.border,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: spacing.sm,
  },
  panelHeader: {
    marginBottom: spacing.sm,
  },
  panelTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  panelTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
    flex: 1,
    marginRight: spacing.sm,
  },
  priceTag: {
    backgroundColor: colors.primary,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  priceText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '600',
  },
  panelMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  ratingText: {
    fontSize: 13,
    fontWeight: '600',
  },
  metaDot: {
    fontSize: 13,
    color: colors.muted,
    marginHorizontal: 6,
  },
  distanceText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  videoCount: {
    fontSize: 13,
    color: colors.primary,
  },
  addressText: {
    fontSize: 12,
    color: colors.muted,
  },
  dishesScroll: {
    marginBottom: spacing.sm,
  },
  dishesContainer: {
    paddingRight: spacing.md,
  },
  dishTag: {
    backgroundColor: colors.surfaceLight,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    marginRight: spacing.xs,
  },
  dishText: {
    fontSize: 12,
    color: colors.text,
  },
  panelActions: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 'auto',
  },
  viewReelsButton: {
    flex: 1,
    backgroundColor: colors.primary,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    marginRight: spacing.sm,
  },
  viewReelsText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  navigateButton: {
    flex: 1,
    backgroundColor: colors.surfaceLight,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    marginRight: spacing.sm,
  },
  navigateText: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '600',
  },
  closeButton: {
    width: 44,
    height: 44,
    backgroundColor: colors.surfaceLight,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeText: {
    color: colors.text,
    fontSize: 18,
  },
});

export default MapScreen;
