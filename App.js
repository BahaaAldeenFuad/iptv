// تطبيق IPTV شخصي — Xtream Codes — نسخة مستقلة (IPA) مع مشغّل VLC
import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import {
  View, Text as RNText, TextInput as RNTextInput, TouchableOpacity as RNTouchable, FlatList, ScrollView, Image as RNImage, Modal,
  ActivityIndicator, StyleSheet, Dimensions, StatusBar, Alert as RNAlert, SafeAreaView, Animated, Pressable as RNPressable, PanResponder, Linking, Switch, Platform, AppState, Share,
} from 'react-native';
import * as Brightness from 'expo-brightness';
import * as Haptics from 'expo-haptics';
import { BlurView } from 'expo-blur';
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import MusicControl, { Command } from 'react-native-music-control';
import { captureRef } from 'react-native-view-shot';
import { VolumeManager } from 'react-native-volume-manager';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as ScreenOrientation from 'expo-screen-orientation';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as LocalAuthentication from 'expo-local-authentication';
import * as QuickActions from 'expo-quick-actions';
// نستورد المشغّل وحده، لأن باقي المكتبة يحمّل أدوات قديمة تسبب إغلاق التطبيق
import VLCPlayer from 'react-native-vlc-media-player/VLCPlayer';

// ───────── الترجمة للإنجليزي ─────────
const EN = {
  'رقم القناة بالضبط بيتحدد يوم المباراة. اختار من قنوات': 'The exact channel number is set on match day. Pick from your',
  'للبحث بالصوت: اكبس زر المايك بالكيبورد واحكي الاسم': 'Voice search: tap the mic on the keyboard and say the name',
  'ما عندي القناة الناقلة لهالبطولة بالمنطقة العربية': 'No known broadcaster for this competition in the Arab region',
  'تأكد من رابط السيرفر واسم المستخدم وكلمة المرور': 'Check the server URL, username and password',
  'تعذّر التشغيل. تأكد من الاشتراك أو جرّب لاحقاً': "Can't play. Check your subscription or try later",
  'رح تتبدّل كل البيانات الحالية بالنسخة. متأكد؟': 'All current data will be replaced by the backup. Sure?',
  'هالقائمة فاضية. افتح أي فيلم أو مسلسل واضغط': 'This list is empty. Open any movie or series and tap',
  'ما لقيت مباريات اليوم بدليل البرامج. جرّب': 'No matches found in today\'s guide. Try',
  'المجاني من الإعدادات (زر الترس بالرئيسية)': 'free key in Settings (gear button on Home)',
  'ما في عناصر. افتح أي فيلم أو مسلسل واضغط': 'Nothing here. Open any movie or series and tap',
  'اكتب ملاحظة… (مثلاً: النهاية ممتازة)': 'Write a note… (e.g. great ending)',
  'كل حلقات هالموسم محمّلة أو عم تتحمّل': 'All episodes of this season are downloaded or downloading',
  'وضع الأطفال (كرتون ومحتوى عائلي بس)': 'Kids mode (cartoons & family content only)',
  'الملف مش نسخة احتياطية من التطبيق': 'This file is not a backup from the app',
  'بدك تحذف الملف المحمّل من الجوال؟': 'Delete the downloaded file from your phone?',
  'الاتصال ضعيف، اختار جودة منخفضة': 'Weak connection, choose a low quality',
  'اختار القناة الثانية من القائمة': 'Pick the second channel from the list',
  'جاري فحص دليل القنوات الرياضية…': 'Scanning sports channels guide…',
  'جاري فحص القنوات الرياضية…': 'Scanning sports channels…',
  'احذف المحمّل بعد ما أخلص أحضره': 'Delete downloads after I finish watching',
  'ما في تحميلات. افتح فيلم واضغط': 'No downloads. Open a movie and tap',
  'قنوات، أفلام، مسلسلات، ممثلين…': 'Channels, movies, series, actors…',
  'لعرض أعمال الممثل، أضف مفتاح': "To show the actor's works, add a",
  'جاري تحميل القنوات والأفلام…': 'Loading channels and movies…',
  'اسحب على يسار الشاشة للإضاءة': 'swipe on the left for brightness, on the right for volume',
  'ما في برامج مؤرشفة لهالقناة': 'No archived programs for this channel',
  'لتضيفه، وبعدين رتّبه من هون': 'to add it, then rank it here',
  'مؤقت النوم: انتهت الحلقة': 'Sleep timer: episode ended',
  'البرنامج الحالي للمشاهدة': 'current program to watch',
  'الرمز لازم يكون 4 أرقام': 'PIN must be 4 digits',
  'المساحة الفاضية بالجوال': 'Free space on phone',
  'لصور الممثلين وأعمالهم)': 'for actor photos & works)',
  'القنوات الناقلة عالمياً': 'Global broadcasters',
  'اضغط برنامج جاي للتذكير': 'Tap an upcoming program for a reminder',
  'الأعلى تقييماً بالعالم': 'Top rated worldwide',
  'أو الصق رابط ملف ترجمة': 'or paste a subtitle file link',
  'البرامج الرياضية اليوم': "Today's sports programs",
  'مؤقت النوم: تم الإيقاف': 'Sleep timer: stopped',
  'فائز بأوسكار أفضل فيلم': 'Best Picture Oscar winners',
  'أفضل المسلسلات تقييماً': 'Top rated series',
  'تحميل للمشاهدة بدون نت': 'Download for offline',
  'حفظ النسخة الاحتياطية': 'Save backup',
  'ما في مباريات بهاليوم': 'No matches on this day',
  'يوم على انتهاء اشتراك': 'days left on subscription',
  'مسلسلات أُضيفت حديثاً': 'Recently added series',
  'هالقناة ما فيها أرشيف': 'This channel has no archive',
  'استرجاع نسخة احتياطية': 'Restore backup',
  'سرعة الاتصال بالسيرفر': 'Server speed',
  'اسم الحساب (اختياري)': 'Account name (optional)',
  'تعذّر تحميل البيانات': "Couldn't load data",
  'رح نذكّرك لما يبلّش': "We'll remind you when it starts",
  'تصدير نسخة احتياطية': 'Export backup',
  'الحلقة التالية خلال': 'Next episode in',
  'كل البرامج الرياضية': 'All sports programs',
  'صوّر الشاشة وابعتها': 'take a screenshot and send it',
  'بتتحدّث كل 30 ثانية': 'updates every 30s',
  'فائز بجائزة الإيمي': 'Emmy winners',
  'المباريات والنتائج': 'Matches & scores',
  'الاشتراك قرّب يخلص': 'Subscription ending soon',
  'فائز بالغولدن غلوب': 'Golden Globe winners',
  'لا يوجد دليل برامج': 'No program guide',
  'برنامج فات للأرشيف': 'a past program for the archive',
  'خلصت المسلسل كامل!': 'You finished the whole series!',
  'تبديل الملف الشخصي': 'Switch profile',
  'إحصائيات المشاهدة': 'Watch stats',
  'تلقائي حسب الموسم': 'Auto by season',
  'الأفضل تختار جودة': 'Best to choose',
  'افتح على آخر قناة': 'Open on last channel',
  'مش عارف شو تحضر؟': "Don't know what to watch?",
  'اشتراك غير محدود': 'Unlimited subscription',
  'آخر عمليات البحث': 'Recent searches',
  'توب كل المسلسلات': 'Top all series',
  'فحص سرعة السيرفر': 'Server speed test',
  'تعذّر الاتصال بـ': "Couldn't connect to",
  'والتطبيق مفتوح)': 'while the app is open)',
  'إضافة ملف ترجمة': 'Add subtitle file',
  'تعذّر فتح الصور': "Couldn't open photos",
  'معلومات الفيديو': 'Video info',
  'الجودة المناسبة': 'Suggested quality',
  'تعذّر فتح الملف': "Couldn't open file",
  'متابعة المشاهدة': 'Continue watching',
  'ما لقيت هالممثل': 'Actor not found',
  'تعذّر الاستيراد': 'Import failed',
  'مشاهدة الإعلان': 'Watch trailer',
  'اكتب اسم الملف': 'Enter a profile name',
  'حلقة من الموسم': 'episodes from season',
  'توب كل الأفلام': 'Top all movies',
  'شو صار قبل؟': 'Previously on',
  'قنواتي المفضلة': 'My favorite channels',
  'انتهى الاشتراك': 'Subscription ended',
  'اختارلي عشوائي': 'Pick something random',
  'استرجاع النسخة': 'Restore backup',
  'معاينة البطولة': 'Preview tournament',
  'تحديث القوائم…': 'Refreshing lists…',
  'الحساب المرتبط': 'Linked account',
  'إعادة الاتصال…': 'Reconnecting…',
  'انتهى البرنامج': 'Program ended',
  'القناة الناقلة': 'Broadcaster',
  'عمل متوفر عندك': 'titles available to you',
  'إعادة المحاولة': 'Retry',
  'شاهدتها مؤخراً': 'Recently watched',
  'صورة من الجوال': 'Photo from phone',
  'مسلسلات أجنبي': 'Foreign series',
  'لا توجد نتائج': 'No results',
  'تعديل الملفات': 'Edit profiles',
  'زمن الاستجابة': 'Latency',
  'المقاس الأصلي': 'Original',
  'ابحث عن قناة…': 'Search channels…',
  'رائج هالأسبوع': 'Trending this week',
  'كمّل المشاهدة': 'Continue watching',
  'تعذّر التصدير': 'Export failed',
  'تخطّي المقدمة': 'Skip intro',
  'فك الترميز بالهاردوير': 'Hardware decoding',
  'أوفر للبطارية. إذا فيديو ما اشتغل طفّيه': 'Saves battery. Turn off if a video will not play',
  'تحديث القوائم': 'Refresh lists',
  'OMDb (تقييمات IMDb)': 'OMDb (IMDb ratings)',
  'TMDB (صور الممثلين وأعمالهم)': 'TMDB (cast photos & works)',
  'احذف المحمّل بعد المشاهدة': 'Delete downloads after watching',
  'مفاتيح الخدمات': 'API KEYS',
  'المظهر': 'APPEARANCE',
  'عام': 'GENERAL',
  'الحساب': 'ACCOUNT',
  'مسلسلات عربية': 'Arabic series',
  'لا توجد قنوات': 'No channels',
  'نهاية الحلقة': 'End of episode',
  'تعذّر القياس': 'Measurement failed',
  'المباريات بس': 'Matches only',
  'اسم المستخدم': 'Username',
  'مين بيتفرّج؟': "Who's watching?",
  'عالم الأطفال': 'Kids world',
  'إخفاء الفئات': 'Hide categories',
  'الشاشة مقفلة': 'Screen locked',
  'أُضيف حديثاً': 'Recently added',
  'معاينة العيد': 'Preview Eid',
  'معاينة رمضان': 'Preview Ramadan',
  'مسلسلات هندي': 'Indian series',
  'مسلسلات عربي': 'Arabic series',
  'كل التصنيفات': 'All origins',
  'جريمة وإثارة': 'Crime & thriller',
  'الموسم محمّل': 'Season downloaded',
  'كل المسلسلات': 'all series',
  'مسلسلات انمي': 'Anime series',
  'جاري القياس…': 'Measuring…',
  'موسم البطولة': 'Tournament season',
  'دليل البرامج': 'TV guide',
  'سرعة التشغيل': 'Playback speed',
  'طاقم التمثيل': 'Cast',
  'تحميل الموسم': 'Download season',
  'لون التطبيق': 'App color',
  'بيبلّش هلّق': 'Starting now',
  'ما في نتائج': 'No results',
  'حلقات جديدة': 'New episodes',
  'لا يوجد وصف': 'No description',
  'تعديل الملف': 'Edit profile',
  'عالم الانمي': 'Anime world',
  'هالشهر حضرت': 'This month you watched',
  'أفلام أجنبي': 'Foreign movies',
  'فشل التحميل': 'Download failed',
  'حسب التصنيف': 'By origin',
  'لكل العائلة': 'for all family',
  'جنب أي حلقة': 'next to any episode',
  'تبديل الملف': 'Switch profile',
  'كلمة المرور': 'Password',
  'حمّل الموسم': 'Download season',
  'شكل الترجمة': 'Subtitle style',
  'بتقدر تحضر': 'You can watch',
  'العربي فقط': 'Arabic only',
  'من قائمتي؟': 'from My List?',
  'مباشر الآن': 'live now',
  'كل الأفلام': 'all movies',
  'بدون مشاكل': 'smoothly',
  'ملء الشاشة': 'Fill screen',
  'مسلسل جديد': 'New series',
  'بدون ترجمة': 'No subtitles',
  'أفلام انمي': 'Anime movies',
  'رمضان كريم': 'Ramadan Kareem',
  'حلقة جديدة': 'New episode',
  'لأنك شاهدت': 'Because you watched',
  'أفلام عربي': 'Arabic movies',
  'كل القنوات': 'All channels',
  'اختر الفئة': 'Choose category',
  'مترجم عربي': 'Arabic subs',
  'إضافة حساب': 'Add account',
  'مدبلج عربي': 'Arabic dub',
  'من الجوال؟': 'from phone?',
  'تم التذكير': 'Reminder set',
  'كل الحالات': 'All statuses',
  'بدون ثيمات': 'No themes',
  'النتائج من': 'Scores from',
  'أفلام هندي': 'Indian movies',
  'بدي أشوفها': 'Watch later',
  'مؤقت النوم': 'Sleep timer',
  'فشل الدخول': 'Login failed',
  'حجم الصورة': 'Aspect ratio',
  'على قنواتك': 'On your channels',
  'آخر 7 أيام': 'Last 7 days',
  'كل الفئات': 'All categories',
  'إضافة ملف': 'Add profile',
  'اسم الملف': 'Profile name',
  'فيلم جديد': 'New movie',
  'بدون انمي': 'No anime',
  'عيد مبارك': 'Eid Mubarak',
  'أ-ي الاسم': 'A-Z name',
  'كبير جداً': 'Extra large',
  'بدي أشوفه': 'Watch later',
  'هاد الجزء': 'This part',
  'كل السنين': 'All years',
  'اللي عندك': 'you have',
  'خيال علمي': 'Sci-fi',
  'عم يتحمّل': 'Downloading',
  'غير مناسب': 'Not suitable',
  'حسب النوع': 'By type',
  'حذف الملف': 'Delete profile',
  'إحصائياتي': 'My stats',
  'آخر إضافة': 'Last added',
  'فتح القفل': 'Unlock',
  'مش متوفر': 'Not available',
  'ضيف لتوب': 'Add to Top',
  'أدخل رمز': 'Enter PIN for',
  'الصوت من': 'Audio from',
  'البت ريت': 'Bitrate',
  'الرئيسية': 'Home',
  'بث مباشر': 'Live TV',
  'الاشتراك': 'Subscription',
  'ملف جديد': 'New profile',
  'اختياري)': 'optional)',
  'مناسب لـ': 'Good for',
  'مسح الكل': 'Clear all',
  'آخر قناة': 'Last channel',
  'التفاصيل': 'Details',
  'لتقييمات': 'for ratings',
  'عرض الكل': 'See all',
  'تم الحفظ': 'Saved',
  'أي تقييم': 'Any rating',
  'رمز خاطئ': 'Wrong PIN',
  'الترميز': 'Codec',
  'الثيمات': 'Themes',
  'الأرشيف': 'Archive',
  'الأجهزة': 'Devices',
  'الترجمة': 'Subtitles',
  'استرجاع': 'Restore',
  'تقريباً': 'about',
  'أنيميشن': 'Animation',
  '، أو زر': ', or the',
  'لم تبدأ': 'Not started',
  'بوليوود': 'Bollywood',
  'تحميلات': 'Downloads',
  'الترتيب': 'Sort',
  'المحمّل': 'Downloaded',
  'صار خطأ': 'An error occurred',
  'القائمة': 'List',
  'رومانسي': 'Romance',
  'الرياضة': 'Sports',
  'التصنيف': 'Origin',
  'التقييم': 'Rating',
  'الخلفية': 'Background',
  'المفضلة': 'Favorites',
  'مسلسلات': 'Series',
  'انمي بس': 'Anime only',
  'الحلقات': 'Episodes',
  'شاهدته': 'Watched',
  'تقييمي': 'My rating',
  'الفريم': 'Frame rate',
  'تقييم)': 'ratings)',
  'متابعة': 'Resume',
  'كوميدي': 'Comedy',
  'باقيلك': 'Remaining:',
  'الحالة': 'Status',
  'مباراة': 'matches',
  'قريباً': 'Soon',
  'قائمتي': 'My List',
  'لتضيفه': 'to add it',
  'وثائقي': 'Documentary',
  'للكبار': 'adults',
  'لاحقاً': 'Later',
  'برنامج': 'programs',
  'الموسم': 'Season',
  'قفل بـ': 'Lock with',
  'ممثلين': 'Actors',
  'اليوم': 'Today',
  'السنة': 'Year',
  'إلغاء': 'Cancel',
  'إخراج': 'Director',
  'إزالة': 'Remove',
  'إعادة': 'Retry',
  'متوسط': 'Fair',
  'الدقة': 'Resolution',
  'محمّل': 'Downloaded',
  'قنوات': 'channels',
  'مباشر': 'Live',
  'ابحث…': 'Search…',
  'كرتون': 'Cartoon',
  'النوع': 'Type',
  'تمديد': 'Stretch',
  'خفيفة': 'Light',
  'غامقة': 'Dark',
  'اللون': 'Color',
  'الصوت': 'Audio',
  'إيقاف': 'Off',
  'عائلي': 'Family',
  'نتيجة': 'results',
  'أجنبي': 'Foreign',
  'موقوف': 'Paused',
  'دقيقة': 'min',
  'فلترة': 'Filter',
  'ينتهي': 'Expires',
  'انتهت': 'FT',
  'دراما': 'Drama',
  'مفتاح': 'key',
  'إضافة': 'Add',
  'أفلام': 'Movies',
  'تعديل': 'Edit',
  'ممتاز': 'Great',
  'تحميل': 'Download',
  'متوفر': 'Available',
  'شاهدت': 'Watched',
  'تشغيل': 'Play',
  'إغلاق': 'Close',
  'عربي': 'Arabic',
  'كبير': 'Large',
  'بدون': 'None',
  'باقي': 'left',
  'توبي': 'My Top',
  'هندي': 'Indian',
  'انمي': 'Anime',
  'غموض': 'Mystery',
  'بكرة': 'Tomorrow',
  'الآن': 'Now',
  'فيلم': 'Movie',
  'حلقة': 'episodes',
  'خيال': 'Sci-fi',
  'مخيف': 'Scary',
  'شاهد': 'Watch',
  'رجوع': 'Back',
  'بتوب': 'In Top',
  'أكشن': 'Action',
  'الكل': 'All',
  'بعده': 'Next',
  'صغير': 'Small',
  'دخول': 'Log in',
  'احذف': 'Delete',
  'كمّل': 'Continue',
  'ضعيف': 'Weak',
  'ساعة': 'h',
  'مضحك': 'Funny',
  'جديد': 'New',
  'ابدأ': 'Start',
  'حفظ': 'Save',
  'رمز': 'PIN',
  'رعب': 'Horror',
  'يوم': 'days',
  'فتح': 'Open',
  'وسط': 'Medium',
  'حذف': 'Delete',
  'مسح': 'Clear',
  'أمس': 'Yesterday',
  'فئة': 'categories',
  'على': 'on',
  'بحث': 'Search',
  'توب': 'Top',
  'تم': 'Done',
  // جمل إضافية مركّبة
  'دوري أبطال أوروبا': 'Champions League', 'الدوري الإنجليزي': 'Premier League', 'الدوري الإسباني': 'LaLiga', 'الدوري الإيطالي': 'Serie A',
  'الدوري الألماني': 'Bundesliga', 'الدوري الفرنسي': 'Ligue 1', 'الدوري السعودي': 'Saudi Pro League', 'الدوري الأوروبي': 'Europa League',
  'دوري المؤتمر الأوروبي': 'Conference League', 'دوري أبطال آسيا': 'AFC Champions League', 'دوري أبطال أفريقيا': 'CAF Champions League',
  'كأس الاتحاد الإنجليزي': 'FA Cup', 'كأس الرابطة الإنجليزية': 'EFL Cup', 'كأس ملك إسبانيا': 'Copa del Rey', 'كأس إيطاليا': 'Coppa Italia',
  'كأس ألمانيا': 'DFB-Pokal', 'كأس العالم للأندية': 'Club World Cup', 'كأس العالم': 'World Cup', 'دوري الأمم الأوروبية': 'Nations League',
  'تصفيات آسيا': 'Asia qualifiers', 'تصفيات أفريقيا': 'Africa qualifiers', 'تصفيات أوروبا': 'Europe qualifiers', 'كأس آسيا': 'Asian Cup',
  'كأس أمم أفريقيا': 'AFCON', 'الدوري الأمريكي': 'MLS', 'الدوري البرتغالي': 'Primeira Liga', 'الدوري الهولندي': 'Eredivisie',
  'الدوري التركي': 'Süper Lig', 'التشامبيونشيب': 'Championship', 'كأس الملك': "King's Cup", 'السوبر الأوروبي': 'UEFA Super Cup',
  'الأحد': 'Sunday', 'الاثنين': 'Monday', 'الثلاثاء': 'Tuesday', 'الأربعاء': 'Wednesday', 'الخميس': 'Thursday', 'الجمعة': 'Friday', 'السبت': 'Saturday',
  'أحد': 'Sun', 'اثنين': 'Mon', 'ثلاثاء': 'Tue', 'أربعاء': 'Wed', 'خميس': 'Thu', 'جمعة': 'Fri', 'سبت': 'Sat',
  'إضافة حساب Xtream': 'Add Xtream account', 'إضافة حساب Xtream جديد': 'Add new Xtream account', 'مفتاح TMDB': 'TMDB key', 'مفتاح OMDb': 'OMDb key',
  'ثمانية': 'Thmanyah', 'رح يطلع': 'shows', 'عم': '', 'بس': 'only',
  'الإعدادات': 'Settings', 'الحسابات': 'Accounts', 'التنبيه': 'Alert', 'أفلام ومسلسلات': 'Movies & series',
  'وعلى اليمين للصوت': '', 'انشال من قائمتي': 'Removed from My List', 'انشال من التوب': 'Removed from Top', 'انشال من متابعة المشاهدة': 'Removed from Continue Watching', 'تراجع': 'Undo', 'قصدك؟': 'Did you mean?', 'شبكة شعارات': 'Logo grid', 'قائمة': 'List', 'مشاركة': 'Share', 'توبي الشخصي': 'My personal Top', 'وضع OLED (أسود حقيقي)': 'OLED mode (true black)', 'اهتزاز خفيف': 'Haptics', 'أصوات خفيفة': 'Sounds', 'ضغطة مطوّلة واسحب للترتيب': 'long-press & drag to reorder', 'تعذّر المشاركة': "Couldn't share", 'ممكن يعجبك كمان': 'You may also like', 'وين بدك تضيفه؟': 'Add it to…', 'إزالة من قائمتي': 'Remove from My List', 'قائمتي (بدي أشوفه)': 'My List (watch later)', 'إنت هون': 'You are here', 'الحلقة التالية': 'Next episode', 'شغّل': 'Play', 'خلال': 'in', 'نقرتين يمين/يسار = تقديم/ترجيع 10 ثواني': 'Double-tap right/left = ±10s', 'م': 'S', 'ح': 'E',
};
// الكلمات المفردة القصيرة بنترجمها بس إذا كانت النص كله، حتى ما نخرّب أسماء الأفلام العربية
const EN_LONG = Object.keys(EN).filter((k) => k.length >= 4 || /\s/.test(k)).sort((a, b) => b.length - a.length);
const AR_RE = /[؀-ۿ]/;
const RAW = '⁣'; // علامة مخفية: هالنص محتوى (اسم فيلم…) ما بينترجم
const R = (s) => (global.__lang === 'en' && typeof s === 'string' ? RAW + s : s);
function tr(s) {
  if (global.__lang !== 'en' || typeof s !== 'string' || !AR_RE.test(s) || s[0] === RAW) return s;
  const t = s.trim();
  if (EN[t] !== undefined) return s.replace(t, EN[t]);
  let o = s;
  for (const k of EN_LONG) if (o.includes(k)) o = o.split(k).join(EN[k]);
  o = o.replace(/(^|[\s·:(])م(\d+)/g, '$1S$2').replace(/(^|[\s·:])ح(\d+)/g, '$1E$2');
  return o;
}
const trNode = (c) => (typeof c === 'string' ? tr(c) : Array.isArray(c) ? c.map(trNode) : c);
const Text = React.forwardRef((props, ref) => <RNText ref={ref} {...props}>{trNode(props.children)}</RNText>);
const TextInput = React.forwardRef((props, ref) => <RNTextInput ref={ref} {...props} placeholder={tr(props.placeholder)} />);
const webAlert = (t, m, btns) => {
  const txt = [t, m].filter(Boolean).join('\n\n');
  const bs = (btns || []).filter(Boolean);
  if (bs.length <= 1) { window.alert(txt); bs[0] && bs[0].onPress && bs[0].onPress(); return; }
  const act = bs.filter((b) => b.style !== 'cancel');
  if (act.length === 1) { if (window.confirm(txt + '\n\n→ ' + act[0].text)) act[0].onPress && act[0].onPress(); return; }
  const a = window.prompt(txt + '\n\n' + act.map((b, i) => (i + 1) + ') ' + b.text).join('\n'), '1');
  const b = act[(+a || 0) - 1]; b && b.onPress && b.onPress();
};
const Alert = {
  alert: (t, m, btns, o) => (Platform.OS === 'web' ? webAlert(tr(t), tr(m), btns && btns.map((b) => ({ ...b, text: tr(b.text) }))) : RNAlert.alert(tr(t), tr(m), btns && btns.map((b) => ({ ...b, text: tr(b.text) })), o)),
};
// شاشات كبيرة (كمبيوتر/تلفزيون): أعمدة أكثر
const IS_TV = Platform.isTV || (Platform.OS === 'android' && Dimensions.get('window').width > Dimensions.get('window').height && Dimensions.get('window').width >= 900);


// ريموت التلفزيون: إطار واضح حول العنصر اللي عليه التركيز
const FOCUS_RING = { borderWidth: 3, borderColor: '#fff', transform: [{ scale: 1.06 }], zIndex: 5 };
const TouchableOpacity = Platform.OS === 'android' ? React.forwardRef(function FT(props, ref) {
  const [f, setF] = useState(false);
  return <RNTouchable ref={ref} {...props} onFocus={(e) => { setF(true); props.onFocus && props.onFocus(e); }} onBlur={(e) => { setF(false); props.onBlur && props.onBlur(e); }} style={f ? [props.style, FOCUS_RING] : props.style} />;
}) : RNTouchable;
const Pressable = Platform.OS === 'android' ? React.forwardRef(function FP(props, ref) {
  const [f, setF] = useState(false);
  const sty = props.style;
  return <RNPressable ref={ref} {...props} onFocus={(e) => { setF(true); props.onFocus && props.onFocus(e); }} onBlur={(e) => { setF(false); props.onBlur && props.onBlur(e); }} style={(st2) => { const b = typeof sty === 'function' ? sty(st2) : sty; return f ? [b, FOCUS_RING] : b; }} />;
}) : RNPressable;
// توفير: صور TMDB الأصلية الضخمة بننزّلها بحجم الشاشة
const slimUri = (u) => (typeof u === 'string' && u.includes('image.tmdb.org/t/p/') ? u.replace(/\/t\/p\/(original|w1280|w1920)\//, '/t/p/w780/') : u);
const Image = React.forwardRef(function Img(props, ref) {
  const src = props.source && props.source.uri ? { ...props.source, uri: slimUri(props.source.uri) } : props.source;
  return <RNImage ref={ref} {...props} source={src} />;
});
Image.prefetch = RNImage.prefetch; Image.getSize = RNImage.getSize;
const { width: W } = Dimensions.get('window');
const BIG = W >= 800;
const HERO_H = BIG ? Math.min(W * 0.42, 600) : W * 1.35;
const DET_H = BIG ? Math.min(W * 0.45, 620) : W * 1.2;
const COLS = W >= 1500 ? 8 : W >= 1100 ? 7 : W >= 800 ? 5 : 3;
const C = { bg: '#0a0c11', card: '#161a23', card2: '#222836', red: '#e53935', txt: '#fff', dim: '#8b93a7', gold: '#f5c518', green: '#43a047' };

// ───────── Xtream API ─────────
const qs = (a) => `username=${encodeURIComponent(a.username)}&password=${encodeURIComponent(a.password)}`;
const api = (a, action, extra = '') =>
  fetch(`${a.server}/player_api.php?${qs(a)}${action ? `&action=${action}` : ''}${extra}`).then((r) => r.json());
const liveUrl = (a, id) => `${a.server}/live/${a.username}/${a.password}/${id}.m3u8`;
const vodUrl = (a, id, ext) => `${a.server}/movie/${a.username}/${a.password}/${id}.${ext || 'mp4'}`;
const epUrl = (a, id, ext) => `${a.server}/series/${a.username}/${a.password}/${id}.${ext || 'mp4'}`;

// ───────── TMDB (للممثلين وأعمالهم) ─────────
const tmdb = (key, path, q = '') =>
  fetch(`https://api.themoviedb.org/3${path}?api_key=${key}${q.includes('language=') ? '' : global.__lang === 'en' ? '&language=en-US' : '&language=ar-SA'}${q}`).then((r) => r.json());
const DEFAULT_TMDB = '9fe2ff257906c36b801a9c897c506cea';
const DEFAULT_OMDB = '2f17e8d6';
const omdb = (key, q) => fetch(`https://www.omdbapi.com/?apikey=${key}${q}`).then((r) => r.json());
const tmdbImg = (p, size = 'w185') => (p ? `https://image.tmdb.org/t/p/${size}${p}` : null);

// ───────── تنظيف الأسماء والتصنيف ─────────
const isSep = (n = '') => /^\s*[#=\-*]{3,}/.test(n);
const isAr = (n = '') => /(^|[^A-Z])(AR|ARAB|ARABIC)([^A-Z]|$)|عرب/i.test(n);
const isIndian = (n = '') => /hindi|india|bollywood|tamil|telugu|malayalam|kannada|punjabi|هندي|هندية|بوليود|(^|[^A-Z])IN\s*[|\-:]/i.test(n);
const isAnime = (n = '') => /anime|انمي|أنمي|انيمي|كرتون|cartoon/i.test(n);
function parseName(n = '') {
  // يشيل البادئات مثل "AR |" أو "4K-AR - " أو "DE| "
  const m = n.match(/^\s*([A-Z0-9][A-Z0-9\-]{1,9})\s*(\||:|\s-\s)\s*/);
  let code = null;
  if (m) { const parts = m[1].split('-'); code = parts.reverse().find((p) => /^[A-Z]{2,4}$/.test(p)) || null; }
  const name = (m ? n.slice(m[0].length) : n).replace(/#+/g, '').replace(/\s{2,}/g, ' ').trim();
  return { code, clean: name || n };
}
function flag(code) {
  if (!code) return '';
  if (code === 'AR' || code === 'ARAB') return '🌙';
  if (code === 'UK') code = 'GB';
  if (code.length !== 2) return '';
  return String.fromCodePoint(...[...code].map((c) => 0x1f1a5 + c.charCodeAt(0)));
}
function b64(s) {
  try { return decodeURIComponent(escape(atob(s))); } catch (e) { try { return atob(s); } catch (e2) { return s; } }
}
const yearOf = (x) => String(x.year || (x.releaseDate || x.releasedate || '').slice(0, 4) || ((x.name || '').match(/\((\d{4})\)/) || [])[1] || '');
const norm = (s = '') => s.toLowerCase().replace(/\(.*?\)/g, '').replace(/[^a-z0-9؀-ۿ]+/g, ' ').trim();
// هل الاسم بيقول إنه متوفر بالعربي؟
// عمل عربي أصلي (اسمه بالعربي أو فئته عربية) — ما بنحط عليه شارة "مترجم"
// فئة عربية أصلية (مش "أجنبي مترجم")
const ARAB_CAT = /عرب|خليج|مصر|سوري|لبنان|أردن|اردن|عراق|مغرب|تونس|جزائر|سعود|كويت|رمضان|شامي|arab|khaleej|egypt|syria|ramadan/i;
const FOREIGN_CAT = /مترجم|أجنب|اجنب|foreign|sub|dub|مدبلج|english|netflix|hbo|disney|apple|amazon|marvel|turk|ترك|korea|كوري|hindi|هندي|anime|انمي/i;
const arabOrig = (name = '', cat = '') => /[\u0600-\u06FF]/.test(name.replace(/مترجم|مدبلج|عربي|دبلجة/g, '')) || (ARAB_CAT.test(cat) && !FOREIGN_CAT.test(cat));
const isArabOrig = (x) => arabOrig((x && x.name) || '', (x && x.cat) || '');
// عمل أجنبي متوفر بالعربي: مترجم أو مدبلج
const arLabel = (n = '') => {
  if (/[\u0600-\u06FF]/.test(n.replace(/مترجم|مدبلج|عربي/g, ''))) return '';
  if (/DUB|مدبلج|دبلج/i.test(n)) return 'مدبلج عربي';
  if (/AR[- _]?SUB|مترجم|(^|[^A-Z])(AR|ARAB|ARABIC)([^A-Z]|$)|عربي/i.test(n)) return 'مترجم عربي';
  return '';
};
const fmtSize = (b) => (!b ? '0 MB' : b >= 1e9 ? (b / 1e9).toFixed(2) + ' GB' : (b / 1e6).toFixed(0) + ' MB');
const resLabel = (h) => (!h ? '' : h >= 2000 ? '4K' : h >= 1000 ? '1080p' : h >= 700 ? '720p' : h >= 560 ? '576p' : h + 'p');
function fpsOf(r) { if (!r) return ''; const [a, b] = String(r).split('/').map(Number); const f = b ? a / b : a; return f ? `${Math.round(f * 100) / 100}fps` : ''; }
function expiryText(ui) {
  if (!ui) return '…';
  if (!ui.exp_date || ui.exp_date === 'null') return 'اشتراك غير محدود';
  const d = new Date(+ui.exp_date * 1000);
  const days = Math.ceil((d - Date.now()) / 86400000);
  const ds = `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
  return days < 0 ? `انتهى الاشتراك ${ds}` : `ينتهي ${ds} · باقي ${days} يوم`;
}

// ───────── تخزين دائم ─────────
function usePersist(key, init) {
  const [v, setV] = useState(init);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    setLoaded(false);
    AsyncStorage.getItem(key).then((s) => { setV(s ? JSON.parse(s) : init); setLoaded(true); });
  }, [key]);
  const set = useCallback((fn) => setV((prev) => {
    const nv = typeof fn === 'function' ? fn(prev) : fn;
    AsyncStorage.setItem(key, JSON.stringify(nv));
    return nv;
  }), [key]);
  return [v, set, loaded];
}

// ───────── عرض الأخطاء بدل إغلاق التطبيق ─────────
const fatalListeners = new Set();
global.__onFatal = (m) => fatalListeners.forEach((f) => f(m));
function ErrorScreen({ msg }) {
  return (
    <ScrollView style={{ flex: 1, backgroundColor: '#200' }} contentContainerStyle={{ padding: 24, paddingTop: 70 }}>
      <Text style={{ color: '#fff', fontSize: 20, fontWeight: '800', marginBottom: 12 }}>صار خطأ — صوّر الشاشة وابعتها</Text>
      <Text selectable style={{ color: '#fcc', fontSize: 12 }}>{msg}</Text>
    </ScrollView>
  );
}
class Boundary extends React.Component {
  constructor(p) { super(p); this.state = { err: global.__FATAL }; }
  componentDidMount() { this.l = (m) => this.setState({ err: m }); fatalListeners.add(this.l); }
  componentWillUnmount() { fatalListeners.delete(this.l); }
  static getDerivedStateFromError(e) { return { err: String((e && (e.stack || e.message)) || e) }; }
  render() { return this.state.err ? <ErrorScreen msg={this.state.err} /> : this.props.children; }
}

// ───────── التطبيق ─────────
export default function App() {
  const [rk, setRk] = useState(0);
  global.__reloadApp = () => setRk((k) => k + 1);
  return <Boundary><Root key={rk} /></Boundary>;
}

const Center = ({ children }) => (
  <View style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
    <StatusBar barStyle="light-content" />{children}
  </View>
);

function Root() {
  const [accounts, setAccounts, l1] = usePersist('accounts', []);
  const [profiles, setProfiles, l2] = usePersist('profiles', []);
  const [tmdbKey, setTmdbKey, l3] = usePersist('tmdbKey', '');
  const [omdbKey, setOmdbKey, l4] = usePersist('omdbKey', '');
  const [lang, setLang] = usePersist('lang', 'ar');
  const [oled, setOled] = usePersist('oled', true);
  const [hapt, setHapt] = usePersist('haptics', true);
  const [sfx, setSfx] = usePersist('sounds', true);
  const [hwdec, setHwdec] = usePersist('hwdec', true);
  applyPalette(oled !== false);
  global.__haptics = hapt !== false; global.__sounds = sfx !== false; global.__hwdec = hwdec !== false;
  global.__ui = { oled, setOled, hapt, setHapt, sfx, setSfx, hwdec, setHwdec };
  global.__lang = lang;
  global.__setLang = setLang;
  const [pid, setPid] = useState(null);
  const [editing, setEditing] = useState(null);
  const [login, setLogin] = useState(null);
  useEffect(() => { ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(() => {}); }, []);

  if (!l1 || !l2 || !l3 || !l4) return <Center><ActivityIndicator color={C.red} /></Center>;

  if (login || !accounts.length)
    return (
      <Login
        onCancel={accounts.length ? () => setLogin(null) : null}
        onDone={(a) => {
          setAccounts((p) => [...p, a]);
          const cb = login && login.cb;
          setLogin(null);
          if (cb) cb(a); else if (!profiles.length) setEditing({ isNew: true, accId: a.id, name: a.name });
        }}
      />
    );

  if (editing)
    return (
      <ProfileEditor
        init={editing} accounts={accounts} canDelete={profiles.length > 1}
        onAddAccount={(draft) => setLogin({ cb: (a) => setEditing({ ...draft, accId: a.id }) })}
        onSave={(p) => { setProfiles((ps) => (ps.some((x) => x.id === p.id) ? ps.map((x) => (x.id === p.id ? p : x)) : [...ps, p])); setEditing(null); }}
        onDelete={(id) => { setProfiles((ps) => ps.filter((x) => x.id !== id)); setEditing(null); }}
        onCancel={profiles.length ? () => setEditing(null) : null}
      />
    );

  const prof = profiles.find((p) => p.id === pid);
  const acc = prof && accounts.find((a) => a.id === prof.accId);
  if (!profiles.length) return <ProfileEditor init={{ isNew: true, accId: accounts[0].id }} accounts={accounts} onAddAccount={(draft) => setLogin({ cb: (a) => setEditing({ ...draft, accId: a.id }) })} onSave={(p) => setProfiles([p])} />;
  if (!prof || !acc)
    return <ProfilePicker profiles={profiles} accounts={accounts} onPick={(p) => setPid(p.id)} onEdit={(p) => setEditing(p)} onAdd={() => setEditing({ isNew: true, accId: accounts[0].id })} />;
  return <Main key={prof.id} acc={acc} profile={prof} tmdbKey={tmdbKey || DEFAULT_TMDB} setTmdbKey={setTmdbKey} omdbKey={omdbKey || DEFAULT_OMDB} setOmdbKey={setOmdbKey} onSwitch={() => setPid(null)} />;
}

function Login({ onDone, onCancel }) {
  const [f, setF] = useState({ name: '', server: '', username: '', password: '' });
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    let server = f.server.trim().replace(/\/+$/, '');
    if (!/^https?:\/\//.test(server)) server = 'http://' + server;
    const a = { id: String(Date.now()), name: f.name.trim() || f.username.trim(), server, username: f.username.trim(), password: f.password.trim() };
    setBusy(true);
    try {
      const r = await api(a, '');
      if (!r || !r.user_info || String(r.user_info.auth) === '0') throw new Error('auth');
      onDone(a);
    } catch (e) {
      Alert.alert('فشل الدخول', 'تأكد من رابط السيرفر واسم المستخدم وكلمة المرور.');
    }
    setBusy(false);
  };
  const field = (k, ph, extra = {}) => (
    <TextInput style={st.input} placeholder={ph} placeholderTextColor={C.dim} value={f[k]}
      onChangeText={(t) => setF({ ...f, [k]: t })} autoCapitalize="none" autoCorrect={false} {...extra} />
  );
  return (
    <Center>
      <Ionicons name="tv" size={56} color={C.red} />
      <Text style={[st.h1, { marginVertical: 16 }]}>إضافة حساب Xtream</Text>
      {field('name', 'اسم الحساب (اختياري)')}
      {field('server', 'http://server.com:8080', { keyboardType: 'url' })}
      {field('username', 'اسم المستخدم')}
      {field('password', 'كلمة المرور', { secureTextEntry: true })}
      <TouchableOpacity style={[st.btnRed, { width: '100%', marginTop: 8 }]} onPress={submit} disabled={busy}>
        {busy ? <ActivityIndicator color="#fff" /> : <Text style={st.btnTxt}>دخول</Text>}
      </TouchableOpacity>
      {onCancel && <TouchableOpacity onPress={onCancel} style={{ marginTop: 16 }}><Text style={{ color: C.dim }}>إلغاء</Text></TouchableOpacity>}
    </Center>
  );
}

// ───────── الملفات الشخصية (مثل نتفلكس) ─────────
const AV_COLORS = ['#e53935', '#1e88e5', '#43a047', '#fb8c00', '#8e24aa', '#00acc1', '#f4511e', '#6d4c41'];
const AV_EMOJI = ['😎', '🦁', '🐼', '🚀', '🎮', '⚽', '🎬', '👑'];
const ACCENTS = ['#e53935', '#1e88e5', '#43a047', '#fb8c00', '#8e24aa', '#00acc1', '#d81b60', '#fdd835'];
// ───────── الثيمات: مواسم + حسب القائمة ─────────
const THEMES = {
  ramadan: { accent: '#d4a017', bg: ['#2a1f05', '#0a0c11'], icon: '🌙🏮', title: 'رمضان كريم' },
  eid: { accent: '#26a69a', bg: ['#052a26', '#0a0c11'], icon: '🎉🐑', title: 'عيد مبارك' },
  worldcup: { accent: '#43a047', bg: ['#06290f', '#0a0c11'], icon: '🏆⚽', title: 'موسم البطولة' },
  anime: { accent: '#ab47bc', bg: ['#2a0f33', '#0a0c11'], icon: '🍥🌸', title: 'عالم الانمي' },
  indian: { accent: '#fb8c00', bg: ['#331a00', '#0a0c11'], icon: '🪔🇮🇳', title: 'بوليوود' },
  horror: { accent: '#b71c1c', bg: ['#260000', '#050505'], icon: '🩸🕯', title: 'رعب' },
  kids: { accent: '#29b6f6', bg: ['#062a3d', '#0a0c11'], icon: '🎈🧸', title: 'عالم الأطفال' },
  sports: { accent: '#43a047', bg: ['#06290f', '#0a0c11'], icon: '⚽🏟', title: 'الرياضة' },
};
// تواريخ تقريبية (± يوم حسب رؤية الهلال)
const SEASONS = [
  ['ramadan', '2027-02-07', '2027-03-08'], ['eid', '2027-03-09', '2027-03-12'], ['eid', '2027-05-15', '2027-05-19'],
  ['ramadan', '2028-01-27', '2028-02-25'], ['eid', '2028-02-26', '2028-02-29'], ['eid', '2028-05-04', '2028-05-08'], ['worldcup', '2028-06-09', '2028-07-09'],
  ['ramadan', '2029-01-15', '2029-02-13'], ['eid', '2029-02-14', '2029-02-17'], ['eid', '2029-04-23', '2029-04-27'],
  ['ramadan', '2030-01-05', '2030-02-03'], ['eid', '2030-02-04', '2030-02-07'], ['eid', '2030-04-12', '2030-04-16'], ['worldcup', '2030-06-08', '2030-07-21'],
];
THEMES.arabic = { accent: '#c9a227', bg: ['#231b06', '#0a0c11'], icon: '🌙', title: 'عربي' };
const GENRE_THEMES = [
  [/action|أكشن|اكشن|حركة/i, { accent: '#ff5722', bg: ['#2b0f05', '#0a0c11'], icon: '💥', title: 'أكشن' }],
  [/comedy|كوميدي|كوميديا/i, { accent: '#fdd835', bg: ['#2b2605', '#0a0c11'], icon: '😂', title: 'كوميدي' }],
  [/romance|رومانس/i, { accent: '#ec407a', bg: ['#2b0716', '#0a0c11'], icon: '❤️', title: 'رومانسي' }],
  [/sci-?fi|science|fantasy|خيال/i, { accent: '#00e5ff', bg: ['#04232b', '#0a0c11'], icon: '🚀', title: 'خيال علمي' }],
  [/crime|thriller|جريمة|إثارة|اثارة|بوليس/i, { accent: '#90a4ae', bg: ['#151b1f', '#0a0c11'], icon: '🕵️', title: 'جريمة وإثارة' }],
  [/document|وثائقي/i, { accent: '#8d6e63', bg: ['#1f1510', '#0a0c11'], icon: '🌍', title: 'وثائقي' }],
  [/drama|دراما/i, { accent: '#7e57c2', bg: ['#1a1030', '#0a0c11'], icon: '🎭', title: 'دراما' }],
  [/turk|ترك/i, { accent: '#e53935', bg: ['#2b0808', '#0a0c11'], icon: '🇹🇷', title: 'تركي' }],
  [/korea|كوري|k-drama/i, { accent: '#42a5f5', bg: ['#071a2b', '#0a0c11'], icon: '🇰🇷', title: 'كوري' }],
  [/4k|uhd|8k/i, { accent: '#ffd54f', bg: ['#262005', '#0a0c11'], icon: '✨', title: '4K' }],
  [/netflix/i, { accent: '#e50914', bg: ['#2b0303', '#0a0c11'], icon: '🎬', title: 'Netflix' }],
];
const PALETTE = ['#e91e63', '#3f51b5', '#009688', '#ff9800', '#795548', '#607d8b', '#9c27b0', '#00bcd4', '#8bc34a', '#ff5252'];
const seasonTheme = (mode) => {
  if (mode === 'off') return null;
  if (mode && mode !== 'auto') return THEMES[mode] || null;
  const t = new Date().toISOString().slice(0, 10);
  const hit = SEASONS.find(([, a, b]) => t >= a && t <= b);
  return hit ? THEMES[hit[0]] : null;
};
const catTheme = (name = '') => {
  if (!global.__themesOn) return null;
  if (/رمضان|ramadan/i.test(name)) return THEMES.ramadan;
  if (isAnime(name)) return THEMES.anime;
  if (isIndian(name)) return THEMES.indian;
  if (/horror|رعب/i.test(name)) return THEMES.horror;
  if (/kid|child|cartoon|disney|أطفال|اطفال|كرتون|spacetoon|سبيستون/i.test(name)) return THEMES.kids;
  if (SPORT.test(name)) return THEMES.sports;
  for (const [re, th] of GENRE_THEMES) if (re.test(name)) return th;
  if (ARAB_CAT.test(name) && !FOREIGN_CAT.test(name)) return THEMES.arabic;
  // أي قائمة ثانية: لون خاص فيها محسوب من اسمها
  let h = 0; for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const a = PALETTE[h % PALETTE.length];
  return { accent: a, bg: [a + '40', '#0a0c11'], icon: '🎬', title: parseName(name).clean, raw: true };
};
// التبويبات المخفية ما بتنرسم من جديد (أسرع بكثير لما تبدّل بين التبويبات)
const Freeze = React.memo(({ children }) => children, (prev, next) => !prev.active && !next.active);
// سحب من طرف الشاشة اليسار = رجوع (متل الآيفون)
function EdgeBack({ onBack, tx }) {
  const back = useRef(onBack); back.current = onBack;
  const pr = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true, // الشريط على طرف الشاشة بياخد اللمسة فوراً
    onMoveShouldSetPanResponder: () => true,
    onPanResponderTerminationRequest: () => false,
    onPanResponderMove: (e, g) => { if (tx) tx.setValue(Math.max(0, g.dx)); },
    onPanResponderRelease: (e, g) => {
      const go = g.dx > W * 0.28 || (g.vx > 0.4 && g.dx > 30);
      if (tx) {
        if (go) Animated.timing(tx, { toValue: W, duration: 180, useNativeDriver: true }).start(() => { back.current(); });
        else Animated.spring(tx, { toValue: 0, useNativeDriver: true }).start();
      } else if (go) back.current();
      if (go) tick();
    },
    onPanResponderTerminate: () => { if (tx) Animated.spring(tx, { toValue: 0, useNativeDriver: true }).start(); },
  }), []);
  return <View {...pr.panHandlers} style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 28, zIndex: 999 }} />;
}
// منطقة فاضية فوق النافذة السفلية: سحب لتحت أو كبسة = إغلاق
function SwipeDown({ onClose }) {
  const cl = useRef(onClose); cl.current = onClose;
  const pr = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderRelease: (e, g) => { if (g.dy > 40 || (Math.abs(g.dx) < 10 && Math.abs(g.dy) < 10)) cl.current(); },
  }), []);
  return <View {...pr.panHandlers} style={{ flex: 1 }} />;
}
function ThemeBg({ theme }) {
  if (!theme) return null;
  return <LinearGradient pointerEvents="none" colors={theme.bg} locations={[0, 0.55]} style={StyleSheet.absoluteFill} />;
}
const ThemeRibbon = ({ theme }) => (theme ? (
  <View style={{ marginHorizontal: 16, marginBottom: 8, borderRadius: 12, paddingVertical: 8, paddingHorizontal: 12, backgroundColor: theme.accent + '33', borderWidth: 1, borderColor: theme.accent, flexDirection: 'row', alignItems: 'center' }}>
    <Text style={{ fontSize: 18 }}>{theme.icon}</Text>
    <Text style={{ color: '#fff', fontWeight: '800', marginLeft: 8 }}>{theme.raw ? R(theme.title) : theme.title}</Text>
  </View>
) : null);
const KIDS = /kid|child|cartoon|anime|family|disney|pixar|أطفال|اطفال|كرتون|انمي|أنمي|عائل|spacetoon|سبيستون|براعم/i;

function PinModal({ profile, onOk, onCancel }) {
  const [pin, setPin] = useState('');
  const check = (v) => {
    setPin(v);
    if (v.length === 4) { if (v === profile.pin) onOk(); else { Alert.alert('رمز خاطئ'); setPin(''); } }
  };
  return (
    <Modal supportedOrientations={ORIENT} visible transparent animationType="fade" onRequestClose={onCancel}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', alignItems: 'center', justifyContent: 'center', padding: 30 }}>
        <Avatar av={profile.avatar} size={80} />
        <Text style={[st.h2, { marginVertical: 14 }]}>أدخل رمز {R(profile.name)}</Text>
        <TextInput style={[st.input, { width: 200, textAlign: 'center', fontSize: 28, letterSpacing: 14 }]} value={pin} onChangeText={check} keyboardType="number-pad" secureTextEntry maxLength={4} autoFocus />
        <TouchableOpacity onPress={onCancel}><Text style={{ color: C.dim, marginTop: 10 }}>إلغاء</Text></TouchableOpacity>
      </View>
    </Modal>
  );
}
function Avatar({ av, size = 100 }) {
  const r = size * 0.18;
  if (av && av.type === 'img') return <Image source={{ uri: av.value }} style={{ width: size, height: size, borderRadius: r }} />;
  const a = av || { color: AV_COLORS[0], value: AV_EMOJI[0] };
  return (
    <View style={{ width: size, height: size, borderRadius: r, backgroundColor: a.color, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontSize: size * 0.5 }}>{a.value}</Text>
    </View>
  );
}

function useAccountInfo(accounts) {
  const [info, setInfo] = useState({});
  useEffect(() => {
    accounts.forEach((a) => api(a, '').then((r) => setInfo((m) => ({ ...m, [a.id]: r && r.user_info }))).catch(() => {}));
  }, [accounts.length]);
  return info;
}

function ProfilePicker({ profiles, accounts, onPick, onEdit, onAdd }) {
  applyAccent('#e53935');
  const [edit, setEdit] = useState(false);
  const [locked, setLocked] = useState(null);
  const unlock = async (p, isEdit) => {
    const go = () => (isEdit ? onEdit(p) : onPick(p));
    if (p.faceid) {
      try {
        const r = await LocalAuthentication.authenticateAsync({ promptMessage: `فتح ${p.name}`, cancelLabel: 'إلغاء', disableDeviceFallback: !!p.pin });
        if (r.success) return go();
      } catch (e) {}
      if (!p.pin) return;
    }
    if (p.pin) setLocked({ p, edit: isEdit }); else go();
  };
  const info = useAccountInfo(accounts);
  const size = (W - 32 * 2 - 24) / 2;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <StatusBar barStyle="light-content" />
      <View style={[st.header, { justifyContent: 'center' }]}>
        <TouchableOpacity style={{ position: 'absolute', left: 16 }} onPress={() => global.__setLang && global.__setLang(global.__lang === 'en' ? 'ar' : 'en')}>
          <Text style={{ color: '#fff', fontWeight: '800' }}>{global.__lang === 'en' ? R('🌐 عربي') : '🌐 English'}</Text>
        </TouchableOpacity>
        <Text style={st.h2}>{edit ? 'تعديل الملفات' : 'مين بيتفرّج؟'}</Text>
        <TouchableOpacity style={{ position: 'absolute', right: 16 }} onPress={() => setEdit(!edit)}>
          <Text style={{ color: '#fff', fontWeight: '700' }}>{edit ? 'تم' : 'تعديل'}</Text>
        </TouchableOpacity>
      </View>
      <ScrollView contentContainerStyle={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 24, padding: 32 }}>
        {profiles.map((p) => {
          const acc = accounts.find((a) => a.id === p.accId);
          return (
            <TouchableOpacity key={p.id} style={{ width: size, alignItems: 'center' }} onPress={() => unlock(p, edit)}>
              <View>
                <Avatar av={p.avatar} size={size} />
                {edit && <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.5)', borderRadius: size * 0.18, alignItems: 'center', justifyContent: 'center' }]}><Ionicons name="pencil" size={36} color="#fff" /></View>}
              </View>
              <Text style={[st.h3, { marginTop: 8 }]}>{p.kids ? '🧸 ' : ''}{p.pin || p.faceid ? '🔒 ' : ''}{p.name}</Text>
              {acc && <Text style={{ color: C.dim, fontSize: 11, textAlign: 'center', marginTop: 2 }}>{expiryText(info[acc.id])}</Text>}
            </TouchableOpacity>
          );
        })}
        {profiles.length < 6 && (
          <TouchableOpacity style={{ width: size, alignItems: 'center' }} onPress={onAdd}>
            <View style={{ width: size, height: size, borderRadius: size * 0.18, borderWidth: 2, borderColor: '#444', alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="add" size={60} color="#888" />
            </View>
            <Text style={[st.h3, { marginTop: 8, color: C.dim }]}>إضافة ملف</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
      {locked && <PinModal profile={locked.p} onCancel={() => setLocked(null)} onOk={() => { const l = locked; setLocked(null); l.edit ? onEdit(l.p) : onPick(l.p); }} />}
    </SafeAreaView>
  );
}

function ProfileEditor({ init, accounts, onSave, onDelete, onCancel, onAddAccount, canDelete }) {
  const [name, setName] = useState(init.name || '');
  const [avatar, setAvatar] = useState(init.avatar || { type: 'emoji', value: AV_EMOJI[Math.floor(Math.random() * 8)], color: AV_COLORS[Math.floor(Math.random() * 8)] });
  const [accId, setAccId] = useState(init.accId || (accounts[0] && accounts[0].id));
  const [kids, setKids] = useState(!!init.kids);
  const [pin, setPin] = useState(init.pin || '');
  const [accent, setAccent] = useState(init.accent || ACCENTS[0]);
  const [faceid, setFaceid] = useState(!!init.faceid);
  const id = init.id || String(Date.now());
  const pickPhoto = async () => {
    try {
      const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.3, base64: true });
      if (!r.canceled && r.assets && r.assets[0] && r.assets[0].base64) setAvatar({ type: 'img', value: 'data:image/jpeg;base64,' + r.assets[0].base64 });
    } catch (e) { Alert.alert('تعذّر فتح الصور', String(e.message || e)); }
  };
  const save = () => {
    if (!name.trim()) return Alert.alert('اكتب اسم الملف');
    if (pin && !/^\d{4}$/.test(pin)) return Alert.alert('الرمز لازم يكون 4 أرقام');
    onSave({ id, name: name.trim(), avatar, accId, kids, pin, accent, faceid });
  };
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <StatusBar barStyle="light-content" />
      <View style={st.header}>
        {onCancel ? <TouchableOpacity onPress={onCancel}><Text style={{ color: C.dim }}>إلغاء</Text></TouchableOpacity> : <View />}
        <Text style={st.h2}>{init.isNew ? 'ملف جديد' : 'تعديل الملف'}</Text>
        <TouchableOpacity onPress={save}><Text style={{ color: C.red, fontWeight: '800', fontSize: 16 }}>حفظ</Text></TouchableOpacity>
      </View>
      <ScrollView contentContainerStyle={{ padding: 20, alignItems: 'center' }}>
        <Avatar av={avatar} size={130} />
        <TouchableOpacity style={[st.btnDark, { marginTop: 14 }]} onPress={pickPhoto}>
          <Ionicons name="image-outline" size={18} color="#fff" /><Text style={st.btnTxt}> صورة من الجوال</Text>
        </TouchableOpacity>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12, marginVertical: 18 }}>
          {AV_EMOJI.map((e, i) => (
            <TouchableOpacity key={e} onPress={() => setAvatar({ type: 'emoji', value: e, color: AV_COLORS[i] })}>
              <Avatar av={{ type: 'emoji', value: e, color: AV_COLORS[i] }} size={56} />
            </TouchableOpacity>
          ))}
        </View>
        <TextInput style={st.input} placeholder="اسم الملف" placeholderTextColor={C.dim} value={name} onChangeText={setName} />
        <View style={[st.sheetRow, { width: '100%', paddingHorizontal: 4 }]}>
          <Text style={st.sheetTxt}>🧸 وضع الأطفال (كرتون ومحتوى عائلي بس)</Text>
          <Switch value={kids} onValueChange={setKids} />
        </View>
        <View style={[st.sheetRow, { width: '100%', paddingHorizontal: 4 }]}>
          <Text style={st.sheetTxt}>🔒 رمز PIN (اختياري)</Text>
          <TextInput style={[st.input, { width: 110, marginBottom: 0, textAlign: 'center', backgroundColor: C.card2 }]} value={pin} onChangeText={(v) => setPin(v.replace(/\D/g, '').slice(0, 4))} keyboardType="number-pad" secureTextEntry maxLength={4} placeholder="----" placeholderTextColor={C.dim} />
        </View>
        <View style={[st.sheetRow, { width: '100%', paddingHorizontal: 4 }]}>
          <Text style={st.sheetTxt}>🙂 قفل بـ Face ID</Text>
          <Switch value={faceid} onValueChange={setFaceid} />
        </View>
        <Text style={[st.h3, { alignSelf: 'flex-start', marginTop: 14, marginBottom: 8 }]}>لون التطبيق</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, alignSelf: 'flex-start' }}>
          {ACCENTS.map((c) => (
            <TouchableOpacity key={c} onPress={() => setAccent(c)} style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: c, borderWidth: accent === c ? 3 : 0, borderColor: '#fff' }} />
          ))}
        </View>
        <Text style={[st.h3, { alignSelf: 'flex-start', marginTop: 10, marginBottom: 6 }]}>الحساب المرتبط</Text>
        {accounts.map((a) => (
          <TouchableOpacity key={a.id} style={[st.sheetRow, { width: '100%' }]} onPress={() => setAccId(a.id)}>
            <Ionicons name={accId === a.id ? 'radio-button-on' : 'radio-button-off'} size={20} color={C.red} />
            <Text style={st.sheetTxt}>{R(a.name)}</Text>
            <Text style={{ color: C.dim, fontSize: 12 }}>{a.server.replace(/^https?:\/\//, '')}</Text>
          </TouchableOpacity>
        ))}
        <TouchableOpacity style={[st.sheetRow, { width: '100%' }]} onPress={() => onAddAccount({ ...init, id, name, avatar })}>
          <Ionicons name="add-circle" size={20} color="#fff" /><Text style={st.sheetTxt}>إضافة حساب Xtream جديد</Text>
        </TouchableOpacity>
        {!init.isNew && canDelete && (
          <TouchableOpacity style={{ marginTop: 30 }} onPress={() => Alert.alert('حذف الملف', `حذف ${init.name}؟`, [{ text: 'إلغاء' }, { text: 'حذف', style: 'destructive', onPress: () => onDelete(init.id) }])}>
            <Text style={{ color: C.red, fontWeight: '700' }}>حذف الملف</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

// ───────── تجهيز البيانات ─────────
function prepare(lc, ls, vc, vs, sc, ss) {
  const arr = (x) => (Array.isArray(x) ? x : []);
  const sortCats = (cats) => arr(cats)
    .map((c) => ({ ...c, ...parseName(c.category_name) }))
    .sort((a, b) => (isAr(b.category_name) ? 1 : 0) - (isAr(a.category_name) ? 1 : 0));
  const group = (items) => { const m = {}; items.forEach((i) => { (m[i.category_id] = m[i.category_id] || []).push(i); }); return m; };
  const catNames = (cats) => { const m = {}; arr(cats).forEach((c) => { m[c.category_id] = c.category_name || ''; }); return m; };
  const mark = (names, raw) => (s) => {
    const cn = names[s.category_id] || '';
    const ar = isAr(cn) || isAr(s.name) || /[؀-ۿ]/.test(s.name) ? 1 : 0;
    const key = parseName(s.name).clean; // الاسم المنظّف: للبحث والمطابقة بس
    return { ...s, clean: raw ? (s.name || '').trim() : key, key, cat: cn, ar, region: isAnime(cn) || isAnime(s.name) ? 'anime' : isIndian(cn) || isIndian(s.name) ? 'indian' : arabOrig(s.name || '', cn) ? 'ar' : 'foreign' };
  };
  const arFirst = (l) => l.sort((a, b) => b.ar - a.ar);
  const live = arFirst(arr(ls).filter((s) => !isSep(s.name)).map(mark(catNames(lc))));
  const movies = arFirst(arr(vs).map(mark(catNames(vc), true)));
  const series = arFirst(arr(ss).map(mark(catNames(sc), true)));
  const titles = new Map();
  movies.forEach((m) => { const k = norm(m.key); if (k && !titles.has(k)) titles.set(k, { type: 'movie', item: m }); });
  series.forEach((m) => { const k = norm(m.key); if (k && !titles.has(k)) titles.set(k, { type: 'series', item: m }); });
  return {
    liveCats: sortCats(lc), live, liveBy: group(live),
    movieCats: sortCats(vc), movies, movieBy: group(movies),
    movieRecent: [...movies].sort((a, b) => b.ar - a.ar || (+b.added || 0) - (+a.added || 0)).slice(0, 40),
    seriesCats: sortCats(sc), series, seriesBy: group(series),
    seriesRecent: [...series].sort((a, b) => b.ar - a.ar || (+b.last_modified || 0) - (+a.last_modified || 0)).slice(0, 40),
    titles,
  };
}

// ═════════ المزامنة مع الآيفون عن طريق Firebase (Firestore REST) ═════════
// نفس الخوارزمية موجودة بتطبيق الآيفون. البيانات بصيغة مشتركة:
// { list:{'movie:ID':{s,at}}, prog:{'movie:ID'|'ep:ID':{pos,dur,at,...}}, rate:{'movie:ID':{v,at}}, eprate:{SID:{eps,counts,name,img,at}}, top:{key:{ids,at}}, live:{ids,at} }
const FB_KEY = 'AIzaSyAVi-y75snUp4wvnjP2sj1xqM_K_OvUQBM';
const FB_PROJECT = 'iptv-sync-6560f';
const fbUrl = (code) => `https://firestore.googleapis.com/v1/projects/${FB_PROJECT}/databases/(default)/documents/sync/${encodeURIComponent(code)}?key=${FB_KEY}`;
async function fbGet(code) {
  const r = await fetch(fbUrl(code));
  if (r.status === 404) return {};
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const j = await r.json();
  try { return JSON.parse(((j.fields || {}).data || {}).stringValue || '{}'); } catch (e) { return {}; }
}
async function fbPut(code, obj) {
  const r = await fetch(fbUrl(code), { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: { data: { stringValue: JSON.stringify(obj) }, at: { integerValue: String(Date.now()) } } }) });
  if (!r.ok) throw new Error('HTTP ' + r.status);
}
const newSyncCode = () => { const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < 28; i++) s += a[Math.floor(Math.random() * a.length)]; return s; };
const pkey = (name) => String(name || 'p').trim().toLowerCase();

// دمج: لكل عنصر الأحدث بيربح، والحذف بينحفظ كـ {del:1}
function syncMerge(local, remote, last) {
  local = local || {}; remote = remote || {}; last = last || {};
  const now = Date.now(); const out = {};
  for (const sec of ['list', 'prog', 'rate', 'eprate']) {
    const L = local[sec] || {}, R = remote[sec] || {}, Z = last[sec] || {}; const o = {};
    new Set([...Object.keys(L), ...Object.keys(R), ...Object.keys(Z)]).forEach((k) => {
      let l = L[k]; const r = R[k], z = Z[k];
      if (!l && z && !z.del) l = { del: 1, at: now }; // انحذف هون من آخر مزامنة
      else if (!l && z && z.del) l = z;
      const pick = !l ? r : !r ? l : ((l.at || 0) >= (r.at || 0) ? l : r);
      if (pick && !(pick.del && now - (pick.at || 0) > 60 * 864e5)) o[k] = pick;
    });
    out[sec] = o;
  }
  const lw = (lv, rv, zv) => { // قوائم كاملة (التوب والمفضلة)
    const changed = JSON.stringify(lv || []) !== JSON.stringify((zv && zv.ids) || []);
    const l = { ids: lv || [], at: changed ? now : ((zv && zv.at) || 0) };
    return !rv ? l : (l.at >= (rv.at || 0) ? l : rv);
  };
  out.top = {};
  const tk = new Set([...Object.keys(local.top || {}), ...Object.keys(remote.top || {})]);
  tk.forEach((k) => { out.top[k] = lw((local.top || {})[k], (remote.top || {})[k], (last.top || {})[k]); });
  out.live = lw(local.live, remote.live, last.live);
  return out;
}
const live_ = (m) => Object.fromEntries(Object.entries(m || {}).filter(([, v]) => v && !v.del));


// ───── تحويل بيانات الآيفون للصيغة المشتركة وبالعكس ─────
const extOf = (u = '') => ((u.match(/\.(\w{2,4})(\?|$)/) || [])[1] || '');
function phoneToShared({ fav, prog, myTop, myRates, epMine, d, orphans, last }) {
  const out = { list: {}, prog: {}, rate: {}, eprate: {}, top: {}, live: Object.keys((fav || {}).live || {}) };
  ['movie', 'series'].forEach((t) => Object.entries((fav || {})[t] || {}).forEach(([id, v]) => { out.list[t + ':' + id] = { s: v.status || 'later', at: v.at || v.addedAt || 0 }; }));
  const sidOf = (q) => { const x = q && d && d.series.find((z) => z.key === q || z.clean === q); return x ? String(x.series_id) : ''; };
  Object.entries(prog || {}).forEach(([k, v]) => {
    const m = v.meta || {};
    if (k[0] === 'm') out.prog['movie:' + k.slice(1)] = { pos: v.pos, dur: v.dur, at: v.t || 0, ext: extOf(v.url), title: m.title || '', img: m.image || '' };
    else if (k[0] === 'e') out.prog['ep:' + k.slice(1)] = { pos: v.pos, dur: v.dur, at: v.t || 0, ext: extOf(v.url), sid: m.sid ? String(m.sid) : sidOf(m.base && m.base.q), season: m.season, ep: m.ep, title: (m.base && m.base.title) || m.title || '', img: m.image || '' };
  });
  Object.entries(myRates || {}).forEach(([k, v]) => { const mm = k.match(/^(movie|series)(.+)$/); if (mm && v && v.stars) out.rate[mm[1] + ':' + mm[2]] = { v: v.stars * 2, at: v.at || 0, note: v.note || '' }; });
  Object.entries(epMine || {}).forEach(([sid, v]) => { out.eprate[sid] = { eps: v.eps, counts: v.counts || {}, name: v.name, img: v.cover, at: v.at || 0 }; });
  Object.entries(myTop || {}).forEach(([k, l]) => { out.top[k] = (l || []).map((z) => String(z.id)); });
  // عناصر من الجهاز الثاني مش موجودة بسيرفر هالجهاز: منرجّعها كما هي عشان ما تنحذف
  (orphans || []).forEach(([sec, k]) => { if (last && last[sec] && last[sec][k] && !out[sec][k]) out[sec][k] = last[sec][k]; });
  return out;
}
function phoneFromShared(sh, { d, acc, setFav, setProg, setMyTopRaw, setMyRates, setEpMine }) {
  const find = (t, id) => (t === 'movie' ? d.movies.find((z) => String(z.stream_id) === id) : t === 'series' ? d.series.find((z) => String(z.series_id) === id) : d.live.find((z) => String(z.stream_id) === id));
  const orphans = [];
  const fav = { live: {}, movie: {}, series: {} };
  Object.entries(live_(sh.list)).forEach(([k, v]) => { const [t, id] = k.split(':'); const it = find(t, id); if (!it) return orphans.push(['list', k]); fav[t][id] = { item: it, addedAt: v.at, at: v.at, status: v.s }; });
  ((sh.live && sh.live.ids) || []).forEach((id) => { const it = find('live', id); if (it) fav.live[id] = it; });
  setFav((old) => ({ ...fav, live: { ...fav.live } }));
  const p = {};
  Object.entries(live_(sh.prog)).forEach(([k, v]) => {
    const [t, id] = k.split(':');
    if (t === 'movie') { const it = find('movie', id); p['m' + id] = { meta: { title: (it && it.clean) || v.title, image: v.img || (it && it.stream_icon), ftype: 'movie', fid: id, kind: 'movie', region: it && it.region }, url: vodUrl(acc, id, v.ext || (it && it.container_extension)), pos: v.pos, dur: v.dur, t: v.at }; }
    else { const it = v.sid && find('series', v.sid); const nm = (it && it.clean) || v.title; p['e' + id] = { meta: { title: `${nm} - م${v.season || ''} ح${v.ep || ''}`, image: v.img || (it && it.cover), kind: 'series', region: it && it.region, base: { type: 'series', title: nm, q: (it && it.key) || nm }, sid: v.sid, season: v.season, ep: v.ep }, url: epUrl(acc, id, v.ext), pos: v.pos, dur: v.dur, t: v.at }; }
  });
  setProg(() => p);
  const r = {}; Object.entries(live_(sh.rate)).forEach(([k, v]) => { const [t, id] = k.split(':'); r[t + id] = { stars: Math.max(1, Math.min(5, Math.round(v.v / 2))), note: v.note || '', at: v.at }; });
  setMyRates(() => r);
  const e = {}; Object.entries(live_(sh.eprate)).forEach(([sid, v]) => { const it = find('series', sid); e[sid] = { eps: v.eps, counts: v.counts, name: v.name, cover: v.img, item: it || undefined, at: v.at }; });
  setEpMine(() => e);
  const top = {};
  Object.entries(sh.top || {}).forEach(([k, v]) => { const t = k.split('_')[0]; top[k] = (v.ids || []).map((id) => { const it = find(t, id); if (!it) { orphans.push(['top', k]); return null; } return { type: t, id, item: it }; }).filter(Boolean); });
  setMyTopRaw(() => top);
  return orphans;
}
function useCloudSync(st) {
  const ref = useRef(st); ref.current = st;
  const busy = useRef(false); const timer = useRef(null); const applying = useRef(false);
  const run = useCallback(async (quiet = true) => {
    const s0 = ref.current; if (!s0.d || busy.current) return;
    const code = await AsyncStorage.getItem('synccode').catch(() => null);
    if (!code) return;
    busy.current = true;
    try {
      const pk2 = pkey(s0.profile.name);
      const lastRaw = await AsyncStorage.getItem('synclast_' + s0.profile.id); const last = lastRaw ? JSON.parse(lastRaw) : {};
      const orRaw = await AsyncStorage.getItem('syncorph_' + s0.profile.id); const orphans = orRaw ? JSON.parse(orRaw) : [];
      const doc = await fbGet(code);
      const remote = ((doc.profiles || {})[pk2]) || {};
      const merged = syncMerge(phoneToShared({ ...s0, orphans, last }), remote, last);
      applying.current = true;
      const orph = phoneFromShared(merged, s0);
      setTimeout(() => { applying.current = false; }, 1500);
      await AsyncStorage.setItem('synclast_' + s0.profile.id, JSON.stringify(merged));
      await AsyncStorage.setItem('syncorph_' + s0.profile.id, JSON.stringify(orph));
      if (JSON.stringify(merged) !== JSON.stringify(remote)) { doc.profiles = { ...(doc.profiles || {}), [pk2]: merged }; await fbPut(code, doc); }
      await AsyncStorage.setItem('syncat', String(Date.now()));
      if (!quiet) Alert.alert('☁️ تمت المزامنة');
    } catch (e) { if (!quiet) Alert.alert('تعذّرت المزامنة', String((e && e.message) || e)); }
    busy.current = false;
  }, []);
  global.__syncNow = run;
  // أول ما تتحمّل البيانات، ولما يرجع التطبيق للواجهة، وبعد أي تعديل بـ ٤ ثواني
  useEffect(() => { if (st.d) run(); }, [!!st.d]);
  useEffect(() => { const sub = AppState.addEventListener('change', (x) => { if (x === 'active') run(); }); return () => sub.remove(); }, []);
  useEffect(() => { if (!st.d || applying.current) return; clearTimeout(timer.current); timer.current = setTimeout(() => run(), 4000); }, [st.fav, st.prog, st.myTop, st.myRates, st.epMine]);
}

function Main({ acc, profile, tmdbKey, setTmdbKey, omdbKey, setOmdbKey, onSwitch }) {
  const pk = profile.id;
  const [themeMode, setThemeMode] = usePersist('theme_' + pk, 'auto');
  const season = seasonTheme(themeMode);
  global.__themesOn = themeMode !== 'off';
  global.__baseAccent = (season && season.accent) || profile.accent || '#e53935';
  applyAccent(global.__baseAccent);
  const [stats, setStats] = usePersist('stats_' + pk, { days: {}, type: {}, region: {} });
  const [rems, setRems] = usePersist('rem_' + pk, []);
  const [seen, setSeen, seenLoaded] = usePersist('seen_' + pk, {});
  const [statsOpen, setStatsOpen] = useState(false);
  const [lastCh, setLastCh] = usePersist('lastch_' + pk, null);
  const [resumeLive, setResumeLive] = usePersist('resumelive_' + pk, false);
  const [refreshing, setRefreshing] = useState(false);
  const [quick, setQuick] = useState(null);
  const [speedOpen, setSpeedOpen] = useState(false);
  const [myRates, setMyRates] = usePersist('myrate_' + pk, {});
  const [epMine, setEpMine] = usePersist('eprate_' + pk, {});
  const setEpMineV = (sid, meta, sea, ep, v, counts) => setEpMine((m) => { const o = m[sid] || { eps: {} }; const eps = { ...o.eps }; if (v == null) delete eps[sea + '_' + ep]; else eps[sea + '_' + ep] = v; const n = { ...m }; if (!Object.keys(eps).length) delete n[sid]; else n[sid] = { ...o, ...meta, counts: { ...(o.counts || {}), ...(counts || {}) }, eps, at: Date.now() }; return n; });
  // ───── التحميل للمشاهدة بدون نت ─────
  const [dls, setDls, dlLoaded] = usePersist('downloads_' + acc.id, []);
  const jobs = useRef({});
  useEffect(() => { if (dlLoaded) setDls((l) => l.map((x) => (x.status === 'downloading' ? { ...x, status: 'paused' } : x))); }, [dlLoaded]);
  const updDl = (id, patch) => setDls((l) => l.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  const runDl = (id, url, file, resumeData, attempt = 0) => {
    let last = 0;
    // المحاولة الأولى بالخلفية، وإذا فشلت بنجرّب تحميل عادي من الأول (بعض السيرفرات بترفض تحميل الخلفية)
    const bg = attempt === 0;
    const job = FileSystem.createDownloadResumable(url, file, { headers: { 'User-Agent': UA, Accept: '*/*', Connection: 'keep-alive' }, sessionType: bg ? FileSystem.FileSystemSessionType.BACKGROUND : FileSystem.FileSystemSessionType.FOREGROUND }, (pr) => {
      const now = Date.now(); if (now - last < 1000) return; last = now;
      const total = pr.totalBytesExpectedToWrite;
      updDl(id, { progress: total > 0 ? pr.totalBytesWritten / total : 0, size: total, got: pr.totalBytesWritten });
    }, resumeData || undefined);
    jobs.current[id] = job;
    (resumeData ? job.resumeAsync() : job.downloadAsync()).then((r) => {
      if (!r) return; // انوقف مؤقتاً
      if (r.status && r.status >= 400) throw new Error('HTTP ' + r.status);
      return FileSystem.getInfoAsync(file).then((inf) => {
        // ملف صغير جداً = السيرفر رجّع رسالة خطأ بدل الفيلم
        if (!inf.exists || (inf.size || 0) < 200000) throw new Error('السيرفر رفض التحميل' + (r.status ? ' (HTTP ' + r.status + ')' : ''));
        updDl(id, { status: 'done', progress: 1, resumeData: null, size: inf.size, got: inf.size });
      });
    }).then(() => {
      delete jobs.current[id];
    }).catch((e) => {
      if (jobs.current[id] && jobs.current[id].__stop) return;
      delete jobs.current[id];
      if (attempt < 2) {
        updDl(id, { status: 'downloading', progress: 0, got: 0, resumeData: null, error: null });
        FileSystem.deleteAsync(file, { idempotent: true }).catch(() => {}).then(() => setTimeout(() => runDl(id, url, file, null, attempt + 1), 1500));
        return;
      }
      updDl(id, { status: 'error', error: String((e && e.message) || e) });
    });
  };
  const dl = {
    list: dls,
    get: (id) => dls.find((x) => x.id === id),
    start: async (it) => {
      await FileSystem.makeDirectoryAsync(FileSystem.documentDirectory + 'dl/', { intermediates: true }).catch(() => {});
      const file = FileSystem.documentDirectory + 'dl/' + it.id + '.' + (it.ext || 'mp4');
      setDls((l) => [{ ...it, file, status: 'downloading', progress: 0, size: 0, got: 0, addedAt: Date.now() }, ...l.filter((x) => x.id !== it.id)]);
      runDl(it.id, it.url, file, null);
    },
    pause: async (id) => {
      const j = jobs.current[id]; if (!j) return updDl(id, { status: 'paused' });
      j.__stop = true;
      try { const sv = await j.pauseAsync(); updDl(id, { status: 'paused', resumeData: sv && sv.resumeData }); } catch (e) { updDl(id, { status: 'paused' }); }
      delete jobs.current[id];
    },
    resume: (x) => {
      updDl(x.id, { status: 'downloading', error: null });
      if (x.status === 'error') { FileSystem.deleteAsync(x.file, { idempotent: true }).catch(() => {}).then(() => runDl(x.id, x.url, x.file, null, 1)); updDl(x.id, { progress: 0, got: 0, resumeData: null }); }
      else runDl(x.id, x.url, x.file, x.resumeData);
    },
    remove: async (x) => {
      const j = jobs.current[x.id];
      if (j) { j.__stop = true; try { await j.pauseAsync(); } catch (e) {} delete jobs.current[x.id]; }
      FileSystem.deleteAsync(x.file, { idempotent: true }).catch(() => {});
      setDls((l) => l.filter((z) => z.id !== x.id));
    },
  };
  const [autoDel, setAutoDel] = usePersist('autodel_' + pk, false);
  const dlRef = useRef(null); dlRef.current = dl;
  const autoDelRef = useRef(false); autoDelRef.current = autoDel;
  const [liveKey, setLiveKey] = useState(0);
  const [liveCat, setLiveCat] = useState(null);
  const [myTopRaw, setMyTopRaw] = usePersist('mytop_' + pk, {});
  // كل قائمة توب لحالها: أفلام عربي، أفلام أجنبي، أفلام انمي، ونفسها للمسلسلات
  const splitAll = (o) => {
    if (!o || !o.all) return o;
    const n = { ...o }; delete n.all;
    o.all.forEach((x) => { const k = x.type + '_all'; n[k] = [...(n[k] || []), x]; });
    return n;
  };
  const myTop = useMemo(() => {
    if (!Array.isArray(myTopRaw)) return splitAll(myTopRaw || {});
    const o = {}; myTopRaw.forEach((x) => { const k = topKey(x.type, x.item && x.item.region); (o[k] = o[k] || []).push(x); }); return o;
  }, [myTopRaw]);
  const setMyTop = (fn) => setMyTopRaw((old) => {
    let cur = old;
    if (Array.isArray(old)) { cur = {}; old.forEach((x) => { const k = topKey(x.type, x.item && x.item.region); (cur[k] = cur[k] || []).push(x); }); }
    return fn(splitAll(cur || {}));
  });
  global.__tmdbKey = tmdbKey; global.__kids = !!profile.kids; global.__quick = setQuick;
  const setMyRate = (k, v) => setMyRates((m) => ({ ...m, [k]: { ...v, at: Date.now() } }));
  const startTab = useRef(false);
  const newAlerted = useRef(false);
  const [tab, setTabRaw] = useState('home');
  const [visited, setVisited] = useState({ home: true });
  const [topSig, setTopSig] = useState(0);
  const setTab = (k) => { setVisited((v) => (v[k] ? v : { ...v, [k]: true })); setTabRaw(k); };
  const pressTab = (k) => { tick(); if (k === tab) setTopSig((n) => n + 1); else setTab(k); };
  // شريط "تراجع"
  const [toast, setToast] = useState(null);
  const toastT = useRef(null);
  const showUndo = (msg, undoFn) => { clearTimeout(toastT.current); setToast({ msg, undoFn }); toastT.current = setTimeout(() => setToast(null), 5000); };
  const [d, setD] = useState(null);
  const [err, setErr] = useState(null);
  const [ui, setUi] = useState(null);
  const [fav, setFav] = usePersist('fav_' + pk, { live: {}, movie: {}, series: {} });
  const [prog, setProg] = usePersist('prog_' + pk, {});
  const [recent, setRecent] = usePersist('recent_' + pk, []);
  const [hidden, setHidden] = usePersist('hidden_' + pk, []);
  useCloudSync({ d, acc, profile, fav, prog, myTop, myRates, epMine, setFav, setProg, setMyTopRaw, setMyRates, setEpMine });
  const [player, setPlayer] = useState(null);
  const [detail, setDetail] = useState(null);
  const [actor, setActor] = useState(null);
  const [menu, setMenu] = useState(false);
  const [keyDraft, setKeyDraft] = useState(tmdbKey);
  const [omdbDraft, setOmdbDraft] = useState(omdbKey);

  const cacheFile = FileSystem.documentDirectory + 'cache_' + acc.id + '.json';
  const build = (r) => {
    if (profile.kids) {
        // وضع الأطفال: نخلي بس فئات الكرتون والعائلة
        const keep = (cats, items) => {
          const ok = new Set((Array.isArray(cats) ? cats : []).filter((c) => KIDS.test(c.category_name || '')).map((c) => c.category_id));
          return [(Array.isArray(cats) ? cats : []).filter((c) => ok.has(c.category_id)), (Array.isArray(items) ? items : []).filter((i) => ok.has(i.category_id))];
        };
        const [lc, ls] = keep(r[0], r[1]); const [vc, vs] = keep(r[2], r[3]); const [sc, ss] = keep(r[4], r[5]);
        return prepare(lc, ls, vc, vs, sc, ss);
    }
    return prepare(...r);
  };
  const load = useCallback(async (force) => {
    setErr(null);
    let had = false;
    // نفتح فوراً من النسخة المحفوظة، وبعدين نحدّث بالخلفية
    if (!force) {
      try { const r = JSON.parse(await FileSystem.readAsStringAsync(cacheFile)); if (Array.isArray(r) && r.length === 6) { setD(build(r)); had = true; } } catch (e) {}
    }
    if (!had) setD(null);
    setRefreshing(true);
    try {
      const [u, ...r] = await Promise.all(['', 'get_live_categories', 'get_live_streams', 'get_vod_categories', 'get_vod_streams', 'get_series_categories', 'get_series'].map((x) => api(acc, x)));
      const info = u && u.user_info;
      setUi(info);
      setD(build(r));
      FileSystem.writeAsStringAsync(cacheFile, JSON.stringify(r)).catch(() => {});
      // تنبيه قبل انتهاء الاشتراك
      if (info && info.exp_date && info.exp_date !== 'null') {
        const days = Math.ceil((+info.exp_date * 1000 - Date.now()) / 86400000);
        const today = new Date().toISOString().slice(0, 10);
        const k = 'expwarn_' + acc.id;
        if (days >= 0 && days <= 7 && (await AsyncStorage.getItem(k)) !== today) {
          AsyncStorage.setItem(k, today);
          Alert.alert('⚠️ الاشتراك قرّب يخلص', `باقي ${days} يوم على انتهاء اشتراك ${acc.name}.\n${expiryText(info)}`);
        }
      }
    } catch (e) { if (!had) setErr(String(e.message || e)); }
    setRefreshing(false);
  }, [acc]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { if (d && !startTab.current) { sfx('open'); startTab.current = true; if (resumeLive && lastCh) setTab('live'); } }, [d, resumeLive, lastCh]);

  // اختصارات أيقونة التطبيق (ضغطة مطوّلة على الأيقونة)
  const onQuick = (a) => {
    if (!a || !a.id) return;
    if (a.id === 'continue') {
      const last = Object.entries(prog).map(([k, v]) => ({ k, ...v })).filter((v) => v.dur && v.pos / v.dur < 0.95).sort((x2, y) => y.t - x2.t)[0];
      if (last) setPlayer({ url: last.url, title: last.meta.title, key: last.k, meta: last.meta, tech: last.meta.tech, kind: last.meta.kind, region: last.meta.region, resume: last.pos });
      else setTab('home');
    } else if (a.id === 'lastch') { setLiveCat(null); setLiveKey((k) => k + 1); setTab('live'); }
    else if (a.id === 'matches') { setLiveCat('sports'); setLiveKey((k) => k + 1); setTab('live'); }
    else if (a.id === 'search') setTab('search');
  };
  const quickRef = useRef(onQuick); quickRef.current = onQuick;
  useEffect(() => {
    try {
      QuickActions.setItems([
        { id: 'continue', title: 'كمّل المشاهدة', icon: 'symbol:play.circle.fill' },
        { id: 'lastch', title: 'آخر قناة', subtitle: lastCh ? lastCh.clean : null, icon: 'symbol:dot.radiowaves.left.and.right' },
        { id: 'matches', title: 'المباريات والنتائج', icon: 'symbol:sportscourt.fill' },
        { id: 'search', title: 'بحث', icon: 'symbol:magnifyingglass' },
      ]).catch(() => {});
    } catch (e) {}
  }, [lastCh && lastCh.stream_id]);
  useEffect(() => {
    if (!d) return;
    let sub;
    try {
      if (QuickActions.initial && !global.__quickDone) { global.__quickDone = true; setTimeout(() => quickRef.current(QuickActions.initial), 600); }
      sub = QuickActions.addListener((a) => quickRef.current(a));
    } catch (e) {}
    return () => { try { sub && sub.remove(); } catch (e) {} };
  }, [!!d]);

  const exportBackup = async () => {
    try {
      const keys = await AsyncStorage.getAllKeys();
      const pairs = await AsyncStorage.multiGet(keys);
      const file = FileSystem.cacheDirectory + `IPTV-backup-${new Date().toISOString().slice(0, 10)}.json`;
      await FileSystem.writeAsStringAsync(file, JSON.stringify({ app: 'iptv', v: 1, data: pairs }));
      await Sharing.shareAsync(file, { mimeType: 'application/json', dialogTitle: 'حفظ النسخة الاحتياطية' });
    } catch (e) { Alert.alert('تعذّر التصدير', String(e.message || e)); }
  };
  const importBackup = async () => {
    try {
      const r = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
      if (r.canceled || !r.assets || !r.assets[0]) return;
      const j = JSON.parse(await FileSystem.readAsStringAsync(r.assets[0].uri));
      if (!j || j.app !== 'iptv' || !Array.isArray(j.data)) throw new Error('الملف مش نسخة احتياطية من التطبيق');
      Alert.alert('استرجاع النسخة', 'رح تتبدّل كل البيانات الحالية بالنسخة. متأكد؟', [{ text: 'إلغاء' }, { text: 'استرجاع', style: 'destructive', onPress: async () => {
        await AsyncStorage.clear(); await AsyncStorage.multiSet(j.data.filter((x) => x && x[1] != null));
        setMenu(false); global.__reloadApp && global.__reloadApp();
      } }]);
    } catch (e) { Alert.alert('تعذّر الاستيراد', String(e.message || e)); }
  };

  const toggleFav = (type, id, item) => { tick('ok'); if (!((fav[type] || {})[id])) sfx('pop'); return toggleFavRaw(type, id, item); };
  const toggleFavRaw = (type, id, item) => setFav((p) => {
    const t = { ...(p[type] || {}) };
    if (t[id]) delete t[id];
    else t[id] = type === 'live' ? item : { item, addedAt: Date.now(), at: Date.now(), status: 'later' };
    return { ...p, [type]: t };
  });
  const setStatus = (type, id, item, status) => { tick('ok'); sfx('pop'); return setStatusRaw(type, id, item, status); };
  const setStatusRaw = (type, id, item, status) => setFav((p) => {
    const t = { ...(p[type] || {}) };
    t[id] = { ...(t[id] || { item, addedAt: Date.now() }), status, at: Date.now() };
    return { ...p, [type]: t };
  });
  const saveProg = useCallback((p, pos, dur) => {
    setProg((x) => ({ ...x, [p.key]: { meta: p.meta, url: p.url, pos, dur, t: Date.now() } }));
    // حذف المحمّل تلقائياً بعد ما تخلص تحضره
    if (autoDelRef.current && dur > 0 && pos / dur > 0.95 && dlRef.current) {
      const it = dlRef.current.get(p.key);
      if (it && it.status === 'done') setTimeout(() => dlRef.current && dlRef.current.remove(it), 3000);
    }
    const m = p.meta || {};
    if (m.ftype && dur > 0 && pos / dur > 0.92)
      setFav((f) => { const t = f[m.ftype] || {}; if (!t[m.fid] || t[m.fid].status === 'watched') return f; return { ...f, [m.ftype]: { ...t, [m.fid]: { ...t[m.fid], status: 'watched' } } }; });
  }, []);

  const addWatch = useCallback((sec, kind, region) => {
    const day = new Date().toISOString().slice(0, 10);
    setStats((s0) => {
      const s = s0 || { days: {}, type: {}, region: {} };
      const dd = { ...((s.days || {})[day] || {}) }; dd[kind] = (dd[kind] || 0) + sec;
      const rg = region || (kind === 'live' ? 'live' : 'foreign');
      return { days: { ...(s.days || {}), [day]: dd }, type: { ...(s.type || {}), [kind]: ((s.type || {})[kind] || 0) + sec }, region: { ...(s.region || {}), [rg]: ((s.region || {})[rg] || 0) + sec } };
    });
  }, []);

  // تذكيرات البرامج (تشتغل والتطبيق مفتوح)
  useEffect(() => {
    const iv = setInterval(() => {
      const now = Date.now() / 1000;
      const due = rems.filter((r) => r.start - now <= 60 && r.start - now > -600);
      if (!due.length) return;
      setRems((rs) => rs.filter((r) => !due.some((x) => x.id === r.id)));
      due.forEach((r) => Alert.alert('⏰ بيبلّش هلّق', `${r.title}\nعلى ${r.channel}`, [{ text: 'لاحقاً' }, { text: 'شاهد', onPress: () => setPlayer({ url: liveUrl(acc, r.streamId), title: r.channel, kind: 'live' }) }]));
    }, 20000);
    return () => clearInterval(iv);
  }, [rems]);

  // حلقات جديدة لمسلسلات قائمتي
  const newEps = useMemo(() => {
    const set = new Set();
    if (!d || !seenLoaded) return set;
    Object.keys(fav.series || {}).forEach((id) => {
      const cur = d.series.find((x) => String(x.series_id) === id);
      if (cur && seen[id] && +cur.last_modified > +seen[id]) set.add(id);
    });
    return set;
  }, [d, fav, seen, seenLoaded]);
  useEffect(() => {
    if (!d || !seenLoaded) return;
    const init = {};
    Object.keys(fav.series || {}).forEach((id) => { if (!seen[id]) { const cur = d.series.find((x) => String(x.series_id) === id); if (cur) init[id] = cur.last_modified || 1; } });
    if (Object.keys(init).length) setSeen((s) => ({ ...s, ...init }));
    if (newEps.size && !newAlerted.current) {
      newAlerted.current = true;
      const names = [...newEps].map((id) => (d.series.find((x) => String(x.series_id) === id) || {}).clean).filter(Boolean);
      Alert.alert('🆕 حلقات جديدة', names.slice(0, 8).join('\n'));
    }
  }, [d, fav, seenLoaded, newEps.size]);
  const markSeen = (id) => { const cur = d && d.series.find((x) => String(x.series_id) === String(id)); if (cur) setSeen((s) => ({ ...s, [id]: cur.last_modified || 1 })); };

  if (err) return <Center><Text style={st.h2}>تعذّر تحميل البيانات</Text><Text style={{ color: C.dim, marginVertical: 8 }}>{err}</Text><TouchableOpacity style={st.btnRed} onPress={load}><Text style={st.btnTxt}>إعادة المحاولة</Text></TouchableOpacity><TouchableOpacity style={{ marginTop: 14 }} onPress={onSwitch}><Text style={{ color: C.dim }}>تبديل الملف</Text></TouchableOpacity></Center>;
  if (!d) return <HomeSkeleton />;
  if (false) return <Center><Avatar av={profile.avatar} size={80} /><ActivityIndicator color={C.red} size="large" style={{ marginTop: 20 }} /><Text style={{ color: C.dim, marginTop: 12 }}>جاري تحميل القنوات والأفلام…</Text></Center>;

  const actorEl = actor ? <ActorModal {...{ d, tmdbKey }} actor={actor} onClose={() => setActor(null)} onOpen={(x) => { const back = { actor, prev: detail }; setActor(null); later(() => { setDetail(null); later(() => setDetail({ ...x, back })); }); }} /> : null;
  const removeProg = (k) => { const prev = prog; setProg((pp) => { const n = { ...pp }; delete n[k]; return n; }); showUndo('انشال من متابعة المشاهدة', () => setProg(() => prev)); };
  const playerEl = player ? <PlayerModal p={player} onClose={() => setPlayer(null)} onProgress={saveProg} onWatched={addWatch} /> : null;
  const common = { d, acc, fav, toggleFav, setStatus, prog, tmdbKey, omdbKey, openPlayer: setPlayer, openDetail: setDetail, openActor: setActor, newEps, markSeen, rems, setRems, myRates, setMyRate, epMine, setEpMineV, myTop, setMyTop, dl, undo: showUndo, topSig, removeProg };
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <StatusBar barStyle="light-content" />
      {visited.home && <View style={{ flex: 1, display: tab === 'home' ? 'flex' : 'none' }}><Freeze active={tab === 'home'}><Home {...common} profile={profile} onMenu={() => setMenu(true)} onSearch={() => setTab('search')} stats={stats} season={season} active={tab === 'home'} /></Freeze></View>}
      {visited.search && <View style={{ flex: 1, display: tab === 'search' ? 'flex' : 'none' }}><Freeze active={tab === 'search'}><SearchScreen {...common} onBack={() => setTab('home')} active={tab === 'search'} /></Freeze></View>}
      {visited.live && <View style={{ flex: 1, display: tab === 'live' ? 'flex' : 'none' }}><Freeze active={tab === 'live'}><Live {...common} key={'live' + liveKey} recent={recent} setRecent={setRecent} hidden={hidden} setHidden={setHidden} initial={(resumeLive || (liveKey > 0 && !liveCat)) ? lastCh : null} initialCat={liveCat} onChannel={setLastCh} active={tab === 'live'} /></Freeze></View>}
      {refreshing && <TopProgress />}
      {visited.movie && <View style={{ flex: 1, display: tab === 'movie' ? 'flex' : 'none' }}><Freeze active={tab === 'movie'}><Vod {...common} type="movie" active={tab === 'movie'} /></Freeze></View>}
      {visited.series && <View style={{ flex: 1, display: tab === 'series' ? 'flex' : 'none' }}><Freeze active={tab === 'series'}><Vod {...common} type="series" active={tab === 'series'} /></Freeze></View>}
      {visited.list && <View style={{ flex: 1, display: tab === 'list' ? 'flex' : 'none' }}><Freeze active={tab === 'list'}><MyList {...common} active={tab === 'list'} /></Freeze></View>}
      <TabBar tab={tab} setTab={pressTab} />
      {toast && (
        <View style={{ position: 'absolute', left: 16, right: 16, bottom: 104, backgroundColor: '#2a2f3c', borderRadius: 14, padding: 12, flexDirection: 'row', alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.4, shadowRadius: 10 }}>
          <Text style={{ color: '#fff', flex: 1 }}>{toast.msg}</Text>
          <TouchableOpacity onPress={() => { toast.undoFn && toast.undoFn(); setToast(null); tick('ok'); }}><Text style={{ color: C.red, fontWeight: '900', fontSize: 15 }}>تراجع</Text></TouchableOpacity>
        </View>
      )}
      {/* المشغّل لازم يفتح جوّا صفحة التفاصيل إذا كانت مفتوحة، لأن iOS ما بيعرض نافذتين فوق بعض */}
      {detail && <Detail {...common} key={detail.type + idOf(detail.type, detail.item)} x={detail} onClose={() => { const b = detail && detail.back; setDetail(null); if (b && b.prev) later(() => { setDetail(b.prev); later(() => setActor(b.actor)); }); }} overlay={<>{actorEl}{playerEl}</>} />}
      {!detail && actorEl}
      {!detail && playerEl}
      {quick && <QuickView {...common} x={quick} onClose={() => setQuick(null)} onOpen={(x) => { setQuick(null); later(() => setDetail(x)); }} />}
      {speedOpen && <SpeedModal acc={acc} d={d} onClose={() => setSpeedOpen(false)} />}
      {statsOpen && <StatsModal stats={stats} onClose={() => setStatsOpen(false)} />}
      <Modal supportedOrientations={ORIENT} visible={menu} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setMenu(false)}>
        <View style={{ flex: 1, backgroundColor: C.bg }}>
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} scrollEventThrottle={16} onScrollEndDrag={(e) => { if (e.nativeEvent.contentOffset.y < -80) setMenu(false); }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8, marginBottom: 16 }}>
            <Text style={{ color: '#fff', fontSize: 34, fontWeight: '900' }}>الإعدادات</Text>
            <TouchableOpacity onPress={() => setMenu(false)} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: C.card2, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="close" size={24} color="#fff" /></TouchableOpacity>
          </View>
          <TouchableOpacity activeOpacity={0.8} onPress={() => { setMenu(false); onSwitch(); }} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: C.card, borderRadius: 18, padding: 16 }}>
            <Avatar av={profile.avatar} size={60} />
            <View style={{ marginLeft: 14, flex: 1 }}>
              <Text style={{ color: C.gold, fontSize: 13, fontWeight: '700' }}>👑 {expiryText(ui)}</Text>
              <Text style={{ color: '#fff', fontSize: 20, fontWeight: '800', marginTop: 2 }}>{R(profile.name)}</Text>
              <Text style={{ color: C.dim, marginTop: 2 }}>{R(acc.name)}{ui ? R(' · ' + (ui.active_cons || 0) + '/' + (ui.max_connections || '?')) : ''}</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={C.dim} />
          </TouchableOpacity>
          <SGroup title="الحساب">
            <SRow icon="people" color="#3b5bdb" label="تبديل الملف الشخصي" onPress={() => { setMenu(false); onSwitch(); }} />
            <SRow icon="stats-chart" color="#7048e8" label="إحصائيات المشاهدة" onPress={() => { setMenu(false); later(() => setStatsOpen(true)); }} />
            <SRow icon="cloud-upload-outline" color="#2b8a3e" label="تصدير نسخة احتياطية" onPress={() => { setMenu(false); exportBackup(); }} />
            <SRow icon="cloud-download-outline" color="#1c7ed6" label="استرجاع نسخة احتياطية" onPress={importBackup} last />
          </SGroup>
          <SGroup title="عام">
            <SRow icon="radio-outline" color="#e03131" label="افتح على آخر قناة" value={!!resumeLive} onValue={setResumeLive} />
            <SRow icon="trash-bin-outline" color="#c2255c" label="احذف المحمّل بعد المشاهدة" value={!!autoDel} onValue={setAutoDel} />
            <SRow icon="speedometer-outline" color="#e8590c" label="فحص سرعة السيرفر" onPress={() => { setMenu(false); later(() => setSpeedOpen(true)); }} />
            <SRow icon="refresh" color="#0ca678" label="تحديث القوائم" onPress={() => { setMenu(false); load(true); }} last />
          </SGroup>
          <SGroup title="المظهر">
            <SRow icon="contrast" color="#495057" label="وضع OLED (أسود حقيقي)" value={(global.__ui || {}).oled !== false} onValue={(v) => global.__ui && global.__ui.setOled(v)} />
            <SRow icon="pulse" color="#f08c00" label="اهتزاز خفيف" value={(global.__ui || {}).hapt !== false} onValue={(v) => global.__ui && global.__ui.setHapt(v)} />
            <SRow icon="musical-note" color="#d6336c" label="أصوات خفيفة" value={(global.__ui || {}).sfx !== false} onValue={(v) => global.__ui && global.__ui.setSfx(v)} />
            <SRow icon="hardware-chip-outline" color="#0b7285" label="فك الترميز بالهاردوير" sub="أوفر للبطارية. إذا فيديو ما اشتغل طفّيه" value={(global.__ui || {}).hwdec !== false} onValue={(v) => global.__ui && global.__ui.setHwdec(v)} last />
          </SGroup>
          <SGroup title="☁️ المزامنة مع الكمبيوتر"><SyncBox /></SGroup>
          <SGroup title="🌐 اللغة / Language">
            <View style={{ flexDirection: 'row', gap: 8, padding: 12 }}>
              {[['ar', R('العربية')], ['en', 'English']].map(([k, l]) => (
                <TouchableOpacity key={k} style={[st.chip, (global.__lang || 'ar') === k && st.chipOn]} onPress={() => global.__setLang && global.__setLang(k)}><Text style={{ color: '#fff', fontWeight: '700' }}>{l}</Text></TouchableOpacity>
              ))}
            </View>
          </SGroup>
          <SGroup title="🎨 الثيمات">
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, padding: 12 }}>
              {[['auto', 'تلقائي حسب الموسم'], ['off', 'بدون ثيمات'], ['ramadan', 'معاينة رمضان'], ['eid', 'معاينة العيد'], ['worldcup', 'معاينة البطولة']].map(([k, l]) => (
                <TouchableOpacity key={k} style={[st.chip, themeMode === k && st.chipOn]} onPress={() => setThemeMode(k)}><Text style={{ color: '#fff', fontWeight: '700', fontSize: 12 }}>{l}</Text></TouchableOpacity>
              ))}
            </View>
          </SGroup>
          <SGroup title="مفاتيح الخدمات">
            <View style={{ padding: 12 }}>
              <Text style={{ color: C.dim, marginBottom: 6 }}>TMDB (صور الممثلين وأعمالهم)</Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TextInput style={[st.input, { flex: 1, marginBottom: 0 }]} placeholder="API Key" placeholderTextColor={C.dim} value={keyDraft} onChangeText={setKeyDraft} autoCapitalize="none" autoCorrect={false} />
                <TouchableOpacity style={st.btnRed} onPress={() => { setTmdbKey(keyDraft.trim()); Alert.alert('تم الحفظ'); }}><Text style={st.btnTxt}>حفظ</Text></TouchableOpacity>
              </View>
              <Text style={{ color: C.dim, marginBottom: 6, marginTop: 12 }}>OMDb (تقييمات IMDb)</Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TextInput style={[st.input, { flex: 1, marginBottom: 0 }]} placeholder="OMDb API Key" placeholderTextColor={C.dim} value={omdbDraft} onChangeText={setOmdbDraft} autoCapitalize="none" autoCorrect={false} />
                <TouchableOpacity style={st.btnRed} onPress={() => { setOmdbKey(omdbDraft.trim()); Alert.alert('تم الحفظ'); }}><Text style={st.btnTxt}>حفظ</Text></TouchableOpacity>
              </View>
            </View>
          </SGroup>
        </ScrollView></View>
      </Modal>
    </View>
  );
}

function StatsModal({ stats, onClose }) {
  const days = stats.days || {};
  const hrs = (s) => (s / 3600).toFixed(1);
  const month = new Date().toISOString().slice(0, 7);
  const monthTotal = Object.entries(days).filter(([k]) => k.startsWith(month)).reduce((a, [, v]) => a + Object.values(v).reduce((x, y) => x + y, 0), 0);
  const last7 = [...Array(7)].map((_, i) => { const dt = new Date(Date.now() - (6 - i) * 86400000); const k = dt.toISOString().slice(0, 10); const v = days[k] || {}; return { k, label: ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'][dt.getDay()], sec: Object.values(v).reduce((x, y) => x + y, 0) }; });
  const max = Math.max(1, ...last7.map((x) => x.sec));
  const type = stats.type || {}; const region = stats.region || {};
  const tot = (o) => Math.max(1, Object.values(o).reduce((a, b) => a + b, 0));
  const Bar = ({ label, v, all, color }) => (
    <View style={{ marginVertical: 6 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={{ color: '#fff' }}>{label}</Text><Text style={{ color: C.dim }}>{hrs(v || 0)} ساعة</Text></View>
      <View style={{ height: 8, backgroundColor: C.card2, borderRadius: 4, marginTop: 4 }}><View style={{ height: 8, width: `${((v || 0) / all) * 100}%`, backgroundColor: color, borderRadius: 4 }} /></View>
    </View>
  );
  return (
    <Modal supportedOrientations={ORIENT} visible animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
        <View style={st.header}><Text style={st.h1}>إحصائياتي</Text><TouchableOpacity onPress={onClose} style={st.iconBtn}><Ionicons name="close" size={24} color="#fff" /></TouchableOpacity></View>
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 60 }}>
          <View style={{ backgroundColor: C.card, borderRadius: 18, padding: 18, alignItems: 'center' }}>
            <Text style={{ color: C.dim }}>هالشهر حضرت</Text>
            <Text style={{ color: '#fff', fontSize: 44, fontWeight: '900' }}>{hrs(monthTotal)}</Text>
            <Text style={{ color: C.dim }}>ساعة</Text>
          </View>
          <Text style={[st.h2, { marginTop: 22, marginBottom: 10 }]}>آخر 7 أيام</Text>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: 140, gap: 8 }}>
            {last7.map((x) => (
              <View key={x.k} style={{ flex: 1, alignItems: 'center' }}>
                <Text style={{ color: C.dim, fontSize: 10 }}>{x.sec ? hrs(x.sec) : ''}</Text>
                <View style={{ width: '70%', height: Math.max(3, (x.sec / max) * 100), backgroundColor: C.red, borderRadius: 4 }} />
                <Text style={{ color: C.dim, fontSize: 10, marginTop: 4 }}>{x.label}</Text>
              </View>
            ))}
          </View>
          <Text style={[st.h2, { marginTop: 22 }]}>حسب النوع</Text>
          <Bar label="🎬 أفلام" v={type.movie} all={tot(type)} color={C.red} />
          <Bar label="📺 مسلسلات" v={type.series} all={tot(type)} color="#1e88e5" />
          <Bar label="📡 بث مباشر" v={type.live} all={tot(type)} color={C.green} />
          <Text style={[st.h2, { marginTop: 22 }]}>حسب التصنيف</Text>
          <Bar label="🌙 عربي" v={region.ar} all={tot(region)} color={C.gold} />
          <Bar label="🌍 أجنبي" v={region.foreign} all={tot(region)} color="#8e24aa" />
          <Bar label="🇮🇳 هندي" v={region.indian} all={tot(region)} color="#fb8c00" />
          <Bar label="🍥 انمي" v={region.anime} all={tot(region)} color="#00acc1" />
          <Bar label="📡 مباشر" v={region.live} all={tot(region)} color={C.green} />
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

// هل التطبيق ظاهر قدامك (مش بالخلفية)؟
// وضع توفير الطاقة بالآيفون: نخفّف الحركات والأصوات
let LOW_POWER = false;
try {
  const Battery = require('expo-battery');
  Battery.isLowPowerModeEnabledAsync().then((v) => { LOW_POWER = !!v; }).catch(() => {});
  Battery.addLowPowerModeListener(({ lowPowerMode }) => { LOW_POWER = !!lowPowerMode; });
} catch (e) {}
function useAppActive() {
  const [on, setOn] = useState(AppState.currentState === 'active');
  useEffect(() => { const sub = AppState.addEventListener('change', (s) => setOn(s === 'active')); return () => sub.remove(); }, []);
  return on;
}
// شريط تحميل رفيع فوق الشاشة
function TopProgress() {
  const x = useRef(new Animated.Value(-W * 0.4)).current;
  useEffect(() => { const a = Animated.loop(Animated.timing(x, { toValue: W, duration: 1100, useNativeDriver: true })); a.start(); return () => a.stop(); }, []);
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, overflow: 'hidden', zIndex: 99 }}>
      <Animated.View style={{ width: W * 0.4, height: 3, backgroundColor: C.red, transform: [{ translateX: x }] }} />
    </View>
  );
}
function TabBar({ tab, setTab }) {
  const tabs = [['home', 'home', 'الرئيسية'], ['live', 'radio', 'مباشر'], ['movie', 'film', 'أفلام'], ['series', 'albums', 'مسلسلات'], ['list', 'bookmark', 'قائمتي']];
  return (
    <BlurView intensity={C.bg === '#000000' ? 0 : 70} tint="dark" style={[st.tabBar, BIG && { left: (W - 620) / 2, right: (W - 620) / 2 }, { overflow: 'hidden', backgroundColor: C.bg === '#000000' ? 'rgba(10,10,12,0.96)' : 'rgba(28,31,40,0.55)' }]}>
      {tabs.map(([k, ic, label]) => (
        <TouchableOpacity key={k} style={[st.tab, tab === k && st.tabOn]} onPress={() => setTab(k)}>
          <Ionicons name={tab === k ? ic : ic + '-outline'} size={21} color={tab === k ? C.red : '#fff'} />
          <Text style={{ color: tab === k ? C.red : '#fff', fontSize: 9.5, fontWeight: '700', marginTop: 2 }} numberOfLines={1}>{label}</Text>
        </TouchableOpacity>
      ))}
    </BlurView>
  );
}

// ───────── المشغّل (VLC — يشغّل كل الصيغ) ─────────
const UA = 'VLC/3.0.20 LibVLC/3.0.20';
const fmt = (s) => { s = Math.max(0, Math.floor(s || 0)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };
const ORIENT = ['portrait', 'landscape', 'landscape-left', 'landscape-right'];
const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];
const SLEEPS = [[0, 'إيقاف'], [15, '15 دقيقة'], [30, '30 دقيقة'], [60, 'ساعة'], [-1, 'نهاية الحلقة']];
const ASPECTS = [['contain', 'المقاس الأصلي'], ['cover', 'ملء الشاشة'], ['fill', 'تمديد'], ['16:9', '16:9'], ['4:3', '4:3'], ['21:9', '21:9']];
const SUB_SIZES = [['S', 'صغير', 70], ['M', 'وسط', 100], ['L', 'كبير', 140], ['XL', 'كبير جداً', 180]];
const SUB_COLORS = [['#ffffff', 16777215], ['#ffeb3b', 16771899], ['#00e5ff', 58879], ['#76ff03', 7798531]];
const SUB_BG = [['none', 'بدون', 0], ['light', 'خفيفة', 110], ['dark', 'غامقة', 220]];
const DEF_SUB = { size: 'M', color: '#ffffff', bg: 'none' };
const subOpts = (ss) => {
  const sz = (SUB_SIZES.find((x) => x[0] === ss.size) || SUB_SIZES[1])[2];
  const col = (SUB_COLORS.find((x) => x[0] === ss.color) || SUB_COLORS[0])[1];
  const bg = (SUB_BG.find((x) => x[0] === ss.bg) || SUB_BG[0])[2];
  return [`--sub-text-scale=${sz}`, `--freetype-color=${col}`, `--freetype-background-opacity=${bg}`, '--freetype-background-color=0', '--freetype-outline-thickness=4'];
};

function VPlayer({ url, style, resume = 0, onTime, onClose, onEnded, onNext, title, tech, kind, subKey, muted, compact, epAll, epId, nextEp, onPickEp, ctrlRef, onPausedChange }) {
  const ref = useRef(null);
  const [paused, setPaused] = useState(false);
  const [t, setT] = useState(0);
  const [dur, setDur] = useState(0);
  const [started, setStarted] = useState(false);
  const [err, setErr] = useState('');
  const [show, setShow] = useState(true);
  const showRef = useRef(true); showRef.current = show;
  // الشاشة بتضل شغّالة وقت التشغيل، ولو وقّفت الفيديو دقيقتين بترجع تطفي طبيعي
  useEffect(() => {
    if (compact) return;
    let KA; try { KA = require('expo-keep-awake'); } catch (e) { return; }
    let tm = null;
    if (!paused) { KA.activateKeepAwakeAsync('player').catch(() => {}); }
    else tm = setTimeout(() => { try { KA.deactivateKeepAwake('player'); } catch (e) {} }, 120000);
    return () => { tm && clearTimeout(tm); };
  }, [paused]);
  useEffect(() => () => { try { require('expo-keep-awake').deactivateKeepAwake('player'); } catch (e) {} }, []);
  const lastUi = useRef(0); const durRef = useRef(0); const errRef = useRef('');
  errRef.current = typeof err === 'undefined' ? '' : err;
  const [key, setKey] = useState(0);
  const [barW, setBarW] = useState(1);
  const [vinfo, setVinfo] = useState(null);
  const [textTrack, setTextTrack] = useState(undefined);
  const [audioTrack, setAudioTrack] = useState(undefined);
  const [subUri, setSubUri] = useState(undefined);
  const [sheet, setSheet] = useState(false);
  const [subLink, setSubLink] = useState('');
  const [rate, setRate] = useState(1);
  const [sleep, setSleep] = useState(0); // دقائق، أو -1 = نهاية الحلقة
  const [sleepAt, setSleepAt] = useState(0);
  const [hint, setHint] = useState('');
  const [skipped, setSkipped] = useState(false);
  const [nextOff, setNextOff] = useState(false);
  const [locked, setLocked] = useState(false);
  const [epSheet, setEpSheet] = useState(false);
  const boxH = useRef(400);
  const [aspect, setAspect] = useState('contain');
  const [subStyle, setSubStyle] = useState(null);
  const [net, setNet] = useState('good');
  const lastAdv = useRef({ t: -1, at: Date.now(), stalls: [] , stalled: false });
  const resumeAt = useRef(resume);
  const tries = useRef(0);
  const resumed = useRef(false);
  const hideT = useRef(null);
  const hintT = useRef(null);
  const boxW = useRef(W);
  const full = !!onClose;

  const flash = (m) => { setHint(m); clearTimeout(hintT.current); hintT.current = setTimeout(() => setHint(''), 900); };
  const poke = () => { setShow(true); clearTimeout(hideT.current); hideT.current = setTimeout(() => setShow(false), 4000); };
  useEffect(() => { poke(); return () => { clearTimeout(hideT.current); clearTimeout(hintT.current); }; }, []);
  const seekTo = (sec) => { if (dur > 0 && ref.current) { ref.current.seek(Math.max(0, Math.min(0.999, sec / dur))); setT(sec); } };

  useEffect(() => { AsyncStorage.getItem('subStyle').then((v) => setSubStyle(v ? { ...DEF_SUB, ...JSON.parse(v) } : DEF_SUB)).catch(() => setSubStyle(DEF_SUB)); }, []);
  const changeSub = (patch) => {
    const ns = { ...subStyle, ...patch };
    setSubStyle(ns); AsyncStorage.setItem('subStyle', JSON.stringify(ns)).catch(() => {});
    resumeAt.current = t; resumed.current = false; setKey((k) => k + 1); // نعيد تشغيل المشغّل بالإعدادات الجديدة من نفس النقطة
  };
  // مؤشر جودة الشبكة: نراقب إذا الفيديو بيعلّق
  useEffect(() => {
    const iv = setInterval(() => {
      const L = lastAdv.current; const now = Date.now();
      if (!started || paused) return;
      if (now - L.at > 1600 && !L.stalled) { L.stalled = true; L.stalls.push(now); }
      L.stalls = L.stalls.filter((x) => now - x < 60000);
      setNet(L.stalled || L.stalls.length >= 3 ? 'bad' : L.stalls.length >= 1 ? 'ok' : 'good');
    }, 1000);
    return () => clearInterval(iv);
  }, [started, paused]);

  // مؤقت النوم
  useEffect(() => {
    if (!sleepAt) return;
    const iv = setInterval(() => { if (Date.now() >= sleepAt) { setPaused(true); setSleepAt(0); setSleep(0); setErr('⏾ مؤقت النوم: تم الإيقاف'); } }, 5000);
    return () => clearInterval(iv);
  }, [sleepAt]);

  // الإيماءات: نقرتين للتقديم/الترجيع، سحب على اليسار للإضاءة
  const H = useRef({});
  if (ctrlRef) ctrlRef.current = { play: () => setPaused(false), pause: () => setPaused(true), toggle: () => setPaused((v) => !v), seekBy: (sec) => seekTo(t + sec), seek: (sec) => seekTo(sec) };
  useEffect(() => { onPausedChange && onPausedChange(paused, t, dur); }, [paused]);
  H.current = { sheet: epSheet, seekBy: (s) => seekTo(t + s), toggle: () => (show ? setShow(false) : poke()), eps: () => { if (epAll && epAll.length) setEpSheet(true); }, zoom: (m) => { setAspect(m); flash(m === 'cover' ? 'ملء الشاشة' : 'المقاس الأصلي'); tick(); }, close: () => { if (onClose) { tick(); onClose(); } } };
  const lastTap = useRef(0);
  const singleT = useRef(null);
  const g0 = useRef(null);
  const pan = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: (e) => {
      if (H.current.sheet) { g0.current = null; return; }
      const x = e.nativeEvent.locationX;
      const bottom = e.nativeEvent.locationY > boxH.current * 0.65;
      const topZone = e.nativeEvent.locationY < boxH.current * 0.28;
      g0.current = { x, b: null, v: null, moved: false, bottom, topZone, pinch0: 0, pinch: 1 };
      if (bottom || topZone) return; // من تحت لفوق = الحلقات، ومن فوق لتحت = إغلاق
      if (x < boxW.current / 2) Brightness.getBrightnessAsync().then((b) => { if (g0.current) g0.current.b = b; }).catch(() => {});
      else VolumeManager.getVolume().then((r) => { if (g0.current) g0.current.v = typeof r === 'number' ? r : r && r.volume; }).catch(() => {});
    },
    onPanResponderMove: (e, g) => {
      const s = g0.current; if (!s) return;
      const tch = e.nativeEvent.touches || [];
      if (tch.length === 2) { // تكبير بإصبعين
        const dist = Math.hypot(tch[0].pageX - tch[1].pageX, tch[0].pageY - tch[1].pageY);
        if (!s.pinch0) s.pinch0 = dist; else s.pinch = dist / s.pinch0;
        s.moved = true; s.isPinch = true; return;
      }
      if (s.isPinch || s.topZone || s.bottom) { if (Math.abs(g.dy) > 14) s.moved = true; return; }
      if (Math.abs(g.dy) > 14) s.moved = true;
      if (s.moved && s.x < boxW.current / 2 && s.b != null) {
        const nb = Math.max(0, Math.min(1, s.b - g.dy / 300));
        Brightness.setBrightnessAsync(nb).catch(() => {});
        setHint(`☀️ ${Math.round(nb * 100)}%`);
      }
      // اليمين: الصوت
      if (s.moved && s.x >= boxW.current / 2 && s.v != null) {
        const nv = Math.max(0, Math.min(1, s.v - g.dy / 300));
        VolumeManager.setVolume(nv, { showUI: false }).catch(() => {});
        setHint(`${nv === 0 ? '🔇' : nv < 0.5 ? '🔉' : '🔊'} ${Math.round(nv * 100)}%`);
      }
    },
    onPanResponderRelease: (e, g) => {
      const s = g0.current; g0.current = null;
      if (s && s.isPinch) { if (s.pinch > 1.15) H.current.zoom('cover'); else if (s.pinch < 0.87) H.current.zoom('contain'); return; }
      if (s && s.bottom && g.dy < -50 && Math.abs(g.dx) < 80) { H.current.eps(); return; }
      if (s && s.topZone && g.dy > 90 && Math.abs(g.dx) < 80) { H.current.close(); return; }
      clearTimeout(hintT.current); hintT.current = setTimeout(() => setHint(''), 700);
      if (!s || s.moved || Math.abs(g.dx) > 14) return;
      const now = Date.now();
      if (now - lastTap.current < 280) {
        clearTimeout(singleT.current); lastTap.current = 0;
        const right = s.x > boxW.current / 2;
        H.current.seekBy(right ? 10 : -10); flash(right ? '⏩ +10' : '⏪ -10');
      } else {
        lastTap.current = now;
        singleT.current = setTimeout(() => H.current.toggle(), 280);
      }
    },
  }), []);

  const h = (vinfo && vinfo.videoSize && vinfo.videoSize.height) || (tech && tech.height);
  const badges = [resLabel(h), tech && tech.fps, tech && tech.codec, rate !== 1 ? `${rate}x` : null, sleep ? '⏾' : null].filter(Boolean);
  const left = dur - t;
  // تخطّي المقدمة: يظهر بس ١٠ ثواني أول الحلقة، ولو كمّلت من نص الحلقة ما بيظهر
  const skipFrom = useRef(null);
  const skipWin = kind === 'series' && dur > 0 && t > 3 && t < 240 && !skipped;
  if (skipWin && skipFrom.current == null) skipFrom.current = t;
  const showSkip = skipWin && skipFrom.current < 120 && t - skipFrom.current < 10;
  useEffect(() => { if (skipFrom.current != null && !skipped && t - skipFrom.current >= 10) setSkipped(true); }, [t]);
  const showNext = !!onNext && dur > 300 && left < 90 && left > 0 && !nextOff && sleep !== -1 && !epSheet;

  const pickSubFile = async () => {
    try {
      const r = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
      if (!r.canceled && r.assets && r.assets[0]) { setSubUri(r.assets[0].uri); setSheet(false); }
    } catch (e) { Alert.alert('تعذّر فتح الملف', String(e.message || e)); }
  };
  const chooseText = (tr) => {
    setTextTrack(tr ? tr.id : -1);
    if (subKey) AsyncStorage.setItem('sub_' + subKey, tr ? tr.name : '__off').catch(() => {});
  };

  return (
    <View style={[{ backgroundColor: '#000' }, style]} onLayout={(e) => { boxW.current = e.nativeEvent.layout.width; boxH.current = e.nativeEvent.layout.height; }}>
      {subStyle && <VLCPlayer
        key={key} ref={ref} style={StyleSheet.absoluteFill} paused={paused} autoplay rate={rate} muted={!!muted}
        resizeMode={aspect.includes(':') ? 'contain' : aspect} videoAspectRatio={aspect.includes(':') ? aspect : undefined}
        textTrack={textTrack} audioTrack={audioTrack} subtitleUri={subUri}
        source={{ uri: url, initType: 2, initOptions: ['--http-user-agent=' + UA, '--network-caching=2000', '--http-reconnect', global.__hwdec === false ? '--codec=avcodec,all' : '--codec=videotoolbox,avcodec,all', ...subOpts(subStyle)] }}
        onLoad={(e) => {
          setVinfo(e);
          if (subKey) AsyncStorage.getItem('sub_' + subKey).then((name) => {
            if (!name) return;
            if (name === '__off') return setTextTrack(-1);
            const tr = (e.textTracks || []).find((x) => x.name === name);
            if (tr) setTextTrack(tr.id);
          }).catch(() => {});
        }}
        onProgress={(e) => {
          const ct = (e.currentTime || 0) / 1000, dd = (e.duration || 0) / 1000;
          if (ct !== lastAdv.current.t) { lastAdv.current.t = ct; lastAdv.current.at = Date.now(); lastAdv.current.stalled = false; }
          // توفير: لما الأزرار مخفية بنحدّث الشاشة مرة بالثانية بس
          const nowMs = Date.now();
          if (showRef.current || nowMs - lastUi.current >= 1000 || !started) { lastUi.current = nowMs; setT(ct); if (dd !== durRef.current) { durRef.current = dd; setDur(dd); } }
          if (!started) setStarted(true); if (errRef.current) setErr(''); tries.current = 0;
          if (!resumed.current && resumeAt.current > 5 && dd > 0) { resumed.current = true; ref.current && ref.current.seek(resumeAt.current / dd); }
          onTime && onTime(ct, dd);
        }}
        onPlaying={() => { setStarted(true); setErr(''); }}
        onEnded={() => {
          if (sleep === -1) { setPaused(true); setErr('⏾ مؤقت النوم: انتهت الحلقة'); return; }
          if (onNext && !nextOff) onNext(); else onEnded && onEnded();
        }}
        onError={() => {
          if (tries.current < 4) { tries.current++; setErr(`إعادة الاتصال… (${tries.current})`); setTimeout(() => setKey((k) => k + 1), 1500); }
          else setErr('تعذّر التشغيل. تأكد من الاشتراك أو جرّب لاحقاً.');
        }}
      />}
      {!locked && <View style={StyleSheet.absoluteFill} {...pan.panHandlers} />}
      {IS_TV && !locked && !show && <RNTouchable hasTVPreferredFocus activeOpacity={1} style={StyleSheet.absoluteFill} onPress={poke} />}
      {locked && (
        <TouchableOpacity activeOpacity={1} style={StyleSheet.absoluteFill} onPress={() => { setShow(true); clearTimeout(hideT.current); hideT.current = setTimeout(() => setShow(false), 2500); }}>
          {show && (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 40 }}>
              <TouchableOpacity style={[st.btnDark, { borderWidth: 1, borderColor: '#fff' }]} onPress={() => { setLocked(false); poke(); }}>
                <Ionicons name="lock-open" size={18} color="#fff" /><Text style={st.btnTxt}> فتح القفل</Text>
              </TouchableOpacity>
            </View>
          )}
        </TouchableOpacity>
      )}

      {(!started || err) ? (
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
          {!err && <ActivityIndicator color="#fff" size="large" />}
          {!!err && <Text style={{ color: '#fff', backgroundColor: 'rgba(0,0,0,0.6)', padding: 10, borderRadius: 10, textAlign: 'center' }}>{err}</Text>}
        </View>
      ) : null}
      {!!hint && (
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
          <Text style={{ color: '#fff', fontSize: 22, fontWeight: '800', backgroundColor: 'rgba(0,0,0,0.55)', paddingVertical: 8, paddingHorizontal: 16, borderRadius: 14 }}>{hint}</Text>
        </View>
      )}

      {show && !locked && (
        <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.38)' }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', padding: full ? 18 : 8, paddingHorizontal: full ? 40 : 8 }}>
            {full && <TouchableOpacity onPress={onClose} style={st.iconBtn}><Ionicons name="close" size={24} color="#fff" /></TouchableOpacity>}
            <View style={{ flex: 1, marginHorizontal: 10 }} pointerEvents="none">
              {!!title && <Text style={st.h3} numberOfLines={1}>{R(title)}</Text>}
              {badges.length > 0 && !compact && (
                <View style={{ flexDirection: 'row', gap: 6, marginTop: 4 }}>
                  {badges.map((b) => <View key={b} style={st.badge}><Text style={st.badgeTxt}>{b}</Text></View>)}
                </View>
              )}
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginRight: 8 }} pointerEvents="none">
              <Ionicons name="cellular" size={16} color={net === 'good' ? C.green : net === 'ok' ? C.gold : C.red} />
              {!compact && <Text style={{ color: '#fff', fontSize: 11, marginLeft: 4 }}>{net === 'good' ? 'ممتاز' : net === 'ok' ? 'متوسط' : 'ضعيف'}</Text>}
            </View>
            {!compact && <TouchableOpacity onPress={() => { const i = ASPECTS.findIndex((a) => a[0] === aspect); const n = ASPECTS[(i + 1) % ASPECTS.length]; setAspect(n[0]); flash(n[1]); poke(); }} style={[st.iconBtn, { marginRight: 8 }]}><Ionicons name="scan-outline" size={20} color="#fff" /></TouchableOpacity>}
            {!compact && <TouchableOpacity onPress={() => { setLocked(true); setShow(false); flash('🔒 الشاشة مقفلة'); }} style={[st.iconBtn, { marginRight: 8 }]}><Ionicons name="lock-closed-outline" size={20} color="#fff" /></TouchableOpacity>}
            {!compact && <TouchableOpacity onPress={() => { setSheet(true); poke(); }} style={st.iconBtn}><Ionicons name="options" size={20} color="#fff" /></TouchableOpacity>}
          </View>
          <View pointerEvents="box-none" style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 50 }}>
            {dur > 0 && <TouchableOpacity hitSlop={14} onPress={() => { tick(); seekTo(t - 10); poke(); }}><Ionicons name="play-back" size={full ? 46 : 34} color="#fff" /></TouchableOpacity>}
            <TouchableOpacity hitSlop={14} onPress={() => { tick(); setPaused(!paused); setErr(''); poke(); }} style={full ? { width: 86, height: 86, borderRadius: 43, backgroundColor: 'rgba(0,0,0,0.35)', alignItems: 'center', justifyContent: 'center' } : null}><Ionicons name={paused ? 'play' : 'pause'} size={full ? 60 : 50} color="#fff" /></TouchableOpacity>
            {dur > 0 && <TouchableOpacity hitSlop={14} onPress={() => { tick(); seekTo(t + 10); poke(); }}><Ionicons name="play-forward" size={full ? 46 : 34} color="#fff" /></TouchableOpacity>}
          </View>
          {dur > 0 ? (
            <View style={{ paddingHorizontal: full ? 40 : 12, paddingBottom: full ? 20 : 8 }}>
              <TouchableOpacity activeOpacity={1} onLayout={(e) => setBarW(e.nativeEvent.layout.width)} onPress={(e) => { seekTo((e.nativeEvent.locationX / barW) * dur); poke(); }} style={{ paddingVertical: 10 }}>
                <View style={{ height: full ? 6 : 4, backgroundColor: '#555', borderRadius: 3 }}>
                  {kind === 'series' && dur > 600 && <View style={{ position: 'absolute', left: 0, width: `${(85 / dur) * 100}%`, height: '100%', backgroundColor: 'rgba(255,213,79,0.45)', borderRadius: 3 }} />}
                  {kind === 'series' && dur > 600 && <View style={{ position: 'absolute', right: 0, width: `${(90 / dur) * 100}%`, height: '100%', backgroundColor: 'rgba(100,181,246,0.5)', borderRadius: 3 }} />}
                  <View style={{ height: '100%', width: `${Math.min(100, (t / dur) * 100)}%`, backgroundColor: C.red, borderRadius: 3 }} />
                  <View style={{ position: 'absolute', left: `${Math.min(100, (t / dur) * 100)}%`, top: full ? -5 : -4, width: full ? 16 : 12, height: full ? 16 : 12, borderRadius: 8, marginLeft: full ? -8 : -6, backgroundColor: '#fff' }} />
                </View>
              </TouchableOpacity>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ color: '#fff', fontSize: 12 }}>{fmt(t)}</Text>
                <Text style={{ color: '#fff', fontSize: 12 }}>-{fmt(left)}</Text>
              </View>
            </View>
          ) : (
            <View pointerEvents="none" style={{ padding: 12, flexDirection: 'row', alignItems: 'center' }}>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: C.red, marginRight: 6 }} /><Text style={{ color: '#fff', fontWeight: '700' }}>مباشر</Text>
            </View>
          )}
        </View>
      )}

      {showSkip && (
        <TouchableOpacity style={[st.floatBtn, { bottom: full ? 90 : 40 }]} onPress={() => { seekTo(t + 85); setSkipped(true); }}>
          <Text style={st.btnTxt}>تخطّي المقدمة ⏭</Text>
        </TouchableOpacity>
      )}
      {showNext && (
        <View style={[st.floatBtn, { bottom: full ? 80 : 40, padding: 10, flexDirection: 'row', gap: 10, alignItems: 'center', maxWidth: 380 }]}>
          {nextEp && nextEp.img ? <Image source={{ uri: nextEp.img }} style={{ width: 96, height: 54, borderRadius: 6, backgroundColor: '#222' }} /> : null}
          <View style={{ flex: 1 }}>
            <Text style={{ color: C.dim, fontSize: 11 }}>الحلقة التالية {left < 25 ? `خلال ${Math.ceil(left)}` : ''}</Text>
            {nextEp && <Text style={st.btnTxt} numberOfLines={1}>م{nextEp.sk} ح{nextEp.n}{nextEp.title ? ` · ${nextEp.title}` : ''}</Text>}
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
              <TouchableOpacity style={[st.btnRed, { paddingVertical: 6, paddingHorizontal: 12 }]} onPress={() => onNext()}><Ionicons name="play" size={14} color="#fff" /><Text style={[st.btnTxt, { fontSize: 13 }]}> شغّل</Text></TouchableOpacity>
              {epAll && epAll.length > 0 && <TouchableOpacity style={[st.btnDark, { paddingVertical: 6, paddingHorizontal: 12 }]} onPress={() => setEpSheet(true)}><Ionicons name="list" size={14} color="#fff" /><Text style={[st.btnTxt, { fontSize: 13 }]}> الحلقات</Text></TouchableOpacity>}
            </View>
          </View>
          <TouchableOpacity onPress={() => setNextOff(true)} hitSlop={10}><Ionicons name="close" size={18} color="#fff" /></TouchableOpacity>
        </View>
      )}
      {epAll && epAll.length > 0 && show && !epSheet && !locked && (
        <TouchableOpacity onPress={() => setEpSheet(true)} style={{ position: 'absolute', bottom: full ? 64 : 34, alignSelf: 'center', alignItems: 'center' }}>
          <Ionicons name="chevron-up" size={20} color="#fff" />
          <Text style={{ color: '#fff', fontSize: 11, fontWeight: '700' }}>الحلقات</Text>
        </TouchableOpacity>
      )}
      {epSheet && epAll && <EpisodeSheet epAll={epAll} epId={epId} onClose={() => setEpSheet(false)} onPick={(z) => { setEpSheet(false); onPickEp && onPickEp(z); }} />}

      <Modal visible={sheet} transparent animationType="fade" supportedOrientations={['portrait', 'landscape', 'landscape-left', 'landscape-right']} onRequestClose={() => setSheet(false)}>
        <TouchableOpacity activeOpacity={1} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center' }} onPress={() => setSheet(false)}>
          <TouchableOpacity activeOpacity={1} style={{ width: 440, maxWidth: '92%', maxHeight: '90%', backgroundColor: C.card, borderRadius: 18, padding: 16 }}>
            <ScrollView>
              <Text style={st.h2}>سرعة التشغيل</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 8 }}>
                {SPEEDS.map((s) => <TouchableOpacity key={s} style={[st.chip, rate === s && st.chipOn]} onPress={() => setRate(s)}><Text style={{ color: '#fff', fontWeight: '700' }}>{s}x</Text></TouchableOpacity>)}
              </View>
              <Text style={[st.h2, { marginTop: 10 }]}>مؤقت النوم</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 8 }}>
                {SLEEPS.map(([m, l]) => <TouchableOpacity key={m} style={[st.chip, sleep === m && st.chipOn]} onPress={() => { setSleep(m); setSleepAt(m > 0 ? Date.now() + m * 60000 : 0); }}><Text style={{ color: '#fff', fontWeight: '700' }}>{l}</Text></TouchableOpacity>)}
              </View>
              <Text style={[st.h2, { marginTop: 10 }]}>الترجمة</Text>
              <TrackRow label="بدون ترجمة" on={textTrack === -1} onPress={() => chooseText(null)} />
              {((vinfo && vinfo.textTracks) || []).filter((x) => x.id !== -1).map((x) => <TrackRow key={'t' + x.id} label={x.name} on={textTrack === x.id} onPress={() => chooseText(x)} />)}
              <TrackRow icon="document-attach-outline" label="إضافة ملف ترجمة (srt / vtt / ass)" onPress={pickSubFile} />
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
                <TextInput style={[st.input, { flex: 1, marginBottom: 0, backgroundColor: C.card2 }]} placeholder="أو الصق رابط ملف ترجمة" placeholderTextColor={C.dim} value={subLink} onChangeText={setSubLink} autoCapitalize="none" autoCorrect={false} />
                <TouchableOpacity style={st.btnRed} onPress={() => { if (subLink.trim()) { setSubUri(subLink.trim()); setSheet(false); } }}><Text style={st.btnTxt}>إضافة</Text></TouchableOpacity>
              </View>
              {subStyle && (
                <>
                  <Text style={[st.h3, { marginTop: 14 }]}>شكل الترجمة</Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
                    {SUB_SIZES.map(([k, l]) => <TouchableOpacity key={k} style={[st.chip, subStyle.size === k && st.chipOn]} onPress={() => changeSub({ size: k })}><Text style={{ color: '#fff', fontWeight: '700' }}>{l}</Text></TouchableOpacity>)}
                  </View>
                  <View style={{ flexDirection: 'row', gap: 12, marginTop: 10, alignItems: 'center' }}>
                    <Text style={{ color: C.dim }}>اللون:</Text>
                    {SUB_COLORS.map(([c]) => <TouchableOpacity key={c} onPress={() => changeSub({ color: c })} style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: c, borderWidth: subStyle.color === c ? 3 : 0, borderColor: C.red }} />)}
                  </View>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10, alignItems: 'center' }}>
                    <Text style={{ color: C.dim }}>الخلفية:</Text>
                    {SUB_BG.map(([k, l]) => <TouchableOpacity key={k} style={[st.chip, subStyle.bg === k && st.chipOn]} onPress={() => changeSub({ bg: k })}><Text style={{ color: '#fff', fontWeight: '700' }}>{l}</Text></TouchableOpacity>)}
                  </View>
                </>
              )}
              <Text style={[st.h2, { marginTop: 16 }]}>حجم الصورة</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 8 }}>
                {ASPECTS.map(([k, l]) => <TouchableOpacity key={k} style={[st.chip, aspect === k && st.chipOn]} onPress={() => setAspect(k)}><Text style={{ color: '#fff', fontWeight: '700' }}>{l}</Text></TouchableOpacity>)}
              </View>
              {((vinfo && vinfo.audioTracks) || []).length > 1 && (
                <>
                  <Text style={[st.h2, { marginTop: 16 }]}>الصوت</Text>
                  {vinfo.audioTracks.filter((x) => x.id !== -1).map((x) => <TrackRow key={'a' + x.id} label={x.name} on={audioTrack === x.id} onPress={() => setAudioTrack(x.id)} />)}
                </>
              )}
              <Text style={[st.h2, { marginTop: 16 }]}>معلومات الفيديو</Text>
              <Text style={{ color: C.dim, marginTop: 6, lineHeight: 22 }}>
                {[
                  vinfo && vinfo.videoSize && vinfo.videoSize.width ? `الدقة: ${vinfo.videoSize.width}×${vinfo.videoSize.height} (${resLabel(vinfo.videoSize.height)})` : tech && tech.height ? `الدقة: ${tech.width}×${tech.height} (${resLabel(tech.height)})` : 'الدقة: …',
                  tech && tech.fps ? `الفريم: ${tech.fps}` : null,
                  tech && tech.codec ? `الترميز: ${tech.codec}` : null,
                  tech && tech.audio ? `الصوت: ${tech.audio}` : null,
                  tech && tech.bitrate ? `البت ريت: ${tech.bitrate} kbps` : null,
                ].filter(Boolean).join('\n')}
              </Text>
              <Text style={{ color: C.dim, marginTop: 12, fontSize: 12 }}>💡 نقرتين يمين/يسار = تقديم/ترجيع 10 ثواني · اسحب على يسار الشاشة للإضاءة وعلى اليمين للصوت</Text>
            </ScrollView>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

// قائمة الحلقات داخل المشغّل (بتطلع بالسحب لفوق)
function EpisodeSheet({ epAll, epId, onClose, onPick }) {
  const cur = epAll.find((z) => z.id === epId) || epAll[0];
  const seasons = [...new Set(epAll.map((z) => z.sk))];
  const [sk, setSk] = useState(cur ? cur.sk : seasons[0]);
  const list = epAll.filter((z) => z.sk === sk);
  const ref = useRef(null);
  const W2 = 178;
  const startIdx = Math.max(0, list.findIndex((z) => z.id === epId));
  const cl = useRef(onClose); cl.current = onClose;
  const pan = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => false,
    // أي سحب عمودي فوق قائمة الحلقات بيخصّها هي، مش المشغّل (عشان ما يتغيّر الصوت)
    onMoveShouldSetPanResponderCapture: (e, g) => Math.abs(g.dy) > 10 && Math.abs(g.dy) > Math.abs(g.dx),
    onPanResponderTerminationRequest: () => false,
    onPanResponderRelease: (e, g) => { if (g.dy > 40) cl.current(); },
  }), []);
  return (
    <View {...pan.panHandlers} onStartShouldSetResponder={() => true} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(10,12,17,0.96)', borderTopLeftRadius: 18, borderTopRightRadius: 18, paddingBottom: 18 }}>
      <View style={{ alignItems: 'center', paddingVertical: 8 }}>
        <View style={{ width: 44, height: 5, borderRadius: 3, backgroundColor: '#555' }} />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, marginBottom: 8 }}>
        <Text style={[st.h3, { marginRight: 12 }]}>الحلقات</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {seasons.map((x) => <TouchableOpacity key={x} onPress={() => setSk(x)} style={[st.chip, { paddingVertical: 5 }, sk === x && st.chipOn]}><Text style={{ color: '#fff', fontWeight: '700', fontSize: 12 }}>الموسم {x}</Text></TouchableOpacity>)}
        </ScrollView>
        <TouchableOpacity onPress={onClose} hitSlop={10} style={{ marginLeft: 10 }}><Ionicons name="chevron-down" size={22} color="#fff" /></TouchableOpacity>
      </View>
      <FlatList ref={ref} horizontal data={list} keyExtractor={(z) => String(z.id)} showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}
        getItemLayout={(_, i) => ({ length: W2 + 12, offset: (W2 + 12) * i, index: i })}
        initialScrollIndex={sk === (cur && cur.sk) ? startIdx : 0}
        renderItem={({ item: z }) => {
          const now = z.id === epId;
          return (
            <TouchableOpacity style={{ width: W2 }} disabled={now} onPress={() => onPick(z)}>
              <View>
                <Image source={{ uri: z.img }} style={{ width: W2, height: 100, borderRadius: 10, backgroundColor: '#222', borderWidth: now ? 3 : 0, borderColor: C.red }} />
                {now && <View style={{ position: 'absolute', top: 6, left: 6, backgroundColor: C.red, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 }}><Text style={{ color: '#fff', fontSize: 10, fontWeight: '900' }}>▶ إنت هون</Text></View>}
              </View>
              <Text style={{ color: now ? C.red : '#fff', fontWeight: '800', marginTop: 6, fontSize: 13 }} numberOfLines={1}>{z.n}. {R(z.title || '')}</Text>
              <Text style={{ color: C.dim, fontSize: 11 }}>{Math.round((z.secs || 0) / 60)} دقيقة</Text>
            </TouchableOpacity>
          );
        }} />
    </View>
  );
}

const TrackRow = ({ label, on, onPress, icon }) => (
  <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#252a36' }} onPress={onPress}>
    <Ionicons name={icon || (on ? 'checkmark-circle' : 'ellipse-outline')} size={20} color={on ? C.red : '#fff'} />
    <Text style={{ color: '#fff', marginLeft: 10, flex: 1 }}>{label}</Text>
  </TouchableOpacity>
);

function PlayerModal({ p: p0, onClose, onProgress, onWatched }) {
  const [p, setP] = useState(p0);
  useEffect(() => { if (Platform.OS !== 'web') return; global.__mpvClosed = () => onClose && onClose(); return () => { global.__mpvClosed = null; }; }, [onClose]);
  const ctrl = useRef(null);
  const nextRef = useRef(null);
  const npT = useRef(0);
  // "قيد التشغيل": شاشة القفل والجزيرة الديناميكية
  useEffect(() => {
    try {
      MusicControl.enableBackgroundMode(true);
      if (MusicControl.handleAudioInterruptions) MusicControl.handleAudioInterruptions(true);
      ['play', 'pause', 'togglePlayPause', 'changePlaybackPosition'].forEach((c) => MusicControl.enableControl(c, true));
      MusicControl.enableControl('skipForward', true, { interval: 10 });
      MusicControl.enableControl('skipBackward', true, { interval: 10 });
      MusicControl.on(Command.play, () => ctrl.current && ctrl.current.play());
      MusicControl.on(Command.pause, () => ctrl.current && ctrl.current.pause());
      MusicControl.on(Command.togglePlayPause, () => ctrl.current && ctrl.current.toggle());
      MusicControl.on(Command.skipForward, () => ctrl.current && ctrl.current.seekBy(10));
      MusicControl.on(Command.skipBackward, () => ctrl.current && ctrl.current.seekBy(-10));
      MusicControl.on(Command.changePlaybackPosition, (pos) => ctrl.current && ctrl.current.seek(+pos));
      MusicControl.on(Command.nextTrack, () => nextRef.current && nextRef.current());
    } catch (e) {}
    return () => { try { MusicControl.resetNowPlaying(); if (MusicControl.stopControl) MusicControl.stopControl(); } catch (e) {} };
  }, []);
  useEffect(() => {
    try {
      MusicControl.enableControl('nextTrack', !!p.next);
      MusicControl.setNowPlaying({ title: String(p.title || ''), artwork: (p.meta && p.meta.image) || undefined, artist: p.kind === 'live' ? 'بث مباشر' : p.kind === 'series' ? 'مسلسل' : 'فيلم', album: 'IPTV', duration: 0, elapsedTime: 0 });
    } catch (e) {}
  }, [p.url]);
  const pRef = useRef(p0);
  pRef.current = p;
  const last = useRef({ t: 0, d: 0, saved: 0 });
  const watched = useRef(0);
  const save = () => { const cp = pRef.current; const { t, d } = last.current; if (cp.key && d > 0 && t > 3) onProgress(cp, t, d); };
  const flushWatch = () => { const cp = pRef.current; if (onWatched && watched.current > 5) onWatched(watched.current, cp.kind || 'movie', cp.region); watched.current = 0; };
  useEffect(() => {
    const tm = setTimeout(() => ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE).catch(() => {}), 400);
    return () => { clearTimeout(tm); save(); flushWatch(); ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(() => {}); };
  }, []);
  const pickEp = p.pickEp ? (z) => {
    save(); flushWatch();
    const n = p.pickEp(z);
    if (n) { last.current = { t: 0, d: 0, saved: 0 }; setP(n); }
  } : null;
  nextRef.current = p.next ? () => goNext && goNext() : null;
  const goNext = p.next ? () => {
    save(); flushWatch();
    const n = p.next();
    if (n) { last.current = { t: 0, d: 0, saved: 0 }; setP(n); } else onClose();
  } : null;
  return (
    <Modal visible animationType="fade" supportedOrientations={['portrait', 'landscape', 'landscape-left', 'landscape-right']} onRequestClose={onClose}>
      <StatusBar hidden />
      <VPlayer
        key={p.url} url={p.url} title={p.title} tech={p.tech} kind={p.kind} subKey={p.subKey} resume={p.resume || 0}
        onClose={onClose} onNext={goNext} onEnded={onClose} style={{ flex: 1 }}
        epAll={p.epAll} epId={p.epId} nextEp={p.nextEp} onPickEp={pickEp} ctrlRef={ctrl}
        onPausedChange={(paused, t, d) => { try { MusicControl.updatePlayback({ state: paused ? MusicControl.STATE_PAUSED : MusicControl.STATE_PLAYING, elapsedTime: t || 0, duration: d || 0 }); } catch (e) {} }}
        onTime={(t, d) => {
          const dt = t - last.current.t;
          if (dt > 0 && dt < 3) watched.current += dt;
          last.current.t = t; last.current.d = d;
          if (Date.now() - npT.current > 4000) { npT.current = Date.now(); try { MusicControl.updatePlayback({ state: MusicControl.STATE_PLAYING, elapsedTime: t, duration: d || 0 }); } catch (e) {} }
          if (Date.now() - last.current.saved > 5000) { last.current.saved = Date.now(); save(); }
        }}
      />
    </Modal>
  );
}

function MiniPlayer({ url, height, muted, title }) {
  const appOn = useAppActive();
  if (!appOn) return <View style={{ width: '100%', height: height || W * 0.5625, backgroundColor: '#000' }} />;
  return <VPlayer url={url} muted={muted} title={title} compact style={{ width: '100%', height: height || W * 0.5625 }} />;
}

// ───────── الرئيسية ─────────
const favItems = (fav, type) => Object.values(fav[type] || {}).map((x) => (x && x.item ? x.item : x));

// يطابق نتائج TMDB مع المكتبة عندك
const matchLocal = (d, list) => {
  const out = []; const seen = new Set();
  (list || []).forEach((w) => {
    const hit = d.titles.get(norm(w.title || w.name || '')) || d.titles.get(norm(w.original_title || w.original_name || ''));
    if (hit && !seen.has(hit.type + idOf(hit.type, hit.item))) { seen.add(hit.type + idOf(hit.type, hit.item)); out.push(hit); }
  });
  return out;
};

function Home({ d, fav, prog, openPlayer, openDetail, onMenu, acc, profile, tmdbKey, onSearch, stats, season, topSig, active, removeProg }) {
  const topRef = useRef(null);
  useEffect(() => { if (topSig && active) { const r = topRef.current; try { r && (r.scrollToOffset ? r.scrollToOffset({ offset: 0, animated: true }) : r.scrollTo({ y: 0, animated: true })); } catch (e) {} } }, [topSig]);

  const [trending, setTrending] = useState([]);
  // البانر: أجنبي مترجم/مدبلج عربي، جديد (هالسنة أو اللي قبلها)، والأولوية للرائج عالمياً ثم الأعلى تقييماً
  const hero = useMemo(() => {
    const yNow = new Date().getFullYear();
    const ok = (x) => !isArabOrig(x) && !!arLabel(x.name);
    const fresh = (x) => (+yearOf(x) || 0) >= yNow - 1;
    const key = (x) => (x.series_id ? 's' + x.series_id : 'm' + x.stream_id);
    const seen = new Set(); const out = [];
    const add = (x) => { if (x && !seen.has(key(x)) && out.length < 12) { seen.add(key(x)); out.push(x); } };
    // ١) الرائج هالأسبوع (مشهور) وجديد
    trending.map((t) => t.item).filter((x) => ok(x) && fresh(x)).forEach(add);
    // ٢) الجديد اللي انضاف حديثاً، مرتّب حسب التقييم، بالتناوب أفلام ومسلسلات
    const newest = (l, f) => [...l].filter((x) => ok(x) && fresh(x)).sort((a, b) => (+b[f] || 0) - (+a[f] || 0)).slice(0, 40).sort((a, b) => (parseFloat(b.rating) || 0) - (parseFloat(a.rating) || 0));
    const m = newest(d.movies, 'added'); const s2 = newest(d.series, 'last_modified');
    for (let k = 0; k < 12; k++) { add(m[k]); add(s2[k]); }
    // ٣) احتياط: أي جديد مترجم
    if (out.length < 6) [...d.movies].filter(ok).sort((a, b) => (+b.added || 0) - (+a.added || 0)).slice(0, 10).forEach(add);
    return out;
  }, [d, trending]);
  const [because, setBecause] = useState(null);
  const [mood, setMood] = useState(null);
  const [moodList, setMoodList] = useState([]);
  const pickRandom = () => {
    const reg = Object.entries((stats && stats.region) || {}).filter(([k]) => k !== 'live').sort((a, b) => b[1] - a[1])[0];
    const pool0 = [...d.movies, ...d.series].filter((x) => parseFloat(x.rating) >= 6.5);
    const pool = (reg ? pool0.filter((x) => x.region === reg[0]) : pool0);
    const list = pool.length > 20 ? pool : pool0.length ? pool0 : [...d.movies];
    const x = list[Math.floor(Math.random() * list.length)];
    if (x) openDetail({ type: x.series_id ? 'series' : 'movie', item: x });
  };
  const pickMood = (g) => {
    if (mood === g) { setMood(null); setMoodList([]); return; }
    setMood(g); setMoodList([]);
    if (!tmdbKey) return;
    Promise.all([1, 2, 3, 4, 5, 6].map((pg) => tmdb(tmdbKey, '/discover/movie', `&with_genres=${g}&sort_by=popularity.desc&vote_count.gte=200&page=${pg}`).catch(() => ({}))))
      .then((rs) => setMoodList(matchLocal(d, rs.flatMap((r) => (r && r.results) || [])))).catch(() => {});
  };
  useEffect(() => {
    if (!tmdbKey) return;
    Promise.all([1, 2, 3, 4, 5].map((pg) => tmdb(tmdbKey, '/trending/all/week', `&page=${pg}`).catch(() => ({}))))
      .then((rs) => setTrending(matchLocal(d, rs.flatMap((r) => (r && r.results) || [])))).catch(() => {});
    const lastBase = Object.values(prog).sort((a, b) => b.t - a.t).map((v) => v.meta && v.meta.base).find(Boolean);
    if (lastBase) {
      const kind = lastBase.type === 'movie' ? 'movie' : 'tv';
      tmdb(tmdbKey, `/search/${kind}`, `&query=${encodeURIComponent((lastBase.q || lastBase.title).replace(/\(.*?\)/g, '').trim())}`).then((r) => {
        const tid = r && r.results && r.results[0] && r.results[0].id;
        if (!tid) return;
        return Promise.all([1, 2].map((pg) => tmdb(tmdbKey, `/${kind}/${tid}/recommendations`, `&page=${pg}`).catch(() => ({})))).then((rs) => {
          const list = matchLocal(d, rs.flatMap((x) => (x && x.results) || []));
          if (list.length) setBecause({ title: lastBase.title, list });
        });
      }).catch(() => {});
    }
  }, []);
  const [idx, setIdx] = useState(0);
  const ref = useRef(null);
  const appOn = useAppActive();
  useEffect(() => {
    if (!hero.length || !active || !appOn) return;
    const iv = setInterval(() => !LOW_POWER && setIdx((i) => { const n = (i + 1) % hero.length; ref.current && ref.current.scrollToIndex({ index: n, animated: true }); return n; }), 6000);
    return () => clearInterval(iv);
  }, [hero.length, active, appOn]);
  const cw = Object.entries(prog).map(([k, v]) => ({ k, ...v })).filter((v) => v.dur && v.pos / v.dur < 0.95).sort((a, b) => b.t - a.t).slice(0, 20);
  const liveFav = Object.values(fav.live || {});
  const later = Object.entries(fav.movie || {}).concat(Object.entries(fav.series || {}).map(([k, v]) => [k, { ...v, type: 'series' }]))
    .filter(([, v]) => v && v.item && v.status !== 'watched').sort((a, b) => b[1].addedAt - a[1].addedAt).map(([, v]) => v);

  return (
    <ScrollView ref={topRef} contentContainerStyle={{ paddingBottom: 120 }}>
      <View>
        <FlatList
          ref={ref} data={hero} horizontal pagingEnabled showsHorizontalScrollIndicator={false}
          keyExtractor={(x) => (x.series_id ? 's' + x.series_id : 'm' + x.stream_id)}
          getItemLayout={(_, i) => ({ length: W, offset: W * i, index: i })}
          onMomentumScrollEnd={(e) => setIdx(Math.round(e.nativeEvent.contentOffset.x / W))}
          renderItem={({ item, index }) => (
            <View style={{ width: W, height: HERO_H }}>
              <Image source={{ uri: item.series_id ? item.cover : item.stream_icon }} style={StyleSheet.absoluteFill} resizeMode="cover" />
              <LinearGradient colors={['rgba(10,12,17,0.5)', 'transparent', 'rgba(10,12,17,0.85)', C.bg]} locations={[0, 0.3, 0.75, 1]} style={StyleSheet.absoluteFill} />
              <View style={{ position: 'absolute', bottom: 40, width: '100%', alignItems: 'center', paddingHorizontal: 20 }}>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <View style={st.pill}><Text style={{ color: '#fff', fontWeight: '800', fontSize: 12 }}>{item.series_id ? '📺 مسلسل جديد' : '🎬 فيلم جديد'}</Text></View>
                  {!!arLabel(item.name) && <View style={[st.pill, { backgroundColor: C.red }]}><Text style={{ color: '#fff', fontWeight: '800', fontSize: 12 }}>🌙 {arLabel(item.name)}</Text></View>}
                </View>
                <Text style={[st.h1, { fontSize: 32, textAlign: 'center', marginVertical: 8 }]} numberOfLines={2}>{R(item.clean)}</Text>
                <Text style={{ color: '#ddd', marginBottom: 14 }}>{[yearOf(item), item.rating ? `★ ${(+item.rating).toFixed(1)}` : ''].filter(Boolean).join(' · ')}</Text>
                <View style={{ flexDirection: 'row', gap: 12 }}>
                  <TouchableOpacity style={st.btnRed} onPress={() => openDetail({ type: item.series_id ? 'series' : 'movie', item, autoplay: !item.series_id })}>
                    <Ionicons name="play" size={18} color="#fff" /><Text style={st.btnTxt}> تشغيل</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={st.btnDark} onPress={() => openDetail({ type: item.series_id ? 'series' : 'movie', item })}>
                    <Ionicons name="information-circle-outline" size={18} color="#fff" /><Text style={st.btnTxt}> التفاصيل</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          )}
        />
        <SafeAreaView style={{ position: 'absolute', top: 0, left: 0, right: 0 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 8 }}>
            <TouchableOpacity style={st.accPill} onPress={onMenu}>
              <Avatar av={profile.avatar} size={28} />
              <Text style={[st.h3, { marginLeft: 8 }]}>{R(profile.name)}</Text>
              <View style={{ backgroundColor: C.red, borderRadius: 12, marginLeft: 8, padding: 2 }}><Ionicons name="chevron-down" size={16} color="#fff" /></View>
            </TouchableOpacity>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity style={st.iconBtn} onPress={onSearch}><Ionicons name="search" size={22} color="#fff" /></TouchableOpacity>
              <TouchableOpacity style={st.iconBtn} onPress={onMenu}><Ionicons name="settings-outline" size={22} color="#fff" /></TouchableOpacity>
            </View>
          </View>
        </SafeAreaView>
        <View style={st.dots}>{hero.map((_, i) => <View key={i} style={[st.dot, i === idx && st.dotOn]} />)}</View>
      </View>

      {season && <View style={{ marginTop: 16 }}><ThemeRibbon theme={season} /></View>}
      {cw.length > 0 && <Row title="متابعة المشاهدة">
        <FlatList horizontal data={cw} keyExtractor={(x) => x.k} showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
          renderItem={({ item }) => (
            <TouchableOpacity style={{ width: 240 }} onPress={() => openPlayer({ url: item.url, title: item.meta.title, key: item.k, meta: item.meta, tech: item.meta.tech, kind: item.meta.kind, region: item.meta.region, resume: item.pos })}>
              <Image source={{ uri: item.meta.image }} style={{ width: 240, height: 135, borderRadius: 14, backgroundColor: C.card }} />
              <TouchableOpacity onPress={() => { tick(); removeProg && removeProg(item.k); }} hitSlop={8} style={{ position: 'absolute', top: 6, right: 6, width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(0,0,0,0.7)', alignItems: 'center', justifyContent: 'center' }}><Ionicons name="close" size={16} color="#fff" /></TouchableOpacity>
              <View style={{ position: 'absolute', top: 47, left: 100, width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center' }} pointerEvents="none"><Ionicons name="play" size={20} color="#fff" /></View>
              <View style={st.progBg}><View style={[st.progFg, { width: `${Math.min(100, (item.pos / item.dur) * 100)}%` }]} /></View>
              <Text style={[st.h3, { marginTop: 6 }]} numberOfLines={1}>{R(item.meta.title)}</Text>
              <Text style={{ color: C.dim }}>متابعة · باقي {fmt(item.dur - item.pos)}</Text>
            </TouchableOpacity>
          )} />
      </Row>}

      {liveFav.length > 0 && <Row title="قنواتي المفضلة">
        <FlatList horizontal data={liveFav} keyExtractor={(x) => String(x.stream_id)} showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
          renderItem={({ item }) => (
            <TouchableOpacity style={{ width: 90, alignItems: 'center' }} onPress={() => openPlayer({ url: liveUrl(acc, item.stream_id), title: item.clean, kind: 'live' })}>
              <Logo uri={item.stream_icon} name={item.clean} size={80} />
              <Text style={{ color: '#fff', fontSize: 12, marginTop: 4 }} numberOfLines={1}>{R(item.clean)}</Text>
            </TouchableOpacity>
          )} />
      </Row>}

      <Row title="مش عارف شو تحضر؟">
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
          <TouchableOpacity style={[st.chip, { backgroundColor: C.red }]} onPress={pickRandom}><Text style={{ color: '#fff', fontWeight: '800' }}>🎲 اختارلي عشوائي</Text></TouchableOpacity>
          {MOODS.map(([l, g]) => <TouchableOpacity key={g} style={[st.chip, mood === g && { borderWidth: 2, borderColor: C.red }]} onPress={() => pickMood(g)}><Text style={{ color: '#fff', fontWeight: '600' }}>{l}</Text></TouchableOpacity>)}
        </ScrollView>
        {mood && (moodList.length ? (
          <FlatList horizontal data={moodList.slice(0, 30)} keyExtractor={(x) => x.type + idOf(x.type, x.item)} showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 12, paddingTop: 12 }}
            renderItem={({ item: x }) => <Poster item={x.item} type={x.type} onPress={() => openDetail(x)} />} />
        ) : <ActivityIndicator color={C.red} style={{ marginTop: 12 }} />)}
      </Row>
      {trending.length > 0 && <Row title="🔥 رائج هالأسبوع">
        <FlatList horizontal data={trending.slice(0, 30)} keyExtractor={(x) => x.type + idOf(x.type, x.item)} showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
          renderItem={({ item: x, index }) => <Poster item={x.item} type={x.type} onPress={() => openDetail(x)} badge={<View style={[st.statusBadge, { backgroundColor: C.red, width: 30 }]}><Text style={{ color: '#fff', fontWeight: '900', fontSize: 12 }}>{index + 1}</Text></View>} />} />
      </Row>}
      {because && <Row title={`لأنك شاهدت ${because.title}`}>
        <FlatList horizontal data={because.list.slice(0, 30)} keyExtractor={(x) => x.type + idOf(x.type, x.item)} showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
          renderItem={({ item: x }) => <Poster item={x.item} type={x.type} onPress={() => openDetail(x)} />} />
      </Row>}
      {later.length > 0 && <Row title="بدي أشوفها">
        <FlatList horizontal data={later.slice(0, 40)} keyExtractor={(x, i) => String(i)} showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
          renderItem={({ item: v }) => { const type = v.item.series_id ? 'series' : 'movie'; return <Poster item={v.item} type={type} onPress={() => openDetail({ type, item: v.item })} />; }} />
      </Row>}
      <PosterRow title="مسلسلات أُضيفت حديثاً" items={d.seriesRecent} type="series" onOpen={openDetail} />
    </ScrollView>
  );
}

// ───── هياكل التحميل: لمعة وحدة مشتركة لكل المستطيلات الرمادية ─────
// توفير البطارية: اللمعة بتشتغل بس لما يكون في هياكل ظاهرة
const SHIMMER = new Animated.Value(0.35);
let shimN = 0, shimA = null;
function useShimmer() {
  useEffect(() => {
    if (shimN++ === 0) { shimA = Animated.loop(Animated.sequence([
      Animated.timing(SHIMMER, { toValue: 0.8, duration: 700, useNativeDriver: true }),
      Animated.timing(SHIMMER, { toValue: 0.35, duration: 700, useNativeDriver: true }),
    ])); shimA.start(); }
    return () => { if (--shimN === 0 && shimA) { shimA.stop(); shimA = null; } };
  }, []);
}
const Skel = ({ w, h, r = 12, style }) => { useShimmer(); return <Animated.View style={[{ width: w, height: h, borderRadius: r, backgroundColor: C.card2, opacity: SHIMMER }, style]} />; };
function HomeSkeleton() {
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Skel w={W} h={BIG ? HERO_H : W * 1.2} r={0} />
      {[0, 1, 2].map((k) => (
        <View key={k} style={{ marginTop: 24, paddingHorizontal: 16 }}>
          <Skel w={160} h={20} r={6} />
          <View style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}>{[0, 1, 2].map((j) => <Skel key={j} w={130} h={192} />)}</View>
        </View>
      ))}
    </View>
  );
}
// ───── تكبير خفيف لما تكبس ─────
function ScalePress({ children, style, onPress, onLongPress, disabled }) {
  const sc = useRef(new Animated.Value(1)).current;
  const to = (v) => Animated.spring(sc, { toValue: v, useNativeDriver: true, speed: 40, bounciness: 6 }).start();
  return (
    <Pressable disabled={disabled} onPress={onPress} onLongPress={onLongPress} delayLongPress={350} onPressIn={() => to(0.94)} onPressOut={() => to(1)}>
      <Animated.View style={[style, { transform: [{ scale: sc }] }]}>{children}</Animated.View>
    </Pressable>
  );
}
// ───── ترتيب ذكي: الصفوف اللي بتفتح منها أكثر بتطلع فوق ─────
const ROWUSE = {};
AsyncStorage.getItem('rowuse').then((v) => { if (v) Object.assign(ROWUSE, JSON.parse(v)); }).catch(() => {});
let rowUseT = null;
const bumpRow = (id) => { ROWUSE[id] = (ROWUSE[id] || 0) + 1; clearTimeout(rowUseT); rowUseT = setTimeout(() => AsyncStorage.setItem('rowuse', JSON.stringify(ROWUSE)).catch(() => {}), 2000); };
// ───── صفوف قابلة للطي (بتنحفظ) ─────
const COLLAPSED = new Set();
AsyncStorage.getItem('collapsed').then((v) => { if (v) JSON.parse(v).forEach((x) => COLLAPSED.add(x)); }).catch(() => {});
function Row({ title, right, onRight, children }) {
  const [closed, setClosed] = useState(COLLAPSED.has(title));
  const toggle = () => { const n = !closed; setClosed(n); n ? COLLAPSED.add(title) : COLLAPSED.delete(title); AsyncStorage.setItem('collapsed', JSON.stringify([...COLLAPSED])).catch(() => {}); tick(); };
  return (
    <View style={{ marginTop: 24 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, marginBottom: closed ? 0 : 10 }}>
        <TouchableOpacity onPress={toggle} style={{ flexDirection: 'row', alignItems: 'center', flexShrink: 1 }}>
          <Text style={[st.h2, closed && { color: C.dim }]} numberOfLines={1}>{R(title)}</Text>
          <Ionicons name={closed ? 'chevron-forward' : 'chevron-down'} size={18} color={C.dim} style={{ marginLeft: 6 }} />
        </TouchableOpacity>
        {right && !closed && <TouchableOpacity onPress={onRight}><Text style={{ color: C.dim, fontSize: 15 }}>{right}</Text></TouchableOpacity>}
      </View>
      {!closed && children}
    </View>
  );
}

function Logo({ uri, name = '', size = 56 }) {
  const [bad, setBad] = useState(false);
  return (
    <View style={{ width: size, height: size, borderRadius: 14, backgroundColor: C.card2, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
      {uri && !bad
        ? <Image source={{ uri }} style={{ width: size * 0.8, height: size * 0.8 }} resizeMode="contain" onError={() => setBad(true)} />
        : <Text style={{ color: '#fff', fontWeight: '800', fontSize: size / 3 }}>{name.slice(0, 2).toUpperCase()}</Text>}
    </View>
  );
}

const idOf = (type, x) => String(type === 'movie' ? x.stream_id : x.series_id);
const imgOf = (type, x) => (type === 'movie' ? x.stream_icon : x.cover);

function Poster({ item, type, onPress, w = 130, badge }) {
  const r = parseFloat(item.rating);
  const [loaded, setLoaded] = useState(false);
  const age = useAge(type, item);
  if (global.__kids && isAdult(age)) return (
    <View style={{ width: w, height: w * 1.48, borderRadius: 12, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: 28 }}>🔞</Text><Text style={{ color: C.dim, fontSize: 11 }}>غير مناسب</Text></View>
  );
  return (
    <ScalePress style={{ width: w }} onPress={() => { tick(); onPress && onPress(); }} onLongPress={() => { tick(); global.__quick && global.__quick({ type, item }); }}>
      <View>
        {!loaded && <Skel w={w} h={w * 1.48} style={{ position: 'absolute' }} />}
        <Image source={{ uri: imgOf(type, item) }} onLoad={() => setLoaded(true)} onError={() => setLoaded(true)} style={{ width: w, height: w * 1.48, borderRadius: 12, backgroundColor: loaded ? C.card : 'transparent' }} />
        {r > 0 && <View style={st.rating}><Text style={{ color: C.gold, fontWeight: '800', fontSize: 12 }}>★ {r.toFixed(1)}</Text></View>}
        {badge}
      </View>
      <Text style={{ color: '#fff', fontWeight: '600', marginTop: 6 }} numberOfLines={2}>{R(item.clean)}</Text>
      <Text style={{ color: C.dim, fontSize: 12 }}>{yearOf(item)}</Text>
    </ScalePress>
  );
}

const PosterRow = ({ title, items, type, onOpen, onAll }) => (
  <Row title={title} right={onAll ? 'عرض الكل' : null} onRight={onAll}>
    <FlatList horizontal data={items.slice(0, 40)} keyExtractor={(x) => idOf(type, x)} showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }} initialNumToRender={4}
      renderItem={({ item }) => <Poster item={item} type={type} onPress={() => onOpen({ type, item })} />} />
  </Row>
);

// ───────── البث المباشر ─────────
const ROW_H = 76;
// ───────── الأرشيف (Catch-up) ودليل البرامج ─────────
const pad = (n) => String(n).padStart(2, '0');
const later = (fn) => setTimeout(fn, 500); // نستنّى النافذة تتسكّر قبل ما نفتح وحدة جديدة
const tsUrl = (a, id, startTs, endTs) => {
  const dt = new Date(startTs * 1000);
  const start = `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}:${pad(dt.getHours())}-${pad(dt.getMinutes())}`;
  return `${a.server}/timeshift/${a.username}/${a.password}/${Math.ceil((endTs - startTs) / 60)}/${start}/${id}.ts`;
};
const hm = (ts) => { const dt = new Date(ts * 1000); return `${pad(dt.getHours())}:${pad(dt.getMinutes())}`; };
const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

function ArchiveModal({ acc, ch, onPlay, onClose }) {
  const [list, setList] = useState(null);
  useEffect(() => {
    api(acc, 'get_simple_data_table', `&stream_id=${ch.stream_id}`).then((r) => {
      const now = Date.now() / 1000;
      const maxAge = (+ch.tv_archive_duration || 3) * 86400;
      setList(((r && r.epg_listings) || []).map((e) => ({ title: b64(e.title), start: +e.start_timestamp, end: +e.stop_timestamp, arch: +e.has_archive === 1 }))
        .filter((e) => e.end < now && now - e.start < maxAge).sort((a, b) => b.start - a.start));
    }).catch(() => setList([]));
  }, []);
  return (
    <Modal supportedOrientations={ORIENT} visible animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
        <View style={st.header}>
          <View style={{ flex: 1 }}><Text style={st.h2}>⏪ الأرشيف</Text><Text style={{ color: C.dim }}>{ch.clean}</Text></View>
          <TouchableOpacity onPress={onClose} style={st.iconBtn}><Ionicons name="close" size={24} color="#fff" /></TouchableOpacity>
        </View>
        {!list ? <ActivityIndicator color={C.red} style={{ marginTop: 40 }} /> : (
          <FlatList data={list} keyExtractor={(e) => String(e.start)} contentContainerStyle={{ paddingBottom: 40 }}
            ListEmptyComponent={<Text style={{ color: C.dim, textAlign: 'center', marginTop: 40 }}>ما في برامج مؤرشفة لهالقناة</Text>}
            renderItem={({ item: e, index }) => {
              const day = DAYS[new Date(e.start * 1000).getDay()];
              const showDay = index === 0 || DAYS[new Date(list[index - 1].start * 1000).getDay()] !== day;
              return (
                <View>
                  {showDay && <Text style={[st.h3, { color: C.red, marginHorizontal: 16, marginTop: 14 }]}>{day}</Text>}
                  <TouchableOpacity style={st.sheetRow} onPress={() => onPlay({ url: tsUrl(acc, ch.stream_id, e.start, e.end), title: `${ch.clean} · ${e.title}`, kind: 'live' })}>
                    <Text style={{ color: C.dim, width: 50 }}>{hm(e.start)}</Text>
                    <Text style={st.sheetTxt} numberOfLines={2}>{R(e.title)}</Text>
                    <Ionicons name="play-circle" size={24} color="#fff" />
                  </TouchableOpacity>
                </View>
              );
            }} />
        )}
      </SafeAreaView>
    </Modal>
  );
}

const PX = 4; // بكسل لكل دقيقة
function SyncBox() {
  const [code, setCode] = useState(null); const [inp, setInp] = useState(''); const [at, setAt] = useState(0);
  const load = () => { AsyncStorage.getItem('synccode').then((c) => setCode(c)); AsyncStorage.getItem('syncat').then((a) => setAt(+a || 0)); };
  useEffect(load, []);
  const go = async (c) => { await AsyncStorage.setItem('synccode', c); setCode(c); global.__syncNow && (await global.__syncNow(false)); load(); };
  if (code) return (
    <View style={{ padding: 14 }}>
      <Text style={{ color: C.dim, marginBottom: 6 }}>كود المزامنة (حطّه بالكمبيوتر):</Text>
      <TextInput value={code} editable={false} selectTextOnFocus style={[st.input, { marginBottom: 8, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace', fontSize: 13 }]} />
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <TouchableOpacity style={[st.btnRed, { flex: 1, alignItems: 'center' }]} onPress={() => Share.share({ message: code })}><Text style={st.btnTxt}>مشاركة الكود</Text></TouchableOpacity>
        <TouchableOpacity style={[st.btnRed, { flex: 1, alignItems: 'center' }]} onPress={() => global.__syncNow && global.__syncNow(false).then(load)}><Text style={st.btnTxt}>مزامنة الآن</Text></TouchableOpacity>
      </View>
      <Text style={{ color: C.dim, fontSize: 12, marginTop: 8 }}>آخر مزامنة: {at ? R(new Date(at).toLocaleString('en-GB')) : '—'}</Text>
      <TouchableOpacity style={{ marginTop: 10 }} onPress={() => Alert.alert('إيقاف المزامنة؟', 'بياناتك بتضل على هالجهاز.', [{ text: 'إلغاء', style: 'cancel' }, { text: 'إيقاف', style: 'destructive', onPress: () => AsyncStorage.removeItem('synccode').then(load) }])}><Text style={{ color: C.red, fontWeight: '700' }}>إيقاف المزامنة</Text></TouchableOpacity>
    </View>
  );
  return (
    <View style={{ padding: 14 }}>
      <Text style={{ color: C.dim, marginBottom: 10, lineHeight: 20 }}>بتزامن قائمتي، والتوب، والتقييمات، ووين وقفت، والمفضلة مع نسخة الكمبيوتر. البروفايلات بتنربط بالاسم.</Text>
      <TouchableOpacity style={[st.btnRed, { alignItems: 'center' }]} onPress={() => go(newSyncCode())}><Text style={st.btnTxt}>إنشاء كود جديد</Text></TouchableOpacity>
      <Text style={{ color: C.dim, marginVertical: 8 }}>أو عندك كود من الكمبيوتر؟</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <TextInput style={[st.input, { flex: 1, marginBottom: 0 }]} placeholder="الصق الكود هون" placeholderTextColor={C.dim} value={inp} onChangeText={setInp} autoCapitalize="characters" autoCorrect={false} />
        <TouchableOpacity style={st.btnRed} onPress={() => { const c = inp.trim().toUpperCase().replace(/\s+/g, ''); if (c.length < 24) return Alert.alert('الكود قصير، تأكد منه'); AsyncStorage.getAllKeys().then((ks) => AsyncStorage.multiRemove(ks.filter((k) => k.startsWith('synclast_') || k.startsWith('syncorph_')))).then(() => go(c)); }}><Text style={st.btnTxt}>ربط</Text></TouchableOpacity>
      </View>
    </View>
  );
}

function SGroup({ title, children }) {
  return (<View style={{ marginTop: 22 }}>
    <Text style={{ color: C.dim, fontSize: 13, fontWeight: '800', letterSpacing: 1, marginLeft: 12, marginBottom: 8 }}>{title}</Text>
    <View style={{ backgroundColor: C.card, borderRadius: 18, overflow: 'hidden' }}>{children}</View>
  </View>);
}
function SRow({ icon, color, label, sub, onPress, value, onValue, right, last }) {
  const body = (<View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 14 }}>
    <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: color, alignItems: 'center', justifyContent: 'center' }}><Ionicons name={icon} size={20} color="#fff" /></View>
    <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', marginLeft: 14, paddingVertical: 15, paddingRight: 14, borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth, borderBottomColor: '#2c3240' }}>
      <View style={{ flex: 1 }}><Text style={{ color: '#fff', fontSize: 17 }}>{label}</Text>{sub ? <Text style={{ color: C.dim, fontSize: 13, marginTop: 2 }}>{sub}</Text> : null}</View>
      {onValue ? <Switch value={value} onValueChange={onValue} trackColor={{ true: C.red }} /> : (<>{right ? <Text style={{ color: C.dim, marginRight: 6 }}>{right}</Text> : null}<Ionicons name="chevron-forward" size={18} color={C.dim} /></>)}
    </View>
  </View>);
  return onValue ? body : <TouchableOpacity activeOpacity={0.6} onPress={onPress}>{body}</TouchableOpacity>;
}

function GuideModal({ acc, channels, onPlay, rems, setRems, onClose }) {
  const [epg, setEpg] = useState({});
  const chs = channels.slice(0, 40);
  const now = Date.now() / 1000;
  const t0 = Math.floor(now / 1800) * 1800 - 1800;
  const span = 6 * 3600;
  useEffect(() => {
    let alive = true;
    (async () => {
      for (let i = 0; i < chs.length && alive; i += 6) {
        await Promise.all(chs.slice(i, i + 6).map((c) => api(acc, 'get_short_epg', `&stream_id=${c.stream_id}&limit=10`).then((r) => {
          if (alive) setEpg((m) => ({ ...m, [c.stream_id]: ((r && r.epg_listings) || []).map((e) => ({ title: b64(e.title), start: +e.start_timestamp, end: +e.stop_timestamp })) }));
        }).catch(() => {})));
      }
    })();
    return () => { alive = false; };
  }, []);
  const remOn = (c, e) => rems.some((r) => r.id === `${c.stream_id}_${e.start}`);
  const tapProg = (c, e) => {
    if (e.end < now) {
      if (+c.tv_archive === 1) onPlay({ url: tsUrl(acc, c.stream_id, e.start, e.end), title: `${c.clean} · ${e.title}`, kind: 'live' });
      else Alert.alert('انتهى البرنامج', 'هالقناة ما فيها أرشيف.');
    } else if (e.start > now) {
      const id = `${c.stream_id}_${e.start}`;
      if (remOn(c, e)) setRems((rs) => rs.filter((r) => r.id !== id));
      else { setRems((rs) => [...rs, { id, title: e.title, channel: c.clean, streamId: c.stream_id, start: e.start }]); Alert.alert('⏰ تم التذكير', `رح نذكّرك لما يبلّش "${e.title}" (والتطبيق مفتوح).`); }
    } else onPlay({ url: liveUrl(acc, c.stream_id), title: c.clean, kind: 'live' });
  };
  const ROWH = 64;
  return (
    <Modal supportedOrientations={ORIENT} visible animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
        <View style={st.header}>
          <Text style={st.h2}>📅 دليل البرامج</Text>
          <TouchableOpacity onPress={onClose} style={st.iconBtn}><Ionicons name="close" size={24} color="#fff" /></TouchableOpacity>
        </View>
        <Text style={{ color: C.dim, paddingHorizontal: 16, marginBottom: 8, fontSize: 12 }}>اضغط برنامج جاي للتذكير · برنامج فات للأرشيف · البرنامج الحالي للمشاهدة</Text>
        <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
          <View style={{ flexDirection: 'row' }}>
            <View style={{ width: 70, paddingTop: 24 }}>
              {chs.map((c) => <View key={c.stream_id} style={{ height: ROWH, justifyContent: 'center', alignItems: 'center' }}><Logo uri={c.stream_icon} name={c.clean} size={50} /></View>)}
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View>
                <View style={{ height: 24, width: (span / 60) * PX }}>
                  {[...Array(12)].map((_, k) => <Text key={k} style={{ position: 'absolute', left: k * 30 * PX + 4, color: C.dim, fontSize: 11 }}>{hm(t0 + k * 1800)}</Text>)}
                  <View style={{ position: 'absolute', left: ((now - t0) / 60) * PX, top: 0, width: 2, height: 24, backgroundColor: C.red }} />
                </View>
                {chs.map((c) => (
                  <View key={c.stream_id} style={{ height: ROWH, width: (span / 60) * PX }}>
                    {(epg[c.stream_id] || []).filter((e) => e.end > t0 && e.start < t0 + span).map((e) => {
                      const x = Math.max(0, ((e.start - t0) / 60) * PX);
                      const w = Math.max(30, ((Math.min(e.end, t0 + span) - Math.max(e.start, t0)) / 60) * PX - 3);
                      const live = e.start <= now && e.end > now;
                      return (
                        <TouchableOpacity key={e.start} onPress={() => tapProg(c, e)} style={{ position: 'absolute', left: x, top: 4, width: w, height: ROWH - 8, borderRadius: 8, padding: 6, backgroundColor: live ? C.red : e.end < now ? '#1a1d25' : C.card2 }}>
                          <Text style={{ color: '#fff', fontSize: 12, fontWeight: '700' }} numberOfLines={1}>{remOn(c, e) ? '⏰ ' : ''}{e.title}</Text>
                          <Text style={{ color: live ? '#fff' : C.dim, fontSize: 10 }}>{hm(e.start)} - {hm(e.end)}</Text>
                        </TouchableOpacity>
                      );
                    })}
                    {!epg[c.stream_id] && <Text style={{ color: C.dim, marginTop: 22, marginLeft: 8 }}>…</Text>}
                  </View>
                ))}
              </View>
            </ScrollView>
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

function Live({ d, acc, fav, toggleFav, recent, setRecent, hidden, setHidden, openPlayer, rems, setRems, initial, initialCat, onChannel, active, topSig }) {
  const topRef = useRef(null);
  const listRef = useRef(null);
  useEffect(() => { if (topSig && active) { try { listRef.current && listRef.current.scrollToOffset({ offset: 0, animated: true }); topRef.current && topRef.current.scrollToOffset({ offset: 0, animated: true }); } catch (e) {} } }, [topSig]);

  const [cat, setCat] = useState(initialCat || null);
  const [split, setSplit] = useState(false);
  const [cur2, setCur2] = useState(null);
  const [audio2, setAudio2] = useState(false);
  const [guide, setGuide] = useState(false);
  const [archive, setArchive] = useState(null);
  const [chGrid, setChGrid] = usePersist('chgrid', false);
  const [q, setQ] = useState('');
  const [searching, setSearching] = useState(false);
  const [cur, setCur] = useState(null);
  const [epg, setEpg] = useState(null);
  const [manage, setManage] = useState(false);
  const hiddenSet = useMemo(() => new Set(hidden), [hidden]);
  const cats = d.liveCats.filter((c) => !hiddenSet.has(c.category_id));

  const list = useMemo(() => {
    let l;
    if ((cat === null || cat === 'sports' || cat === 'sportsepg') && !q) return null;
    if (cat === null) l = d.live;
    else if (cat === 'fav') l = Object.values(fav.live || {});
    else if (cat === 'recent') l = recent;
    else if (cat === 'all') l = hidden.length ? d.live.filter((x) => !hiddenSet.has(x.category_id)) : d.live;
    else l = d.liveBy[cat] || [];
    if (q) { const s = q.toLowerCase(); l = l.filter((x) => x.name.toLowerCase().includes(s)); }
    return l;
  }, [cat, q, fav, recent, hiddenSet, d]);

  const select = (ch) => {
    if (split && cur && ch.stream_id !== cur.stream_id) { setCur2(ch); setRecent((p) => [ch, ...p.filter((x) => x.stream_id !== ch.stream_id)].slice(0, 20)); return; }
    setCur(ch); setEpg(null); onChannel && onChannel(ch);
    setRecent((p) => [ch, ...p.filter((x) => x.stream_id !== ch.stream_id)].slice(0, 20));
    api(acc, 'get_short_epg', `&stream_id=${ch.stream_id}&limit=2`)
      .then((r) => setEpg((r.epg_listings || []).map((e) => ({ title: b64(e.title), start: +e.start_timestamp, end: +e.stop_timestamp }))))
      .catch(() => setEpg([]));
  };
  useEffect(() => { if (initial) { const ch = d.live.find((x) => x.stream_id === initial.stream_id); if (ch) select(ch); } }, []);
  const special = { all: '📺 كل القنوات', fav: '❤️ المفضلة', recent: '🕘 شاهدتها مؤخراً', sports: '⚽ المباريات والنتائج', sportsepg: '📡 البرامج الرياضية اليوم' };
  const catLabel = special[cat] || (() => { const c = d.liveCats.find((x) => x.category_id === cat); return c ? `${flag(c.code)} ${c.clean}`.trim() : ''; })();
  const catRows = [
    { id: 'sports', label: '⚽ المباريات والنتائج', n: '' },
    { id: 'sportsepg', label: '📡 البرامج الرياضية اليوم', n: '' },
    { id: 'fav', label: special.fav, n: Object.keys(fav.live || {}).length },
    { id: 'recent', label: special.recent, n: recent.length },
    { id: 'all', label: special.all, n: d.live.length },
    ...cats.map((c) => ({ id: c.category_id, label: `${flag(c.code)} ${c.clean}`.trim(), n: (d.liveBy[c.category_id] || []).length, color: (() => { const th = catTheme(c.category_name || ''); return th ? th.accent : null; })() })).filter((r) => r.n),
  ];
  const now = Date.now() / 1000;
  const isFav = (ch) => !!(fav.live || {})[ch.stream_id];
  const lTheme = cat === 'sports' || cat === 'sportsepg' ? (global.__themesOn ? THEMES.sports : null) : cat && cat !== 'fav' && cat !== 'recent' && cat !== 'all' ? catTheme(((d.liveCats.find((c) => c.category_id === cat) || {}).category_name) || '') : null;
  if (active) applyAccent(lTheme ? lTheme.accent : global.__baseAccent);

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <ThemeBg theme={lTheme} />
      {cat !== null && <EdgeBack onBack={() => { setCat(null); setQ(''); }} />}
      <View style={st.header}>
        {cat === null ? <Text style={st.h1}>مباشر</Text> : (
          <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: 10 }} onPress={() => { setCat(null); setQ(''); }}>
            <Ionicons name="chevron-back" size={26} color="#fff" />
            <Text style={st.h2} numberOfLines={1}>{catLabel}</Text>
          </TouchableOpacity>
        )}
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <TouchableOpacity style={st.iconBtn} onPress={() => { setSearching(!searching); setQ(''); }}><Ionicons name={searching ? 'close' : 'search'} size={22} color="#fff" /></TouchableOpacity>
          {list && list.length > 0 && <TouchableOpacity style={st.iconBtn} onPress={() => setGuide(true)}><Ionicons name="calendar-outline" size={22} color="#fff" /></TouchableOpacity>}
          <TouchableOpacity style={st.iconBtn} onPress={() => setManage(true)}><Ionicons name="eye-off-outline" size={22} color="#fff" /></TouchableOpacity>
        </View>
      </View>
      {searching && <SearchInput wrap={{ marginHorizontal: 16, marginBottom: 10 }} style={[st.input, { width: undefined }]} placeholder="ابحث عن قناة…" placeholderTextColor={C.dim} value={q} onChangeText={setQ} autoFocus autoCorrect={false} />}

      {cur && active && (
        <View style={{ marginBottom: 6 }}>
          {split && cur2 ? (
            <View>
              <MiniPlayer key={'a' + cur.stream_id} url={liveUrl(acc, cur.stream_id)} height={W * 0.42} muted={audio2} title={cur.clean} />
              <MiniPlayer key={'b' + cur2.stream_id} url={liveUrl(acc, cur2.stream_id)} height={W * 0.42} muted={!audio2} title={cur2.clean} />
              <View style={{ flexDirection: 'row', backgroundColor: C.card2 }}>
                <TouchableOpacity style={{ flex: 1, padding: 8, alignItems: 'center' }} onPress={() => setAudio2(!audio2)}><Text style={{ color: '#fff', fontWeight: '700' }}>🔊 الصوت من: {audio2 ? cur2.clean : cur.clean}</Text></TouchableOpacity>
                <TouchableOpacity style={{ padding: 8 }} onPress={() => setCur2(null)}><Ionicons name="close" size={20} color="#fff" /></TouchableOpacity>
              </View>
            </View>
          ) : <MiniPlayer key={cur.stream_id} url={liveUrl(acc, cur.stream_id)} />}
          {split && !cur2 && <Text style={{ color: '#fff', backgroundColor: C.red, textAlign: 'center', padding: 6, fontWeight: '700' }}>اختار القناة الثانية من القائمة</Text>}
          <View style={{ flexDirection: 'row', alignItems: 'center', padding: 12, backgroundColor: C.card }}>
            <Logo uri={cur.stream_icon} name={cur.clean} size={40} />
            <View style={{ flex: 1, marginHorizontal: 10 }}>
              <Text style={st.h3} numberOfLines={1}>{R(cur.clean)}</Text>
              {epg && epg[0] ? (
                <>
                  <Text style={{ color: C.dim, fontSize: 12 }} numberOfLines={1}>الآن: {epg[0].title}{epg[1] ? `  ·  بعده: ${epg[1].title}` : ''}</Text>
                  <View style={[st.progBg, { marginTop: 4 }]}><View style={[st.progFg, { width: `${Math.max(0, Math.min(100, ((now - epg[0].start) / (epg[0].end - epg[0].start)) * 100))}%` }]} /></View>
                </>
              ) : <Text style={{ color: C.dim, fontSize: 12 }}>{epg ? 'لا يوجد دليل برامج' : '…'}</Text>}
            </View>
            {+cur.tv_archive === 1 && <TouchableOpacity onPress={() => setArchive(cur)} style={{ padding: 6 }}><Ionicons name="time-outline" size={22} color="#fff" /></TouchableOpacity>}
            <TouchableOpacity onPress={() => { setSplit(!split); setCur2(null); }} style={{ padding: 6 }}><Ionicons name="tablet-landscape-outline" size={22} color={split ? C.red : '#fff'} /></TouchableOpacity>
            <TouchableOpacity onPress={() => toggleFav('live', cur.stream_id, cur)} style={{ padding: 6 }}><Ionicons name={isFav(cur) ? 'heart' : 'heart-outline'} size={22} color={isFav(cur) ? C.red : '#fff'} /></TouchableOpacity>
            <TouchableOpacity onPress={() => { const c = cur; setCur(null); openPlayer({ url: liveUrl(acc, c.stream_id), title: c.clean, kind: 'live' }); }} style={{ padding: 6 }}><Ionicons name="expand" size={22} color="#fff" /></TouchableOpacity>
            <TouchableOpacity onPress={() => { setCur(null); setCur2(null); setSplit(false); }} style={{ padding: 6 }}><Ionicons name="close" size={22} color="#fff" /></TouchableOpacity>
          </View>
        </View>
      )}

      <FlatList
          ref={topRef}
          style={{ display: list === null && cat !== 'sports' && cat !== 'sportsepg' ? 'flex' : 'none' }}
          data={catRows} keyExtractor={(r) => 'c' + r.id}
          contentContainerStyle={{ paddingBottom: 120, paddingTop: 4 }}
          ListHeaderComponent={recent.length > 0 ? (
            <View style={{ marginBottom: 12 }}>
              <Text style={[st.h3, { marginHorizontal: 16, marginBottom: 8, color: C.dim }]}>شاهدتها مؤخراً</Text>
              <FlatList horizontal data={recent} keyExtractor={(x) => 'r' + x.stream_id} showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 10 }}
                renderItem={({ item }) => <TouchableOpacity onPress={() => select(item)}><Logo uri={item.stream_icon} name={item.clean} size={64} /></TouchableOpacity>} />
            </View>
          ) : null}
          renderItem={({ item: r }) => (
            <TouchableOpacity style={[st.catRow, { borderLeftWidth: 4, borderLeftColor: r.color || C.card2 }]} onPress={() => { tick(); setCat(r.id); }}>
              <Text style={[st.h3, { flex: 1 }]} numberOfLines={1}>{R(r.label)}</Text>
              <Text style={{ color: C.dim, marginHorizontal: 8 }}>{r.n}</Text>
              <Ionicons name="chevron-forward" size={20} color={C.dim} />
            </TouchableOpacity>
          )}
        />
      {list !== null && cat !== 'sports' && cat !== 'sportsepg' && (
        <View style={{ flexDirection: 'row', justifyContent: 'flex-end', paddingHorizontal: 16, marginBottom: 4 }}>
          <TouchableOpacity onPress={() => { tick(); setChGrid(!chGrid); }} style={[st.navBtn, { paddingVertical: 5 }]}>
            <Ionicons name={chGrid ? 'list' : 'grid'} size={16} color="#fff" /><Text style={{ color: '#fff', marginLeft: 6, fontWeight: '700', fontSize: 12 }}>{chGrid ? 'قائمة' : 'شبكة شعارات'}</Text>
          </TouchableOpacity>
        </View>
      )}
      {cat === 'sports' && !q ? <MatchesView d={d} acc={acc} onPick={select} openPlayer={openPlayer} /> : cat === 'sportsepg' && !q ? <SportsView d={d} acc={acc} onPick={select} openPlayer={openPlayer} /> : list !== null && chGrid ? (
        <FlatList ref={listRef} key="chgrid" data={list} numColumns={COLS} keyExtractor={(x) => 'g' + x.stream_id}
          columnWrapperStyle={{ gap: 10, paddingHorizontal: 16 }} contentContainerStyle={{ gap: 10, paddingBottom: 120 }} initialNumToRender={18} windowSize={7}
          renderItem={({ item }) => (
            <ScalePress style={{ width: (W - 32 - 10 * (COLS - 1)) / COLS, backgroundColor: C.card, borderRadius: 14, padding: 8, alignItems: 'center', borderWidth: 1, borderColor: cur && cur.stream_id === item.stream_id ? C.red : 'transparent' }}
              onPress={() => select(item)} onLongPress={() => openPlayer({ url: liveUrl(acc, item.stream_id), title: item.clean, kind: 'live' })}>
              <Logo uri={item.stream_icon} name={item.clean} size={(W - 32 - 10 * (COLS - 1)) / COLS - 30} />
              <Text style={{ color: '#fff', fontSize: 11, fontWeight: '700', marginTop: 6, textAlign: 'center' }} numberOfLines={2}>{R(item.clean)}</Text>
              {isFav(item) && <Ionicons name="heart" size={12} color={C.red} style={{ position: 'absolute', top: 6, right: 6 }} />}
            </ScalePress>
          )} />
      ) : list !== null ? (
        <FlatList
          ref={listRef} key="chlist"
          data={list} keyExtractor={(x) => String(x.stream_id)}
          getItemLayout={(_, i) => ({ length: ROW_H, offset: ROW_H * i, index: i })}
          initialNumToRender={12} windowSize={7} maxToRenderPerBatch={20}
          contentContainerStyle={{ paddingBottom: 120 }}
          ListEmptyComponent={<Text style={{ color: C.dim, textAlign: 'center', marginTop: 40 }}>لا توجد قنوات</Text>}
          renderItem={({ item }) => (
            <TouchableOpacity style={[st.chRow, cur && cur.stream_id === item.stream_id && { borderColor: C.red }]} onPress={() => select(item)} onLongPress={() => openPlayer({ url: liveUrl(acc, item.stream_id), title: item.clean, kind: 'live' })}>
              <Logo uri={item.stream_icon} name={item.clean} size={52} />
              <Text style={[st.h3, { flex: 1, marginHorizontal: 12 }]} numberOfLines={1}>{R(item.clean)}</Text>
              {+item.tv_archive === 1 && <Ionicons name="time-outline" size={16} color={C.dim} />}
              <TouchableOpacity onPress={() => toggleFav('live', item.stream_id, item)} style={{ padding: 8 }}>
                <Ionicons name={isFav(item) ? 'heart' : 'heart-outline'} size={22} color={isFav(item) ? C.red : '#fff'} />
              </TouchableOpacity>
            </TouchableOpacity>
          )}
        />
      ) : null}

      {guide && list && <GuideModal acc={acc} channels={list} rems={rems} setRems={setRems} onClose={() => setGuide(false)} onPlay={(p) => { setGuide(false); later(() => openPlayer(p)); }} />}
      {archive && <ArchiveModal acc={acc} ch={archive} onClose={() => setArchive(null)} onPlay={(p) => { setArchive(null); setCur(null); later(() => openPlayer(p)); }} />}
      <Modal supportedOrientations={ORIENT} visible={manage} animationType="slide" onRequestClose={() => setManage(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
          <View style={st.header}>
            <Text style={st.h2}>إخفاء الفئات</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TouchableOpacity style={st.btnDark} onPress={() => setHidden(d.liveCats.filter((c) => !isAr(c.category_name)).map((c) => c.category_id))}><Text style={st.btnTxt}>العربي فقط</Text></TouchableOpacity>
              <TouchableOpacity style={st.btnDark} onPress={() => setHidden([])}><Text style={st.btnTxt}>الكل</Text></TouchableOpacity>
              <TouchableOpacity style={st.btnRed} onPress={() => setManage(false)}><Text style={st.btnTxt}>تم</Text></TouchableOpacity>
            </View>
          </View>
          <FlatList data={d.liveCats} keyExtractor={(c) => String(c.category_id)} contentContainerStyle={{ paddingBottom: 40 }}
            renderItem={({ item: c }) => {
              const off = hiddenSet.has(c.category_id);
              return (
                <TouchableOpacity style={st.sheetRow} onPress={() => setHidden((p) => (off ? p.filter((x) => x !== c.category_id) : [...p, c.category_id]))}>
                  <Ionicons name={off ? 'square-outline' : 'checkbox'} size={22} color={off ? C.dim : C.red} />
                  <Text style={[st.sheetTxt, off && { color: C.dim }]}>{flag(c.code)} {R(c.clean)}</Text>
                  <Text style={{ color: C.dim }}>{(d.liveBy[c.category_id] || []).length}</Text>
                </TouchableOpacity>
              );
            }} />
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

// ───────── الأفلام والمسلسلات ─────────
function Vod({ d, type, fav, openDetail, tmdbKey, active, topSig }) {
  const topRef = useRef(null);
  const gridRef = useRef(null);

  const items = type === 'movie' ? d.movies : d.series;
  const cats = type === 'movie' ? d.movieCats : d.seriesCats;
  const by = type === 'movie' ? d.movieBy : d.seriesBy;
  const recentItems = type === 'movie' ? d.movieRecent : d.seriesRecent;
  const favs = favItems(fav, type);
  const [cat, setCat] = useState(null);
  const [pick, setPick] = useState(false);
  const [q, setQ] = useState('');
  const [searching, setSearching] = useState(false);
  const [filt, setFilt] = useState(NOFILTER);
  const [filtOpen, setFiltOpen] = useState(false);
  const [awards, setAwards] = useState([]);
  const [awAnime, setAwAnime] = useState('all');
  useEffect(() => {
    const kind = type === 'movie' ? 'movie' : 'tv';
    const jobs = !tmdbKey ? [] : [Promise.all([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((pg) => tmdb(tmdbKey, `/${kind}/top_rated`, `&page=${pg}`).catch(() => ({})))).then((rs) => ({ title: type === 'movie' ? '🏆 الأعلى تقييماً بالعالم' : '🏆 أفضل المسلسلات تقييماً', items: matchLocal(d, rs.flatMap((r) => (r && r.results) || [])) }))];
    const fixed = type === 'movie'
      ? [{ title: '🏅 فائز بأوسكار أفضل فيلم', items: awardMatch(d, OSCAR_PICTURE) }, { title: '🌟 فائز بالغولدن غلوب', items: awardMatch(d, GLOBE_FILM) }]
      : [{ title: '🏅 فائز بجائزة الإيمي', items: awardMatch(d, EMMY_SERIES) }, { title: '🌟 فائز بالغولدن غلوب', items: awardMatch(d, GLOBE_TV) }];
    Promise.all(jobs).then((rs) => setAwards([...fixed, ...rs].filter((r) => r.items && r.items.length))).catch(() => setAwards(fixed.filter((r) => r.items.length)));
  }, [type]);

  useEffect(() => { if (topSig && active) { try { (gridRef.current || topRef.current) && (gridRef.current || topRef.current).scrollToOffset({ offset: 0, animated: true }); topRef.current && topRef.current.scrollToOffset({ offset: 0, animated: true }); } catch (e) {} } }, [topSig]);
  const grid = useMemo(() => {
    let base;
    if (q) { const s = q.toLowerCase(); base = items.filter((x) => x.name.toLowerCase().includes(s)).slice(0, 200); }
    else if (cat === 'fav') base = favs;
    else if (String(cat).startsWith('aw')) { const a2 = awards[+String(cat).slice(2)]; base = a2 ? a2.items.map((z) => z.item) : []; if (awAnime !== 'all') base = base.filter((z) => (awAnime === 'anime') === (z.region === 'anime')); }
    else if (cat) base = by[cat] || [];
    else if (filterActive(filt)) base = items;
    else return null;
    return filterActive(filt) ? applyFilter(base, filt).slice(0, 600) : base;
  }, [q, cat, items, fav, filt, awards, awAnime]);

  const rows = useMemo(() => [
    ...(favs.length ? [{ id: 'fav', title: 'قائمتي', items: favs }] : []),
    { id: 'recent', title: 'أُضيف حديثاً', items: recentItems },
    ...awards.map((a, k) => ({ id: 'aw' + k, title: a.title, items: a.items.map((x) => x.item), noAll: true })),
    ...cats.map((c, k) => ({ id: c.category_id, k, title: `${flag(c.code)} ${c.clean}`.trim(), items: by[c.category_id] || [] })).filter((r) => r.items.length)
      .sort((a, b) => (ROWUSE[type + b.id] || 0) - (ROWUSE[type + a.id] || 0) || a.k - b.k),
  ], [cats, by, fav, awards]);

  const vTheme = cat && cat !== 'fav' && !String(cat).startsWith('aw') ? catTheme(((cats.find((c) => c.category_id === cat) || {}).category_name) || '') : null;
  if (active) applyAccent(vTheme ? vTheme.accent : global.__baseAccent);
  const catName = (cat === 'fav' ? 'قائمتي' : String(cat).startsWith('aw') ? ((awards[+String(cat).slice(2)] || {}).title || '') : cat ? (cats.find((c) => c.category_id === cat) || {}).clean : 'كل الفئات') + (filterActive(filt) ? ` · ${grid ? grid.length : 0} نتيجة` : '');
  const colW = (W - 16 * 2 - 12 * (COLS - 1)) / COLS;

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <ThemeBg theme={vTheme} />
      {(cat || q) && <EdgeBack onBack={() => { if (q) { setQ(''); setSearching(false); } else { setCat(null); setFilt(NOFILTER); } }} />}
      <View style={st.header}>
        <Text style={st.h1}>{type === 'movie' ? 'أفلام' : 'مسلسلات'}</Text>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <TouchableOpacity style={[st.iconBtn, filterActive(filt) && { backgroundColor: C.red }]} onPress={() => setFiltOpen(true)}><Ionicons name="funnel-outline" size={20} color="#fff" /></TouchableOpacity>
          <TouchableOpacity style={st.iconBtn} onPress={() => { setSearching(!searching); setQ(''); }}><Ionicons name={searching ? 'close' : 'search'} size={22} color="#fff" /></TouchableOpacity>
        </View>
      </View>
      {searching && <SearchInput wrap={{ marginHorizontal: 16, marginBottom: 10 }} style={[st.input, { width: undefined }]} placeholder="ابحث…" placeholderTextColor={C.dim} value={q} onChangeText={setQ} autoFocus autoCorrect={false} />}
      <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, marginBottom: 6 }} onPress={() => setPick(true)}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text style={st.h2}>{catName}</Text><Ionicons name="chevron-down" size={20} color="#fff" style={{ marginLeft: 6 }} />
        </View>
        {cat ? <TouchableOpacity onPress={() => setCat(null)}><Text style={{ color: C.dim }}>رجوع</Text></TouchableOpacity> : <Text style={{ color: C.dim }}>{cats.length} فئة</Text>}
      </TouchableOpacity>

      <ThemeRibbon theme={vTheme} />
      {String(cat).startsWith('aw') && (
        <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 16, marginBottom: 4 }}>
          {[['all', 'الكل'], ['anime', '🍥 انمي بس'], ['noanime', 'بدون انمي']].map(([k, l]) => <TouchableOpacity key={k} style={[st.chip, awAnime === k && st.chipOn]} onPress={() => setAwAnime(k)}><Text style={{ color: '#fff', fontWeight: '700' }}>{l}</Text></TouchableOpacity>)}
        </View>
      )}
      {grid && (
        <FlatList ref={gridRef} key="grid" data={grid} numColumns={COLS} keyExtractor={(x) => idOf(type, x)} columnWrapperStyle={{ gap: 12, paddingHorizontal: 16 }}
          contentContainerStyle={{ gap: 16, paddingBottom: 120, paddingTop: 8 }} initialNumToRender={12}
          ListEmptyComponent={<Text style={{ color: C.dim, textAlign: 'center', marginTop: 40 }}>لا توجد نتائج</Text>}
          renderItem={({ item }) => <Poster item={item} type={type} w={colW} onPress={() => openDetail({ type, item })} />} />
      )}
        <FlatList ref={topRef} key="rows" style={{ display: grid ? 'none' : 'flex' }} data={rows} keyExtractor={(r) => String(r.id)} initialNumToRender={3} windowSize={5} contentContainerStyle={{ paddingBottom: 120 }}
          renderItem={({ item: r }) => <PosterRow title={r.title} items={r.items} type={type} onOpen={(x) => { bumpRow(type + r.id); openDetail(x); }} onAll={() => { bumpRow(type + r.id); setCat(r.id === 'recent' ? null : r.id); }} />} />

      {filtOpen && <FilterModal value={filt} onChange={setFilt} onClose={() => setFiltOpen(false)} />}
      <Modal supportedOrientations={ORIENT} visible={pick} animationType="slide" onRequestClose={() => setPick(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
          <View style={st.header}><Text style={st.h2}>اختر الفئة</Text><TouchableOpacity style={st.btnRed} onPress={() => setPick(false)}><Text style={st.btnTxt}>إغلاق</Text></TouchableOpacity></View>
          <FlatList data={[{ category_id: null, clean: 'كل الفئات' }, ...cats]} keyExtractor={(c) => String(c.category_id)}
            renderItem={({ item: c }) => (
              <TouchableOpacity style={st.sheetRow} onPress={() => { setCat(c.category_id); setPick(false); }}>
                <Text style={[st.sheetTxt, cat === c.category_id && { color: C.red }]}>{flag(c.code)} {R(c.clean)}</Text>
                {c.category_id && <Text style={{ color: C.dim }}>{(by[c.category_id] || []).length}</Text>}
              </TouchableOpacity>
            )} />
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

// ───────── قائمتي: ترتيب وفلترة ─────────
function Chips({ value, onChange, options }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 8, paddingVertical: 5 }}>
      {options.map(([k, label]) => (
        <TouchableOpacity key={k} onPress={() => onChange(k)} style={[st.chip, value === k && st.chipOn]}><Text style={{ color: '#fff', fontWeight: '600' }}>{label}</Text></TouchableOpacity>
      ))}
    </ScrollView>
  );
}

// ───── قائمة بتترتّب بالسحب: ضغطة مطوّلة وبعدين اسحب للمكان الجديد ─────
function DragList({ items, keyOf, rowH = 96, onReorder, renderRow, header, empty, listRef }) {
  const [drag, setDrag] = useState(null); // { from, dy }
  const dragRef = useRef(null); dragRef.current = drag;
  const pr = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponderCapture: () => !!dragRef.current,
    onMoveShouldSetPanResponderCapture: () => !!dragRef.current,
    onPanResponderMove: (e, g) => { if (dragRef.current) setDrag({ ...dragRef.current, dy: g.dy }); },
    onPanResponderRelease: () => {
      const dd = dragRef.current; if (!dd) return;
      const to = Math.max(0, Math.min(items.length - 1, dd.from + Math.round(dd.dy / rowH)));
      setDrag(null);
      if (to !== dd.from) { onReorder(dd.from, to); tick('ok'); }
    },
    onPanResponderTerminate: () => setDrag(null),
  }), [items.length, rowH, onReorder]);
  const target = drag ? Math.max(0, Math.min(items.length - 1, drag.from + Math.round(drag.dy / rowH))) : -1;
  return (
    <ScrollView ref={listRef} scrollEnabled={!drag} contentContainerStyle={{ paddingBottom: 120 }} {...pr.panHandlers}>
      {header}
      {!items.length && empty}
      {items.map((x, k) => {
        const isDrag = drag && drag.from === k;
        let shift = 0;
        if (drag && !isDrag) { if (k > drag.from && k <= target) shift = -rowH; if (k < drag.from && k >= target) shift = rowH; }
        return (
          <View key={keyOf(x)} style={{ height: rowH, zIndex: isDrag ? 10 : 1, transform: [{ translateY: isDrag ? drag.dy : shift }], opacity: isDrag ? 0.92 : 1 }}>
            <Pressable delayLongPress={300} onLongPress={() => { tick(); setDrag({ from: k, dy: 0 }); }} style={{ flex: 1 }}>
              {renderRow(x, isDrag && target >= 0 ? target : k, isDrag)}
            </Pressable>
          </View>
        );
      })}
    </ScrollView>
  );
}
const topKey = (type, region) => `${type}_${region || 'foreign'}`;
const TOP_LISTS = [['movie_all', '🌟 توب كل الأفلام'], ['series_all', '🌟 توب كل المسلسلات'], ['movie_ar', '🎬 أفلام عربي'], ['movie_foreign', '🎬 أفلام أجنبي'], ['movie_indian', '🎬 أفلام هندي'], ['movie_anime', '🎬 أفلام انمي'], ['series_ar', '📺 مسلسلات عربي'], ['series_foreign', '📺 مسلسلات أجنبي'], ['series_indian', '📺 مسلسلات هندي'], ['series_anime', '📺 مسلسلات انمي']];

// ───────── التحميل ─────────
function dlStatusText(x) {
  if (!x) return '';
  if (x.status === 'done') return `✅ محمّل · ${fmtSize(x.size)}`;
  if (x.status === 'error') return '⚠️ فشل التحميل' + (x.error ? R(' · ' + String(x.error).slice(0, 60)) : '');
  const pct = Math.round((x.progress || 0) * 100);
  return `${x.status === 'paused' ? '⏸ موقوف' : '⬇️ عم يتحمّل'} ${pct}%${x.size ? ` · ${fmtSize(x.got)} / ${fmtSize(x.size)}` : ''}`;
}
function DlButton({ dl, id, make }) {
  const x = dl.get(id);
  const press = () => {
    if (!x) return dl.start(make());
    if (x.status === 'downloading') return dl.pause(id);
    if (x.status === 'paused' || x.status === 'error') return dl.resume(x);
    Alert.alert('محمّل', 'بدك تحذف الملف المحمّل من الجوال؟', [{ text: 'لا' }, { text: 'احذف', style: 'destructive', onPress: () => dl.remove(x) }]);
  };
  return (
    <TouchableOpacity style={[st.btnDark, { alignSelf: 'flex-start', marginBottom: 10 }, x && x.status === 'done' && { backgroundColor: C.green }]} onPress={press}>
      <Ionicons name={!x ? 'cloud-download-outline' : x.status === 'done' ? 'checkmark-done' : x.status === 'downloading' ? 'pause' : 'play'} size={18} color="#fff" />
      <Text style={st.btnTxt}> {!x ? 'تحميل للمشاهدة بدون نت' : dlStatusText(x)}</Text>
    </TouchableOpacity>
  );
}
function DlSquare({ dl, id, make }) {
  const x = dl.get(id);
  const press = () => {
    if (!x) return dl.start(make());
    if (x.status === 'downloading') return dl.pause(id);
    if (x.status === 'paused' || x.status === 'error') return dl.resume(x);
    Alert.alert('محمّل', 'بدك تحذف الملف المحمّل من الجوال؟', [{ text: 'لا' }, { text: 'احذف', style: 'destructive', onPress: () => dl.remove(x) }]);
  };
  return (
    <TouchableOpacity style={[st.sqBtn, x && x.status === 'done' && { backgroundColor: C.green }]} onPress={press}>
      <Ionicons name={!x ? 'download-outline' : x.status === 'done' ? 'checkmark-done' : x.status === 'downloading' ? 'pause' : 'play'} size={26} color="#fff" />
      {x && x.status !== 'done' && <Text style={{ color: '#fff', fontSize: 10, fontWeight: '800' }}>{Math.round((x.progress || 0) * 100)}%</Text>}
    </TouchableOpacity>
  );
}
function DlIcon({ dl, id, make }) {
  const x = dl.get(id);
  const press = () => { if (!x) dl.start(make()); else if (x.status === 'downloading') dl.pause(id); else if (x.status !== 'done') dl.resume(x); };
  return (
    <TouchableOpacity onPress={press} hitSlop={10} style={{ flexDirection: 'row', alignItems: 'center' }}>
      <Ionicons name={!x ? 'cloud-download-outline' : x.status === 'done' ? 'checkmark-circle' : x.status === 'downloading' ? 'pause-circle' : 'play-circle'} size={18} color={x && x.status === 'done' ? C.green : '#fff'} />
      {x && x.status !== 'done' && <Text style={{ color: C.dim, fontSize: 11, marginLeft: 3 }}>{Math.round((x.progress || 0) * 100)}%</Text>}
    </TouchableOpacity>
  );
}
function DownloadsView({ dl, openPlayer }) {
  const [free, setFree] = useState(null);
  useEffect(() => { FileSystem.getFreeDiskStorageAsync().then(setFree).catch(() => {}); }, [dl.list.length]);
  const used = dl.list.filter((x) => x.status === 'done').reduce((a, x) => a + (x.size || 0), 0);
  return (
    <FlatList data={dl.list} keyExtractor={(x) => x.id} contentContainerStyle={{ paddingBottom: 120 }}
      ListHeaderComponent={<Text style={{ color: C.dim, marginHorizontal: 16, marginBottom: 8 }}>المحمّل: {fmtSize(used)}{free != null ? ` · المساحة الفاضية بالجوال: ${fmtSize(free)}` : ''}</Text>}
      ListEmptyComponent={<Text style={{ color: C.dim, textAlign: 'center', marginTop: 40, paddingHorizontal: 30 }}>ما في تحميلات. افتح فيلم واضغط "تحميل للمشاهدة بدون نت"، أو زر ⬇️ جنب أي حلقة.</Text>}
      renderItem={({ item: x }) => (
        <View style={[st.catRow, { paddingVertical: 10 }]}>
          <TouchableOpacity disabled={x.status !== 'done'} onPress={() => openPlayer({ ...(x.play || {}), url: x.file, title: (x.play && x.play.title) || x.title })}>
            <Image source={{ uri: x.image }} style={{ width: 54, height: 78, borderRadius: 8, backgroundColor: C.card2 }} />
            {x.status === 'done' && <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}><Ionicons name="play-circle" size={30} color="#fff" /></View>}
          </TouchableOpacity>
          <View style={{ flex: 1, marginHorizontal: 10 }}>
            <Text style={st.h3} numberOfLines={2}>{R(x.title)}</Text>
            <Text style={{ color: x.status === 'error' ? C.red : C.dim, fontSize: 12, marginTop: 4 }}>{dlStatusText(x)}</Text>
            {x.status !== 'done' && <View style={[st.progBg, { marginTop: 8 }]}><View style={[st.progFg, { width: `${Math.round((x.progress || 0) * 100)}%` }]} /></View>}
          </View>
          {x.status === 'downloading' && <TouchableOpacity onPress={() => dl.pause(x.id)} style={{ padding: 6 }}><Ionicons name="pause" size={22} color="#fff" /></TouchableOpacity>}
          {(x.status === 'paused' || x.status === 'error') && <TouchableOpacity onPress={() => dl.resume(x)} style={{ padding: 6 }}><Ionicons name="refresh" size={22} color="#fff" /></TouchableOpacity>}
          <TouchableOpacity onPress={() => Alert.alert('حذف', `حذف "${x.title}" من الجوال؟`, [{ text: 'إلغاء' }, { text: 'حذف', style: 'destructive', onPress: () => dl.remove(x) }])} style={{ padding: 6 }}><Ionicons name="trash-outline" size={20} color={C.dim} /></TouchableOpacity>
        </View>
      )} />
  );
}

function NavPick({ label, value, options, onChange }) {
  const [open, setOpen] = useState(false);
  const cur = options.find((o) => o[0] === value) || options[0];
  const active = value !== options[0][0];
  return (
    <>
      <TouchableOpacity style={[st.navBtn, active && { borderColor: C.red, backgroundColor: 'rgba(229,57,53,0.15)' }]} onPress={() => setOpen(true)}>
        <Text style={{ color: '#fff', fontWeight: '700', fontSize: 14, paddingHorizontal: 2 }}>{(active ? cur[1] : label) + ' '}</Text>
        <Ionicons name="chevron-down" size={14} color="#fff" style={{ marginLeft: 4 }} />
      </TouchableOpacity>
      <Modal supportedOrientations={ORIENT} visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <TouchableOpacity activeOpacity={1} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' }} onPress={() => setOpen(false)}>
          <View style={st.sheet}>
            <Text style={[st.h2, { marginBottom: 8 }]}>{label}</Text>
            {options.map(([k, l]) => (
              <TouchableOpacity key={k} style={st.sheetRow} onPress={() => { onChange(k); setOpen(false); }}>
                <Ionicons name={value === k ? 'radio-button-on' : 'radio-button-off'} size={20} color={C.red} />
                <Text style={st.sheetTxt}>{l}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>
    </>
  );
}

function TopShareCard({ title, items, cardRef }) {
  return (
    <View ref={cardRef} collapsable={false} style={{ width: 1080 / 3, padding: 16, backgroundColor: '#0b0b10' }}>
      <LinearGradient colors={[C.red + '55', '#0b0b10']} style={StyleSheet.absoluteFill} />
      <Text style={{ color: '#fff', fontSize: 20, fontWeight: '900' }}>🏆 {R(title)}</Text>
      <Text style={{ color: C.dim, fontSize: 11, marginBottom: 10 }}>توبي الشخصي</Text>
      {items.slice(0, 10).map((x, k) => (
        <View key={x.type + x.id} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
          <Text style={{ color: k < 3 ? C.gold : '#fff', fontSize: 20, fontWeight: '900', width: 30 }}>{k + 1}</Text>
          <Image source={{ uri: imgOf(x.type, x.item) }} style={{ width: 30, height: 44, borderRadius: 4, marginRight: 8, backgroundColor: '#222' }} />
          <Text style={{ color: '#fff', fontSize: 13, fontWeight: '700', flex: 1 }} numberOfLines={1}>{R(x.item.key || x.item.clean)}</Text>
        </View>
      ))}
    </View>
  );
}

const EP_SCALE = [[9.5, '#1da1f2', '#fff', 'تحفة'], [9, '#1b6b3a', '#fff', 'رهيب'], [8, '#2ebd59', '#000', 'ممتاز'], [7, '#f5c518', '#000', 'جيد'], [6, '#f39c12', '#000', 'متوسط'], [5, '#e74c3c', '#fff', 'سيء'], [0, '#5b2c6f', '#fff', 'زبالة']];
function epColor(v) { const r = EP_SCALE.find(([m]) => v >= m) || EP_SCALE[EP_SCALE.length - 1]; return [r[1], r[2], r[3]]; }
function EpRateModal({ title, value, onClose, onSave }) {
  const [v, setV] = useState(value != null ? value : 8);
  const add = (d) => { tick(); setV((x) => Math.max(1, Math.min(10, Math.round((x + d) * 10) / 10))); };
  const [bg, fg, lbl] = epColor(v);
  return (
    <Modal supportedOrientations={ORIENT} visible transparent animationType="fade" onRequestClose={onClose}>
      <TouchableOpacity activeOpacity={1} onPress={onClose} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: 24 }}>
        <TouchableOpacity activeOpacity={1} style={{ backgroundColor: C.card, borderRadius: 20, padding: 20, alignItems: 'center' }}>
          <Text style={{ color: C.dim, textAlign: 'center' }} numberOfLines={2}>{R(title)}</Text>
          <View style={{ marginTop: 14, width: 120, height: 84, borderRadius: 14, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: fg, fontSize: 40, fontWeight: '900' }}>{v.toFixed(1)}</Text>
          </View>
          <Text style={{ color: bg, fontWeight: '800', marginTop: 6 }}>{lbl}</Text>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
            {[[-1, '-1'], [-0.1, '-0.1'], [0.1, '+0.1'], [1, '+1']].map(([d, l]) => (
              <TouchableOpacity key={l} onPress={() => add(d)} style={{ backgroundColor: C.card2, borderRadius: 10, paddingVertical: 10, paddingHorizontal: 14 }}><Text style={{ color: '#fff', fontWeight: '800' }}>{l}</Text></TouchableOpacity>
            ))}
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6, marginTop: 10 }}>
            {[5, 6, 7, 7.5, 8, 8.5, 9, 9.5, 10].map((q) => (
              <TouchableOpacity key={q} onPress={() => { tick(); setV(q); }} style={{ backgroundColor: epColor(q)[0], borderRadius: 8, paddingVertical: 6, paddingHorizontal: 10 }}><Text style={{ color: epColor(q)[1], fontWeight: '800' }}>{q}</Text></TouchableOpacity>
            ))}
          </View>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 18, alignSelf: 'stretch' }}>
            {value != null && <TouchableOpacity style={[st.btnDark, { flex: 1 }]} onPress={() => onSave(null)}><Text style={st.btnTxt}>حذف</Text></TouchableOpacity>}
            <TouchableOpacity style={[st.btnRed, { flex: 1, alignItems: 'center' }]} onPress={() => onSave(v)}><Text style={st.btnTxt}>حفظ</Text></TouchableOpacity>
          </View>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}
function EpGrid({ s }) {
  const seasons = [...new Set([...Object.keys(s.counts || {}), ...Object.keys(s.eps).map((k) => k.split('_')[0])])].sort((a, b) => +a - +b);
  const maxEp = Math.max(1, ...seasons.map((n) => Math.max((s.counts || {})[n] || 0, ...Object.keys(s.eps).filter((k) => k.split('_')[0] === n).map((k) => +k.split('_')[1]))));
  const cell = { width: 52, height: 38, borderRadius: 7, alignItems: 'center', justifyContent: 'center', margin: 3 };
  const avg = (n) => { const v = Object.keys(s.eps).filter((k) => k.split('_')[0] === n).map((k) => s.eps[k]); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      <View style={{ direction: 'ltr' }}>
        <View style={{ flexDirection: 'row' }}>
          <View style={{ width: 40 }} />
          {seasons.map((n) => <Text key={n} style={{ width: 58, textAlign: 'center', color: '#fff', fontWeight: '700' }}>{R('S' + n)}</Text>)}
        </View>
        {Array.from({ length: maxEp }, (_, i) => i + 1).map((e) => (
          <View key={e} style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={{ width: 40, color: C.dim, fontSize: 13 }}>{R('E' + e)}</Text>
            {seasons.map((n) => {
              const v = s.eps[n + '_' + e]; const has = e <= Math.max((s.counts || {})[n] || 0, v != null ? e : 0);
              if (!has) return <View key={n} style={[cell, { backgroundColor: 'transparent' }]} />;
              const [bg, fg] = v != null ? epColor(v) : ['#c4c4c4', '#333'];
              return <View key={n} style={[cell, { backgroundColor: bg }]}><Text style={{ color: fg, fontWeight: '900', fontSize: 17 }}>{v != null ? v.toFixed(1) : '?'}</Text></View>;
            })}
          </View>
        ))}
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
          <Text style={{ width: 40, color: C.dim, fontSize: 11, fontWeight: '800' }}>{R('AVG.')}</Text>
          {seasons.map((n) => { const a = avg(n); return (
            <View key={n} style={{ width: 58, alignItems: 'center' }}>
              <Text style={{ color: '#fff', fontWeight: '900', fontSize: 20 }}>{a != null ? a.toFixed(1) : '-'}</Text>
              <View style={{ width: 52, height: 4, borderRadius: 2, backgroundColor: a != null ? epColor(a)[0] : 'transparent', marginTop: 2 }} />
            </View>); })}
        </View>
      </View>
    </ScrollView>
  );
}
function MyEpRatings({ epMine, openDetail }) {
  const list = Object.keys(epMine).map((k) => ({ id: k, ...epMine[k] })).sort((a, b) => (b.at || 0) - (a.at || 0));
  const [open, setOpen] = useState(list[0] ? list[0].id : null);
  if (!list.length) return <Text style={{ color: C.dim, textAlign: 'center', marginTop: 40, paddingHorizontal: 30 }}>لسا ما قيّمت ولا حلقة. افتح أي مسلسل واضغط ☆ جنب الحلقة لتقيّمها.</Text>;
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 120 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
        {EP_SCALE.map(([m, bg, , l]) => <View key={m} style={{ flexDirection: 'row', alignItems: 'center' }}><View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: bg, marginRight: 5 }} /><Text style={{ color: '#ddd', fontSize: 12 }}>{l}</Text></View>)}
      </View>
      {list.map((s) => {
        const vals = Object.values(s.eps); const all = vals.reduce((a, b) => a + b, 0) / vals.length; const isOpen = open === s.id;
        return (
          <View key={s.id} style={{ backgroundColor: C.card, borderRadius: 16, marginBottom: 12, overflow: 'hidden' }}>
            <TouchableOpacity activeOpacity={0.7} onPress={() => setOpen(isOpen ? null : s.id)} onLongPress={() => s.item && openDetail({ type: 'series', item: s.item })} style={{ flexDirection: 'row', alignItems: 'center', padding: 10 }}>
              <Image source={{ uri: s.cover }} style={{ width: 46, height: 66, borderRadius: 8, backgroundColor: C.card2 }} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={st.h3} numberOfLines={2}>{R(s.name || '')}</Text>
                <Text style={{ color: C.dim, fontSize: 12, marginTop: 2 }}>{vals.length} حلقة مقيّمة</Text>
              </View>
              <View style={{ backgroundColor: epColor(all)[0], borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4, marginRight: 6 }}><Text style={{ color: epColor(all)[1], fontWeight: '900' }}>{all.toFixed(1)}</Text></View>
              <Ionicons name={isOpen ? 'chevron-up' : 'chevron-down'} size={18} color={C.dim} />
            </TouchableOpacity>
            {isOpen && <View style={{ paddingHorizontal: 10, paddingBottom: 12 }}><EpGrid s={s} />
              {s.item && <TouchableOpacity onPress={() => openDetail({ type: 'series', item: s.item })} style={{ marginTop: 10, alignSelf: 'flex-start' }}><Text style={{ color: C.red, fontWeight: '800' }}>افتح المسلسل ›</Text></TouchableOpacity>}
            </View>}
          </View>
        );
      })}
    </ScrollView>
  );
}

function MyList({ d, fav, setStatus, toggleFav, openDetail, openPlayer, newEps, myRates, epMine, myTop, setMyTop, dl, active, undo, topSig }) {
  const shareRef = useRef(null);
  const [sharing, setSharing] = useState(false);
  const shareTop = async () => {
    setSharing(true); tick();
    await new Promise((r) => setTimeout(r, 1500)); // نستنّى الصور تحمّل
    try { const uri = await captureRef(shareRef, { format: 'png', quality: 0.95, result: 'tmpfile' }); await Sharing.shareAsync(uri, { mimeType: 'image/png' }); }
    catch (e) { Alert.alert('تعذّر المشاركة', String(e.message || e)); }
    setSharing(false);
  };
  const topRef = useRef(null);
  useEffect(() => { if (topSig && active) { try { const r = topRef.current; r && (r.scrollToOffset ? r.scrollToOffset({ offset: 0, animated: true }) : r.scrollTo({ y: 0, animated: true })); } catch (e) {} } }, [topSig]);
  const [view, setView] = usePersist('listview', 'grid');
  const [mode, setMode] = useState('list');
  const [type, setType] = useState('movie');
  const [region, setRegion] = useState('all');
  // اللي حضرته ما بيظهر إلا لما تختار "شاهدته" أو "كل الحالات"
  const [status, setStatusF] = useState('later');
  const [sort, setSort] = useState('added');
  // نجيب التصنيف المحدّث من المكتبة (العناصر القديمة بقائمتي ما كان فيها تصنيف هندي)
  const fresh = useMemo(() => { const m = new Map(); d.movies.forEach((x) => m.set('movie' + x.stream_id, x)); d.series.forEach((x) => m.set('series' + x.series_id, x)); return m; }, [d]);
  const all = useMemo(() => [
    ...Object.entries(fav.movie || {}).map(([id, v]) => ({ id, type: 'movie', ...v })),
    ...Object.entries(fav.series || {}).map(([id, v]) => ({ id, type: 'series', ...v })),
  ].filter((x) => x.item).map((x) => ({ ...x, item: fresh.get(x.type + x.id) || x.item })), [fav, fresh]);
  const list = useMemo(() => {
    const l = all.filter((x) => (type === 'all' || x.type === type) && (region === 'all' || (x.item.region || 'foreign') === region) && (status === 'all' || (x.status || 'later') === status));
    const by = {
      added: (a, b) => (b.addedAt || 0) - (a.addedAt || 0),
      name: (a, b) => (a.item.clean || '').localeCompare(b.item.clean || ''),
      rating: (a, b) => (parseFloat(b.item.rating) || 0) - (parseFloat(a.item.rating) || 0),
      mine: (a, b) => ((((myRates || {})[b.type + b.id]) || {}).stars || 0) - ((((myRates || {})[a.type + a.id]) || {}).stars || 0),
      year: (a, b) => (+yearOf(b.item) || 0) - (+yearOf(a.item) || 0),
    };
    return [...l].sort(by[sort]);
  }, [all, type, region, status, sort, myRates]);
  useEffect(() => {
    const o = {}; let changed = false;
    Object.entries(myTop || {}).forEach(([k, arr]) => {
      if (k.endsWith('_all')) { o[k] = [...(o[k] || []), ...arr]; return; }
      (arr || []).forEach((z) => { const f = fresh.get(z.type + z.id); const nk = topKey(z.type, (f || z.item).region); if (nk !== k) changed = true; (o[nk] = o[nk] || []).push(f ? { ...z, item: f } : z); });
    });
    if (changed) setMyTop(() => o);
  }, [fresh]);
  const [topList, setTopList] = useState(() => (TOP_LISTS.find(([k]) => ((myTop || {})[k] || []).length) || TOP_LISTS[0])[0]);
  const top = (myTop || {})[topList] || [];
  const move = (k, dir) => setMyTop((t) => { const a2 = [...(t[topList] || [])]; const j = k + dir; if (j < 0 || j >= a2.length) return t; [a2[k], a2[j]] = [a2[j], a2[k]]; return { ...t, [topList]: a2 }; });
  const removeTop = (x) => { const prev = myTop; setMyTop((t) => ({ ...t, [topList]: (t[topList] || []).filter((z) => !(z.type === x.type && String(z.id) === String(x.id))) })); undo && undo('انشال من التوب', () => setMyTop(() => prev)); };
  const reorderTop = useCallback((from, to) => setMyTop((t) => { const a2 = [...(t[topList] || [])]; const [m] = a2.splice(from, 1); a2.splice(to, 0, m); return { ...t, [topList]: a2 }; }), [topList]);
  const removeFav = (x) => { const prevItem = x; toggleFav(x.type, x.id, x.item); undo && undo('انشال من قائمتي', () => setStatus(prevItem.type, prevItem.id, prevItem.item, prevItem.status || 'later')); };
  const colW = (W - 16 * 2 - 12 * (COLS - 1)) / COLS;

  const regKey = mode === 'top' ? topList.split('_')[1] : mode === 'list' ? region : null;
  const mTheme = global.__themesOn ? ({ ar: THEMES.arabic, anime: THEMES.anime, indian: THEMES.indian })[regKey] || null : null;
  if (active) applyAccent(mTheme ? mTheme.accent : global.__baseAccent);
  return (
    <SafeAreaView style={{ flex: 1 }}>
      <ThemeBg theme={mTheme} />
      <View style={st.header}>
        <View style={{ flexDirection: 'row', backgroundColor: C.card, borderRadius: 22, padding: 4 }}>
          {[['list', '🔖 قائمتي'], ['top', '🏆 توبي'], ['rates', '⭐ تقييماتي'], ['dl', '⬇️ تحميلات']].map(([k, l]) => (
            <TouchableOpacity key={k} onPress={() => setMode(k)} style={{ paddingVertical: 8, paddingHorizontal: 9, borderRadius: 18, backgroundColor: mode === k ? C.red : 'transparent' }}><Text style={{ color: '#fff', fontWeight: '800' }}>{l}</Text></TouchableOpacity>
          ))}
        </View>
        <Text style={{ color: C.dim }}>{mode === 'list' ? list.length : mode === 'top' ? top.length : mode === 'rates' ? Object.keys(epMine || {}).length : dl.list.length}</Text>
      </View>
      {mode === 'list' && (
        <View style={{ flexDirection: 'row', marginHorizontal: 16, marginBottom: 10, backgroundColor: C.card, borderRadius: 14, padding: 4 }}>
          {[['movie', 'أفلام', 'film-outline'], ['series', 'مسلسلات', 'tv-outline']].map(([k, l, ic]) => {
            const n = all.filter((x) => x.type === k && (status === 'all' || (x.status || 'later') === status)).length;
            return (
              <TouchableOpacity key={k} onPress={() => { tick(); setType(k); }} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 10, borderRadius: 11, backgroundColor: type === k ? C.red : 'transparent' }}>
                <Ionicons name={ic} size={17} color="#fff" />
                <Text style={{ color: '#fff', fontWeight: '800', marginLeft: 6 }}>{l}</Text>
                <Text style={{ color: type === k ? '#fff' : C.dim, fontWeight: '700', marginLeft: 6 }}>{n}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 8, paddingBottom: 8 }}>
        {mode === 'top' && <NavPick label="القائمة" value={topList} onChange={setTopList} options={TOP_LISTS.map(([k, l]) => [k, `${l} (${((myTop || {})[k] || []).length})`])} />}
        {mode === 'top' && top.length > 0 && <TouchableOpacity style={st.navBtn} onPress={shareTop} disabled={sharing}>{sharing ? <ActivityIndicator size="small" color="#fff" /> : <Ionicons name="share-outline" size={16} color="#fff" />}<Text style={{ color: '#fff', marginLeft: 6, fontWeight: '700', fontSize: 13 }}>مشاركة</Text></TouchableOpacity>}
        {mode === 'list' && <NavPick label="التصنيف" value={region} onChange={setRegion} options={[['all', 'كل التصنيفات'], ['ar', '🌙 عربي'], ['foreign', '🌍 أجنبي'], ['indian', '🇮🇳 هندي'], ['anime', '🍥 انمي']]} />}
        {mode === 'list' && <NavPick label="الحالة" value={status} onChange={setStatusF} options={[['later', '🕘 بدي أشوفه'], ['watched', '✅ شاهدته'], ['all', 'كل الحالات']]} />}
        {mode === 'list' && <NavPick label="الترتيب" value={sort} onChange={setSort} options={[['added', '↓ آخر إضافة'], ['name', 'أ-ي الاسم'], ['rating', '★ التقييم'], ['mine', '⭐ تقييمي'], ['year', '📅 السنة']]} />}
      </ScrollView>
      {sharing && <View style={{ position: 'absolute', left: -2000, top: 0 }} pointerEvents="none"><TopShareCard cardRef={shareRef} title={((TOP_LISTS.find(([k]) => k === topList) || [])[1] || '').replace(/^\S+\s/, '')} items={top} /></View>}
      {mode === 'rates' ? <MyEpRatings epMine={epMine || {}} openDetail={openDetail} /> : mode === 'dl' ? <DownloadsView dl={dl} openPlayer={openPlayer} /> : mode === 'top' ? (
        <DragList listRef={topRef} items={top} keyOf={(x) => x.type + x.id} rowH={98} onReorder={reorderTop}
          header={<Text style={[st.h2, { marginHorizontal: 16, marginBottom: 4 }]}>🏆 توب {(TOP_LISTS.find(([k]) => k === topList) || [])[1]}{top.length > 1 ? <Text style={{ color: C.dim, fontSize: 12 }}>  · ضغطة مطوّلة واسحب للترتيب</Text> : null}</Text>}
          empty={<Text style={{ color: C.dim, textAlign: 'center', marginTop: 40, paddingHorizontal: 30 }}>هالقائمة فاضية. افتح أي فيلم أو مسلسل واضغط ❤️ لتضيفه، وبعدين رتّبه من هون.</Text>}
          renderRow={(x, k, isDrag) => (
            <View style={[st.catRow, { paddingVertical: 10, marginVertical: 4, height: 90 }, isDrag && { borderWidth: 2, borderColor: C.red, backgroundColor: C.card2 }]}>
              <Text style={{ color: k < 3 ? C.gold : '#fff', fontSize: 26, fontWeight: '900', width: 40, textAlign: 'center' }}>{k + 1}</Text>
              <TouchableOpacity onPress={() => openDetail({ type: x.type, item: x.item })}><Image source={{ uri: imgOf(x.type, x.item) }} style={{ width: 48, height: 70, borderRadius: 8, backgroundColor: C.card2 }} /></TouchableOpacity>
              <TouchableOpacity style={{ flex: 1, marginHorizontal: 10 }} onPress={() => openDetail({ type: x.type, item: x.item })}>
                <Text style={st.h3} numberOfLines={2}>{R(x.item.clean)}</Text>
                <Text style={{ color: C.dim, fontSize: 12 }}>{[x.type === 'movie' ? 'فيلم' : 'مسلسل', yearOf(x.item), x.item.rating ? `★ ${(+x.item.rating).toFixed(1)}` : ''].filter(Boolean).join(' · ')}</Text>
              </TouchableOpacity>
              <Ionicons name="reorder-three" size={26} color={C.dim} />
              <TouchableOpacity onPress={() => removeTop(x)} style={{ padding: 6 }}><Ionicons name="trash-outline" size={20} color={C.dim} /></TouchableOpacity>
            </View>
          )} />
      ) : (
        view === 'rows' ? (
        <FlatList ref={topRef} key="mylistrows" data={list} keyExtractor={(x) => 'r' + x.type + x.id} contentContainerStyle={{ paddingBottom: 120 }}
          renderItem={({ item: x }) => (
            <ScalePress style={[st.catRow, { paddingVertical: 10 }]} onPress={() => openDetail({ type: x.type, item: x.item })} onLongPress={() => global.__quick && global.__quick({ type: x.type, item: x.item })}>
              <Image source={{ uri: imgOf(x.type, x.item) }} style={{ width: 54, height: 80, borderRadius: 8, backgroundColor: C.card2 }} />
              <View style={{ flex: 1, marginHorizontal: 12 }}>
                <Text style={st.h3} numberOfLines={2}>{R(x.item.clean)}</Text>
                <Text style={{ color: C.dim, fontSize: 12, marginTop: 2 }}>{[x.type === 'movie' ? 'فيلم' : 'مسلسل', yearOf(x.item), x.item.rating ? `★ ${(+x.item.rating).toFixed(1)}` : '', x.status === 'watched' ? '✅ شاهدته' : '🕘 بدي أشوفه'].filter(Boolean).join(' · ')}</Text>
                {x.type === 'series' && newEps && newEps.has(x.id) && <Text style={{ color: C.red, fontSize: 12, fontWeight: '800', marginTop: 2 }}>حلقة جديدة</Text>}
              </View>
              <TouchableOpacity onPress={() => { tick(); setStatus(x.type, x.id, x.item, x.status === 'watched' ? 'later' : 'watched'); }} style={{ padding: 6 }}><Ionicons name={x.status === 'watched' ? 'checkmark-circle' : 'time-outline'} size={22} color={x.status === 'watched' ? C.green : '#fff'} /></TouchableOpacity>
              <TouchableOpacity onPress={() => removeFav(x)} style={{ padding: 6 }}><Ionicons name="trash-outline" size={20} color={C.dim} /></TouchableOpacity>
            </ScalePress>
          )} />
        ) :
        <FlatList ref={topRef} key="mylist" data={list} numColumns={COLS} keyExtractor={(x) => x.type + x.id} columnWrapperStyle={{ gap: 12, paddingHorizontal: 16 }}
          contentContainerStyle={{ gap: 16, paddingBottom: 120, paddingTop: 4 }}
          ListEmptyComponent={<Text style={{ color: C.dim, textAlign: 'center', marginTop: 40, paddingHorizontal: 30 }}>ما في عناصر. افتح أي فيلم أو مسلسل واضغط "قائمتي" لتضيفه.</Text>}
          renderItem={({ item: x }) => (
            <Poster item={x.item} type={x.type} w={colW} onPress={() => openDetail({ type: x.type, item: x.item })}
              badge={<>
                {!!(((myRates || {})[x.type + x.id]) || {}).stars && <View style={{ position: 'absolute', top: 40, right: 6, backgroundColor: 'rgba(0,0,0,0.75)', borderRadius: 6, paddingHorizontal: 5 }}><Text style={{ color: C.gold, fontSize: 11 }}>{'★'.repeat(myRates[x.type + x.id].stars)}</Text></View>}
                {x.type === 'series' && newEps && newEps.has(x.id) && <View style={{ position: 'absolute', top: 40, left: 6, backgroundColor: C.red, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 }}><Text style={{ color: '#fff', fontSize: 11, fontWeight: '900' }}>حلقة جديدة</Text></View>}
                <TouchableOpacity style={[st.statusBadge, { backgroundColor: x.status === 'watched' ? C.green : 'rgba(0,0,0,0.75)' }]}
                  onPress={() => setStatus(x.type, x.id, x.item, x.status === 'watched' ? 'later' : 'watched')}
                  onLongPress={() => removeFav(x)}>
                  <Ionicons name={x.status === 'watched' ? 'checkmark' : 'time-outline'} size={16} color="#fff" />
                </TouchableOpacity>
              </>} />
          )} />
      )}
      {mode === 'list' && (
        <TouchableOpacity activeOpacity={0.8} onPress={() => { tick(); setView(view === 'rows' ? 'grid' : 'rows'); }}
          style={{ position: 'absolute', right: 18, bottom: 118, width: 52, height: 52, borderRadius: 26, backgroundColor: C.red, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } }}>
          <Ionicons name={view === 'rows' ? 'grid' : 'list'} size={24} color="#fff" />
        </TouchableOpacity>
      )}
    </SafeAreaView>
  );
}

// ───────── قوائم الجوائز (مكتوبة يدوياً، بتنحدّث كل سنة) ─────────
// [اسم العمل بالإنجليزي، سنة الحفل]
const OSCAR_PICTURE = [
  ['One Battle After Another', 2026], ['Anora', 2025], ['Oppenheimer', 2024], ['Everything Everywhere All at Once', 2023], ['CODA', 2022],
  ['Nomadland', 2021], ['Parasite', 2020], ['Green Book', 2019], ['The Shape of Water', 2018], ['Moonlight', 2017], ['Spotlight', 2016],
  ['Birdman', 2015], ['12 Years a Slave', 2014], ['Argo', 2013], ['The Artist', 2012], ["The King's Speech", 2011], ['The Hurt Locker', 2010],
  ['Slumdog Millionaire', 2009], ['No Country for Old Men', 2008], ['The Departed', 2007], ['Crash', 2006], ['Million Dollar Baby', 2005],
  ['The Lord of the Rings: The Return of the King', 2004], ['Chicago', 2003], ['A Beautiful Mind', 2002], ['Gladiator', 2001],
];
const GLOBE_FILM = [
  ['Hamnet', 2026], ['One Battle After Another', 2026], ['The Brutalist', 2025], ['Emilia Pérez', 2025], ['Oppenheimer', 2024], ['Poor Things', 2024],
  ['The Fabelmans', 2023], ['The Banshees of Inisherin', 2023], ['The Power of the Dog', 2022], ['West Side Story', 2022], ['Nomadland', 2021],
  ['Borat Subsequent Moviefilm', 2021], ['1917', 2020], ['Once Upon a Time in Hollywood', 2020], ['Bohemian Rhapsody', 2019], ['Green Book', 2019],
  ['Three Billboards Outside Ebbing, Missouri', 2018], ['Lady Bird', 2018], ['Moonlight', 2017], ['La La Land', 2017], ['The Revenant', 2016],
  ['The Martian', 2016], ['Boyhood', 2015], ['The Grand Budapest Hotel', 2015], ['12 Years a Slave', 2014], ['American Hustle', 2014],
  ['Argo', 2013], ['Les Misérables', 2013], ['The Descendants', 2012], ['The Artist', 2012], ['The Social Network', 2011], ['The Kids Are All Right', 2011],
  ['Avatar', 2010], ['The Hangover', 2010],
];
const EMMY_SERIES = [
  ['The Pitt', 2026], ["Widow's Bay", 2026], ['DTF St. Louis', 2026], ['The Pitt', 2025], ['The Studio', 2025], ['Adolescence', 2025],
  ['Shōgun', 2024], ['Hacks', 2024], ['Baby Reindeer', 2024], ['Succession', 2023], ['The Bear', 2023], ['Beef', 2023],
  ['Succession', 2022], ['Ted Lasso', 2022], ['The White Lotus', 2022], ['The Crown', 2021], ['Ted Lasso', 2021], ["The Queen's Gambit", 2021],
  ['Succession', 2020], ["Schitt's Creek", 2020], ['Watchmen', 2020], ['Game of Thrones', 2019], ['Fleabag', 2019], ['Chernobyl', 2019],
  ['Game of Thrones', 2018], ['The Marvelous Mrs. Maisel', 2018], ["The Handmaid's Tale", 2017], ['Veep', 2017], ['Big Little Lies', 2017],
  ['Game of Thrones', 2016], ['Veep', 2016], ['Game of Thrones', 2015], ['Veep', 2015], ['Breaking Bad', 2014], ['Modern Family', 2014],
  ['Breaking Bad', 2013], ['Modern Family', 2013], ['Homeland', 2012], ['Modern Family', 2012], ['Mad Men', 2011], ['Modern Family', 2011],
  ['Mad Men', 2010], ['Modern Family', 2010], ['Mad Men', 2009], ['30 Rock', 2009], ['Mad Men', 2008], ['30 Rock', 2008],
  ['The Sopranos', 2007], ['30 Rock', 2007], ['24', 2006], ['The Office', 2006], ['Lost', 2005],
];
const GLOBE_TV = [
  ['The Pitt', 2026], ['The Studio', 2026], ['Shōgun', 2025], ['Hacks', 2025], ['Succession', 2024], ['The Bear', 2024],
  ['House of the Dragon', 2023], ['Abbott Elementary', 2023], ['Succession', 2022], ['Hacks', 2022], ['The Crown', 2021], ["Schitt's Creek", 2021],
  ['Succession', 2020], ['Fleabag', 2020], ['The Americans', 2019], ['The Kominsky Method', 2019], ["The Handmaid's Tale", 2018],
  ['The Marvelous Mrs. Maisel', 2018], ['The Crown', 2017], ['Atlanta', 2017], ['Mr. Robot', 2016], ['Mozart in the Jungle', 2016],
  ['The Affair', 2015], ['Transparent', 2015], ['Breaking Bad', 2014], ['Brooklyn Nine-Nine', 2014], ['Homeland', 2013], ['Girls', 2013],
  ['Homeland', 2012], ['Modern Family', 2012],
];
// يطابق القائمة مع المكتبة، وبيحط سنة الجائزة على كل عمل
const awardMatch = (d, list) => {
  const out = []; const seen = new Set();
  list.forEach(([title, year]) => {
    const hit = d.titles.get(norm(title));
    if (hit && !seen.has(hit.type + idOf(hit.type, hit.item))) { seen.add(hit.type + idOf(hit.type, hit.item)); out.push({ ...hit, award: year }); }
  });
  return out;
};

// ───────── التصنيف العمري (من TMDB، مع ذاكرة) ─────────
const AGE = new Map();
let ageQ = []; let ageActive = 0; let ageSaveT = null;
function pumpAge() {
  while (ageActive < 4 && ageQ.length) {
    const [fn, res] = ageQ.shift(); ageActive++;
    fn().then(res, () => res(null)).finally(() => { ageActive--; pumpAge(); });
  }
}
const queueAge = (fn) => new Promise((res) => { ageQ.push([fn, res]); pumpAge(); });
const saveAge = () => { clearTimeout(ageSaveT); ageSaveT = setTimeout(() => AsyncStorage.setItem('ageCache', JSON.stringify([...AGE].slice(-6000))).catch(() => {}), 3000); };
AsyncStorage.getItem('ageCache').then((v) => { if (v) JSON.parse(v).forEach(([k, x]) => AGE.set(k, x)); }).catch(() => {});
const CERT = { G: '+0', PG: '+7', 'PG-13': '+13', R: '+17', 'NC-17': '+18', 'TV-Y': '+0', 'TV-G': '+0', 'TV-Y7': '+7', 'TV-PG': '+10', 'TV-14': '+14', 'TV-MA': '+18' };
const certLabel = (c) => { if (!c) return ''; if (CERT[c]) return CERT[c]; const n = parseInt(c, 10); return isNaN(n) ? '' : `+${n}`; };
async function fetchAge(key, type, item) {
  const kind = type === 'movie' ? 'movie' : 'tv';
  let tid = item.tmdb || item.tmdb_id;
  if (!tid) {
    const y = yearOf(item);
    const s = await tmdb(key, `/search/${kind}`, `&query=${encodeURIComponent((item.key || item.clean || '').replace(/\(.*?\)/g, '').trim())}${y ? (kind === 'movie' ? '&year=' : '&first_air_date_year=') + y : ''}`);
    tid = s && s.results && s.results[0] && s.results[0].id;
  }
  if (!tid) return '';
  if (kind === 'movie') {
    const r = await tmdb(key, `/movie/${tid}/release_dates`);
    const res = (r && r.results) || [];
    const pick = (c) => { const x = res.find((z) => z.iso_3166_1 === c); return x && (x.release_dates.find((z) => z.certification) || {}).certification; };
    return certLabel(pick('US') || pick('GB') || pick('DE') || (res.map((z) => (z.release_dates.find((q) => q.certification) || {}).certification).find(Boolean)));
  }
  const r = await tmdb(key, `/tv/${tid}/content_ratings`);
  const res = (r && r.results) || [];
  return certLabel(((res.find((z) => z.iso_3166_1 === 'US') || res[0]) || {}).rating);
}
function useAge(type, item) {
  const k = type + idOf(type, item);
  const [v, setV] = useState(AGE.get(k));
  useEffect(() => {
    const key = global.__tmdbKey;
    if (!key || AGE.has(k)) { setV(AGE.get(k)); return; }
    let alive = true;
    queueAge(() => fetchAge(key, type, item)).then((r) => { AGE.set(k, r || ''); saveAge(); if (alive) setV(r || ''); });
    return () => { alive = false; };
  }, [k]);
  return v;
}
const isAdult = (a) => a === '+17' || a === '+18';

// ───────── أنواع الأفلام (للفلترة) والمزاج ─────────
const GENRES = [
  ['action', 'أكشن', /action|أكشن|اكشن|حركة|adventure|مغامر/i], ['comedy', 'كوميدي', /comedy|كوميدي|كوميديا|ضحك/i],
  ['horror', 'رعب', /horror|رعب/i], ['drama', 'دراما', /drama|دراما/i], ['romance', 'رومانسي', /roman|رومانس/i],
  ['scifi', 'خيال علمي', /sci-?fi|science|fantasy|خيال/i], ['crime', 'جريمة وإثارة', /crime|thriller|جريمة|إثارة|اثارة|بوليس/i],
  ['doc', 'وثائقي', /document|وثائقي/i], ['anim', 'أنيميشن', /anim|كرتون|انمي|أنمي/i], ['family', 'عائلي', /family|عائل|kids|أطفال/i],
];
const MOODS = [['😂 مضحك', 35], ['😱 مخيف', 27], ['❤️ رومانسي', 10749], ['💥 أكشن', 28], ['🚀 خيال', 878], ['🎭 دراما', 18], ['👨‍👩‍👧 عائلي', 10751], ['🕵️ غموض', 9648]];
const SPORT = /sport|رياض|bein|ssc|ad sport|abu dhabi sport|espn|dazn|alkass|الكأس|arena|eurosport|nba|nfl|\bf1\b|tnt sport|premier|laliga|ملاعب|كورة|football/i;
const isMatch = (t = '') => /\s(vs\.?|v|x|×|ضد|-|–)\s/i.test(t) && !/news|أخبار|اخبار/i.test(t);

// ───────── معاينة سريعة بالضغط المطوّل ─────────
function QuickView({ x, acc, fav, toggleFav, onClose, onOpen }) {
  const { type, item } = x;
  const [info, setInfo] = useState(null);
  const id = idOf(type, item);
  useEffect(() => {
    api(acc, type === 'movie' ? 'get_vod_info' : 'get_series_info', type === 'movie' ? `&vod_id=${id}` : `&series_id=${id}`).then((r) => setInfo((r && r.info) || {})).catch(() => setInfo({}));
  }, []);
  const i = info || {};
  const bd = (Array.isArray(i.backdrop_path) ? i.backdrop_path[0] : i.backdrop_path) || i.cover_big || imgOf(type, item);
  const inList = !!(fav[type] || {})[id];
  const age = useAge(type, item);
  return (
    <Modal supportedOrientations={ORIENT} visible transparent animationType="fade" onRequestClose={onClose}>
      <TouchableOpacity activeOpacity={1} onPress={onClose} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.75)', justifyContent: 'center', padding: 20 }}>
        <TouchableOpacity activeOpacity={1} style={{ backgroundColor: C.card, borderRadius: 20, overflow: 'hidden' }}>
          <Image source={{ uri: bd }} style={{ width: '100%', height: 190, backgroundColor: C.card2 }} />
          <View style={{ padding: 16 }}>
            <Text style={st.h2} numberOfLines={2}>{R(item.clean)}</Text>
            <Text style={{ color: C.dim, marginTop: 4 }}>{[yearOf(item), i.genre, item.rating ? `★ ${(+item.rating).toFixed(1)}` : '', age].filter(Boolean).join(' · ')}</Text>
            {!!arLabel(item.name) && <View style={{ alignSelf: 'flex-start', backgroundColor: C.red, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2, marginTop: 6 }}><Text style={{ color: '#fff', fontWeight: '800', fontSize: 12 }}>🌙 {arLabel(item.name)}</Text></View>}
            {!info ? <ActivityIndicator color={C.red} style={{ marginVertical: 14 }} /> : <Text style={{ color: '#ccc', marginTop: 10, lineHeight: 20 }} numberOfLines={6}>{i.plot || i.description || 'لا يوجد وصف.'}</Text>}
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
              <TouchableOpacity style={[st.btnRed, { flex: 1 }]} onPress={() => onOpen({ type, item, autoplay: type === 'movie' })}><Ionicons name="play" size={18} color="#fff" /><Text style={st.btnTxt}> {type === 'movie' ? 'تشغيل' : 'الحلقات'}</Text></TouchableOpacity>
              <TouchableOpacity style={st.btnDark} onPress={() => toggleFav(type, id, item)}><Ionicons name={inList ? 'checkmark' : 'add'} size={18} color="#fff" /><Text style={st.btnTxt}> قائمتي</Text></TouchableOpacity>
              <TouchableOpacity style={st.btnDark} onPress={() => onOpen({ type, item })}><Ionicons name="information-circle-outline" size={18} color="#fff" /></TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}

// ───────── فحص سرعة السيرفر ─────────
function SpeedModal({ acc, d, onClose }) {
  const [res, setRes] = useState(null);
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true); setRes(null);
    try {
      const t0 = Date.now(); await api(acc, ''); const ping = Date.now() - t0;
      const sample = d.movies.find((m) => /mp4|mkv/i.test(m.container_extension || '')) || d.movies[0];
      let mbps = 0;
      if (sample) {
        const url = vodUrl(acc, sample.stream_id, sample.container_extension);
        const t1 = Date.now();
        const r = await fetch(url, { headers: { Range: 'bytes=0-3999999', 'User-Agent': UA } });
        const b = await r.blob();
        const sec = (Date.now() - t1) / 1000;
        mbps = (b.size * 8) / sec / 1e6;
      }
      setRes({ ping, mbps });
    } catch (e) { setRes({ err: String(e.message || e) }); }
    setBusy(false);
  };
  useEffect(() => { run(); }, []);
  const rec = (m) => (m >= 25 ? ['4K', C.green, 'بتقدر تحضر 4K بدون مشاكل'] : m >= 12 ? ['1080p', C.green, 'مناسب لـ Full HD'] : m >= 6 ? ['720p', C.gold, 'الأفضل تختار جودة HD'] : ['SD', C.red, 'الاتصال ضعيف، اختار جودة منخفضة']);
  return (
    <Modal supportedOrientations={ORIENT} visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'center', padding: 24 }}>
        <View style={{ backgroundColor: C.card, borderRadius: 20, padding: 24, alignItems: 'center' }}>
          <Ionicons name="speedometer" size={48} color={C.red} />
          <Text style={[st.h2, { marginVertical: 10 }]}>سرعة الاتصال بالسيرفر</Text>
          {busy && <><ActivityIndicator color={C.red} size="large" /><Text style={{ color: C.dim, marginTop: 10 }}>جاري القياس…</Text></>}
          {res && res.err && <Text style={{ color: C.red, textAlign: 'center' }}>تعذّر القياس: {res.err}</Text>}
          {res && !res.err && (() => { const [q, col, msg] = rec(res.mbps); return (
            <>
              <Text style={{ color: '#fff', fontSize: 46, fontWeight: '900' }}>{res.mbps.toFixed(1)}<Text style={{ fontSize: 18, color: C.dim }}> Mbps</Text></Text>
              <Text style={{ color: C.dim }}>زمن الاستجابة: {res.ping} ms</Text>
              <View style={{ backgroundColor: col, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 6, marginTop: 14 }}><Text style={{ color: '#000', fontWeight: '900' }}>الجودة المناسبة: {q}</Text></View>
              <Text style={{ color: '#ccc', marginTop: 8 }}>{msg}</Text>
            </>
          ); })()}
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 20 }}>
            <TouchableOpacity style={st.btnDark} onPress={run} disabled={busy}><Text style={st.btnTxt}>إعادة</Text></TouchableOpacity>
            <TouchableOpacity style={st.btnRed} onPress={onClose}><Text style={st.btnTxt}>إغلاق</Text></TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

// ───────── مباريات اليوم ─────────
function SportsView({ d, acc, onPick, openPlayer }) {
  const chans = useMemo(() => {
    const cats = new Set(d.liveCats.filter((c) => SPORT.test(c.category_name || '')).map((c) => c.category_id));
    return d.live.filter((x) => cats.has(x.category_id) || SPORT.test(x.name)).slice(0, 150);
  }, [d]);
  const [epg, setEpg] = useState({});
  const [done, setDone] = useState(0);
  const [onlyMatches, setOnlyMatches] = useState(true);
  useEffect(() => {
    let alive = true;
    (async () => {
      for (let i = 0; i < chans.length && alive; i += 8) {
        await Promise.all(chans.slice(i, i + 8).map((c) => api(acc, 'get_short_epg', `&stream_id=${c.stream_id}&limit=40`).then((r) => {
          const e = ((r && r.epg_listings) || []).map((x) => ({ title: b64(x.title).trim(), start: +x.start_timestamp, end: +x.stop_timestamp }));
          if (alive) setEpg((m) => ({ ...m, [c.stream_id]: e }));
        }).catch(() => {})));
        if (alive) setDone(Math.min(chans.length, i + 8));
      }
    })();
    return () => { alive = false; };
  }, [chans]);
  const ts = Date.now() / 1000;
  const dayStart = new Date(); dayStart.setHours(0, 0, 0, 0);
  const d0 = dayStart.getTime() / 1000, d1 = d0 + 86400;
  // نجمع نفس المباراة اللي بتنعرض على أكثر من قناة
  const groups = {};
  chans.forEach((c) => (epg[c.stream_id] || []).forEach((e) => {
    if (e.start >= d1 || e.end <= d0) return;
    if (onlyMatches && !isMatch(e.title)) return;
    const k = e.title.toLowerCase().replace(/\s+/g, ' ') + '|' + Math.round(e.start / 600);
    (groups[k] = groups[k] || { title: e.title, start: e.start, end: e.end, chans: [] }).chans.push(c);
  }));
  const list = Object.values(groups).sort((a, b) => a.start - b.start);
  const status = (g) => (g.end <= ts ? 'done' : g.start <= ts ? 'live' : 'soon');
  const liveN = list.filter((g) => status(g) === 'live').length;
  return (
    <FlatList data={list} keyExtractor={(g, k) => g.title + g.start + k} contentContainerStyle={{ paddingBottom: 120 }}
      initialScrollIndex={undefined}
      ListHeaderComponent={
        <View style={{ paddingHorizontal: 16, marginBottom: 6 }}>
          <Text style={{ color: C.dim }}>{done < chans.length ? `جاري فحص دليل القنوات الرياضية… ${done}/${chans.length}` : `${list.length} ${onlyMatches ? 'مباراة' : 'برنامج'} اليوم · ${liveN} مباشر الآن`}</Text>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
            <TouchableOpacity style={[st.chip, onlyMatches && st.chipOn]} onPress={() => setOnlyMatches(true)}><Text style={{ color: '#fff', fontWeight: '700' }}>⚽ المباريات بس</Text></TouchableOpacity>
            <TouchableOpacity style={[st.chip, !onlyMatches && st.chipOn]} onPress={() => setOnlyMatches(false)}><Text style={{ color: '#fff', fontWeight: '700' }}>كل البرامج الرياضية</Text></TouchableOpacity>
          </View>
        </View>
      }
      ListEmptyComponent={done >= chans.length ? <Text style={{ color: C.dim, textAlign: 'center', marginTop: 40, paddingHorizontal: 30 }}>ما لقيت مباريات اليوم بدليل البرامج. جرّب "كل البرامج الرياضية".</Text> : <ActivityIndicator color={C.red} style={{ marginTop: 30 }} />}
      renderItem={({ item: g }) => {
        const stt = status(g);
        return (
          <View style={[st.catRow, { flexDirection: 'column', alignItems: 'stretch', opacity: stt === 'done' ? 0.5 : 1 }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View style={{ width: 62, alignItems: 'center' }}>
                <Text style={{ color: stt === 'live' ? C.red : '#fff', fontWeight: '900', fontSize: 16 }}>{hm(g.start)}</Text>
                <Text style={{ color: stt === 'live' ? C.red : C.dim, fontSize: 11, fontWeight: '700' }}>{stt === 'live' ? '🔴 مباشر' : stt === 'done' ? 'انتهت' : 'قريباً'}</Text>
              </View>
              <Text style={[st.h3, { flex: 1, fontSize: 15 }]} numberOfLines={2}>{R(g.title)}</Text>
            </View>
            {stt === 'live' && <View style={[st.progBg, { marginTop: 8 }]}><View style={[st.progFg, { width: `${Math.min(100, ((ts - g.start) / (g.end - g.start)) * 100)}%` }]} /></View>}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, marginTop: 10 }}>
              {g.chans.map((c) => (
                <TouchableOpacity key={c.stream_id} disabled={stt !== 'live'} onPress={() => onPick(c)} onLongPress={() => openPlayer({ url: liveUrl(acc, c.stream_id), title: c.clean, kind: 'live' })}
                  style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: C.card2, borderRadius: 12, padding: 6, paddingRight: 10 }}>
                  <Logo uri={c.stream_icon} name={c.clean} size={30} />
                  <Text style={{ color: '#fff', marginLeft: 6, fontSize: 12 }} numberOfLines={1}>{R(c.clean)}</Text>
                  {stt === 'live' && <Ionicons name="play" size={14} color="#fff" style={{ marginLeft: 6 }} />}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        );
      }} />
  );
}

// ───────── المباريات والنتائج (متل 365 سكور) — المصدر: ESPN ─────────
const LEAGUES = [
  ['uefa.champions', 'دوري أبطال أوروبا'], ['eng.1', 'الدوري الإنجليزي'], ['esp.1', 'الدوري الإسباني'], ['ita.1', 'الدوري الإيطالي'], ['ksa.kings_cup', 'كأس الملك'], ['uefa.super_cup', 'السوبر الأوروبي'],
  ['ger.1', 'الدوري الألماني'], ['fra.1', 'الدوري الفرنسي'], ['ksa.1', 'الدوري السعودي'], ['uefa.europa', 'الدوري الأوروبي'],
  ['uefa.europa.conf', 'دوري المؤتمر الأوروبي'], ['afc.champions', 'دوري أبطال آسيا'], ['caf.champions', 'دوري أبطال أفريقيا'],
  ['eng.fa', 'كأس الاتحاد الإنجليزي'], ['eng.league_cup', 'كأس الرابطة الإنجليزية'], ['esp.copa_del_rey', 'كأس ملك إسبانيا'],
  ['ita.coppa_italia', 'كأس إيطاليا'], ['ger.dfb_pokal', 'كأس ألمانيا'], ['fifa.world', 'كأس العالم'], ['uefa.nations', 'دوري الأمم الأوروبية'],
  ['fifa.worldq.afc', 'تصفيات آسيا'], ['fifa.worldq.caf', 'تصفيات أفريقيا'], ['fifa.worldq.uefa', 'تصفيات أوروبا'],
  ['afc.asian.cup', 'كأس آسيا'], ['caf.nations', 'كأس أمم أفريقيا'], ['fifa.cwc', 'كأس العالم للأندية'], ['usa.1', 'الدوري الأمريكي'],
  ['por.1', 'الدوري البرتغالي'], ['ned.1', 'الدوري الهولندي'], ['tur.1', 'الدوري التركي'], ['eng.2', 'التشامبيونشيب'],
];
// أسماء عربية لأشهر الأندية والمنتخبات، عشان نلاقي المباراة بدليل القنوات العربي
const AR_TEAMS = {
  'real madrid': 'ريال مدريد', barcelona: 'برشلونة', 'atletico madrid': 'أتلتيكو مدريد', sevilla: 'إشبيلية', valencia: 'فالنسيا', 'real betis': 'ريال بيتيس', villarreal: 'فياريال', 'athletic club': 'أتلتيك بلباو', 'real sociedad': 'ريال سوسيداد',
  'manchester city': 'مانشستر سيتي', 'manchester united': 'مانشستر يونايتد', liverpool: 'ليفربول', arsenal: 'آرسنال', chelsea: 'تشيلسي', 'tottenham hotspur': 'توتنهام', 'newcastle united': 'نيوكاسل', 'aston villa': 'أستون فيلا', 'west ham united': 'وست هام', everton: 'إيفرتون',
  'bayern munich': 'بايرن ميونخ', 'borussia dortmund': 'بوروسيا دورتموند', 'bayer leverkusen': 'باير ليفركوزن', 'rb leipzig': 'لايبزيغ',
  juventus: 'يوفنتوس', 'ac milan': 'ميلان', internazionale: 'إنتر', 'inter milan': 'إنتر', napoli: 'نابولي', 'as roma': 'روما', lazio: 'لاتسيو', atalanta: 'أتالانتا',
  'paris saint-germain': 'باريس سان جيرمان', marseille: 'مارسيليا', lyon: 'ليون', monaco: 'موناكو',
  'al hilal': 'الهلال', 'al nassr': 'النصر', 'al ittihad': 'الاتحاد', 'al ahli': 'الأهلي', 'al shabab': 'الشباب', 'al ettifaq': 'الاتفاق', 'al taawoun': 'التعاون', 'al qadsiah': 'القادسية',
  'al ahly': 'الأهلي', zamalek: 'الزمالك', pyramids: 'بيراميدز', 'wydad casablanca': 'الوداد', 'raja casablanca': 'الرجاء', 'esperance': 'الترجي', 'al sadd': 'السد', 'al ain': 'العين',
  'saudi arabia': 'السعودية', egypt: 'مصر', morocco: 'المغرب', jordan: 'الأردن', qatar: 'قطر', 'united arab emirates': 'الإمارات', iraq: 'العراق', algeria: 'الجزائر', tunisia: 'تونس', syria: 'سوريا', palestine: 'فلسطين', lebanon: 'لبنان', oman: 'عمان', kuwait: 'الكويت', bahrain: 'البحرين',
  brazil: 'البرازيل', argentina: 'الأرجنتين', france: 'فرنسا', germany: 'ألمانيا', spain: 'إسبانيا', england: 'إنجلترا', portugal: 'البرتغال', italy: 'إيطاليا', netherlands: 'هولندا', belgium: 'بلجيكا', croatia: 'كرواتيا',
};
// القناة الناقلة بالمنطقة العربية حسب البطولة (حقوق البث الرسمية)
const BEIN = { name: 'beIN SPORTS', re: /bein/i };
const MENA_TV = {
  'eng.1': BEIN, 'esp.1': BEIN, 'fra.1': BEIN, 'tur.1': BEIN,
  'uefa.champions': BEIN, 'uefa.europa': BEIN, 'uefa.europa.conf': BEIN, 'uefa.super_cup': BEIN,
  'ksa.1': { name: 'ثمانية', re: /thmanyah|ثمانية|ثمانيه|thmanya/i }, 'ksa.kings_cup': { name: 'ثمانية', re: /thmanyah|ثمانية|ثمانيه|thmanya/i },
};
const arTeam = (n = '') => (global.__lang === 'en' ? '' : AR_TEAMS[n.toLowerCase()] || '');
const espnDay = (off) => { const dt = new Date(Date.now() + off * 86400000); return `${dt.getFullYear()}${pad(dt.getMonth() + 1)}${pad(dt.getDate())}`; };
const tnorm = (s = '') => s.toLowerCase().replace(/^(fc|cf|ac|as|sc|al)\s+/, '').replace(/\s+(fc|cf|sc)$/, '').trim();
function teamHit(title, team) {
  const t = title.toLowerCase();
  const cands = [team.name, team.short, arTeam(team.name)].filter(Boolean).map(tnorm).filter((x) => x.length >= 3);
  return cands.some((c) => t.includes(c));
}

function MatchesView({ d, acc, onPick, openPlayer }) {
  const appOn = useAppActive();
  const lastDay = useRef(null);
  const [day, setDay] = useState(0);
  const [games, setGames] = useState(null);
  const [epg, setEpg] = useState({});
  const [open, setOpen] = useState(null);
  const [tick, setTick] = useState(0);
  const sportChans = useMemo(() => {
    const cats = new Set(d.liveCats.filter((c) => SPORT.test(c.category_name || '')).map((c) => c.category_id));
    return d.live.filter((x) => cats.has(x.category_id) || SPORT.test(x.name)).slice(0, 150);
  }, [d]);

  // النتائج من ESPN، وبتتحدّث كل 30 ثانية
  useEffect(() => {
    let alive = true;
    const load = async () => {
      const rs = await Promise.all(LEAGUES.map(([slug, ar]) => fetch(`https://site.api.espn.com/apis/site/v2/sports/soccer/${slug}/scoreboard?dates=${espnDay(day)}`)
        .then((r) => r.json()).then((j) => ({ slug, ar, j })).catch(() => null)));
      const out = [];
      rs.filter(Boolean).forEach(({ slug, ar, j }) => {
        const logo = j && j.leagues && j.leagues[0] && j.leagues[0].logos && j.leagues[0].logos[0] && j.leagues[0].logos[0].href;
        ((j && j.events) || []).forEach((ev) => {
          const c = (ev.competitions || [])[0] || {};
          const tm = (side) => { const x = (c.competitors || []).find((z) => z.homeAway === side) || {}; const t = x.team || {}; return { name: t.displayName || '', short: t.shortDisplayName || '', logo: t.logo, score: x.score, winner: x.winner }; };
          const stt = (ev.status && ev.status.type) || {};
          out.push({
            id: ev.id, slug, league: ar, leagueLogo: logo, date: new Date(ev.date).getTime() / 1000,
            home: tm('home'), away: tm('away'), state: stt.state, detail: stt.shortDetail || stt.detail || '', clock: ev.status && ev.status.displayClock,
            venue: c.venue && c.venue.fullName, tv: [...new Set((c.broadcasts || []).flatMap((b) => b.names || []))],
          });
        });
      });
      if (alive) setGames(out.sort((a, b) => a.date - b.date));
    };
    if (!appOn) return;
    if (lastDay.current !== day) { lastDay.current = day; setGames(null); }
    load();
    const iv = appOn ? setInterval(() => { load(); setTick((k) => k + 1); }, 45000) : null;
    return () => { alive = false; iv && clearInterval(iv); };
  }, [day, appOn]);

  // دليل القنوات الرياضية عندك، عشان نعرف أي قناة بتعرض المباراة
  useEffect(() => {
    let alive = true;
    (async () => {
      for (let i = 0; i < sportChans.length && alive; i += 8) {
        await Promise.all(sportChans.slice(i, i + 8).map((c) => api(acc, 'get_short_epg', `&stream_id=${c.stream_id}&limit=40`).then((r) => {
          const e = ((r && r.epg_listings) || []).map((x) => ({ title: b64(x.title), start: +x.start_timestamp, end: +x.stop_timestamp }));
          if (alive) setEpg((m) => ({ ...m, [c.stream_id]: e }));
        }).catch(() => {})));
      }
    })();
    return () => { alive = false; };
  }, [sportChans]);

  // أول شي: إذا دليل البرامج ذاكر المباراة (نادراً لأنه مش محدّث). وإلا: قنوات الشبكة الناقلة اللي باشتراكك
  const epgHit = (g) => sportChans.filter((c) => (epg[c.stream_id] || []).some((e) =>
    Math.abs(e.start - g.date) < 3 * 3600 && teamHit(e.title, g.home) && teamHit(e.title, g.away)));
  const netChans = useMemo(() => {
    const m = {};
    Object.entries(MENA_TV).forEach(([slug, b]) => { if (!m[b.name]) m[b.name] = d.live.filter((c) => b.re.test(c.name) && !/news|أخبار|xtra|max/i.test(c.name)).sort((a, z) => z.ar - a.ar).slice(0, 25); });
    return m;
  }, [d]);
  const chansFor = (g) => epgHit(g);
  const netFor = (g) => MENA_TV[g.slug] || null;

  const groups = [];
  (games || []).forEach((g) => { let gr = groups.find((x) => x.slug === g.slug); if (!gr) { gr = { slug: g.slug, league: g.league, logo: g.leagueLogo, games: [] }; groups.push(gr); } gr.games.push(g); });
  const liveN = (games || []).filter((g) => g.state === 'in').length;

  const Score = ({ g }) => (
    g.state === 'pre'
      ? <Text style={{ color: '#fff', fontWeight: '800', fontSize: 15 }}>{hm(g.date)}</Text>
      : <View style={{ alignItems: 'center' }}>
          <Text style={{ color: '#fff', fontWeight: '900', fontSize: 18 }}>{g.home.score} - {g.away.score}</Text>
          <Text style={{ color: g.state === 'in' ? C.red : C.dim, fontSize: 10, fontWeight: '800' }}>{g.state === 'in' ? `🔴 ${g.clock || g.detail}` : 'انتهت'}</Text>
        </View>
  );

  return (
    <View style={{ flex: 1 }}>
      <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingBottom: 8 }}>
        {[[-1, 'أمس'], [0, 'اليوم'], [1, 'بكرة']].map(([k, l]) => <TouchableOpacity key={k} style={[st.chip, day === k && st.chipOn]} onPress={() => setDay(k)}><Text style={{ color: '#fff', fontWeight: '800' }}>{l}</Text></TouchableOpacity>)}
        {liveN > 0 && day === 0 && <View style={[st.chip, { backgroundColor: 'rgba(229,57,53,0.2)' }]}><Text style={{ color: C.red, fontWeight: '800' }}>🔴 {liveN} مباشر</Text></View>}
      </View>
      {!games ? <ActivityIndicator color={C.red} style={{ marginTop: 40 }} /> : (
        <ScrollView contentContainerStyle={{ paddingBottom: 120 }}>
          {!groups.length && <Text style={{ color: C.dim, textAlign: 'center', marginTop: 40 }}>ما في مباريات بهاليوم</Text>}
          {groups.map((gr) => (
            <View key={gr.slug} style={{ marginHorizontal: 16, marginBottom: 14, backgroundColor: C.card, borderRadius: 16, overflow: 'hidden' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', padding: 10, backgroundColor: C.card2 }}>
                {gr.logo ? <Image source={{ uri: gr.logo }} style={{ width: 22, height: 22, marginRight: 8 }} resizeMode="contain" /> : null}
                <Text style={st.h3}>{gr.league}</Text>
              </View>
              {gr.games.map((g) => {
                const ch = chansFor(g);
                return (
                  <TouchableOpacity key={g.id} onPress={() => setOpen(g)} style={{ paddingVertical: 10, paddingHorizontal: 10, borderTopWidth: 1, borderTopColor: '#232836' }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end' }}>
                        <Text style={{ color: '#fff', fontWeight: g.home.winner ? '900' : '600', textAlign: 'right', flexShrink: 1 }} numberOfLines={1}>{arTeam(g.home.name) || g.home.short || g.home.name}</Text>
                        {g.home.logo ? <Image source={{ uri: g.home.logo }} style={{ width: 26, height: 26, marginLeft: 8 }} resizeMode="contain" /> : null}
                      </View>
                      <View style={{ width: 78, alignItems: 'center' }}><Score g={g} /></View>
                      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}>
                        {g.away.logo ? <Image source={{ uri: g.away.logo }} style={{ width: 26, height: 26, marginRight: 8 }} resizeMode="contain" /> : null}
                        <Text style={{ color: '#fff', fontWeight: g.away.winner ? '900' : '600', flexShrink: 1 }} numberOfLines={1}>{arTeam(g.away.name) || g.away.short || g.away.name}</Text>
                      </View>
                    </View>
                    {(() => { const net = netFor(g); const txt = ch.length ? ch.slice(0, 3).map((c) => c.clean).join(' · ') : net ? net.name : g.tv.slice(0, 2).join(' · '); return txt ? (
                      <Text style={{ color: ch.length || net ? C.green : C.dim, fontSize: 11, textAlign: 'center', marginTop: 6, fontWeight: '700' }} numberOfLines={1}>📺 {txt}</Text>
                    ) : null; })()}
                  </TouchableOpacity>
                );
              })}
            </View>
          ))}
          <Text style={{ color: C.dim, fontSize: 11, textAlign: 'center', marginTop: 4 }}>النتائج من ESPN · بتتحدّث كل 30 ثانية</Text>
        </ScrollView>
      )}

      {open && (() => {
        const g = (games || []).find((x) => x.id === open.id) || open;
        const ch = chansFor(g);
        return (
          <Modal supportedOrientations={ORIENT} visible transparent animationType="slide" onRequestClose={() => setOpen(null)}>
            <TouchableOpacity activeOpacity={1} style={st.sheetWrap} onPress={() => setOpen(null)}>
              <TouchableOpacity activeOpacity={1} style={st.sheet}>
                <Text style={{ color: C.dim, textAlign: 'center' }}>{g.league}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginVertical: 16 }}>
                  <View style={{ flex: 1, alignItems: 'center' }}>{g.home.logo ? <Image source={{ uri: g.home.logo }} style={{ width: 56, height: 56 }} resizeMode="contain" /> : null}<Text style={[st.h3, { textAlign: 'center', marginTop: 6 }]}>{arTeam(g.home.name) || g.home.name}</Text></View>
                  <View style={{ width: 100, alignItems: 'center' }}>
                    {g.state === 'pre' ? <Text style={{ color: '#fff', fontSize: 26, fontWeight: '900' }}>{hm(g.date)}</Text> : <Text style={{ color: '#fff', fontSize: 34, fontWeight: '900' }}>{g.home.score} - {g.away.score}</Text>}
                    <Text style={{ color: g.state === 'in' ? C.red : C.dim, fontWeight: '800', marginTop: 4 }}>{g.state === 'in' ? `🔴 ${g.clock || ''}` : g.state === 'post' ? 'انتهت' : 'لم تبدأ'}</Text>
                  </View>
                  <View style={{ flex: 1, alignItems: 'center' }}>{g.away.logo ? <Image source={{ uri: g.away.logo }} style={{ width: 56, height: 56 }} resizeMode="contain" /> : null}<Text style={[st.h3, { textAlign: 'center', marginTop: 6 }]}>{arTeam(g.away.name) || g.away.name}</Text></View>
                </View>
                {!!g.venue && <Text style={{ color: C.dim, textAlign: 'center', marginBottom: 10 }}>🏟 {g.venue}</Text>}
                {netFor(g) && (
                  <View style={{ backgroundColor: C.card2, borderRadius: 12, padding: 12, marginBottom: 8 }}>
                    <Text style={{ color: '#fff', fontWeight: '900', fontSize: 16 }}>📺 القناة الناقلة: {netFor(g).name}</Text>
                    <Text style={{ color: C.dim, fontSize: 12, marginTop: 2 }}>رقم القناة بالضبط بيتحدد يوم المباراة. اختار من قنوات {netFor(g).name} اللي عندك:</Text>
                  </View>
                )}
                {!ch.length && netFor(g) && (netChans[netFor(g).name] || []).length > 0 && (
                  <ScrollView style={{ maxHeight: 260 }}>
                    {(netChans[netFor(g).name] || []).map((c) => (
                      <TouchableOpacity key={c.stream_id} style={st.sheetRow} onPress={() => { setOpen(null); later(() => openPlayer({ url: liveUrl(acc, c.stream_id), title: c.clean, kind: 'live' })); }}>
                        <Logo uri={c.stream_icon} name={c.clean} size={36} /><Text style={st.sheetTxt} numberOfLines={1}>{R(c.clean)}</Text><Ionicons name="play-circle" size={26} color="#fff" />
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                )}
                {(ch.length > 0 || !netFor(g)) && <Text style={[st.h3, { marginTop: 6 }]}>📺 على قنواتك</Text>}
                {ch.length ? ch.map((c) => (
                  <TouchableOpacity key={c.stream_id} style={st.sheetRow} onPress={() => { setOpen(null); later(() => openPlayer({ url: liveUrl(acc, c.stream_id), title: c.clean, kind: 'live' })); }}>
                    <Logo uri={c.stream_icon} name={c.clean} size={40} /><Text style={st.sheetTxt}>{R(c.clean)}</Text><Ionicons name="play-circle" size={28} color="#fff" />
                  </TouchableOpacity>
                )) : !netFor(g) ? <Text style={{ color: C.dim, marginVertical: 8 }}>ما عندي القناة الناقلة لهالبطولة بالمنطقة العربية.</Text> : null}
                {g.tv.length > 0 && <Text style={{ color: C.dim, marginTop: 10 }}>القنوات الناقلة عالمياً: {g.tv.join('، ')}</Text>}
              </TouchableOpacity>
            </TouchableOpacity>
          </Modal>
        );
      })()}
    </View>
  );
}

// ───── "قصدك…؟": بيحوّل الكتابة العربية لحروف لاتينية وبيقارن هيكل الحروف الساكنة ─────
const TRANS = { 'ا': 'a', 'أ': 'a', 'إ': 'i', 'آ': 'a', 'ب': 'b', 'ت': 't', 'ث': 'th', 'ج': 'j', 'ح': 'h', 'خ': 'kh', 'د': 'd', 'ذ': 'th', 'ر': 'r', 'ز': 'z', 'س': 's', 'ش': 'sh', 'ص': 's', 'ض': 'd', 'ط': 't', 'ظ': 'z', 'ع': 'a', 'غ': 'g', 'ف': 'f', 'ق': 'q', 'ك': 'k', 'ل': 'l', 'م': 'm', 'ن': 'n', 'ه': 'h', 'ة': 'a', 'و': 'o', 'ي': 'i', 'ى': 'a', 'ئ': 'i', 'ؤ': 'o', 'ء': '', 'ڤ': 'v', 'پ': 'p', 'چ': 'ch', 'گ': 'g' };
const skel = (t = '') => [...t.toLowerCase()].map((ch) => (TRANS[ch] !== undefined ? TRANS[ch] : ch)).join('')
  .replace(/ph/g, 'f').replace(/ck/g, 'k').replace(/c/g, 'k').replace(/q/g, 'k').replace(/[wv]/g, 'f').replace(/x/g, 'ks').replace(/j/g, 'g').replace(/p/g, 'b').replace(/th/g, 't').replace(/sh/g, 's').replace(/kh/g, 'k').replace(/[^a-z0-9]/g, '').replace(/[aeiouy]/g, '').replace(/(.)\1+/g, '$1');
const bigr = (t) => { const o = new Map(); for (let k = 0; k < t.length - 1; k++) { const g = t.slice(k, k + 2); o.set(g, (o.get(g) || 0) + 1); } return o; };
const dice = (a, b) => { if (a === b) return 1; if (a.length < 2 || b.length < 2) return 0; const A = bigr(a), B = bigr(b); let m = 0; A.forEach((v, k) => { m += Math.min(v, B.get(k) || 0); }); return (2 * m) / (a.length - 1 + b.length - 1); };
function didYouMean(d, q) {
  const sq = skel(q); if (sq.length < 3) return null;
  let best = null, bs = 0;
  d.titles.forEach((hit, key) => { const sk = skel(key); if (Math.abs(sk.length - sq.length) > 4) return; const sc = dice(sq, sk); if (sc > bs) { bs = sc; best = hit; } });
  return bs >= 0.6 ? best : null;
}
// ───────── البحث الموحّد ─────────
// خانة بحث مع زر ✕ يمسح الكلام
function SearchInput({ value, onChangeText, wrap, style, ...p }) {
  return (
    <View style={[{ justifyContent: 'center' }, wrap]}>
      <TextInput {...p} value={value} onChangeText={onChangeText} clearButtonMode="never" style={[style, { paddingRight: 44, marginBottom: 0 }]} />
      {!!value && <TouchableOpacity hitSlop={10} onPress={() => { tick(); onChangeText(''); }} style={{ position: 'absolute', right: 10, width: 26, height: 26, borderRadius: 13, backgroundColor: '#3a3f4c', alignItems: 'center', justifyContent: 'center' }}><Ionicons name="close" size={16} color="#fff" /></TouchableOpacity>}
    </View>
  );
}
function SearchScreen({ d, acc, openPlayer, openDetail, openActor, tmdbKey, onBack, topSig, active }) {
  const topRef = useRef(null);
  useEffect(() => { if (topSig && active) { try { topRef.current && topRef.current.scrollTo({ y: 0, animated: true }); } catch (e) {} } }, [topSig]);
  const [sugg, setSugg] = useState(null);
  const [q, setQ] = useState('');
  const [actors, setActors] = useState([]);
  const [hist, setHist] = usePersist('searchhist', []);
  const remember = () => { const v = q.trim(); if (v.length >= 2) setHist((h) => [v, ...(h || []).filter((x) => x.toLowerCase() !== v.toLowerCase())].slice(0, 20)); };
  const s = q.trim().toLowerCase();
  const res = useMemo(() => {
    if (s.length < 2) return null;
    const f = (l) => l.filter((x) => (x.name || '').toLowerCase().includes(s)).slice(0, 30);
    return { live: f(d.live).slice(0, 15), movie: f(d.movies), series: f(d.series) };
  }, [s, d]);
  useEffect(() => {
    setSugg(null);
    if (s.length < 3) return;
    const tm = setTimeout(() => { const few = !res || res.movie.length + res.series.length < 2; if (few) setSugg(didYouMean(d, q.trim())); }, 450);
    return () => clearTimeout(tm);
  }, [s, res]);
  useEffect(() => {
    if (!tmdbKey || s.length < 3) { setActors([]); return; }
    const tm = setTimeout(() => tmdb(tmdbKey, '/search/person', `&query=${encodeURIComponent(q.trim())}`).then((r) => setActors(((r && r.results) || []).filter((p) => p.known_for_department === 'Acting').slice(0, 12))).catch(() => {}), 500);
    return () => clearTimeout(tm);
  }, [s]);
  return (
    <SafeAreaView style={{ flex: 1 }}>
      <EdgeBack onBack={onBack} />
      <View style={[st.header, { gap: 10 }]}>
        <TouchableOpacity onPress={onBack} style={st.iconBtn}><Ionicons name="chevron-back" size={24} color="#fff" /></TouchableOpacity>
        <SearchInput wrap={{ flex: 1 }} style={[st.input, { marginBottom: 0 }]} placeholder="قنوات، أفلام، مسلسلات، ممثلين…" placeholderTextColor={C.dim} value={q} onChangeText={setQ} autoFocus autoCorrect={false} returnKeyType="search" onSubmitEditing={remember} onBlur={remember} />
      </View>
      <Text style={{ color: C.dim, fontSize: 12, paddingHorizontal: 16 }}>🎤 للبحث بالصوت: اكبس زر المايك بالكيبورد واحكي الاسم</Text>
      <ScrollView ref={topRef} contentContainerStyle={{ paddingBottom: 120 }} keyboardShouldPersistTaps="handled">
        {sugg && (
          <TouchableOpacity onPress={() => { tick(); openDetail(sugg); }} style={{ marginHorizontal: 16, marginTop: 12, backgroundColor: C.card, borderRadius: 14, padding: 10, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: C.red }}>
            <Image source={{ uri: imgOf(sugg.type, sugg.item) }} style={{ width: 40, height: 58, borderRadius: 6 }} />
            <View style={{ marginLeft: 10, flex: 1 }}>
              <Text style={{ color: C.dim, fontSize: 12 }}>قصدك؟</Text>
              <Text style={st.h3} numberOfLines={1}>{R(sugg.item.key || sugg.item.clean)}</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={C.dim} />
          </TouchableOpacity>
        )}
        {!res && (hist || []).length > 0 && (
          <View style={{ paddingHorizontal: 16, marginTop: 16 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <Text style={st.h3}>🕘 آخر عمليات البحث</Text>
              <TouchableOpacity onPress={() => setHist([])}><Text style={{ color: C.dim }}>مسح الكل</Text></TouchableOpacity>
            </View>
            {hist.map((h) => (
              <View key={h} style={[st.sheetRow, { paddingHorizontal: 4 }]}>
                <Ionicons name="time-outline" size={18} color={C.dim} />
                <TouchableOpacity style={{ flex: 1 }} onPress={() => setQ(h)}><Text style={st.sheetTxt}>{h}</Text></TouchableOpacity>
                <TouchableOpacity onPress={() => setHist((x) => x.filter((z) => z !== h))} hitSlop={10}><Ionicons name="close" size={18} color={C.dim} /></TouchableOpacity>
              </View>
            ))}
          </View>
        )}
        {res && res.live.length > 0 && <Row title={`📡 قنوات (${res.live.length})`}>
          {res.live.map((c) => (
            <TouchableOpacity key={c.stream_id} style={st.chRow} onPress={() => openPlayer({ url: liveUrl(acc, c.stream_id), title: c.clean, kind: 'live' })}>
              <Logo uri={c.stream_icon} name={c.clean} size={52} /><Text style={[st.h3, { flex: 1, marginHorizontal: 12 }]} numberOfLines={1}>{R(c.clean)}</Text><Ionicons name="play-circle" size={26} color="#fff" />
            </TouchableOpacity>
          ))}
        </Row>}
        {res && res.movie.length > 0 && <PosterRow title={`🎬 أفلام (${res.movie.length})`} items={res.movie} type="movie" onOpen={openDetail} />}
        {res && res.series.length > 0 && <PosterRow title={`📺 مسلسلات (${res.series.length})`} items={res.series} type="series" onOpen={openDetail} />}
        {actors.length > 0 && <Row title="🎭 ممثلين">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 14 }}>
            {actors.map((p) => (
              <TouchableOpacity key={p.id} style={{ width: 84, alignItems: 'center' }} onPress={() => openActor({ id: p.id, name: p.name })}>
                {p.profile_path ? <Image source={{ uri: tmdbImg(p.profile_path) }} style={{ width: 76, height: 76, borderRadius: 38 }} /> : <View style={{ width: 76, height: 76, borderRadius: 38, backgroundColor: C.card2, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="person" size={32} color={C.dim} /></View>}
                <Text style={{ color: '#fff', fontSize: 12, textAlign: 'center', marginTop: 6 }} numberOfLines={2}>{R(p.name)}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </Row>}
        {res && !res.live.length && !res.movie.length && !res.series.length && !actors.length && <Text style={{ color: C.dim, textAlign: 'center', marginTop: 40 }}>ما في نتائج</Text>}
      </ScrollView>
    </SafeAreaView>
  );
}

// ───────── فلترة متقدمة ─────────
const DECADES = [['all', 'كل السنين', 0, 9999], ['2020', '2020+', 2020, 9999], ['2010', '2010-2019', 2010, 2019], ['2000', '2000-2009', 2000, 2009], ['old', 'قبل 2000', 0, 1999]];
const MINRATE = [['all', 'أي تقييم', 0], ['6', '6+', 6], ['7', '7+', 7], ['8', '8+', 8]];
function FilterModal({ value, onChange, onClose }) {
  const [f, setF] = useState(value);
  const toggleG = (g) => setF({ ...f, genres: f.genres.includes(g) ? f.genres.filter((x) => x !== g) : [...f.genres, g] });
  return (
    <Modal supportedOrientations={ORIENT} visible transparent animationType="slide" onRequestClose={onClose}>
      <View style={st.sheetWrap}><View style={st.sheet}>
        <Text style={st.h2}>فلترة</Text>
        <Text style={[st.h3, { marginTop: 14 }]}>السنة</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>{DECADES.map(([k, l]) => <TouchableOpacity key={k} style={[st.chip, f.decade === k && st.chipOn]} onPress={() => setF({ ...f, decade: k })}><Text style={{ color: '#fff', fontWeight: '600' }}>{l}</Text></TouchableOpacity>)}</View>
        <Text style={[st.h3, { marginTop: 14 }]}>التقييم</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>{MINRATE.map(([k, l]) => <TouchableOpacity key={k} style={[st.chip, f.rate === k && st.chipOn]} onPress={() => setF({ ...f, rate: k })}><Text style={{ color: '#fff', fontWeight: '600' }}>★ {l}</Text></TouchableOpacity>)}</View>
        <Text style={[st.h3, { marginTop: 14 }]}>النوع</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>{GENRES.map(([k, l]) => <TouchableOpacity key={k} style={[st.chip, f.genres.includes(k) && st.chipOn]} onPress={() => toggleG(k)}><Text style={{ color: '#fff', fontWeight: '600' }}>{l}</Text></TouchableOpacity>)}</View>
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 20 }}>
          <TouchableOpacity style={[st.btnDark, { flex: 1 }]} onPress={() => { onChange(NOFILTER); onClose(); }}><Text style={st.btnTxt}>مسح</Text></TouchableOpacity>
          <TouchableOpacity style={[st.btnRed, { flex: 1 }]} onPress={() => { onChange(f); onClose(); }}><Text style={st.btnTxt}>تطبيق</Text></TouchableOpacity>
        </View>
      </View></View>
    </Modal>
  );
}
const NOFILTER = { decade: 'all', rate: 'all', genres: [] };
const filterActive = (f) => f.decade !== 'all' || f.rate !== 'all' || f.genres.length > 0;
function applyFilter(items, f) {
  const dec = DECADES.find((x) => x[0] === f.decade) || DECADES[0];
  const min = (MINRATE.find((x) => x[0] === f.rate) || MINRATE[0])[2];
  const gs = GENRES.filter((g) => f.genres.includes(g[0]));
  return items.filter((x) => {
    const y = +yearOf(x) || 0;
    if (f.decade !== 'all' && (y < dec[2] || y > dec[3])) return false;
    if (min && !(parseFloat(x.rating) >= min)) return false;
    if (gs.length) { const txt = `${x.cat || ''} ${x.genre || ''}`; if (!gs.some((g) => g[2].test(txt))) return false; }
    return true;
  });
}

// ───────── تقييمي الشخصي ─────────
function MyRating({ value, onChange }) {
  const [note, setNote] = useState((value && value.note) || '');
  const stars = (value && value.stars) || 0;
  return (
    <View style={{ backgroundColor: C.card, borderRadius: 16, padding: 14, marginTop: 18 }}>
      <Text style={st.h3}>تقييمي</Text>
      <View style={{ flexDirection: 'row', gap: 8, marginVertical: 8 }}>
        {[1, 2, 3, 4, 5].map((n) => (
          <TouchableOpacity key={n} onPress={() => onChange({ stars: n === stars ? 0 : n, note })}>
            <Ionicons name={n <= stars ? 'star' : 'star-outline'} size={30} color={C.gold} />
          </TouchableOpacity>
        ))}
      </View>
      <TextInput style={[st.input, { backgroundColor: C.card2, marginBottom: 0 }]} placeholder="اكتب ملاحظة… (مثلاً: النهاية ممتازة)" placeholderTextColor={C.dim} value={note} onChangeText={setNote} onEndEditing={() => onChange({ stars, note })} multiline />
    </View>
  );
}

// ───────── صفحة التفاصيل ─────────
function techOf(info) {
  const v = (info && info.video) || {};
  const a = (info && info.audio) || {};
  if (!v.height && !v.codec_name && !info) return null;
  return {
    width: v.width, height: v.height, fps: fpsOf(v.r_frame_rate || v.avg_frame_rate),
    codec: (v.codec_name || '').toUpperCase().replace('HEVC', 'HEVC (H.265)').replace(/^H264$/, 'H.264'),
    audio: [a.codec_name && a.codec_name.toUpperCase(), a.channels && `${a.channels}ch`].filter(Boolean).join(' '),
    bitrate: info && info.bitrate,
  };
}

function Detail({ x, d, acc, onClose, openPlayer, openDetail, openActor, undo, prog, fav, toggleFav, setStatus, tmdbKey, omdbKey, markSeen, overlay, myRates, setMyRate, epMine, setEpMineV, myTop, setMyTop, dl }) {
  const { type, item } = x;
  const [rateEp, setRateEp] = useState(null);
  const [info, setInfo] = useState(null);
  const [season, setSeason] = useState(null);
  const [cast, setCast] = useState(null);
  const id = idOf(type, item);
  const [trailer, setTrailer] = useState(null);
  useEffect(() => { if (type === 'series' && markSeen) markSeen(id); }, []);
  useEffect(() => {
    if (type === 'movie') api(acc, 'get_vod_info', `&vod_id=${id}`).then((r) => setInfo(r || {})).catch(() => setInfo({}));
    else api(acc, 'get_series_info', `&series_id=${id}`).then((r) => { setInfo(r || {}); const ss = Object.keys((r && r.episodes) || {}); setSeason(ss[0]); }).catch(() => setInfo({}));
  }, []);
  const i = (info && info.info) || {};
  const tmdbId = i.tmdb_id || i.tmdb || item.tmdb;
  useEffect(() => {
    if (!info) return;
    const names = (i.cast || i.actors || '').split(',').map((s) => s.trim()).filter(Boolean).slice(0, 20).map((n) => ({ name: n }));
    if (tmdbKey && tmdbId)
      tmdb(tmdbKey, `/${type === 'movie' ? 'movie' : 'tv'}/${tmdbId}/credits`).then((r) => setCast(r && r.cast && r.cast.length ? r.cast.slice(0, 20).map((c) => ({ id: c.id, name: c.name, character: c.character, photo: tmdbImg(c.profile_path) })) : names)).catch(() => setCast(names));
    else setCast(names);
  }, [info]);

  // ───── تقييمات IMDb (عبر OMDb) أو TMDB كبديل ─────
  const [rate, setRate] = useState(null);
  const [epRates, setEpRates] = useState({});
  const [collection, setCollection] = useState(null);
  const [recs, setRecs] = useState(null);
  const [favSheet, setFavSheet] = useState(false);
  const [morePlot, setMorePlot] = useState(false);
  const scrollY = useRef(new Animated.Value(0)).current;
  const edgeX = useRef(new Animated.Value(0)).current;
  const [recap, setRecap] = useState(null);
  const ids = useRef({});
  useEffect(() => {
    if (!info || !tmdbKey) return;
    (async () => {
      try {
        const kind = type === 'movie' ? 'movie' : 'tv';
        let tid = tmdbId;
        if (!tid) {
          const y = yearOf(item);
          const s = await tmdb(tmdbKey, `/search/${kind}`, `&query=${encodeURIComponent((item.key || item.clean).replace(/\(.*?\)/g, '').trim())}${y ? (kind === 'movie' ? '&year=' : '&first_air_date_year=') + y : ''}`);
          tid = s && s.results && s.results[0] && s.results[0].id;
        }
        if (!tid) return;
        const [det, ext] = await Promise.all([tmdb(tmdbKey, `/${kind}/${tid}`), tmdb(tmdbKey, `/${kind}/${tid}/external_ids`)]);
        ids.current = { tid, imdb: (ext && ext.imdb_id) || (det && det.imdb_id) };
        Promise.all(['recommendations', 'similar'].map((k) => tmdb(tmdbKey, `/${kind}/${tid}/${k}`).catch(() => ({}))))
          .then((rs) => setRecs(matchLocal(d, rs.flatMap((r) => (r && r.results) || [])).filter((z) => !(z.type === type && idOf(z.type, z.item) === id)))).catch(() => {});
        tmdb(tmdbKey, `/${kind}/${tid}/videos`, '&include_video_language=ar,en,null').then((v) => {
          const vids = ((v && v.results) || []).filter((x) => x.site === 'YouTube');
          const tr = vids.find((x) => x.type === 'Trailer') || vids.find((x) => x.type === 'Teaser') || vids[0];
          if (tr) setTrailer((old) => old || tr.key);
        }).catch(() => {});
        if (omdbKey && ids.current.imdb) {
          const o = await omdb(omdbKey, `&i=${ids.current.imdb}`);
          if (o && o.imdbRating && o.imdbRating !== 'N/A') { setRate({ src: 'IMDb', v: o.imdbRating, votes: o.imdbVotes }); return; }
        }
        if (kind === 'movie' && det && det.belongs_to_collection) {
          tmdb(tmdbKey, `/collection/${det.belongs_to_collection.id}`).then((c) => {
            const parts = ((c && c.parts) || []).filter((z) => z.release_date).sort((a, z) => a.release_date.localeCompare(z.release_date))
              .map((z, k) => ({ n: k + 1, id: z.id, title: z.title, year: z.release_date.slice(0, 4), poster: tmdbImg(z.poster_path, 'w342'), local: d.titles.get(norm(z.title)) || d.titles.get(norm(z.original_title || '')), me: z.id === tid }));
            if (parts.length > 1) setCollection({ name: (c && c.name) || det.belongs_to_collection.name, parts });
          }).catch(() => {});
        }
        if (det && det.vote_average) setRate({ src: 'TMDB', v: det.vote_average.toFixed(1), votes: det.vote_count });
      } catch (e) {}
    })();
  }, [info]);
  useEffect(() => {
    if (type !== 'series' || !season || !tmdbKey) return;
    (async () => {
      for (let k = 0; k < 20 && !ids.current.tid; k++) await new Promise((r) => setTimeout(r, 300));
      const { tid, imdb } = ids.current;
      try {
        if (omdbKey && imdb) {
          const o = await omdb(omdbKey, `&i=${imdb}&Season=${season}`);
          if (o && o.Episodes) {
            const m = {}; o.Episodes.forEach((e) => { if (e.imdbRating && e.imdbRating !== 'N/A') m[+e.Episode] = { v: e.imdbRating, src: 'IMDb' }; });
            if (Object.keys(m).length) { setEpRates(m); return; }
          }
        }
        if (tid) {
          const r = await tmdb(tmdbKey, `/tv/${tid}/season/${season}`);
          const m = {}; ((r && r.episodes) || []).forEach((e) => { if (e.vote_average) m[+e.episode_number] = { v: e.vote_average.toFixed(1), src: 'TMDB' }; });
          setEpRates(m);
        }
      } catch (e) {}
    })();
  }, [season, info]);

  // ───── عدّاد الحلقات وآخر حلقة شاهدتها ─────
  const allEps = useMemo(() => {
    const eps = (info && info.episodes) || {}; const out = [];
    Object.keys(eps).forEach((sk) => (eps[sk] || []).forEach((ep) => out.push({ ...ep, sk })));
    return out;
  }, [info]);
  const epSecs = (ep) => { const inf = ep.info || {}; if (+inf.duration_secs) return +inf.duration_secs; const m = String(inf.duration || '').match(/(\d+):(\d+):(\d+)/); return m ? +m[1] * 3600 + +m[2] * 60 + +m[3] : 45 * 60; };
  const lastIdx = useMemo(() => { let best = -1, bt = 0; allEps.forEach((ep, k) => { const pr = prog['e' + ep.id]; if (pr && pr.t > bt) { bt = pr.t; best = k; } }); return best; }, [allEps, prog]);
  const lastEp = lastIdx >= 0 ? allEps[lastIdx] : null;
  const lastDone = lastEp && prog['e' + lastEp.id] && prog['e' + lastEp.id].pos / prog['e' + lastEp.id].dur > 0.9;
  const fromIdx = lastIdx < 0 ? 0 : lastDone ? lastIdx + 1 : lastIdx;
  const leftEps = allEps.slice(fromIdx);
  const leftSecs = leftEps.reduce((a, ep, k) => a + (k === 0 && !lastDone && lastEp ? Math.max(0, epSecs(ep) - (((prog['e' + ep.id] || {}).pos) || 0)) : epSecs(ep)), 0);
  useEffect(() => {
    if (type !== 'series' || !lastEp || !tmdbKey) return;
    let alive = true;
    (async () => {
      for (let k = 0; k < 20 && !ids.current.tid; k++) await new Promise((r) => setTimeout(r, 300));
      const tid = ids.current.tid; if (!tid) return;
      const path = `/tv/${tid}/season/${lastEp.sk}/episode/${lastEp.episode_num}`;
      try {
        let e = await tmdb(tmdbKey, path);
        if (!e || !e.overview) e = await tmdb(tmdbKey, path, '&language=en-US');
        if (alive && e && e.overview) setRecap({ s: lastEp.sk, n: lastEp.episode_num, name: e.name, text: e.overview, still: tmdbImg(e.still_path, 'w300') });
      } catch (er) {}
    })();
    return () => { alive = false; };
  }, [lastEp && lastEp.id, info]);

  const poster = imgOf(type, item);
  const bd = (Array.isArray(i.backdrop_path) ? i.backdrop_path[0] : i.backdrop_path) || i.cover_big || i.movie_image || poster;
  const entry = (fav[type] || {})[id];
  const episodes = (info && info.episodes && season && info.episodes[season]) || [];
  const tech = techOf(i);
  const durTxt = (() => {
    let m = +i.duration_secs ? Math.round(+i.duration_secs / 60) : 0;
    const mm = String(i.duration || '').match(/(\d+):(\d+)/); if (!m && mm) m = +mm[1] * 60 + +mm[2];
    if (!m && i.episode_run_time) m = +i.episode_run_time;
    if (!m) return '';
    return type === 'series' ? `${m}m / حلقة` : `${Math.floor(m / 60) ? Math.floor(m / 60) + 'h ' : ''}${m % 60}m`;
  })();
  const age = useAge(type, item);
  const tk = topKey(type, item.region);
  const inTop = ((myTop || {})[tk] || []).some((z) => z.type === type && String(z.id) === String(id));
  const topName = ((TOP_LISTS.find(([k]) => k === tk) || [])[1] || '').replace(/^\S+\s/, '');
  const ak = type + '_all';
  const inAll = ((myTop || {})[ak] || []).some((z) => z.type === type && String(z.id) === String(id));
  const allPos = ((myTop || {})[ak] || []).findIndex((z) => z.type === type && String(z.id) === String(id)) + 1;
  const allName = type === 'movie' ? 'كل الأفلام' : 'كل المسلسلات';
  useEffect(() => { const yt = i.youtube_trailer || (info && info.info && info.info.youtube_trailer); if (yt) setTrailer(String(yt).replace(/.*[?&]v=|.*youtu\.be\//, '')); }, [info]);

  const playMovie = () => {
    const ext = (info && info.movie_data && info.movie_data.container_extension) || item.container_extension;
    const key = 'm' + id;
    const local = dl && dl.get('m' + id);
    openPlayer({ url: local && local.status === 'done' ? local.file : vodUrl(acc, id, ext), title: item.clean, key, tech, kind: 'movie', region: item.region, meta: { title: item.clean, image: bd || poster, ftype: 'movie', fid: id, tech, kind: 'movie', region: item.region, base: { type: 'movie', title: item.clean, q: item.key || item.clean } }, resume: (prog[key] || {}).pos || 0 });
  };
  // يبني بيانات الحلقة مع رابط "الحلقة التالية" (نفس الموسم أو أول حلقة بالموسم اللي بعده)
  const mkEp = (sKey, idx) => {
    const eps = (info && info.episodes) || {};
    const list = eps[sKey] || [];
    const ep = list[idx];
    if (!ep) return null;
    const key = 'e' + ep.id;
    const title = `${item.clean} - م${sKey} ح${ep.episode_num}`;
    const t = techOf(ep.info);
    const sKeys = Object.keys(eps);
    const next = () => (idx + 1 < list.length ? mkEp(sKey, idx + 1) : (sKeys[sKeys.indexOf(sKey) + 1] ? mkEp(sKeys[sKeys.indexOf(sKey) + 1], 0) : null));
    const epAll = allEps.map((z) => ({ id: z.id, sk: z.sk, n: z.episode_num, title: z.title, img: (z.info && z.info.movie_image) || poster, secs: epSecs(z) }));
    const pickEp = (z) => mkEp(z.sk, ((eps[z.sk] || []).findIndex((q) => q.id === z.id)));
    return {
      epAll, pickEp, epId: ep.id, nextEp: (() => { const k = allEps.findIndex((q) => q.id === ep.id); return k >= 0 && allEps[k + 1] ? { n: allEps[k + 1].episode_num, sk: allEps[k + 1].sk, title: allEps[k + 1].title, img: (allEps[k + 1].info && allEps[k + 1].info.movie_image) || poster } : null; })(),
      url: (() => { const lo = dl && dl.get('e' + ep.id); return lo && lo.status === 'done' ? lo.file : epUrl(acc, ep.id, ep.container_extension); })(), title, key, tech: t, kind: 'series', region: item.region, subKey: 's' + id, next,
      meta: { title, image: (ep.info && ep.info.movie_image) || bd || poster, tech: t, kind: 'series', region: item.region, base: { type: 'series', title: item.clean, q: item.key || item.clean }, sid: String(id), season: sKey, ep: ep.episode_num },
      resume: (prog[key] || {}).pos || 0,
    };
  };
  const epDl = (ep) => {
    const title = `${item.clean} - م${season} ح${ep.episode_num}`;
    const t = techOf(ep.info);
    return { id: 'e' + ep.id, title, image: (ep.info && ep.info.movie_image) || poster, type: 'series', url: epUrl(acc, ep.id, ep.container_extension), ext: ep.container_extension || 'mp4',
      play: { title, key: 'e' + ep.id, kind: 'series', region: item.region, tech: t, subKey: 's' + id, meta: { title, image: (ep.info && ep.info.movie_image) || bd || poster, tech: t, kind: 'series', region: item.region } } };
  };
  const playEp = (ep) => { const p = mkEp(season, episodes.indexOf(ep)); if (p) openPlayer(p); };
  useEffect(() => { if (x.autoplay && info && type === 'movie') playMovie(); }, [info]);

  return (
    <Modal supportedOrientations={ORIENT} visible transparent animationType="slide" onRequestClose={onClose}>
      <Animated.View pointerEvents="none" style={{ ...StyleSheet.absoluteFillObject, backgroundColor: '#000', opacity: edgeX.interpolate({ inputRange: [0, W], outputRange: [0.45, 0], extrapolate: 'clamp' }) }} />
      <Animated.View style={{ flex: 1, backgroundColor: C.bg, transform: [{ translateX: edgeX }], shadowColor: '#000', shadowOpacity: 0.6, shadowRadius: 16, shadowOffset: { width: -6, height: 0 } }}>
        {/* ألوان الصفحة من البوستر نفسه */}
        <Image source={{ uri: poster || bd }} blurRadius={60} style={[StyleSheet.absoluteFill, { opacity: 0.45 }]} resizeMode="cover" />
        <LinearGradient colors={['transparent', C.bg]} locations={[0.2, 0.85]} style={StyleSheet.absoluteFill} />
        <Animated.ScrollView contentContainerStyle={{ paddingBottom: 60 }} scrollEventThrottle={16}
          onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: true })}>
          <View style={{ width: W, height: DET_H }}>
            <Image source={{ uri: bd }} style={StyleSheet.absoluteFill} resizeMode="cover" />
            <LinearGradient colors={['rgba(10,12,17,0.45)', 'transparent', 'rgba(10,12,17,0.55)', C.bg]} locations={[0, 0.22, 0.62, 1]} style={StyleSheet.absoluteFill} />
            <View style={{ position: 'absolute', left: 20, right: 20, bottom: 8 }}>
              <Text style={{ color: '#fff', fontSize: 38, fontWeight: '900', lineHeight: 42 }} numberOfLines={3}>{R(item.key || item.clean)}</Text>
              {item.key && item.key !== item.clean ? <Text style={{ color: C.dim, fontSize: 12, marginTop: 2 }} numberOfLines={1}>{R(item.clean)}</Text> : null}
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
                {[yearOf(i.releasedate ? { ...i, name: '' } : item), durTxt, (i.genre || item.genre || '').split(/\s*[,/]\s*/).filter(Boolean).slice(0, 3).join(' · ')].filter(Boolean).map((t) => (
                  <View key={t} style={st.pillDark}><Text style={st.pillTxt}>{R(String(t))}</Text></View>
                ))}
                {(rate || +(i.rating || item.rating)) ? (
                  <View style={[st.pillDark, { backgroundColor: 'rgba(245,197,24,0.18)' }]}><Text style={[st.pillTxt, { color: C.gold }]}>★ {rate ? rate.v : (+(i.rating || item.rating)).toFixed(1)} {rate ? rate.src : ''}</Text></View>
                ) : null}
                {!!age && <View style={[st.pillDark, { borderWidth: 1, borderColor: isAdult(age) ? '#ef5350' : '#666' }]}><Text style={[st.pillTxt, { color: isAdult(age) ? '#ef5350' : '#fff' }]}>{age}</Text></View>}
                {!!arLabel(item.name) && <View style={[st.pillDark, { backgroundColor: C.red }]}><Text style={st.pillTxt}>🌙 {arLabel(item.name)}</Text></View>}
                {tech && tech.height ? <View style={st.pillDark}><Text style={st.pillTxt}>{[resLabel(tech.height), tech.fps].filter(Boolean).join(' · ')}</Text></View> : null}
              </View>
            </View>
          </View>
          <View style={{ paddingHorizontal: 20, marginTop: 10 }}>
            <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
              <TouchableOpacity style={[st.btnRed, { flex: 1, height: 58, borderRadius: 18 }]} disabled={!info} onPress={() => {
                if (type === 'movie') return playMovie();
                const ep = leftEps[0] || allEps[0]; if (!ep) return;
                setSeason(ep.sk); const p2 = mkEp(ep.sk, ((info.episodes || {})[ep.sk] || []).findIndex((z) => z.id === ep.id)); if (p2) openPlayer(p2);
              }}>
                <Ionicons name="play" size={22} color="#fff" />
                <Text style={[st.btnTxt, { fontSize: 18 }]}> {type === 'movie' ? ((prog['m' + id] || {}).pos ? 'متابعة' : 'تشغيل') : (leftEps[0] ? `${lastEp ? 'كمّل' : 'تشغيل'} م${leftEps[0].sk} ح${leftEps[0].episode_num}` : 'تشغيل')}</Text>
              </TouchableOpacity>
              {!!trailer && <TouchableOpacity style={st.sqBtn} onPress={() => Linking.openURL(`https://www.youtube.com/watch?v=${trailer}`)}><Ionicons name="logo-youtube" size={26} color="#fff" /></TouchableOpacity>}
              {type === 'movie' && dl && <DlSquare dl={dl} id={'m' + id} make={() => ({ id: 'm' + id, title: item.clean, image: poster, type: 'movie', url: vodUrl(acc, id, (info && info.movie_data && info.movie_data.container_extension) || item.container_extension), ext: (info && info.movie_data && info.movie_data.container_extension) || item.container_extension || 'mp4', play: { title: item.clean, key: 'm' + id, kind: 'movie', region: item.region, tech, meta: { title: item.clean, image: bd || poster, ftype: 'movie', fid: id, tech, kind: 'movie', region: item.region } } })} />}
              <TouchableOpacity style={[st.sqBtn, entry && entry.status === 'watched' && { backgroundColor: C.green }]} onPress={() => setStatus(type, id, item, entry && entry.status === 'watched' ? 'later' : 'watched')}>
                <Ionicons name={entry && entry.status === 'watched' ? 'eye' : 'eye-outline'} size={26} color="#fff" />
              </TouchableOpacity>
            </View>
            {type === 'movie' && (prog['m' + id] || {}).pos ? (
              <View style={[st.progBg, { marginTop: 10 }]}><View style={[st.progFg, { width: `${Math.min(100, ((prog['m' + id].pos || 0) / (prog['m' + id].dur || 1)) * 100)}%` }]} /></View>
            ) : null}
            {!info && <View style={{ marginTop: 16, gap: 8 }}><Skel w={W - 40} h={14} r={5} /><Skel w={W - 70} h={14} r={5} /><Skel w={W - 140} h={14} r={5} /></View>}
            {!!(i.plot || i.description) && (
              <TouchableOpacity activeOpacity={0.8} onPress={() => setMorePlot(!morePlot)} style={{ marginTop: 16 }}>
                <Text style={{ color: '#c9ccd4', fontSize: 16, lineHeight: 24 }} numberOfLines={morePlot ? undefined : 3}>{R(i.plot || i.description)}</Text>
              </TouchableOpacity>
            )}
            {!!i.director && <Text style={{ color: C.dim, marginTop: 10 }}>إخراج <Text style={{ color: '#fff', fontWeight: '700' }}>{R(i.director)}</Text></Text>}
            {rate && rate.votes ? <Text style={{ color: C.dim, fontSize: 12, marginTop: 6 }}>{rate.src} · {R(String(rate.votes))} تقييم</Text> : null}
            <MyRating value={(myRates || {})[type + id]} onChange={(v) => setMyRate(type + id, v)} />

            {collection && (
              <>
                <Text style={[st.h2, { marginTop: 20, marginBottom: 10 }]}>🎞 {R(collection.name)}</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
                  {collection.parts.map((pt) => (
                    <TouchableOpacity key={pt.id} disabled={!pt.local || pt.me} onPress={() => { if (!pt.local) return; const nx = pt.local; onClose(); later(() => openDetail(nx)); }} style={{ width: 110, opacity: pt.local || pt.me ? 1 : 0.4 }}>
                      <Image source={{ uri: pt.poster }} style={{ width: 110, height: 163, borderRadius: 10, backgroundColor: C.card, borderWidth: pt.me ? 3 : 0, borderColor: C.red }} />
                      <View style={[st.statusBadge, { backgroundColor: pt.me ? C.red : pt.local ? C.green : 'rgba(0,0,0,0.7)', width: 30 }]}><Text style={{ color: '#fff', fontWeight: '900', fontSize: 12 }}>{pt.n}</Text></View>
                      <Text style={{ color: '#fff', fontSize: 12, marginTop: 4 }} numberOfLines={2}>{R(pt.title)}</Text>
                      <Text style={{ color: pt.local ? C.green : C.dim, fontSize: 11 }}>{pt.year} · {pt.me ? 'هاد الجزء' : pt.local ? 'متوفر ▶' : 'مش متوفر'}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </>
            )}

            {type === 'series' && allEps.length > 0 && (
              <View style={{ backgroundColor: C.card, borderRadius: 16, padding: 14, marginTop: 18 }}>
                {leftEps.length === 0 ? <Text style={[st.h3, { color: C.green }]}>✅ خلصت المسلسل كامل!</Text> : (
                  <>
                    <Text style={st.h3}>📺 باقيلك {leftEps.length} حلقة · تقريباً {Math.floor(leftSecs / 3600) ? `${Math.floor(leftSecs / 3600)} ساعة ` : ''}{Math.round((leftSecs % 3600) / 60)} دقيقة</Text>
                    <View style={[st.progBg, { marginTop: 10 }]}><View style={[st.progFg, { width: `${Math.round(((allEps.length - leftEps.length) / allEps.length) * 100)}%` }]} /></View>
                    <Text style={{ color: C.dim, fontSize: 12, marginTop: 6 }}>شاهدت {allEps.length - leftEps.length} من {allEps.length} حلقة</Text>
                    <TouchableOpacity style={[st.btnRed, { marginTop: 12 }]} onPress={() => { const ep = leftEps[0]; setSeason(ep.sk); const p = mkEp(ep.sk, ((info.episodes || {})[ep.sk] || []).findIndex((z) => z.id === ep.id)); if (p) openPlayer(p); }}>
                      <Ionicons name="play" size={18} color="#fff" /><Text style={st.btnTxt}> {lastEp ? 'كمّل' : 'ابدأ'}: م{leftEps[0].sk} ح{leftEps[0].episode_num}</Text>
                    </TouchableOpacity>
                  </>
                )}
                {recap && (
                  <View style={{ marginTop: 14, borderTopWidth: 1, borderTopColor: '#2a2f3c', paddingTop: 12 }}>
                    <Text style={[st.h3, { marginBottom: 6 }]}>📖 شو صار قبل؟ (م{recap.s} ح{recap.n}{recap.name ? ` · ${recap.name}` : ''})</Text>
                    <View style={{ flexDirection: 'row' }}>
                      {recap.still && <Image source={{ uri: recap.still }} style={{ width: 110, height: 62, borderRadius: 8, marginRight: 10 }} />}
                      <Text style={{ color: '#ccc', flex: 1, lineHeight: 20 }}>{R(recap.text)}</Text>
                    </View>
                  </View>
                )}
              </View>
            )}

            {cast && cast.length > 0 && (
              <>
                <Text style={[st.h1, { fontSize: 26, marginTop: 26, marginBottom: 12 }]}>طاقم التمثيل</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
                  {cast.map((c, k) => (
                    <TouchableOpacity key={k} style={{ width: 150, backgroundColor: C.card, borderRadius: 16, overflow: 'hidden' }} onPress={() => openActor(c)}>
                      {c.photo ? <Image source={{ uri: c.photo }} style={{ width: 150, height: 165, backgroundColor: C.card2 }} />
                        : <View style={{ width: 150, height: 165, backgroundColor: C.card2, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="person" size={50} color={C.dim} /></View>}
                      <View style={{ padding: 10 }}>
                        <Text style={{ color: '#fff', fontWeight: '800', fontSize: 15 }} numberOfLines={1}>{R(c.name)}</Text>
                        {!!c.character && <Text style={{ color: C.dim, fontSize: 13, marginTop: 2 }} numberOfLines={1}>{R(c.character)}</Text>}
                      </View>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </>
            )}

            {recs && recs.length > 0 && (
              <>
                <Text style={[st.h1, { fontSize: 26, marginTop: 26, marginBottom: 12 }]}>ممكن يعجبك كمان</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
                  {recs.slice(0, 20).map((x2) => <Poster key={x2.type + idOf(x2.type, x2.item)} item={x2.item} type={x2.type} onPress={() => { onClose(); later(() => openDetail(x2)); }} />)}
                </ScrollView>
              </>
            )}

            {type === 'series' && info && (
              <>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, marginVertical: 16 }}>
                  {Object.keys(info.episodes || {}).map((s) => (
                    <TouchableOpacity key={s} onPress={() => setSeason(s)} style={[st.chip, season === s && st.chipOn]}><Text style={{ color: '#fff', fontWeight: '700' }}>الموسم {s}</Text></TouchableOpacity>
                  ))}
                </ScrollView>
                {dl && episodes.length > 0 && (
                  <TouchableOpacity style={[st.btnDark, { alignSelf: 'flex-start', marginBottom: 12 }]} onPress={() => {
                    const todo = episodes.filter((ep) => !dl.get('e' + ep.id));
                    if (!todo.length) return Alert.alert('الموسم محمّل', 'كل حلقات هالموسم محمّلة أو عم تتحمّل.');
                    Alert.alert('تحميل الموسم', `تحميل ${todo.length} حلقة من الموسم ${season}؟`, [{ text: 'إلغاء' }, { text: 'تحميل', onPress: () => todo.forEach((ep) => dl.start(epDl(ep))) }]);
                  }}>
                    <Ionicons name="cloud-download-outline" size={18} color="#fff" /><Text style={st.btnTxt}> حمّل الموسم {season}</Text>
                  </TouchableOpacity>
                )}
                {episodes.map((ep) => {
                  const pr = prog['e' + ep.id];
                  return (
                    <TouchableOpacity key={ep.id} style={{ flexDirection: 'row', marginBottom: 14 }} onPress={() => playEp(ep)}>
                      <View>
                        <Image source={{ uri: (ep.info && ep.info.movie_image) || poster }} style={{ width: 140, height: 80, borderRadius: 10, backgroundColor: C.card }} />
                        {pr && <View style={[st.progBg, { position: 'absolute', bottom: 0, left: 0, right: 0 }]}><View style={[st.progFg, { width: `${Math.min(100, (pr.pos / pr.dur) * 100)}%` }]} /></View>}
                      </View>
                      <View style={{ flex: 1, marginLeft: 12, justifyContent: 'center' }}>
                        <Text style={st.h3} numberOfLines={2}>{ep.episode_num}. {ep.title}</Text>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 2 }}>
                          {dl && <DlIcon dl={dl} id={'e' + ep.id} make={() => epDl(ep)} />}
                          {epRates[+ep.episode_num] && <Text style={{ color: C.gold, fontSize: 12, fontWeight: '800' }}>{epRates[+ep.episode_num].src} ★ {epRates[+ep.episode_num].v}</Text>}
                          {!!(ep.info && ep.info.duration) && <Text style={{ color: C.dim, fontSize: 12 }}>{ep.info.duration}</Text>}
                        </View>
                      </View>
                      {(() => { const mv = (((epMine || {})[id] || {}).eps || {})[season + '_' + ep.episode_num]; return (
                        <TouchableOpacity hitSlop={8} onPress={() => setRateEp(ep)} style={{ alignSelf: 'center', marginLeft: 8, minWidth: 42, height: 34, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: mv != null ? epColor(mv)[0] : C.card2 }}>
                          {mv != null ? <Text style={{ color: epColor(mv)[1], fontWeight: '900', fontSize: 15 }}>{mv.toFixed(1)}</Text> : <Ionicons name="star-outline" size={16} color={C.dim} />}
                        </TouchableOpacity>); })()}
                    </TouchableOpacity>
                  );
                })}
              </>
            )}
          </View>
        </Animated.ScrollView>
        <SafeAreaView style={{ position: 'absolute', top: 0, left: 0, right: 0 }}>
          <Animated.View pointerEvents="none" style={{ position: 'absolute', top: -60, left: 0, right: 0, bottom: -6, backgroundColor: C.bg, opacity: scrollY.interpolate({ inputRange: [DET_H * 0.67, DET_H * 0.875], outputRange: [0, 0.97], extrapolate: 'clamp' }) }} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 18, paddingTop: 6 }}>
            <TouchableOpacity onPress={onClose} style={[st.iconBtn, { width: 50, height: 50, borderRadius: 25 }]}><Ionicons name="chevron-back" size={28} color="#fff" /></TouchableOpacity>
            <Animated.View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', marginHorizontal: 10, opacity: scrollY.interpolate({ inputRange: [DET_H * 0.71, DET_H * 0.875], outputRange: [0, 1], extrapolate: 'clamp' }) }}>
              <Text style={[st.h3, { flex: 1 }]} numberOfLines={1}>{R(item.key || item.clean)}</Text>
              <TouchableOpacity style={[st.btnRed, { paddingVertical: 8, paddingHorizontal: 14 }]} onPress={() => { if (type === 'movie') return playMovie(); const ep = leftEps[0] || allEps[0]; if (!ep) return; const p2 = mkEp(ep.sk, ((info.episodes || {})[ep.sk] || []).findIndex((z) => z.id === ep.id)); if (p2) openPlayer(p2); }}>
                <Ionicons name="play" size={16} color="#fff" />
              </TouchableOpacity>
            </Animated.View>
            <TouchableOpacity onPress={() => setFavSheet(true)} style={[st.iconBtn, { width: 50, height: 50, borderRadius: 25 }]}><Ionicons name={entry || inTop || inAll ? 'heart' : 'heart-outline'} size={26} color={entry || inTop || inAll ? C.red : '#fff'} /></TouchableOpacity>
          </View>
        </SafeAreaView>
      </Animated.View>
      {favSheet && (
        <Modal supportedOrientations={ORIENT} visible transparent animationType="slide" onRequestClose={() => setFavSheet(false)}>
          <TouchableOpacity activeOpacity={1} style={st.sheetWrap} onPress={() => setFavSheet(false)}>
            <TouchableOpacity activeOpacity={1} style={st.sheet}>
              <Text style={[st.h2, { marginBottom: 6 }]}>وين بدك تضيفه؟</Text>
              <Text style={{ color: C.dim, marginBottom: 8 }} numberOfLines={1}>{R(item.key || item.clean)}</Text>
              {[
                { on: !!entry && entry.status !== 'watched', icon: 'bookmark', label: '🔖 قائمتي (بدي أشوفه)', press: () => (entry && entry.status !== 'watched' ? toggleFav(type, id, item) : setStatus(type, id, item, 'later')) },
                { on: !!entry && entry.status === 'watched', icon: 'eye', label: '✅ شاهدته', press: () => setStatus(type, id, item, entry && entry.status === 'watched' ? 'later' : 'watched') },
                { on: inTop, icon: 'trophy', label: `🏆 توب ${topName}${inTop ? ` (#${((myTop || {})[tk] || []).findIndex((z) => String(z.id) === String(id)) + 1})` : ''}`, press: () => setMyTop((t) => ({ ...t, [tk]: inTop ? (t[tk] || []).filter((z) => !(z.type === type && String(z.id) === String(id))) : [...(t[tk] || []), { type, id, item }] })) },
                { on: inAll, icon: 'star', label: `🌟 توب ${allName}${inAll ? ` (#${allPos})` : ''}`, press: () => setMyTop((t) => ({ ...t, [ak]: inAll ? (t[ak] || []).filter((z) => !(z.type === type && String(z.id) === String(id))) : [...(t[ak] || []), { type, id, item }] })) },
              ].map((o) => (
                <TouchableOpacity key={o.icon} style={st.sheetRow} onPress={() => { tick('ok'); o.press(); }}>
                  <Text style={st.sheetTxt}>{o.label}</Text>
                  <Ionicons name={o.on ? 'checkmark-circle' : 'ellipse-outline'} size={24} color={o.on ? C.red : C.dim} />
                </TouchableOpacity>
              ))}
              {entry && <TouchableOpacity style={[st.sheetRow, { borderBottomWidth: 0 }]} onPress={() => { const prev = entry; toggleFav(type, id, item); setFavSheet(false); undo && undo('انشال من قائمتي', () => setStatus(type, id, item, prev.status || 'later')); }}><Text style={[st.sheetTxt, { color: C.red }]}>إزالة من قائمتي</Text><Ionicons name="trash-outline" size={20} color={C.red} /></TouchableOpacity>}
              <TouchableOpacity style={[st.btnRed, { marginTop: 14 }]} onPress={() => setFavSheet(false)}><Text style={st.btnTxt}>تم</Text></TouchableOpacity>
            </TouchableOpacity>
          </TouchableOpacity>
        </Modal>
      )}
      {rateEp && <EpRateModal title={`${item.clean} · م${season} ح${rateEp.episode_num}`} value={(((epMine || {})[id] || {}).eps || {})[season + '_' + rateEp.episode_num]} onClose={() => setRateEp(null)}
        onSave={(v) => { const counts = {}; Object.keys(info.episodes || {}).forEach((k) => { counts[k] = (info.episodes[k] || []).length; }); setEpMineV(id, { name: item.clean, cover: poster, item }, season, +rateEp.episode_num, v, counts); setRateEp(null); }} />}
      <EdgeBack onBack={onClose} tx={edgeX} />
      {overlay}
    </Modal>
  );
}

// ───────── صفحة الممثل وأعماله ─────────
const ACTOR_CACHE = {};
// برامج حوارية، أخبار، واقع، وظهور بشخصه (Self) ما بتنحسب أعمال
const NOT_WORK = new Set([10767, 10763, 10764]);
const isSelf = (c = '') => /\bself\b|himself|herself|themselves|narrator/i.test(c);
function ActorModal({ actor, tmdbKey, d, onClose, onOpen }) {
  const ck = String(actor.id || actor.name);
  const cached = ACTOR_CACHE[ck];
  const [person, setPerson] = useState(cached ? cached.person : null);
  const [works, setWorks] = useState(cached ? cached.works : null);
  const [err, setErr] = useState('');
  const [more, setMore] = useState(false);
  const [kindTab, setKindTab] = useState(cached && cached.tab ? cached.tab : 'movie');
  const pickTab = (k) => { tick(); setKindTab(k); if (ACTOR_CACHE[ck]) ACTOR_CACHE[ck].tab = k; };
  useEffect(() => {
    if (cached) return;
    if (!tmdbKey) { setErr('لعرض أعمال الممثل، أضف مفتاح TMDB المجاني من الإعدادات (زر الترس بالرئيسية).'); return; }
    (async () => {
      try {
        let pid = actor.id;
        if (!pid) { const s = await tmdb(tmdbKey, '/search/person', `&query=${encodeURIComponent(actor.name)}`); pid = s && s.results && s.results[0] && s.results[0].id; }
        if (!pid) { setErr('ما لقيت هالممثل.'); return; }
        const [p, cr] = await Promise.all([tmdb(tmdbKey, `/person/${pid}`, '&language=en-US'), tmdb(tmdbKey, `/person/${pid}/combined_credits`, '&language=en-US')]);
        setPerson(p);
        const seen = new Set();
        const today = new Date().toISOString().slice(0, 10);
        const list = ((cr && cr.cast) || [])
          .filter((w) => !(w.genre_ids || []).some((g) => NOT_WORK.has(g)) && !isSelf(w.character || '') && !(w.media_type === 'tv' && (w.genre_ids || []).includes(99)))
          .filter((w) => w.poster_path && !seen.has(w.id) && seen.add(w.id))
          .map((w) => {
            const title = w.title || w.name || '';
            // متوفر = موجود على السيرفر وبالعربي (مترجم أو مدبلج أو عربي أصلي)
            const m = d.titles.get(norm(title)) || d.titles.get(norm(w.original_title || w.original_name || ''));
            const local = m && m.item && m.item.ar ? m : null;
            const date = w.release_date || w.first_air_date || '';
            const soon = !date || date > today;
            return { id: w.id, kind: w.media_type === 'tv' ? 'tv' : 'movie', title, date, year: date.slice(0, 4), poster: tmdbImg(w.poster_path, 'w185'), character: w.character, overview: w.overview || '', vote: w.vote_average || 0, local, soon };
          })
          // الأجدد فوق، واللي ما إلها تاريخ (قادمة) بالأعلى
          .sort((a, b) => (b.date || '9999').localeCompare(a.date || '9999'));
        setWorks(list);
        ACTOR_CACHE[ck] = { person: p, works: list, y: 0 };
      } catch (e) { setErr('تعذّر الاتصال بـ TMDB.'); }
    })();
  }, []);
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const fmtD = (x) => { if (!x) return ''; const [y, m, dd] = x.split('-'); return `${+dd} ${MON[+m - 1]} ${y}`; };
  const aka = person && (person.also_known_as || []).find((n) => /^[\x00-\x7F]+$/.test(n) && n !== person.name);
  const movies = (works || []).filter((w) => w.kind === 'movie');
  const shows = (works || []).filter((w) => w.kind === 'tv');
  const avail = (works || []).filter((w) => w.local).length;
  const heroH = BIG ? 420 : W * 1.15;
  const Card = ({ w }) => (
    <TouchableOpacity activeOpacity={0.75} disabled={!w.local} onPress={() => onOpen(w.local)}
      style={{ flexDirection: 'row', backgroundColor: C.card, borderRadius: 16, padding: 10, marginBottom: 10, opacity: w.local || w.soon ? 1 : 0.5 }}>
      <View>
        <Image source={{ uri: w.poster }} style={{ width: 74, height: 110, borderRadius: 10, backgroundColor: C.card2 }} />
        {w.local && <View style={[st.statusBadge, { width: 24, height: 24, top: 4, right: 4, backgroundColor: C.green }]}><Ionicons name="play" size={12} color="#fff" /></View>}
      </View>
      <View style={{ flex: 1, marginLeft: 12 }}>
        <Text style={{ color: '#fff', fontWeight: '800', fontSize: 16 }} numberOfLines={2}>{R(w.title)}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', marginTop: 4 }}>
          {w.vote > 0 && <><Ionicons name="star" size={13} color={C.gold} /><Text style={{ color: '#fff', fontWeight: '700', marginLeft: 3 }}>{w.vote.toFixed(1)}</Text><Text style={{ color: C.dim }}>{'  •  '}</Text></>}
          {!!w.year && <Text style={{ color: C.dim }}>{w.year}</Text>}
          {w.soon && <View style={{ backgroundColor: C.red, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2, marginLeft: w.year ? 8 : 0 }}><Text style={{ color: '#fff', fontSize: 11, fontWeight: '900' }}>{R('Coming soon')}</Text></View>}
        </View>
        {!!w.character && <Text style={{ color: '#bbb', fontSize: 13, marginTop: 4 }} numberOfLines={1}>{R('as ' + w.character)}</Text>}
        {!!w.overview && <Text style={{ color: C.dim, fontSize: 13, marginTop: 4, lineHeight: 18 }} numberOfLines={2}>{R(w.overview)}</Text>}
      </View>
    </TouchableOpacity>
  );
  const Section = ({ title, icon, list }) => !list.length ? null : (
    <View style={{ paddingHorizontal: 16, marginTop: 22 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
        <Ionicons name={icon} size={20} color="#fff" />
        <Text style={{ color: '#fff', fontSize: 24, fontWeight: '900', marginLeft: 8, flex: 1 }}>{R(title)}</Text>
        <Text style={{ color: C.dim, fontWeight: '700' }}>{list.length}</Text>
      </View>
      {list.map((w) => <Card key={w.kind + w.id} w={w} />)}
    </View>
  );
  return (
    <Modal supportedOrientations={ORIENT} visible animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: C.bg }}>
        <EdgeBack onBack={onClose} />
        {!!err && <SafeAreaView><Text style={{ color: C.dim, textAlign: 'center', padding: 30, marginTop: 60, lineHeight: 22 }}>{err}</Text></SafeAreaView>}
        {!err && !works && <ActivityIndicator color={C.red} style={{ marginTop: 120 }} />}
        {works && (
          <ScrollView contentOffset={{ x: 0, y: (cached && cached.y) || 0 }} scrollEventThrottle={64}
            onScroll={(e) => { if (ACTOR_CACHE[ck]) ACTOR_CACHE[ck].y = e.nativeEvent.contentOffset.y; }} contentContainerStyle={{ paddingBottom: 60 }}>
            <View style={{ height: heroH }}>
              {person && person.profile_path && <Image source={{ uri: tmdbImg(person.profile_path, 'h632') }} style={{ position: 'absolute', right: 0, top: 0, width: BIG ? 420 : W * 0.8, height: heroH }} resizeMode="cover" />}
              <LinearGradient colors={[C.bg, 'transparent']} start={{ x: 0.12, y: 0.5 }} end={{ x: 0.6, y: 0.5 }} style={StyleSheet.absoluteFill} />
              <LinearGradient colors={['transparent', C.bg]} start={{ x: 0.5, y: 0.45 }} end={{ x: 0.5, y: 1 }} style={StyleSheet.absoluteFill} />
              <LinearGradient colors={['rgba(0,0,0,0.5)', 'transparent']} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 120 }} />
              <View style={{ position: 'absolute', left: 16, right: 16, bottom: 6 }}>
                <Text style={{ color: '#fff', fontSize: 40, fontWeight: '900' }}>{R((person && person.name) || actor.name)}</Text>
                {!!(person && person.known_for_department) && <Text style={{ color: C.dim, fontSize: 17, marginTop: 2 }}>{R(person.known_for_department)}</Text>}
              </View>
            </View>
            {person && (
              <View style={{ paddingHorizontal: 16 }}>
                <View style={{ flexDirection: 'row', marginTop: 14, gap: 26 }}>
                  {!!person.birthday && <View><Text style={{ color: C.dim, fontWeight: '800', letterSpacing: 1, fontSize: 12 }}>{R('📅 BORN')}</Text><Text style={{ color: '#fff', fontWeight: '700', fontSize: 16, marginTop: 4 }}>{R(fmtD(person.birthday))}</Text></View>}
                  {!!person.deathday && <View><Text style={{ color: C.dim, fontWeight: '800', letterSpacing: 1, fontSize: 12 }}>{R('DIED')}</Text><Text style={{ color: '#fff', fontWeight: '700', fontSize: 16, marginTop: 4 }}>{R(fmtD(person.deathday))}</Text></View>}
                  {!!person.place_of_birth && <View style={{ flex: 1 }}><Text style={{ color: C.dim, fontWeight: '800', letterSpacing: 1, fontSize: 12 }}>{R('📍 PLACE OF BIRTH')}</Text><Text style={{ color: '#fff', fontWeight: '700', fontSize: 16, marginTop: 4 }} numberOfLines={2}>{R(person.place_of_birth)}</Text></View>}
                </View>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 16 }}>
                  {!!aka && <View style={{ borderWidth: 1, borderColor: '#3a3f4c', borderRadius: 20, paddingVertical: 7, paddingHorizontal: 14 }}><Text style={{ color: '#fff', fontWeight: '700' }}>{R(aka)}</Text></View>}
                  <View style={{ backgroundColor: 'rgba(46,189,89,0.15)', borderRadius: 20, paddingVertical: 7, paddingHorizontal: 14 }}><Text style={{ color: C.green, fontWeight: '800' }}>{avail} عمل متوفر عندك</Text></View>
                </View>
                {!!person.biography && <>
                  <Text style={{ color: '#fff', fontSize: 24, fontWeight: '900', marginTop: 22 }}>{R('Biography')}</Text>
                  <Text style={{ color: '#bbb', fontSize: 15, lineHeight: 22, marginTop: 8 }} numberOfLines={more ? undefined : 5}>{R(person.biography)}</Text>
                  {person.biography.length > 260 && <TouchableOpacity onPress={() => setMore(!more)} style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}><Text style={{ color: C.dim, fontWeight: '700', fontSize: 16 }}>{R(more ? 'Less' : 'More')}</Text><Ionicons name={more ? 'chevron-up' : 'chevron-down'} size={18} color={C.dim} style={{ marginLeft: 4 }} /></TouchableOpacity>}
                </>}
              </View>
            )}
            <View style={{ flexDirection: 'row', marginHorizontal: 16, marginTop: 24, backgroundColor: C.card, borderRadius: 14, padding: 4 }}>
              {[['movie', 'Movies', 'film-outline', movies.length], ['tv', 'TV Shows', 'tv-outline', shows.length]].map(([k, l, ic, n]) => (
                <TouchableOpacity key={k} onPress={() => pickTab(k)} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 10, borderRadius: 11, backgroundColor: kindTab === k ? C.red : 'transparent' }}>
                  <Ionicons name={ic} size={17} color="#fff" />
                  <Text style={{ color: '#fff', fontWeight: '800', marginLeft: 6 }}>{R(l)}</Text>
                  <Text style={{ color: kindTab === k ? '#fff' : C.dim, fontWeight: '700', marginLeft: 6, opacity: 0.85 }}>{n}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={{ paddingHorizontal: 16, marginTop: 14 }}>
              {(kindTab === 'movie' ? movies : shows).map((w) => <Card key={w.kind + w.id} w={w} />)}
              {!(kindTab === 'movie' ? movies : shows).length && <Text style={{ color: C.dim, textAlign: 'center', marginTop: 20 }}>ما في أعمال هون</Text>}
            </View>
          </ScrollView>
        )}
        <SafeAreaView style={{ position: 'absolute', top: 0, left: 16 }} pointerEvents="box-none">
          <TouchableOpacity onPress={onClose} style={[st.iconBtn, { marginTop: 8 }]}><Ionicons name="chevron-back" size={26} color="#fff" /></TouchableOpacity>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

// ───────── الأنماط ─────────
const makeStyles = () => StyleSheet.create({
  floatBtn: { position: 'absolute', right: 30, backgroundColor: 'rgba(20,22,28,0.92)', borderWidth: 1, borderColor: '#fff', borderRadius: 10, paddingVertical: 10, paddingHorizontal: 16 },
  h1: { color: '#fff', fontSize: 30, fontWeight: '900' },
  h2: { color: '#fff', fontSize: 21, fontWeight: '800' },
  h3: { color: '#fff', fontSize: 16, fontWeight: '700' },
  input: { width: '100%', backgroundColor: C.card, color: '#fff', borderRadius: 14, padding: 14, marginBottom: 10, fontSize: 16 },
  btnRed: { backgroundColor: C.red, borderRadius: 30, paddingVertical: 12, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  btnDark: { backgroundColor: 'rgba(40,44,56,0.9)', borderRadius: 30, paddingVertical: 12, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  btnTxt: { color: '#fff', fontWeight: '800', fontSize: 15 },
  iconBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(30,34,44,0.9)', alignItems: 'center', justifyContent: 'center' },
  accPill: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(30,34,44,0.9)', borderRadius: 24, paddingVertical: 6, paddingHorizontal: 8 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10 },
  tabBar: { position: 'absolute', bottom: 28, left: 12, right: 12, flexDirection: 'row', backgroundColor: 'rgba(28,31,40,0.97)', borderRadius: 34, padding: 6, borderWidth: 1, borderColor: '#2a2f3c' },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 28 },
  tabOn: { backgroundColor: '#0f1117' },
  pill: { backgroundColor: 'rgba(30,34,44,0.85)', borderRadius: 20, paddingVertical: 6, paddingHorizontal: 14 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 4 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#555' },
  dotOn: { width: 22, backgroundColor: '#fff' },
  progBg: { height: 4, backgroundColor: '#333', borderRadius: 2, overflow: 'hidden', marginTop: -4 },
  progFg: { height: 4, backgroundColor: C.red },
  rating: { position: 'absolute', top: 6, left: 6, backgroundColor: 'rgba(0,0,0,0.7)', borderRadius: 10, paddingHorizontal: 7, paddingVertical: 3 },
  statusBadge: { position: 'absolute', top: 6, right: 6, width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  badge: { borderWidth: 1, borderColor: 'rgba(255,255,255,0.6)', borderRadius: 5, paddingHorizontal: 6, paddingVertical: 1 },
  badgeTxt: { color: '#fff', fontSize: 11, fontWeight: '800' },
  chip: { backgroundColor: C.card, borderRadius: 20, paddingVertical: 8, paddingHorizontal: 14 },
  chipOn: { backgroundColor: C.red },
  chRow: { height: ROW_H - 8, marginHorizontal: 16, marginVertical: 4, backgroundColor: C.card, borderRadius: 18, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, borderWidth: 1, borderColor: 'transparent' },
  catRow: { marginHorizontal: 16, marginVertical: 4, backgroundColor: C.card, borderRadius: 16, flexDirection: 'row', alignItems: 'center', paddingVertical: 16, paddingHorizontal: 16 },
  sheetWrap: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' },
  sheet: { backgroundColor: C.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 40 },
  pillDark: { backgroundColor: 'rgba(30,34,44,0.85)', borderRadius: 18, paddingVertical: 7, paddingHorizontal: 14 },
  pillTxt: { color: '#fff', fontWeight: '700', fontSize: 14 },
  sqBtn: { width: 58, height: 58, borderRadius: 16, backgroundColor: C.card2, alignItems: 'center', justifyContent: 'center' },
  navBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.card, borderRadius: 18, paddingVertical: 8, paddingHorizontal: 14, borderWidth: 1, borderColor: '#2a2f3c' },
  sheetRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: '#232836' },
  sheetTxt: { color: '#fff', fontSize: 16, flex: 1 },
});
let st = makeStyles();
// أصوات خفيفة
const SFX = {};
function sfx(name) {
  if (global.__sounds === false || LOW_POWER) return;
  try {
    if (!SFX[name]) SFX[name] = createAudioPlayer(name === 'open' ? require('./open.wav') : require('./pop.wav'));
    const pl = SFX[name]; pl.volume = 0.5; pl.seekTo(0); pl.play();
  } catch (e) {}
}
// الصوت بيكمل بالخلفية (عشان "قيد التشغيل" والجزيرة الديناميكية)
try { setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: 'doNotMix' }).catch(() => {}); } catch (e) {}
// اهتزاز خفيف
function tick(kind) { try { if (global.__haptics === false) return; if (kind === 'ok') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); else Haptics.selectionAsync(); } catch (e) {} }
// وضع OLED: أسود حقيقي
const PAL = { oled: { bg: '#000000', card: '#111318', card2: '#1c1f27' }, dark: { bg: '#0a0c11', card: '#161a23', card2: '#222836' } };
function applyPalette(oled) { const pl = oled ? PAL.oled : PAL.dark; if (C.bg !== pl.bg) { Object.assign(C, pl); st = makeStyles(); } }
function applyAccent(c) { if (c && C.red !== c) { C.red = c; st = makeStyles(); } }
