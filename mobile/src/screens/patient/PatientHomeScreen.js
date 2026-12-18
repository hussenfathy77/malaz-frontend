import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl, Modal, Alert, Animated, Vibration } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { appointmentService } from '../../services/appointmentService';
import { toolkitService } from '../../services/toolkitService';

export const PatientHomeScreen = ({ onNavigate, onJoinCall }) => {
  const { user } = useAuth();
  const { t, isArabic } = useLanguage();
  const [nextAppointment, setNextAppointment] = useState(null);
  const [recentMoods, setRecentMoods] = useState([]);
  const [quickScore, setQuickScore] = useState(8);
  const [savingMood, setSavingMood] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [moodFeedbackModal, setMoodFeedbackModal] = useState(false);
  const [loggedMoodData, setLoggedMoodData] = useState(null);

  // Calm Breathing Exercise State
  const [breathingActive, setBreathingActive] = useState(false);
  const [breathPhase, setBreathPhase] = useState('inhale'); // 'inhale' | 'hold' | 'exhale'
  const [breathSecondsLeft, setBreathSecondsLeft] = useState(60);
  const breathScale = useRef(new Animated.Value(0.7)).current;
  const breathHaloScale = useRef(new Animated.Value(0.8)).current;

  useEffect(() => {
    if (!breathingActive) {
      breathScale.setValue(0.7);
      breathHaloScale.setValue(0.8);
      setBreathPhase('inhale');
      setBreathSecondsLeft(60);
      return;
    }

    const countdownInterval = setInterval(() => {
      setBreathSecondsLeft((prev) => {
        if (prev <= 1) {
          setBreathingActive(false);
          return 60;
        }
        return prev - 1;
      });
    }, 1000);

    let cancelled = false;
    const runCycle = () => {
      if (cancelled) return;
      setBreathPhase('inhale');
      Vibration.vibrate(15);
      Animated.parallel([
        Animated.timing(breathScale, { toValue: 1.35, duration: 4000, useNativeDriver: true }),
        Animated.timing(breathHaloScale, { toValue: 1.55, duration: 4000, useNativeDriver: true }),
      ]).start(({ finished }) => {
        if (!finished || cancelled) return;
        setBreathPhase('hold');
        setTimeout(() => {
          if (cancelled) return;
          setBreathPhase('exhale');
          Vibration.vibrate(10);
          Animated.parallel([
            Animated.timing(breathScale, { toValue: 0.7, duration: 4000, useNativeDriver: true }),
            Animated.timing(breathHaloScale, { toValue: 0.8, duration: 4000, useNativeDriver: true }),
          ]).start(({ finished: f2 }) => {
            if (f2 && !cancelled) runCycle();
          });
        }, 2000);
      });
    };
    runCycle();
    return () => {
      cancelled = true;
      clearInterval(countdownInterval);
      breathScale.stopAnimation();
      breathHaloScale.stopAnimation();
    };
  }, [breathingActive]);

  // Interactive Hero Affirmation State
  const heroScale = useRef(new Animated.Value(1)).current;
  const [affirmationIdx, setAffirmationIdx] = useState(0);

  const affirmations = isArabic
    ? [
        'خذ نفساً عميقاً..\nأنت تبلي بلاءً حسناً اليوم.',
        'خطوة صغيرة كل يوم\nتصنع فرقاً كبيراً في راحتك.',
        'مساحتك آمنة ومفتوحة لك\nمتى احتجت للهدوء والدعم.',
        'تذكّر أن ترفق بنفسك\nفراحتك النفسية أولوية.',
      ]
    : [
        'Take a gentle breath.\nYou are doing better than you think.',
        'One small step today\nbrings calm to your tomorrow.',
        'This is your safe space\nwhenever you need peace and support.',
        'Be kind to your mind.\nYour well-being always comes first.',
      ];

  const handleHeroPress = () => {
    Vibration.vibrate(10);
    Animated.sequence([
      Animated.spring(heroScale, { toValue: 0.96, useNativeDriver: true, speed: 30 }),
      Animated.spring(heroScale, { toValue: 1, useNativeDriver: true, friction: 4, tension: 80 }),
    ]).start();
    setAffirmationIdx((prev) => (prev + 1) % affirmations.length);
  };

  const getTimeGreeting = () => {
    const hour = new Date().getHours();
    if (isArabic) {
      if (hour < 12) return 'صباح الخير،';
      if (hour < 18) return 'مساء النور،';
      return 'مساء الخير،';
    }
    if (hour < 12) return 'Good morning,';
    if (hour < 18) return 'Good afternoon,';
    return 'Good evening,';
  };

  const loadData = async () => {
    try {
      const [appointments, moodsData] = await Promise.all([
        appointmentService.getMyAppointments().catch(() => []),
        toolkitService.getMoods().catch(() => []),
      ]);
      const upcoming = (appointments || []).find(a => a.status === 'CONFIRMED' || a.status === 'PENDING');
      setNextAppointment(upcoming || null);

      const moodList = Array.isArray(moodsData)
        ? moodsData
        : Array.isArray(moodsData?.trends)
        ? moodsData.trends
        : [];
      setRecentMoods(moodList.slice(0, 7).reverse());
    } catch (e) {
      console.warn('Error loading patient home data', e);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const getMoodFeedback = (score) => {
    if (score >= 8) {
      return {
        badge: t('moodBrightBadge'),
        title: t('moodBrightTitle'),
        description: t('moodBrightDesc'),
        bg: '#ECFDF5',
        border: '#A7F3D0',
        textColor: '#065F46',
        btnText: t('moodBrightBtn'),
      };
    } else if (score >= 6) {
      return {
        badge: t('moodBalancedBadge'),
        title: t('moodBalancedTitle'),
        description: t('moodBalancedDesc'),
        bg: '#F0FDF4',
        border: '#BBF7D0',
        textColor: '#166534',
        btnText: t('moodBalancedBtn'),
      };
    } else {
      return {
        badge: t('moodSupportBadge'),
        title: t('moodSupportTitle'),
        description: t('moodSupportDesc'),
        bg: '#E6F4F1',
        border: '#B8E0D8',
        textColor: '#0F5132',
        btnText: t('moodSupportBtn'),
      };
    }
  };

  const handleQuickMoodSave = async () => {
    setSavingMood(true);
    try {
      await toolkitService.addMood({ mood_score: quickScore, note: 'Logged from home screen' });
      setLoggedMoodData({
        score: quickScore,
        icon: moodIcons[quickScore] || 'emoticon-happy-outline',
      });
      setMoodFeedbackModal(true);
      loadData();
    } catch (err) {
      console.error(err);
      Alert.alert('Notice', 'Could not save your mood check-in. Please try again.');
    } finally {
      setSavingMood(false);
    }
  };

  const moodIcons = {
    2: 'emoticon-cry-outline',
    4: 'emoticon-sad-outline',
    6: 'emoticon-neutral-outline',
    8: 'emoticon-happy-outline',
    10: 'emoticon-excited-outline',
  };

  const firstName = user?.full_name ? user.full_name.split(' ')[0] : 'there';

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      >
      {/* Interactive Animated Hero Welcome Card */}
      <TouchableOpacity activeOpacity={0.95} onPress={handleHeroPress}>
        <Animated.View style={[styles.heroCard, { transform: [{ scale: heroScale }] }]}>
          <View style={styles.heroRow}>
            <View style={styles.heroIconWrap}>
              <Ionicons
                name={
                  new Date().getHours() < 12
                    ? 'sunny'
                    : new Date().getHours() < 18
                    ? 'partly-sunny'
                    : 'moon'
                }
                size={25}
                color={colors.primary}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.heroGreeting} numberOfLines={1}>
                {getTimeGreeting()} {firstName}
              </Text>
              <Text style={styles.heroQuote}>
                {affirmations[affirmationIdx]}
              </Text>
            </View>
          </View>
          <View style={styles.heroHintRow}>
            <Ionicons name="sparkles-outline" size={12} color={colors.primary} />
            <Text style={styles.heroHintText}>
              {isArabic ? 'اضغط لرسالة ملهمة جديدة' : 'Tap for a fresh thought'}
            </Text>
          </View>
        </Animated.View>
      </TouchableOpacity>

      {/* 1-Minute Calm Breathing Exercise */}
      <Card style={styles.breathCard}>
        <View style={styles.breathRow}>
          <Animated.View
            style={[
              styles.breathCircle,
              { transform: [{ scale: breathScale }] },
            ]}
          >
            <Ionicons name="water-outline" size={22} color={colors.primary} />
          </Animated.View>
          <View style={{ flex: 1 }}>
            <Text style={styles.breathTitle}>
              {isArabic ? 'تمرين تنفس هادئ (دقيقة واحدة)' : '1-Minute Calm Breath'}
            </Text>
            <Text style={styles.breathSub}>
              {breathingActive
                ? breathPhase === 'inhale'
                  ? isArabic ? 'شهيق ببطء... (4 ثوانٍ)' : 'Inhale slowly... (4s)'
                  : breathPhase === 'hold'
                  ? isArabic ? 'احبس النفس بلطف... (ثانيتين)' : 'Hold gently... (2s)'
                  : isArabic ? 'زفير بهدوء... (4 ثوانٍ)' : 'Exhale softly... (4s)'
                : isArabic
                ? 'خذ لحظة لتهدئة ذهنك وتنظيم تنفسك'
                : 'Take a mindful pause to calm your nervous system'}
            </Text>
          </View>
          <TouchableOpacity
            style={[styles.breathBtn, breathingActive && styles.breathBtnStop]}
            onPress={() => setBreathingActive((prev) => !prev)}
            activeOpacity={0.8}
          >
            <Text style={[styles.breathBtnText, breathingActive && { color: '#92400E' }]}>
              {breathingActive ? (isArabic ? 'إيقاف' : 'Stop') : (isArabic ? 'ابدأ' : 'Start')}
            </Text>
          </TouchableOpacity>
        </View>
      </Card>

      {/* Daily Reflection / Gratitude Prompt */}
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => onNavigate('journals')}
        style={styles.journalPromptCard}
      >
        <View style={styles.journalPromptIcon}>
          <Ionicons name="book-outline" size={20} color="#047857" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.journalPromptTag}>
            {isArabic ? 'سؤال اليوم السريع ✨' : 'Daily Reflection Prompt ✨'}
          </Text>
          <Text style={styles.journalPromptText}>
            {isArabic
              ? 'إيه حاجة واحدة بسيطة فرحتك أو ريّحتك النهاردة؟ اضغط للكتابة في يومياتك.'
              : 'What is one small thing that brought you peace today? Tap to write in your journal.'}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color="#047857" />
      </TouchableOpacity>

      {/* Quick Mood Log Card */}
      <Card style={styles.moodCard}>
        <View style={styles.cardHeaderRow}>
          <Text style={[styles.cardSectionTitle, { flex: 1, marginRight: 8 }]} numberOfLines={2}>
            {t('howFeelingToday')}
          </Text>
          <TouchableOpacity onPress={() => onNavigate('moods')} style={{ flexShrink: 0 }}>
            <Text style={styles.seeAllText}>{t('viewHistory')} →</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.moodSubtitle}>{t('moodSubtitle')}</Text>

        <View style={styles.moodScoreRow}>
          {[2, 4, 6, 8, 10].map((score) => {
            const isSelected = quickScore === score;
            return (
              <TouchableOpacity
                key={score}
                style={[styles.scoreBubble, isSelected && styles.scoreBubbleActive]}
                onPress={() => {
                  Vibration.vibrate(12);
                  setQuickScore(score);
                }}
                activeOpacity={0.7}
              >
                <MaterialCommunityIcons
                  name={moodIcons[score]}
                  size={28}
                  color={isSelected ? '#FFFFFF' : colors.primary}
                  style={{ marginBottom: 6 }}
                />
                <Text style={[styles.scoreNumber, isSelected && styles.scoreNumberActive]}>{score}/10</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Button
          title={savingMood ? t('saving') : t('logMoodCheckIn')}
          onPress={handleQuickMoodSave}
          loading={savingMood}
          size="sm"
          style={styles.saveMoodBtn}
        />

        {/* Mini 7-Day Mood Trend Bar */}
        {recentMoods.length > 0 && (
          <View style={styles.trendWrap}>
            <Text style={styles.trendTitle}>
              {isArabic ? 'تطور مزاجك مؤخراً' : 'Recent Mood Trend'}
            </Text>
            <View style={styles.trendBarsRow}>
              {recentMoods.map((m, i) => {
                const score = Number(m.mood_score) || 5;
                const barHeight = Math.max(12, (score / 10) * 44);
                const barColor = score >= 8 ? colors.primary : score >= 5 ? '#0D9488' : '#5EEAD4';
                return (
                  <View key={m.id || i} style={styles.trendBarCol}>
                    <View style={styles.trendBarTrack}>
                      <View style={[styles.trendBarFill, { height: barHeight, backgroundColor: barColor }]} />
                    </View>
                    <Text style={styles.trendBarLabel}>{score}</Text>
                  </View>
                );
              })}
            </View>
          </View>
        )}
      </Card>

      {/* Next Appointment Card */}
      {nextAppointment && (
        <Card style={styles.appointmentCard}>
          <View style={styles.aptHeader}>
            <Text style={styles.aptSectionTitle}>{t('upcomingConsultation')}</Text>
            <Badge status={nextAppointment.status} />
          </View>

          <View style={styles.aptBody}>
            <View style={styles.docAvatarCircle}>
              <Ionicons name="medical" size={24} color={colors.primary} />
            </View>
            <View style={styles.aptInfo}>
              <Text style={styles.docName}>
                {nextAppointment.doctor?.user?.full_name || 'Assigned Specialist'}
              </Text>
              <Text style={styles.docSpec}>
                {nextAppointment.doctor?.specialization || 'Clinical Mental Health'}
              </Text>
              <View style={styles.timeRow}>
                <Ionicons name="time-outline" size={14} color={colors.textSecondary} />
                <Text style={styles.timeText}>
                  {nextAppointment.date ? new Date(nextAppointment.date).toLocaleDateString() : 'Scheduled'} • {nextAppointment.start_time || 'Session'}
                </Text>
              </View>
            </View>
          </View>

          {nextAppointment.status === 'CONFIRMED' && nextAppointment.appointment_type !== 'OFFLINE' && (
            <Button
              title={t('joinCall')}
              icon={<Ionicons name="videocam-outline" size={18} color="#FFFFFF" />}
              onPress={() => (onJoinCall ? onJoinCall(nextAppointment) : onNavigate('appointments'))}
              size="md"
              style={styles.joinBtn}
            />
          )}
        </Card>
      )}

      {/* Section 1: Care & Consultations */}
      <Text style={styles.featuresHeading}>
        {isArabic ? 'الرعاية والاستشارات' : 'Care & Consultations'}
      </Text>
      <View style={styles.featureList}>
        {[
          {
            key: 'chatbot',
            icon: 'sparkles',
            title: t('careGuideBot'),
            desc: isArabic
              ? 'تحدث مع مرشد ملاذ لاكتشاف التخصص والطبيب الأنسب لحالتك'
              : 'Chat with Malaz Guide to discover the right specialization & specialist for you',
            tag: isArabic ? 'مساعد ذكي' : 'AI Guide',
          },
          {
            key: 'doctors',
            icon: 'people',
            title: t('tabSpecialists'),
            desc: isArabic
              ? 'تصفح الأطباء المعتمدين واحجز جلسة أونلاين أو حضورية بسهولة'
              : 'Browse verified specialists, compare rates, and book online or in-person',
            tag: isArabic ? 'معتمدون' : 'Verified',
          },
          {
            key: 'appointments',
            icon: 'calendar',
            title: t('consultationsTitle'),
            desc: isArabic
              ? 'تابع مواعيدك القادمة، انضم لمكالمات الفيديو، وراجع جلساتك السابقة'
              : 'Track upcoming sessions, join video calls, and review past consultations',
            tag: isArabic ? 'جلساتي' : 'Sessions',
          },
          {
            key: 'nearby-doctors',
            icon: 'map',
            title: t('nearbyDoctorsTitle'),
            desc: isArabic
              ? 'اعثر على أقرب العيادات النفسية لموقعك وافتح الاتجاهات عبر خرائط جوجل'
              : 'Find nearby clinics around your location with direct Google Maps directions',
            tag: isArabic ? 'خريطة' : 'Nearby',
          },
        ].map((item) => (
          <TouchableOpacity
            key={item.key}
            style={styles.featureRowCard}
            onPress={() => onNavigate(item.key)}
            activeOpacity={0.82}
          >
            <View style={styles.featureIconBox}>
              <Ionicons name={item.icon} size={24} color={colors.primary} />
            </View>
            <View style={styles.featureTextCol}>
              <View style={styles.featureTitleRow}>
                <Text style={styles.featureTitle}>{item.title}</Text>
                <View style={styles.featureTagPill}>
                  <Text style={styles.featureTagText}>{item.tag}</Text>
                </View>
              </View>
              <Text style={styles.featureDesc} numberOfLines={2}>
                {item.desc}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#2F6B60" />
          </TouchableOpacity>
        ))}
      </View>

      {/* Section 2: Wellness & Community */}
      <Text style={[styles.featuresHeading, { marginTop: 18 }]}>
        {isArabic ? 'الصحة النفسية والمجتمع' : 'Wellness & Community'}
      </Text>
      <View style={styles.featureList}>
        {[
          {
            key: 'journals',
            icon: 'book',
            title: t('tabJournals'),
            desc: isArabic
              ? 'مساحة خاصة وآمنة لكتابة يومياتك وأفكارك ومتابعة تطورك النفسي'
              : 'Private, safe space for daily reflections, gratitude, and personal growth',
            tag: isArabic ? 'خاص' : 'Private',
          },
          {
            key: 'circles',
            icon: 'chatbubbles',
            title: t('tabSafeCircles'),
            desc: isArabic
              ? 'انضم لدوائر دعم نفسي مُشرف عليها وتشارك التجارب في بيئة آمنة'
              : 'Join supervised peer-support groups and live discussions in a safe space',
            tag: isArabic ? 'مباشر' : 'Live',
          },
          {
            key: 'caregivers',
            icon: 'heart',
            title: t('caregiversTitle'),
            desc: isArabic
              ? 'أضف أفراد أسرتك أو المرافقين الموثوقين لمتابعة رحلة دعمك ورعايتك'
              : 'Connect trusted family members or caregivers to support your care journey',
            tag: isArabic ? 'دعم' : 'Support',
          },
        ].map((item) => (
          <TouchableOpacity
            key={item.key}
            style={styles.featureRowCard}
            onPress={() => onNavigate(item.key)}
            activeOpacity={0.82}
          >
            <View style={styles.featureIconBox}>
              <Ionicons name={item.icon} size={24} color={colors.primary} />
            </View>
            <View style={styles.featureTextCol}>
              <View style={styles.featureTitleRow}>
                <Text style={styles.featureTitle}>{item.title}</Text>
                <View style={styles.featureTagPill}>
                  <Text style={styles.featureTagText}>{item.tag}</Text>
                </View>
              </View>
              <Text style={styles.featureDesc} numberOfLines={2}>
                {item.desc}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#2F6B60" />
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>

      {/* Mood Check-In Feedback Modal */}
      <Modal visible={moodFeedbackModal} transparent animationType="fade">
        <View style={styles.feedbackOverlay}>
          <View style={styles.feedbackCard}>
            {loggedMoodData && (() => {
              const feedback = getMoodFeedback(loggedMoodData.score);
              return (
                <>
                  <View style={[styles.feedbackEmojiCircle, { backgroundColor: feedback.bg, borderColor: feedback.border }]}>
                    <MaterialCommunityIcons name={loggedMoodData.icon || 'emoticon-happy-outline'} size={40} color={colors.primary} />
                  </View>

                  <View style={[styles.feedbackBadge, { backgroundColor: feedback.bg, borderColor: feedback.border }]}>
                    <Text style={[styles.feedbackBadgeText, { color: feedback.textColor }]}>
                      {feedback.badge}
                    </Text>
                  </View>

                  <Text style={styles.feedbackScoreTitle}>
                    {t('moodScoreLabel')}: {loggedMoodData.score} / 10
                  </Text>

                  <Text style={styles.feedbackHeading}>{feedback.title}</Text>

                  <Text style={styles.feedbackParagraph}>{feedback.description}</Text>

                  <View style={styles.feedbackActionCol}>
                    <TouchableOpacity
                      style={[styles.feedbackCloseBtn, { backgroundColor: colors.primary }]}
                      onPress={() => setMoodFeedbackModal(false)}
                      activeOpacity={0.85}
                    >
                      <Text style={styles.feedbackCloseBtnText}>{feedback.btnText}</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.feedbackHistoryBtn}
                      onPress={() => {
                        setMoodFeedbackModal(false);
                        onNavigate('moods');
                      }}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.feedbackHistoryBtnText}>{t('viewDetailedHistory')}</Text>
                    </TouchableOpacity>
                  </View>
                </>
              );
            })()}
          </View>
        </View>
      </Modal>

      {/* Full-Screen Breathing Balloon Modal */}
      <Modal visible={breathingActive} transparent animationType="fade" onRequestClose={() => setBreathingActive(false)}>
        <View style={styles.balloonOverlay}>
          <View style={styles.balloonCard}>
            <Text style={styles.balloonTimer}>
              00:{String(breathSecondsLeft).padStart(2, '0')}
            </Text>
            <Text style={styles.balloonTitle}>
              {isArabic ? 'تنفس بهدوء مع البالونة' : 'Breathe With The Balloon'}
            </Text>

            <View style={styles.balloonStage}>
              <Animated.View
                style={[
                  styles.balloonHalo,
                  { transform: [{ scale: breathHaloScale }] },
                ]}
              />
              <Animated.View
                style={[
                  styles.balloonOrb,
                  { transform: [{ scale: breathScale }] },
                ]}
              >
                <Ionicons name="leaf" size={38} color="#FFFFFF" />
              </Animated.View>
            </View>

            <Text style={styles.balloonPhaseText}>
              {breathPhase === 'inhale'
                ? isArabic ? 'شهيق ببطء... (4 ثوانٍ)' : 'Inhale Slowly... (4s)'
                : breathPhase === 'hold'
                ? isArabic ? 'احبس النفس بلطف... (ثانيتين)' : 'Hold Gently... (2s)'
                : isArabic ? 'زفير بهدوء... (4 ثوانٍ)' : 'Exhale Softly... (4s)'}
            </Text>

            <TouchableOpacity
              style={styles.balloonCloseBtn}
              onPress={() => setBreathingActive(false)}
              activeOpacity={0.85}
            >
              <Text style={styles.balloonCloseText}>
                {isArabic ? 'إنهاء التمرين' : 'Finish Exercise'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  heroCard: {
    backgroundColor: '#E6F4F1',
    borderRadius: 22,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#B8DDD5',
    shadowColor: '#0F3D35',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.07,
    shadowRadius: 10,
    elevation: 2,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  heroIconWrap: {
    width: 52,
    height: 52,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#B8E0D8',
  },
  heroGreeting: {
    fontSize: 19,
    fontWeight: '800',
    color: '#0F3D35',
    marginBottom: 4,
  },
  heroQuote: {
    fontSize: 13,
    color: '#2F5E56',
    lineHeight: 19,
    fontWeight: '500',
  },
  heroHintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(15, 118, 110, 0.12)',
  },
  heroHintText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
  },
  breathCard: {
    padding: 14,
    marginBottom: 16,
    backgroundColor: '#F7FCFB',
    borderColor: '#D4EAE5',
  },
  breathRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  breathCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.primary,
  },
  breathTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.text,
  },
  breathSub: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  breathBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
  },
  breathBtnStop: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  breathBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  trendWrap: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  trendTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
    marginBottom: 8,
  },
  trendBarsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-around',
    height: 62,
  },
  trendBarCol: {
    alignItems: 'center',
    gap: 4,
  },
  trendBarTrack: {
    width: 14,
    height: 44,
    borderRadius: 7,
    backgroundColor: colors.surfaceElevated,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  trendBarFill: {
    width: '100%',
    borderRadius: 7,
  },
  trendBarLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  journalPromptCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: '#E6F4F1',
    borderRadius: 22,
    padding: 18,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: '#B8DDD5',
    shadowColor: '#0F3D35',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.07,
    shadowRadius: 10,
    elevation: 2,
  },
  journalPromptIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#B8E0D8',
  },
  journalPromptTag: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#0F3D35',
    marginBottom: 4,
  },
  journalPromptText: {
    fontSize: 13,
    color: '#2F5E56',
    lineHeight: 19,
  },
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  welcomeSection: {
    marginBottom: 20,
  },
  greeting: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.text,
    textAlign: 'left',
  },
  quote: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'left',
    marginTop: 6,
    lineHeight: 20,
  },
  moodCard: {
    marginBottom: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  cardSectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  seeAllText: {
    fontSize: 13,
    color: colors.primary,
    fontWeight: '600',
  },
  moodSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 14,
  },
  moodScoreRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  scoreBubble: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 13,
    paddingHorizontal: 6,
    borderRadius: 18,
    backgroundColor: '#EAF6F3',
    borderWidth: 1.5,
    borderColor: '#C2E3DC',
    marginHorizontal: 3,
  },
  scoreBubbleActive: {
    backgroundColor: colors.primary,
    borderColor: '#0F3D35',
    transform: [{ scale: 1.06 }],
    shadowColor: '#0F3D35',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 4,
  },
  scoreEmoji: {
    fontSize: 28,
    marginBottom: 5,
  },
  scoreNumber: {
    fontSize: 12,
    color: '#2F5E56',
    fontWeight: '700',
  },
  scoreNumberActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  saveMoodBtn: {
    alignSelf: 'stretch',
  },
  appointmentCard: {
    marginBottom: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.border,
  },
  aptHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  aptSectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  aptBody: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 14,
  },
  docAvatarCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  aptInfo: {
    flex: 1,
  },
  docName: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
  docSpec: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
    marginBottom: 4,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  timeText: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  joinBtn: {
    marginTop: 6,
  },
  featuresHeading: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 12,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'space-between',
  },
  gridItem: {
    width: '48%',
    backgroundColor: '#EAF6F3',
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#C2E3DC',
    shadowColor: '#0F3D35',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  gridIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#B8E0D8',
  },
  gridTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F3D35',
    marginBottom: 3,
  },
  gridDesc: {
    fontSize: 12,
    color: '#3B6E65',
    fontWeight: '500',
  },
  featureList: {
    gap: 12,
  },
  featureRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: '#EAF6F3',
    borderRadius: 20,
    padding: 15,
    borderWidth: 1,
    borderColor: '#C2E3DC',
    shadowColor: '#0F3D35',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
    elevation: 2,
  },
  featureIconBox: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#B8E0D8',
  },
  featureTextCol: {
    flex: 1,
  },
  featureTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  featureTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F3D35',
  },
  featureTagPill: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#B8E0D8',
  },
  featureTagText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.primary,
  },
  featureDesc: {
    fontSize: 12.5,
    color: '#2F5E56',
    lineHeight: 17,
  },
  feedbackOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  balloonOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 61, 53, 0.78)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  balloonCard: {
    width: '100%',
    backgroundColor: '#F2FAF8',
    borderRadius: 28,
    paddingVertical: 28,
    paddingHorizontal: 22,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#B8E0D8',
  },
  balloonTimer: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.primary,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 14,
    overflow: 'hidden',
    marginBottom: 8,
  },
  balloonTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: '#0F3D35',
    marginBottom: 10,
  },
  balloonStage: {
    width: '100%',
    height: 230,
    alignItems: 'center',
    justifyContent: 'center',
  },
  balloonHalo: {
    position: 'absolute',
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(15, 118, 110, 0.16)',
  },
  balloonOrb: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: '#A7F3D0',
    shadowColor: '#0F3D35',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 8,
  },
  balloonPhaseText: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F3D35',
    marginTop: 8,
    marginBottom: 22,
  },
  balloonCloseBtn: {
    width: '100%',
    backgroundColor: colors.primary,
    paddingVertical: 14,
    borderRadius: 18,
    alignItems: 'center',
  },
  balloonCloseText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  feedbackCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: colors.surface,
    borderRadius: 24,
    padding: 26,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  feedbackEmojiCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    marginBottom: 14,
  },
  feedbackEmojiLarge: {
    fontSize: 36,
  },
  feedbackBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 10,
  },
  feedbackBadgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  feedbackScoreTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textSecondary,
    marginBottom: 6,
  },
  feedbackHeading: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.text,
    textAlign: 'center',
    marginBottom: 8,
  },
  feedbackParagraph: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
    paddingHorizontal: 4,
  },
  feedbackActionCol: {
    width: '100%',
    gap: 10,
  },
  feedbackCloseBtn: {
    width: '100%',
    paddingVertical: 13,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  feedbackCloseBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  feedbackHistoryBtn: {
    width: '100%',
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  feedbackHistoryBtnText: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '700',
  },
});
