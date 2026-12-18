import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { doctorService } from '../../services/doctorService';
import { useLanguage } from '../../context/LanguageContext';

const CATEGORIES = {
  anxiety: {
    en: {
      label: 'Anxiety & Stress',
      specialization: 'Cognitive Behavioral Therapy (CBT) & Anxiety Care',
      keywords: ['anx', 'stress', 'panic', 'worry', 'overthink', 'nervous', 'fear', 'قلق', 'توتر', 'خوف', 'هلع', 'تفكير'],
      matchTerms: ['anxiety', 'cbt', 'cognitive', 'stress', 'psycholog', 'counsel'],
      advice: 'Talking with a specialist in Cognitive Behavioral Therapy (CBT) or Anxiety Care can help you build practical calming tools and manage racing thoughts.',
      tip: 'Quick grounding tip: Try the 5-4-3-2-1 method — notice 5 things you see, 4 you can touch, 3 you hear, 2 you smell, and 1 you taste.',
    },
    ar: {
      label: 'القلق والتوتر',
      specialization: 'العلاج المعرفي السلوكي (CBT) ورعاية القلق',
      keywords: ['anx', 'stress', 'panic', 'worry', 'overthink', 'nervous', 'fear', 'قلق', 'توتر', 'خوف', 'هلع', 'تفكير'],
      matchTerms: ['anxiety', 'cbt', 'cognitive', 'stress', 'psycholog', 'counsel'],
      advice: 'التواصل مع مختص في العلاج المعرفي السلوكي (CBT) أو رعاية القلق ممكن يساعدك تلاقي أدوات عملية للتهدئة وتنظيم الأفكار.',
      tip: 'نصيحة تهدئة سريعة: جرّب تمرين 5-4-3-2-1 — لاحظ 5 حاجات شايفها، 4 تقدر تلمسها، 3 سامعها، 2 شاممها، و1 متذوقها.',
    },
  },
  focus: {
    en: {
      label: 'Focus, Work & Study Pressure',
      specialization: 'Behavioral Coaching & Stress Management',
      keywords: ['focus', 'adhd', 'study', 'exam', 'procrastinat', 'distract', 'overwhelm', 'تركيز', 'مذاكرة', 'امتحان', 'تشتت', 'ضغط'],
      matchTerms: ['behavior', 'cbt', 'stress', 'coach', 'psycholog'],
      advice: 'A Behavioral Therapist or Stress Management specialist can help you break down overwhelm, improve focus, and build sustainable routines.',
      tip: 'Quick focus tip: Try the 10-minute rule — commit to just 10 minutes on one small task, then allow yourself a short guilt-free break.',
    },
    ar: {
      label: 'التركيز وضغط العمل والدراسة',
      specialization: 'العلاج السلوكي وإدارة الضغوط',
      keywords: ['focus', 'adhd', 'study', 'exam', 'procrastinat', 'distract', 'overwhelm', 'تركيز', 'مذاكرة', 'امتحان', 'تشتت', 'ضغط'],
      matchTerms: ['behavior', 'cbt', 'stress', 'coach', 'psycholog'],
      advice: 'مختص في العلاج السلوكي وإدارة الضغوط يقدر يساعدك تقلل التشتت وتبني روتين عملي ومريح للعمل أو الدراسة.',
      tip: 'نصيحة سريعة: جرّب قاعدة الـ 10 دقائق — ابدأ في مهمة صغيرة لمدة 10 دقائق فقط وبعدها خد راحة قصيرة.',
    },
  },
  mood: {
    en: {
      label: 'Low Mood & Burnout',
      specialization: 'Clinical Psychology & Mood Support',
      keywords: ['sad', 'depress', 'burnout', 'tired', 'empty', 'hopeless', 'cry', 'lonely', 'حزن', 'اكتئاب', 'إرهاق', 'تعب', 'فراغ', 'وحيد', 'شغف'],
      matchTerms: ['depress', 'mood', 'clinical', 'psychiatr', 'psycholog'],
      advice: 'A Clinical Psychologist or Psychiatrist specializing in mood support can offer a safe, structured space to help you regain balance and energy.',
    },
    ar: {
      label: 'انخفاض المزاج والإرهاق',
      specialization: 'علم النفس الإكلينيكي ودعم المزاج',
      keywords: ['sad', 'depress', 'burnout', 'tired', 'empty', 'hopeless', 'cry', 'lonely', 'حزن', 'اكتئاب', 'إرهاق', 'تعب', 'فراغ', 'وحيد', 'شغف'],
      matchTerms: ['depress', 'mood', 'clinical', 'psychiatr', 'psycholog'],
      advice: 'مختص في علم النفس الإكلينيكي أو الطب النفسي يقدر يوفّر لك مساحة آمنة ومنظمة تساعدك تستعيد توازنك وطاقتك تدريجياً.',
    },
  },
  sleep: {
    en: {
      label: 'Sleep & Insomnia',
      specialization: 'Sleep & Behavioral Therapy',
      keywords: ['sleep', 'insomnia', 'nightmare', 'awake', 'rest', 'نوم', 'أرق', 'كوابيس', 'سهر'],
      matchTerms: ['sleep', 'behavior', 'cbt', 'psychiatr', 'clinical'],
      advice: 'A specialist in Behavioral or Sleep Therapy can help you explore what is disrupting your rest and build healthier sleep routines.',
    },
    ar: {
      label: 'مشاكل النوم والأرق',
      specialization: 'العلاج السلوكي واضطرابات النوم',
      keywords: ['sleep', 'insomnia', 'nightmare', 'awake', 'rest', 'نوم', 'أرق', 'كوابيس', 'سهر'],
      matchTerms: ['sleep', 'behavior', 'cbt', 'psychiatr', 'clinical'],
      advice: 'مختص في العلاج السلوكي واضطرابات النوم يقدر يساعدك تفهم أسباب صعوبة النوم وتبني روتين نوم صحي ومريح.',
    },
  },
  relationships: {
    en: {
      label: 'Relationships & Family',
      specialization: 'Couples, Family & Interpersonal Counseling',
      keywords: ['family', 'marriage', 'partner', 'couple', 'relationship', 'work', 'conflict', 'علاقة', 'أسرة', 'زواج', 'شريك', 'أهل', 'شغل', 'عمل'],
      matchTerms: ['family', 'couple', 'marriage', 'relation', 'counsel', 'therap'],
      advice: 'A Family or Interpersonal Counselor can help you navigate communication challenges, boundaries, and relationship stress.',
    },
    ar: {
      label: 'العلاقات والأسرة',
      specialization: 'الإرشاد الأسري والعلاقات',
      keywords: ['family', 'marriage', 'partner', 'couple', 'relationship', 'work', 'conflict', 'علاقة', 'أسرة', 'زواج', 'شريك', 'أهل', 'شغل', 'عمل'],
      matchTerms: ['family', 'couple', 'marriage', 'relation', 'counsel', 'therap'],
      advice: 'مختص في الإرشاد الأسري والعلاقات يقدر يساعدك تتعامل مع تحديات التواصل والحدود الصحية وضغوط العلاقات.',
    },
  },
  trauma: {
    en: {
      label: 'Past Difficult Events',
      specialization: 'Trauma-Informed Therapy',
      keywords: ['trauma', 'ptsd', 'flashback', 'abuse', 'loss', 'grief', 'accident', 'صدمة', 'فقد', 'حادث', 'ذكريات'],
      matchTerms: ['trauma', 'ptsd', 'clinical', 'psycholog', 'therap'],
      advice: 'A Trauma-Informed Therapist can support you gently at your own pace in processing difficult experiences safely.',
    },
    ar: {
      label: 'مواقف صعبة أو صدمات سابقة',
      specialization: 'العلاج النفسي للصدمات',
      keywords: ['trauma', 'ptsd', 'flashback', 'abuse', 'loss', 'grief', 'accident', 'صدمة', 'فقد', 'حادث', 'ذكريات'],
      matchTerms: ['trauma', 'ptsd', 'clinical', 'psycholog', 'therap'],
      advice: 'مختص في العلاج النفسي للصدمات يقدر يدعمك بلطف وبالوتيرة اللي تناسبك للتعامل مع التجارب الصعبة بأمان.',
    },
  },
  general: {
    en: {
      label: 'General Support',
      specialization: 'General Mental Health Counseling',
      keywords: [],
      matchTerms: ['general', 'counsel', 'psycholog', 'therap', 'mental'],
      advice: 'Starting with a General Mental Health Counselor is a great first step—they can listen openly and help guide your next steps.',
    },
    ar: {
      label: 'دعم نفسي عام',
      specialization: 'الإرشاد النفسي العام',
      keywords: [],
      matchTerms: ['general', 'counsel', 'psycholog', 'therap', 'mental'],
      advice: 'البدء مع مختص إرشاد نفسي عام خطوة ممتازة—هيسمعك باهتمام ويساعدك تحدد الخطوة المناسبة ليك.',
    },
  },
};

const CRISIS_KEYWORDS = [
  'suicide', 'kill myself', 'end my life', 'self harm', 'hurt myself', 'want to die',
  'انتحار', 'أقتل نفسي', 'أموت', 'أؤذي نفسي', 'أنهي حياتي',
];

export const ChatbotScreen = ({ onBack, onNavigateToDoctors }) => {
  const { language, isArabic } = useLanguage();
  const scrollRef = useRef(null);

  const [step, setStep] = useState(0); // 0: concern, 1: duration, 2: impact, 3: recommendation
  const [selectedCategory, setSelectedCategory] = useState('general');
  const [inputText, setInputText] = useState('');
  const [allDoctors, setAllDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(false);
  const [messages, setMessages] = useState([]);

  const initConversation = (lang) => {
    const ar = lang === 'ar';
    setStep(0);
    setSelectedCategory('general');
    setMessages([
      {
        id: 'welcome-1',
        sender: 'bot',
        text: ar
          ? 'أهلاً بيك في مرشد ملاذ الذكي 🌿\nأنا هنا أسمعك وأسألك كام سؤال بسيط عشان أساعدك تختار التخصص والطبيب المناسب ليك — بدون أي تشخيص طبي.'
          : 'Welcome to Malaz Care Guide 🌿\nI am here to listen and ask a few gentle questions to suggest the right specialization and specialist for you — without making any medical diagnosis.',
      },
      {
        id: 'welcome-2',
        sender: 'bot',
        text: ar
          ? 'إيه أكتر حاجة حاسس بيها أو شاغلة بالك الفترة دي؟ تقدر تختار من الاختيارات أو تكتب بحريتك.'
          : 'What has been on your mind or affecting you most lately? You can pick an option below or type in your own words.',
      },
    ]);
  };

  useEffect(() => {
    initConversation(language);
  }, [language]);

  useEffect(() => {
    setLoadingDoctors(true);
    doctorService
      .getDoctors()
      .then((docs) => setAllDoctors(Array.isArray(docs) ? docs : []))
      .catch(() => setAllDoctors([]))
      .finally(() => setLoadingDoctors(false));
  }, []);

  const scrollToBottom = () => {
    setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 100);
  };

  const detectCategory = (text) => {
    const lower = text.toLowerCase();
    for (const [key, cat] of Object.entries(CATEGORIES)) {
      if (key === 'general') continue;
      if (cat.en.keywords.some((kw) => lower.includes(kw))) {
        return key;
      }
    }
    return 'general';
  };

  const isCrisisMessage = (text) => {
    const lower = text.toLowerCase();
    return CRISIS_KEYWORDS.some((kw) => lower.includes(kw));
  };

  const findMatchingDoctors = (catKey) => {
    if (!allDoctors || allDoctors.length === 0) return [];
    const terms = CATEGORIES[catKey]?.en?.matchTerms || [];
    const matched = allDoctors.filter((doc) => {
      const spec = (doc.specialization || '').toLowerCase();
      const bio = (doc.bio || '').toLowerCase();
      return terms.some((term) => spec.includes(term) || bio.includes(term));
    });
    if (matched.length > 0) return matched.slice(0, 3);
    return allDoctors.slice(0, 3);
  };

  const handleUserReply = (text, forcedCategory = null) => {
    const trimmed = text.trim();
    if (!trimmed) return;

    const userMsg = { id: `u-${Date.now()}`, sender: 'user', text: trimmed };
    const newMessages = [...messages, userMsg];

    if (isCrisisMessage(trimmed)) {
      newMessages.push({
        id: `b-crisis-${Date.now()}`,
        sender: 'bot',
        isCrisis: true,
        text: isArabic
          ? 'أنا مقدّر جداً إنك شاركت ده. سلامتك أهم حاجة دلوقتي 🤍\nلو بتمر بلحظة صعبة أو عندك أفكار لإيذاء نفسك، من فضلك تواصل فوراً مع أقرب خدمة طوارئ أو خط مساندة نفسية في بلدك، أو احجز جلسة عاجلة مع مختص.'
          : 'Thank you for sharing this. Your safety matters most right now 🤍\nIf you are in immediate distress or thinking about harming yourself, please reach out to your local emergency or crisis helpline right away, or connect with a trusted specialist immediately.',
      });
      setMessages(newMessages);
      setInputText('');
      scrollToBottom();
      return;
    }

    if (step === 0) {
      const cat = forcedCategory || detectCategory(trimmed);
      setSelectedCategory(cat);
      newMessages.push({
        id: `b-step1-${Date.now()}`,
        sender: 'bot',
        text: isArabic
          ? 'شكراً لمشاركتك ده معايا. عشان أقدر أقترحلك التخصص الأنسب: بقالك قد إيه حاسس بالشعور ده تقريباً؟'
          : 'Thank you for sharing that with me. To help suggest the best-fit specialist: roughly how long have you been experiencing this?',
      });
      setStep(1);
    } else if (step === 1) {
      newMessages.push({
        id: `b-step2-${Date.now()}`,
        sender: 'bot',
        text: isArabic
          ? 'فهمتك. وسؤال أخير: الشعور ده مأثر قد إيه على يومك أو نومك أو شغلك/دراستك؟'
          : 'I hear you. One last question: how much is this affecting your daily routine, sleep, or work/studies?',
      });
      setStep(2);
    } else if (step === 2) {
      const catInfo = CATEGORIES[selectedCategory]?.[isArabic ? 'ar' : 'en'] || CATEGORIES.general[isArabic ? 'ar' : 'en'];
      const recommendedDocs = findMatchingDoctors(selectedCategory);

      const tipLine = catInfo.tip ? `\n\n• ${isArabic ? 'نصيحة سريعة لحد ميعادك:' : 'Gentle tip in the meantime:'} ${catInfo.tip}` : '';
      newMessages.push({
        id: `b-rec-${Date.now()}`,
        sender: 'bot',
        text: isArabic
          ? `شكراً لوقتك وصراحتك 🌿\n\nبناءً على اللي شاركته (وده اقتراح إرشادي فقط وليس تشخيصاً طبياً):\n\n• التخصص المقترح: ${catInfo.specialization}\n• ليه التخصص ده؟ ${catInfo.advice}${tipLine}`
          : `Thank you for opening up 🌿\n\nBased on what you shared (this is a supportive suggestion only, not a medical diagnosis):\n\n• Suggested Specialization: ${catInfo.specialization}\n• Why this helps: ${catInfo.advice}${tipLine}`,
        recommendedDoctors: recommendedDocs,
      });
      setStep(3);
    } else {
      // Handle helpful follow-up FAQs or new topics
      const lower = trimmed.toLowerCase();
      if (lower.includes('first session') || lower.includes('أول جلسة')) {
        newMessages.push({
          id: `b-faq1-${Date.now()}`,
          sender: 'bot',
          text: isArabic
            ? 'في أول جلسة، الطبيب بيسمعك بهدوء ويسألك عن اللي بتمر بيه وأهدافك، من غير أي ضغط أو أحكام. تقدر تتكلم بالوتيرة اللي تريحك تماماً 🌿'
            : 'In your first session, the specialist simply listens warmly, asks about what brought you in and your goals, with zero pressure or judgment. You set the pace 🌿',
        });
      } else if (lower.includes('online') || lower.includes('in-person') || lower.includes('أونلاين') || lower.includes('حضوري')) {
        newMessages.push({
          id: `b-faq2-${Date.now()}`,
          sender: 'bot',
          text: isArabic
            ? 'الجلسات الأونلاين (فيديو) ممتازة للراحة والخصوصية من البيت، أما الجلسات الحضورية في العيادة فمناسبة لو بتفضل التواصل المباشر وجهاً لوجه — والاتنين متاحين على ملاذ!'
            : 'Online video sessions are great for comfort and privacy from home, while in-person clinic visits are ideal if you prefer face-to-face connection — both are available on Malaz!',
        });
      } else {
        const cat = detectCategory(trimmed);
        const catInfo = CATEGORIES[cat]?.[isArabic ? 'ar' : 'en'] || CATEGORIES.general[isArabic ? 'ar' : 'en'];
        const recommendedDocs = findMatchingDoctors(cat);
        newMessages.push({
          id: `b-extra-${Date.now()}`,
          sender: 'bot',
          text: isArabic
            ? `فهمت قصدك. ممكن كمان يفيدك تخصص: ${catInfo.specialization}.\n${catInfo.advice}`
            : `I understand. You might also find it helpful to connect with a specialist in: ${catInfo.specialization}.\n${catInfo.advice}`,
          recommendedDoctors: recommendedDocs,
        });
      }
    }

    setMessages(newMessages);
    setInputText('');
    scrollToBottom();
  };

  const quickOptions = (() => {
    if (step === 0) {
      return isArabic
        ? [
            { label: 'قلق وتوتر / تفكير زائد', cat: 'anxiety' },
            { label: 'حزن / إرهاق نفسي', cat: 'mood' },
            { label: 'مشاكل النوم والأرق', cat: 'sleep' },
            { label: 'علاقات / أسرة / عمل', cat: 'relationships' },
            { label: 'مواقف صعبة سابقة', cat: 'trauma' },
            { label: 'مش متأكد / محتاج أتكلم', cat: 'general' },
          ]
        : [
            { label: 'Anxiety & Overthinking', cat: 'anxiety' },
            { label: 'Low Mood & Burnout', cat: 'mood' },
            { label: 'Sleep & Insomnia', cat: 'sleep' },
            { label: 'Relationships & Family', cat: 'relationships' },
            { label: 'Past Difficult Events', cat: 'trauma' },
            { label: 'Not sure / Just want to talk', cat: 'general' },
          ];
    }
    if (step === 1) {
      return isArabic
        ? [
            { label: 'أقل من أسبوعين' },
            { label: 'من أسبوعين لشهرين' },
            { label: 'أكتر من شهرين' },
          ]
        : [
            { label: 'Less than 2 weeks' },
            { label: '2 weeks to 2 months' },
            { label: 'More than 2 months' },
          ];
    }
    if (step === 2) {
      return isArabic
        ? [
            { label: 'تأثير بسيط' },
            { label: 'تأثير متوسط' },
            { label: 'تأثير كبير على يومي' },
          ]
        : [
            { label: 'Mild impact' },
            { label: 'Moderate impact' },
            { label: 'Significant daily impact' },
          ];
    }
    if (step === 3) {
      return isArabic
        ? [
            { label: 'إيه اللي بيحصل في أول جلسة؟' },
            { label: 'الفرق بين الأونلاين والحضوري؟' },
          ]
        : [
            { label: 'What happens in a first session?' },
            { label: 'Online vs In-Person sessions?' },
          ];
    }
    return [];
  })();

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={90}
    >
      {/* Top Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={20} color={colors.text} />
        </TouchableOpacity>
        <View style={styles.topTitleCol}>
          <Text style={styles.topTitle}>
            {isArabic ? 'مرشد ملاذ الذكي' : 'Malaz Care Guide'}
          </Text>
          <Text style={styles.topSub}>
            {isArabic ? 'اقتراح التخصص والطبيب المناسب' : 'Specialist & Care Recommendation'}
          </Text>
        </View>
        <TouchableOpacity
          onPress={() => initConversation(language)}
          style={styles.resetBtn}
          activeOpacity={0.7}
        >
          <Ionicons name="refresh" size={18} color={colors.primary} />
        </TouchableOpacity>
      </View>

      {/* Non-Diagnosis Disclaimer */}
      <View style={styles.disclaimerBar}>
        <View style={styles.disclaimerIconCircle}>
          <Ionicons name="shield-checkmark-outline" size={14} color={colors.primary} />
        </View>
        <Text style={styles.disclaimerText}>
          {isArabic
            ? 'إرشاد داعم فقط وليس تشخيصاً طبياً. للتشخيص والعلاج يرجى استشارة طبيب مختص.'
            : 'Supportive guidance only — not a medical diagnosis. Please consult a licensed specialist for clinical care.'}
        </Text>
      </View>

      {/* Chat Messages */}
      <ScrollView
        ref={scrollRef}
        style={styles.chatScroll}
        contentContainerStyle={styles.chatContent}
        showsVerticalScrollIndicator={false}
      >
        {messages.map((msg) => {
          const isBot = msg.sender === 'bot';
          return (
            <View key={msg.id} style={styles.msgGroup}>
              <View
                style={[
                  styles.bubble,
                  isBot ? styles.botBubble : styles.userBubble,
                  msg.isCrisis && styles.crisisBubble,
                ]}
              >
                {isBot && (
                  <View style={styles.botBadgeRow}>
                    <Ionicons
                      name={msg.isCrisis ? 'heart' : 'sparkles'}
                      size={13}
                      color={msg.isCrisis ? '#DC2626' : colors.primary}
                    />
                    <Text style={[styles.botLabel, msg.isCrisis && { color: '#DC2626' }]}>
                      {isArabic ? 'مرشد ملاذ' : 'Malaz Guide'}
                    </Text>
                  </View>
                )}
                <Text style={[styles.bubbleText, !isBot && styles.userBubbleText]}>
                  {msg.text}
                </Text>
              </View>

              {/* Recommended Doctors Cards */}
              {msg.recommendedDoctors && msg.recommendedDoctors.length > 0 && (
                <View style={styles.recSection}>
                  <Text style={styles.recHeading}>
                    {isArabic ? 'أطباء مقترحون لك في ملاذ:' : 'Recommended Verified Specialists:'}
                  </Text>
                  {loadingDoctors ? (
                    <ActivityIndicator color={colors.primary} style={{ marginVertical: 10 }} />
                  ) : (
                    msg.recommendedDoctors.map((doc) => (
                      <Card key={doc.id} style={styles.docCard}>
                        <View style={styles.docRow}>
                          <View style={styles.docAvatar}>
                            <Ionicons name="medkit" size={20} color={colors.primary} />
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text style={styles.docName}>
                              {doc.user?.full_name || 'Specialist'}
                            </Text>
                            <Text style={styles.docSpec}>{doc.specialization}</Text>
                            <Text style={styles.docMeta}>
                              ${doc.session_price} / {isArabic ? 'جلسة' : 'session'}
                              {doc.avg_rating ? `  •  ⭐ ${Number(doc.avg_rating).toFixed(1)}` : ''}
                            </Text>
                          </View>
                        </View>
                        <Button
                          title={isArabic ? 'عرض وحجز موعد' : 'View & Book Session'}
                          size="sm"
                          onPress={() => onNavigateToDoctors && onNavigateToDoctors()}
                          style={{ marginTop: 10 }}
                        />
                      </Card>
                    ))
                  )}
                </View>
              )}
            </View>
          );
        })}

        {/* Quick Reply Chips */}
        {quickOptions.length > 0 && (
          <View style={styles.chipsWrap}>
            {quickOptions.map((opt, idx) => (
              <TouchableOpacity
                key={idx}
                style={styles.chip}
                activeOpacity={0.75}
                onPress={() => handleUserReply(opt.label, opt.cat || null)}
              >
                <Text style={styles.chipText}>{opt.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {step === 3 && (
          <View style={styles.restartWrap}>
            <Button
              title={isArabic ? 'بدء محادثة جديدة' : 'Start New Check-in'}
              variant="outline"
              size="sm"
              icon={<Ionicons name="refresh-outline" size={16} color={colors.primary} />}
              onPress={() => initConversation(language)}
            />
          </View>
        )}
      </ScrollView>

      {/* Bottom Input Bar */}
      <View style={styles.inputBar}>
        <TextInput
          style={styles.textInput}
          value={inputText}
          onChangeText={setInputText}
          placeholder={isArabic ? 'اكتب اللي حاسس بيه هنا...' : 'Type how you feel here...'}
          placeholderTextColor={colors.textMuted}
          onSubmitEditing={() => handleUserReply(inputText)}
          returnKeyType="send"
        />
        <TouchableOpacity
          style={[styles.sendBtn, !inputText.trim() && { opacity: 0.5 }]}
          disabled={!inputText.trim()}
          onPress={() => handleUserReply(inputText)}
        >
          <Ionicons name="send" size={18} color="#FFFFFF" />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: 12,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  topTitleCol: {
    flex: 1,
  },
  topTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
  },
  topSub: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  resetBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disclaimerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#EDF7F5',
    marginHorizontal: 14,
    marginTop: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#C5E4DD',
  },
  disclaimerIconCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#C5E4DD',
  },
  disclaimerText: {
    flex: 1,
    fontSize: 11.5,
    color: '#1E4D45',
    fontWeight: '600',
    lineHeight: 16,
  },
  chatScroll: {
    flex: 1,
  },
  chatContent: {
    padding: 16,
    paddingBottom: 24,
  },
  msgGroup: {
    marginBottom: 12,
  },
  bubble: {
    maxWidth: '86%',
    borderRadius: 16,
    padding: 13,
  },
  botBubble: {
    alignSelf: 'flex-start',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderTopLeftRadius: 4,
  },
  userBubble: {
    alignSelf: 'flex-end',
    backgroundColor: colors.primary,
    borderTopRightRadius: 4,
  },
  crisisBubble: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  botBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 5,
  },
  botLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
  },
  bubbleText: {
    fontSize: 14,
    color: colors.text,
    lineHeight: 20,
  },
  userBubbleText: {
    color: '#FFFFFF',
    fontWeight: '500',
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 6,
    marginBottom: 12,
  },
  chip: {
    backgroundColor: colors.primaryMuted,
    borderWidth: 1,
    borderColor: colors.primary,
    paddingVertical: 8,
    paddingHorizontal: 13,
    borderRadius: 20,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.primary,
  },
  recSection: {
    marginTop: 10,
    gap: 8,
  },
  recHeading: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.text,
    marginBottom: 4,
  },
  docCard: {
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  docRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  docAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  docName: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.text,
  },
  docSpec: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.primary,
    marginTop: 2,
  },
  docMeta: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 3,
  },
  restartWrap: {
    alignItems: 'center',
    marginTop: 10,
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: 10,
  },
  textInput: {
    flex: 1,
    backgroundColor: colors.surfaceElevated,
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
