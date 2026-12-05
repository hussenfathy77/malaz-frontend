import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';

const SERVICES = [
  {
    icon: 'videocam-outline',
    title: 'Video & In-Person Therapy',
    copy: 'Meet verified specialists in the way that feels safest and most comfortable for you.',
    image: 'https://images.unsplash.com/photo-1790567927946-604eaaaf44f5?crop=entropy&cs=tinysrgb&fit=crop&fm=jpg&q=88&w=900',
  },
  {
    icon: 'chatbubbles-outline',
    title: 'Safe Circles',
    copy: 'Join confidential, moderated peer communities built around shared healing and mutual support.',
    image: 'https://images.unsplash.com/photo-1582213782179-e0d53f98f2ca?crop=entropy&cs=tinysrgb&fit=crop&fm=jpg&q=85&w=900',
  },
  {
    icon: 'book-outline',
    title: 'Smart Journaling',
    copy: 'Reflect privately each day and receive thoughtful, clinical and mindful insights over time.',
    image: 'https://images.unsplash.com/photo-1578825024549-c2c7452fd811?crop=entropy&cs=tinysrgb&fit=crop&fm=jpg&q=88&w=900',
  },
  {
    icon: 'heart-outline',
    title: 'Caregiver Support',
    copy: 'Invite trusted family or advocates with clear, permission-based access to keep you safe.',
    image: 'https://images.unsplash.com/photo-1770871821382-60ea99b0a941?crop=entropy&cs=tinysrgb&fit=crop&fm=jpg&q=88&w=900',
  },
];

export const WelcomeScreen = ({ onGetStarted, onSignIn }) => {
  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Full-Width Curved Hero Header with Forest Background */}
      <View style={styles.heroWrap}>
        <Image
          source={require('../../../assets/forest-bg.jpg')}
          style={styles.heroBgImage}
          resizeMode="cover"
        />

        {/* Deep Emerald Atmosphere Overlay */}
        <View style={styles.heroOverlay} pointerEvents="none" />

        {/* Top Brand Bar */}
        <View style={styles.topBrandRow}>
          {/* Malaz Brand Pill Badge */}
          <View style={styles.brandBadge}>
            <Ionicons name="heart" size={20} color="#FFFFFF" style={styles.brandHeartIcon} />
            <Text style={styles.brandTitleText}>malaz</Text>
          </View>

          {/* Sign In Glass Pill Button */}
          <TouchableOpacity
            style={styles.signInPill}
            onPress={onSignIn}
            activeOpacity={0.8}
          >
            <Text style={styles.signInPillText}>Sign in</Text>
            <Ionicons name="arrow-forward" size={15} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        {/* Floating Dark Glass Box over Forest */}
        <View style={styles.welcomeGlassBox}>
          <View style={styles.humanBadge}>
            <Ionicons name="sparkles" size={11} color="#6EE7B7" style={{ marginRight: 5 }} />
            <Text style={styles.humanBadgeText}>CARE THAT FEELS HUMAN</Text>
          </View>
          <Text style={styles.welcomeHeroHeading}>
            Your Safe Haven for{'\n'}Mental Wellness
          </Text>
          <Text style={styles.welcomeHeroSub}>
            Private, thoughtful care for every chapter of your journey.
          </Text>
        </View>
      </View>

      {/* Main Body Content */}
      <View style={styles.bodyWrap}>
        {/* Floating Social Proof Bar overlapping the curve */}
        <View style={styles.socialProofBar}>
          <View style={styles.proofCol}>
            <Text style={styles.proofVal}>4.9 ★</Text>
            <Text style={styles.proofLabel}>Session rating</Text>
          </View>
          <View style={styles.proofDivider} />
          <View style={styles.proofCol}>
            <Text style={styles.proofVal}>10k+</Text>
            <Text style={styles.proofLabel}>Members</Text>
          </View>
          <View style={styles.proofDivider} />
          <View style={styles.proofCol}>
            <Text style={styles.proofVal}>100%</Text>
            <Text style={styles.proofLabel}>Confidential</Text>
          </View>
        </View>

        {/* Value Proposition Highlight Card */}
        <View style={styles.valueCard}>
          <View style={styles.valueIconCircle}>
            <Ionicons name="sparkles" size={16} color={colors.primary} />
          </View>
          <Text style={styles.valueText}>
            A compassionate, private space to heal and grow at your own pace.
          </Text>
        </View>

        {/* Services & Feature Cards */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionEyebrow}>CARE, YOUR WAY</Text>
          <Text style={styles.sectionTitle}>Everything you need to feel supported</Text>
        </View>

        <View style={styles.cardsCol}>
          {SERVICES.map((s) => (
            <View key={s.title} style={styles.serviceCard}>
              <View style={styles.cardMediaWrap}>
                <Image source={{ uri: s.image }} style={styles.cardImage} resizeMode="cover" />
                <View style={styles.cardMediaTint} />
              </View>

              <View style={styles.cardBottomRow}>
                <View style={styles.serviceIconWrap}>
                  <Ionicons name={s.icon} size={20} color={colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.serviceCardTitle}>{s.title}</Text>
                  <Text style={styles.serviceCardCopy}>{s.copy}</Text>
                </View>
              </View>
            </View>
          ))}
        </View>

        {/* Private by Design Assurance Card */}
        <View style={styles.promiseBox}>
          <Ionicons name="shield-checkmark" size={24} color={colors.primary} />
          <View style={{ flex: 1 }}>
            <Text style={styles.promiseTitle}>Private by design. Always.</Text>
            <Text style={styles.promiseDesc}>
              Your sessions, journals, and health records are encrypted and strictly protected.
            </Text>
          </View>
        </View>

        {/* Sign In Prompt */}
        <View style={styles.existingRow}>
          <Text style={styles.existingText}>Already part of Malaz? </Text>
          <TouchableOpacity onPress={onSignIn} activeOpacity={0.7}>
            <Text style={styles.existingLink}>Sign in securely</Text>
          </TouchableOpacity>
        </View>

        {/* Big Emerald CTA Button */}
        <TouchableOpacity
          style={styles.primaryCtaBtn}
          onPress={onGetStarted}
          activeOpacity={0.88}
        >
          <Text style={styles.primaryCtaText}>Get Started</Text>
          <Ionicons name="arrow-forward" size={19} color="#FFFFFF" />
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F7FAF8',
  },
  content: {
    paddingBottom: 40,
  },
  heroWrap: {
    width: '100%',
    height: 440,
    borderBottomLeftRadius: 36,
    borderBottomRightRadius: 36,
    overflow: 'hidden',
    backgroundColor: '#09312B',
    position: 'relative',
  },
  heroBgImage: {
    width: '100%',
    height: '100%',
  },
  heroOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(6, 28, 24, 0.45)',
    zIndex: 1,
  },
  topBrandRow: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 56 : Platform.OS === 'web' ? 28 : 46,
    left: 20,
    right: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    zIndex: 20,
  },
  brandBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(19, 75, 68, 0.94)',
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.35)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 6,
  },
  brandHeartIcon: {
    marginRight: 8,
  },
  brandTitleText: {
    fontSize: 22,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.4,
  },
  signInPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(12, 48, 42, 0.78)',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 24,
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.45)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.16,
    shadowRadius: 6,
    elevation: 4,
  },
  signInPillText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  welcomeGlassBox: {
    position: 'absolute',
    bottom: 40,
    left: 20,
    right: 20,
    backgroundColor: 'rgba(7, 36, 31, 0.90)',
    padding: 22,
    borderRadius: 24,
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.25)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 6,
    zIndex: 20,
  },
  humanBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(52, 211, 153, 0.18)',
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: 'rgba(52, 211, 153, 0.32)',
  },
  humanBadgeText: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 1.1,
    color: '#A7F3D0',
  },
  welcomeHeroHeading: {
    fontSize: 27,
    fontWeight: '800',
    color: '#FFFFFF',
    lineHeight: 35,
    letterSpacing: -0.6,
  },
  welcomeHeroSub: {
    fontSize: 12.5,
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: 8,
    lineHeight: 18,
  },
  bodyWrap: {
    paddingHorizontal: 20,
    paddingTop: 0,
  },
  socialProofBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: '#FFFFFF',
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E1ECE9',
    shadowColor: '#1C675E',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
    marginTop: -22,
    zIndex: 10,
  },
  proofCol: {
    alignItems: 'center',
    flex: 1,
  },
  proofVal: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.primary,
    marginBottom: 2,
  },
  proofLabel: {
    fontSize: 11,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  proofDivider: {
    width: 1,
    height: 24,
    backgroundColor: '#E1ECE9',
  },
  valueCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E1ECE9',
    marginTop: 14,
    marginBottom: 20,
    shadowColor: '#1C675E',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  valueIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  valueText: {
    flex: 1,
    fontSize: 13.5,
    color: '#134B44',
    lineHeight: 19,
    fontWeight: '600',
  },
  sectionHeader: {
    marginBottom: 16,
  },
  sectionEyebrow: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    color: colors.primary,
    marginBottom: 4,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: -0.4,
  },
  cardsCol: {
    gap: 14,
    marginBottom: 22,
  },
  serviceCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E1ECE9',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  cardMediaWrap: {
    height: 125,
    width: '100%',
    position: 'relative',
  },
  cardImage: {
    width: '100%',
    height: '100%',
  },
  cardMediaTint: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(28, 103, 94, 0.1)',
  },
  cardBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
  },
  serviceIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  serviceCardTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primary,
    marginBottom: 2,
  },
  serviceCardCopy: {
    fontSize: 12,
    lineHeight: 17,
    color: colors.textSecondary,
  },
  promiseBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#F0FDF4',
    padding: 16,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#BBF7D0',
    marginBottom: 20,
  },
  promiseTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#166534',
    marginBottom: 2,
  },
  promiseDesc: {
    fontSize: 12,
    lineHeight: 17,
    color: '#365314',
  },
  existingRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  existingText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  existingLink: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
  },
  primaryCtaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.primary,
    paddingVertical: 16,
    borderRadius: 16,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.28,
    shadowRadius: 10,
    elevation: 4,
  },
  primaryCtaText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },
});
