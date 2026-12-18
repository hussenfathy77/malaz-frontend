import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const LANGUAGE_KEY = '@malaz_app_language';

const translations = {
  en: {
    // Common
    appName: 'Malaz',
    languageName: 'العربية',
    switchLanguage: 'Switch to Arabic',
    cancel: 'Cancel',
    save: 'Save',
    close: 'Close',
    loading: 'Loading...',
    error: 'Error',
    success: 'Success',
    search: 'Search',

    // Roles
    rolePatient: 'Patient',
    roleDoctor: 'Doctor',
    roleCaregiver: 'Caregiver',
    roleAdmin: 'Admin',

    // BottomBar
    tabHome: 'Home',
    tabSpecialists: 'Specialists',
    tabJournals: 'Journals',
    tabCircles: 'Circles',
    tabProfile: 'Profile',
    tabOverview: 'Overview',
    tabAppointments: 'Appointments',
    tabPatients: 'Patients',
    tabSchedule: 'Schedule',
    tabCareHub: 'Care Hub',
    tabAdminHub: 'Admin Hub',

    // Header
    careDashboard: 'Care Dashboard',

    // Admin Hub
    adminTitle: 'Administration Hub',
    adminSubtitle: 'Supervise clinical licenses, platform user statuses, and community circles compliance',
    pendingDoctors: 'Pending Doctors',
    platformAccounts: 'Platform Accounts',
    apiHealth: 'API Health',
    active: 'Active',
    tabDoctorApprovals: 'Doctor Approvals',
    tabUserDirectory: 'User Directory',
    tabSafeCircles: 'Safe Circles',
    verificationQueue: 'Specialist Verification Queue',
    loadingQueue: 'Loading verification queue...',
    queueClear: 'Queue Clear',
    queueClearDesc: 'All clinical practitioners have been certified.',
    reviewDoctorDetails: 'Review Details & Certificate',
    doctorReviewTitle: 'Doctor Application Review',
    doctorInfo: 'Doctor Information',
    fullName: 'Full Name',
    email: 'Email',
    specialization: 'Specialization',
    sessionPrice: 'Session Price',
    bio: 'Bio & Experience',
    clinicAddress: 'Clinic Address',
    gpsCoordinates: 'GPS Coordinates',
    accountStatus: 'Account Status',
    registeredOn: 'Registered On',
    notProvided: 'Not provided',
    uploadedCertificate: 'Uploaded Certificate / License',
    openCertificate: 'Open Full Certificate',
    noCertificate: 'No certificate uploaded yet',
    approveAndVerify: 'Approve & Verify Doctor',
    rejectAndSuspend: 'Reject & Suspend',
    rejectConfirmTitle: 'Reject Doctor Application',
    rejectConfirmMsg: 'Are you sure you want to suspend this doctor account?',
    doctorVerifiedTitle: 'Practitioner Verified',
    doctorVerifiedMsg: 'The doctor credentials have been certified successfully.',
    doctorRejectedTitle: 'Application Rejected',
    doctorRejectedMsg: 'The doctor account has been suspended.',
    tapToReview: 'Tap to review full details & certificate',

    // Admin Users & Safe Circles
    searchUsersPlaceholder: 'Search by name or email...',
    registeredUsers: 'Registered Platform Users',
    loadingUsers: 'Loading users...',
    noUsersFound: 'No Users Found',
    noUsersDesc: 'No accounts match your search filter.',
    roleLabel: 'Role',
    suspendAccount: 'Suspend Account',
    reactivateAccount: 'Reactivate Account',
    activeCircles: 'Active Community Circles',
    loadingCircles: 'Loading circles...',
    noSafeCircles: 'No Safe Circles',
    noSafeCirclesDesc: 'No community discussion circles have been created yet.',
    supportCircle: 'Support circle',
    membersLabel: 'Members',
    openChat: 'Open Chat',
    deleteLabel: 'Delete',
    circleParticipants: 'Circle Participants',
    moderationHub: 'Moderation Hub',
    loadingParticipants: 'Loading circle participants...',
    noMembersYet: 'No Members Yet',
    noMembersDesc: 'No participants have joined this circle.',

    // Patient Home
    welcomePrefix: 'Welcome,',
    patientQuote: '"Your mental health is a priority. Take a breath and invest in your well-being today."',
    howFeelingToday: 'How are you feeling today?',
    viewHistory: 'View History',
    moodSubtitle: 'Select your current mood score to track your progress',
    saving: 'Saving...',
    logMoodCheckIn: 'Log Mood Check-In',
    upcomingConsultation: 'Upcoming Consultation',
    joinCall: 'Join Call',
    careToolsCommunity: 'Care Tools & Community',
    careGuideBot: 'Care Guide Bot',
    careGuideBotDesc: 'Find the right specialist',
    specialistsDesc: 'Book verified doctors',
    consultationsTitle: 'Consultations',
    consultationsDesc: 'My sessions & appointments',
    journalsDesc: 'Daily reflections & notes',
    safeCirclesDesc: 'Peer support groups',
    caregiversTitle: 'Caregivers',
    caregiversDesc: 'Trusted support contacts',
    nearbyDoctorsTitle: 'Nearby Clinics',
    nearbyDoctorsDesc: 'Find doctors near you',

    // Profile
    preferencesSecurity: 'Preferences & Security',
    personalDetailsSub: 'Name, clinical bio, rates',
    editDoctorProfile: 'Edit Doctor Profile',
    editPersonalProfile: 'Edit Personal Profile',
    editProfile: 'Edit Profile',
    securityPassword: 'Security & Password',
    notifications: 'Notifications',
    languageSetting: 'App Language',
    helpSupport: 'Help & Support',
    signOut: 'Sign Out',
    deleteAccount: 'Delete Account',

    // Patient Home Mood Feedback
    moodBrightBadge: 'Bright & Uplifting Day 🌟',
    moodBrightTitle: 'Positive Energy & Joy!',
    moodBrightDesc: 'We are so glad you are feeling calm and optimistic today! Enjoy every moment and celebrate your positive energy.',
    moodBrightBtn: 'Keep Shining ✨',
    moodBalancedBadge: 'Balanced & Steady 🙂',
    moodBalancedTitle: 'A Calm & Grounded Day',
    moodBalancedDesc: 'Inner balance and peace are wonderful steps forward. Keep moving through your day gently and take good care of yourself.',
    moodBalancedBtn: 'Great, Thank You 🌿',
    moodSupportBadge: 'We Are Here For You 🤍',
    moodSupportTitle: 'It Is Okay — Every Day Is a Fresh Start',
    moodSupportDesc: 'It is completely normal to go through tough or stressful moments. Take a deep breath, give yourself some rest, and remember our specialists at Malaz are always here to support you.',
    moodSupportBtn: 'Thank You 🤍',
    moodScoreLabel: 'Mood Score',
    viewDetailedHistory: 'View Detailed History →',
  },
  ar: {
    // Common
    appName: 'ملاذ',
    languageName: 'English',
    switchLanguage: 'التبديل إلى الإنجليزية',
    cancel: 'إلغاء',
    save: 'حفظ',
    close: 'إغلاق',
    loading: 'جاري التحميل...',
    error: 'خطأ',
    success: 'تم بنجاح',
    search: 'بحث',

    // Roles
    rolePatient: 'مريض',
    roleDoctor: 'طبيب مختص',
    roleCaregiver: 'مرافق',
    roleAdmin: 'إدارة',

    // BottomBar
    tabHome: 'الرئيسية',
    tabSpecialists: 'الأطباء',
    tabJournals: 'اليوميات',
    tabCircles: 'الدوائر',
    tabProfile: 'حسابي',
    tabOverview: 'نظرة عامة',
    tabAppointments: 'المواعيد',
    tabPatients: 'المرضى',
    tabSchedule: 'الجدول',
    tabCareHub: 'الرعاية',
    tabAdminHub: 'الإدارة',

    // Header
    careDashboard: 'لوحة الرعاية',

    // Admin Hub
    adminTitle: 'لوحة تحكم الإدارة',
    adminSubtitle: 'مراجعة شهادات الأطباء، إدارة حسابات المستخدمين، والإشراف على دوائر الدعم',
    pendingDoctors: 'أطباء قيد المراجعة',
    platformAccounts: 'حسابات المنصة',
    apiHealth: 'حالة النظام',
    active: 'نشط',
    tabDoctorApprovals: 'اعتماد الأطباء',
    tabUserDirectory: 'المستخدمون',
    tabSafeCircles: 'دوائر الدعم',
    verificationQueue: 'قائمة مراجعة الأطباء الجدد',
    loadingQueue: 'جاري تحميل قائمة الأطباء...',
    queueClear: 'لا توجد طلبات معلقة',
    queueClearDesc: 'تمت مراجعة واعتماد جميع الأطباء.',
    reviewDoctorDetails: 'مراجعة البيانات والشهادة',
    doctorReviewTitle: 'مراجعة طلب الطبيب',
    doctorInfo: 'بيانات الطبيب',
    fullName: 'الاسم الكامل',
    email: 'البريد الإلكتروني',
    specialization: 'التخصص',
    sessionPrice: 'سعر الجلسة',
    bio: 'النبذة والخبرة',
    clinicAddress: 'عنوان العيادة',
    gpsCoordinates: 'إحداثيات الموقع',
    accountStatus: 'حالة الحساب',
    registeredOn: 'تاريخ التسجيل',
    notProvided: 'غير محدد',
    uploadedCertificate: 'الشهادة / الترخيص المرفوع',
    openCertificate: 'فتح الشهادة بالكامل',
    noCertificate: 'لم يتم رفع شهادة بعد',
    approveAndVerify: 'قبول واعتماد الطبيب',
    rejectAndSuspend: 'رفض وتعليق الحساب',
    rejectConfirmTitle: 'رفض طلب الطبيب',
    rejectConfirmMsg: 'هل أنت متأكد من تعليق حساب هذا الطبيب؟',
    doctorVerifiedTitle: 'تم اعتماد الطبيب',
    doctorVerifiedMsg: 'تم توثيق بيانات وشهادة الطبيب بنجاح.',
    doctorRejectedTitle: 'تم رفض الطلب',
    doctorRejectedMsg: 'تم تعليق حساب الطبيب بنجاح.',
    tapToReview: 'اضغط لعرض كل البيانات والشهادة',

    // Admin Users & Safe Circles
    searchUsersPlaceholder: 'ابحث بالاسم أو البريد الإلكتروني...',
    registeredUsers: 'مستخدمو المنصة المسجلون',
    loadingUsers: 'جاري تحميل المستخدمين...',
    noUsersFound: 'لا يوجد مستخدمون',
    noUsersDesc: 'لا توجد حسابات تطابق بحثك.',
    roleLabel: 'الدور',
    suspendAccount: 'تعليق الحساب',
    reactivateAccount: 'إعادة تفعيل الحساب',
    activeCircles: 'دوائر الدعم النشطة',
    loadingCircles: 'جاري تحميل الدوائر...',
    noSafeCircles: 'لا توجد دوائر دعم',
    noSafeCirclesDesc: 'لم يتم إنشاء أي دوائر نقاش بعد.',
    supportCircle: 'دائرة دعم نفسي',
    membersLabel: 'الأعضاء',
    openChat: 'فتح المحادثة',
    deleteLabel: 'حذف',
    circleParticipants: 'أعضاء الدائرة',
    moderationHub: 'إدارة الأعضاء',
    loadingParticipants: 'جاري تحميل الأعضاء...',
    noMembersYet: 'لا يوجد أعضاء بعد',
    noMembersDesc: 'لم ينضم أي مشارك لهذه الدائرة بعد.',

    // Patient Home
    welcomePrefix: 'أهلاً بك،',
    patientQuote: '"صحتك النفسية أولوية. خذ نفساً عميقاً واعتنِ بنفسك اليوم."',
    howFeelingToday: 'كيف تشعر اليوم؟',
    viewHistory: 'السجل',
    moodSubtitle: 'اختر تقييم مزاجك الحالي لمتابعة تقدمك',
    saving: 'جاري الحفظ...',
    logMoodCheckIn: 'تسجيل الحالة المزاجية',
    upcomingConsultation: 'الجلسة القادمة',
    joinCall: 'انضمام للمكالمة',
    careToolsCommunity: 'أدوات الرعاية والمجتمع',
    careGuideBot: 'مرشد ملاذ الذكي',
    careGuideBotDesc: 'اكتشف التخصص الأنسب لك',
    specialistsDesc: 'احجز مع أطباء معتمدين',
    consultationsTitle: 'المواعيد',
    consultationsDesc: 'جلساتي ومواعيدي',
    journalsDesc: 'يومياتك وملاحظاتك',
    safeCirclesDesc: 'مجموعات الدعم النفسي',
    caregiversTitle: 'المرافقون',
    caregiversDesc: 'جهات الدعم الموثوقة',
    nearbyDoctorsTitle: 'عيادات قريبة',
    nearbyDoctorsDesc: 'ابحث عن أطباء بالقرب منك',

    // Profile
    preferencesSecurity: 'الإعدادات والأمان',
    personalDetailsSub: 'الاسم، النبذة، الأسعار',
    editDoctorProfile: 'تعديل ملف الطبيب',
    editPersonalProfile: 'تعديل الملف الشخصي',
    editProfile: 'تعديل الملف الشخصي',
    securityPassword: 'الأمان وكلمة المرور',
    notifications: 'الإشعارات',
    languageSetting: 'لغة التطبيق',
    helpSupport: 'المساعدة والدعم',
    signOut: 'تسجيل الخروج',
    deleteAccount: 'حذف الحساب',

    // Patient Home Mood Feedback
    moodBrightBadge: 'يوم مشرق ومبهج 🌟',
    moodBrightTitle: 'طاقة إيجابية وفرحة غامرة!',
    moodBrightDesc: 'سعداء جداً بأنك تشعر بالراحة والتفاؤل اليوم! استمتع بكل لحظة واحتفل بطاقتك الإيجابية.',
    moodBrightBtn: 'استمر في التألق ✨',
    moodBalancedBadge: 'حالة متوازنة ومستقرة 🙂',
    moodBalancedTitle: 'يوم هادئ ومطمئن',
    moodBalancedDesc: 'التوازن والهدوء الداخلي خطوة ممتازة. استمر في يومك بثبات وراحة بال واعتنِ بنفسك.',
    moodBalancedBtn: 'رائع، شكراً لك 🌿',
    moodSupportBadge: 'نحن بجانبك دائماً 🤍',
    moodSupportTitle: 'لا بأس، كل يوم بداية جديدة',
    moodSupportDesc: 'من الطبيعي أن نمر بلحظات صعبة وضغط أحياناً. خذ نفساً عميقاً وامنح نفسك بعض الراحة، ومختصونا في ملاذ دائماً هنا لدعمك.',
    moodSupportBtn: 'شكراً لك 🤍',
    moodScoreLabel: 'تقييم المزاج',
    viewDetailedHistory: 'معاينة السجل التفصيلي ←',
  },
};

const LanguageContext = createContext(null);

export const LanguageProvider = ({ children }) => {
  const [language, setLanguageState] = useState('en');

  useEffect(() => {
    AsyncStorage.getItem(LANGUAGE_KEY)
      .then((saved) => {
        if (saved === 'en' || saved === 'ar') {
          setLanguageState(saved);
        }
      })
      .catch(() => {});
  }, []);

  const setLanguage = async (lang) => {
    if (lang !== 'en' && lang !== 'ar') return;
    setLanguageState(lang);
    try {
      await AsyncStorage.setItem(LANGUAGE_KEY, lang);
    } catch (_) {}
  };

  const toggleLanguage = () => {
    setLanguage(language === 'en' ? 'ar' : 'en');
  };

  const t = (key) => {
    return translations[language]?.[key] || translations.en[key] || key;
  };

  return (
    <LanguageContext.Provider
      value={{
        language,
        isArabic: language === 'ar',
        setLanguage,
        toggleLanguage,
        t,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    return {
      language: 'en',
      isArabic: false,
      setLanguage: () => {},
      toggleLanguage: () => {},
      t: (key) => translations.en[key] || key,
    };
  }
  return ctx;
};
