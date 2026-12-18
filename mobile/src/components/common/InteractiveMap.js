import React, { useState } from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';

const TILE_SIZE = 256;
const { width: SCREEN_WIDTH } = Dimensions.get('window');

// Convert lat/lng to Web Mercator pixel coordinates at zoom z
const latLngToWorldPixel = (lat, lng, zoom) => {
  const scale = TILE_SIZE * Math.pow(2, zoom);
  const x = ((lng + 180) / 360) * scale;
  const sinLat = Math.sin((lat * Math.PI) / 180);
  const y = (0.5 - Math.log((1 + sinLat) / (1 - sinLat)) / (4 * Math.PI)) * scale;
  return { x, y };
};

export const InteractiveMap = ({
  userLocation,
  doctors = [],
  radiusKm = 50,
  onSelectDoctor,
}) => {
  const [zoom, setZoom] = useState(radiusKm <= 10 ? 13 : radiusKm <= 25 ? 12 : 11);
  const [mapSize, setMapSize] = useState({ width: SCREEN_WIDTH, height: 380 });

  const centerLat = userLocation?.latitude ?? 30.0444;
  const centerLng = userLocation?.longitude ?? 31.2357;

  const centerPx = latLngToWorldPixel(centerLat, centerLng, zoom);
  const centerTileX = Math.floor(centerPx.x / TILE_SIZE);
  const centerTileY = Math.floor(centerPx.y / TILE_SIZE);

  const originX = centerPx.x - mapSize.width / 2;
  const originY = centerPx.y - mapSize.height / 2;

  const tiles = [];
  const maxTile = Math.pow(2, zoom);
  for (let dx = -1; dx <= 1; dx++) {
    for (let dy = -1; dy <= 1; dy++) {
      const tx = ((centerTileX + dx) % maxTile + maxTile) % maxTile;
      const ty = centerTileY + dy;
      if (ty < 0 || ty >= maxTile) continue;
      const left = (centerTileX + dx) * TILE_SIZE - originX;
      const top = ty * TILE_SIZE - originY;
      tiles.push({
        key: `${zoom}-${tx}-${ty}`,
        url: `https://tile.openstreetmap.org/${zoom}/${tx}/${ty}.png`,
        left,
        top,
      });
    }
  }

  return (
    <View
      style={styles.container}
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        if (width > 0 && height > 0) setMapSize({ width, height });
      }}
    >
      {/* Real OpenStreetMap Street Tiles (pure RN Image - zero native dependencies) */}
      {tiles.map((t) => (
        <Image
          key={t.key}
          source={{
            uri: t.url,
            headers: { 'User-Agent': 'MalazApp/1.0' },
          }}
          style={[styles.tile, { left: t.left, top: t.top }]}
          resizeMode="cover"
        />
      ))}

      {/* User Current Location Dot */}
      <View
        style={[
          styles.userMarkerWrap,
          {
            left: mapSize.width / 2 - 12,
            top: mapSize.height / 2 - 12,
          },
        ]}
      >
        <View style={styles.userHalo} />
        <View style={styles.userDot} />
      </View>

      {/* Doctor Pins */}
      {(doctors || []).map((doc) => {
        const lat = parseFloat(doc.latitude ?? doc.doctor?.latitude);
        const lng = parseFloat(doc.longitude ?? doc.doctor?.longitude);
        if (isNaN(lat) || isNaN(lng)) return null;

        const pt = latLngToWorldPixel(lat, lng, zoom);
        const left = pt.x - originX - 18;
        const top = pt.y - originY - 36;

        // Only render pins visible within map bounds
        if (left < -40 || left > mapSize.width + 40 || top < -40 || top > mapSize.height + 40) {
          return null;
        }

        return (
          <TouchableOpacity
            key={doc.id}
            style={[styles.pinWrap, { left, top }]}
            activeOpacity={0.85}
            onPress={() => onSelectDoctor && onSelectDoctor(doc)}
          >
            <View style={styles.pinBubble}>
              <Ionicons name="medkit" size={15} color="#FFFFFF" />
            </View>
            <View style={styles.pinTail} />
          </TouchableOpacity>
        );
      })}

      {/* Zoom Controls */}
      <View style={styles.zoomControls}>
        <TouchableOpacity
          style={styles.zoomBtn}
          onPress={() => setZoom((z) => Math.min(17, z + 1))}
          activeOpacity={0.8}
        >
          <Ionicons name="add" size={20} color="#0F3D35" />
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.zoomBtn}
          onPress={() => setZoom((z) => Math.max(8, z - 1))}
          activeOpacity={0.8}
        >
          <Ionicons name="remove" size={20} color="#0F3D35" />
        </TouchableOpacity>
      </View>

      {/* Attribution */}
      <View style={styles.attribution}>
        <Text style={styles.attributionText}>© OpenStreetMap</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#E6F4F1',
    overflow: 'hidden',
    position: 'relative',
  },
  tile: {
    position: 'absolute',
    width: TILE_SIZE,
    height: TILE_SIZE,
  },
  userMarkerWrap: {
    position: 'absolute',
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userHalo: {
    position: 'absolute',
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(15, 118, 110, 0.25)',
  },
  userDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: colors.primary,
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
  },
  pinWrap: {
    position: 'absolute',
    alignItems: 'center',
  },
  pinBubble: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 4,
  },
  pinTail: {
    width: 0,
    height: 0,
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderTopWidth: 8,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: colors.primary,
    marginTop: -2,
  },
  zoomControls: {
    position: 'absolute',
    right: 12,
    top: 12,
    gap: 8,
  },
  zoomBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#C2E3DC',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 3,
  },
  attribution: {
    position: 'absolute',
    left: 8,
    bottom: 8,
    backgroundColor: 'rgba(255,255,255,0.85)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  attributionText: {
    fontSize: 10,
    color: '#334155',
    fontWeight: '600',
  },
});
