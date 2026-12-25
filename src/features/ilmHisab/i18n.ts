/**
 * Strings for the classical ʿIlm al-Ḥisāb toolkit (Asrār Plus, Phase 1).
 *
 * EN is the source. FR is a draft. AR and UR are DRAFTS PENDING Language
 * Reviewer PASS (listed in the PR) — do not mark them reviewed here.
 * Never use عنصري / عنصرية / عناصري. Ghālib wording only (prevailing / prevailed-over), never a survival verdict.
 */
import type { MatterType, TraceLabel, TraceNote } from './calculators';

export type HisabLang = 'en' | 'fr' | 'ar' | 'ur';

export interface HisabStrings {
  toolkit: string;
  hubIntro: string;
  disclaimer: string;
  leadIn: string;
  plusBadge: string;
  open: string;
  backToToolkit: string;
  yourName: string;
  motherName: string;
  calculate: string;
  sample: string;
  sampleNote: string;
  lockedTitle: string;
  lockedBody: string;
  unlock: string;
  checking: string;
  howCalculated: string;
  showWorking: string;
  totalBeforeReduction: string;
  reduceLine: string; // "{total} reduced to 1–{n} → {result}"
  multiplyLine: string; // "{a} × {b} = {result}"
  hijriDayValue: string; // "Hijri day {day}"
  labels: Record<TraceLabel, string>;
  notes: Record<TraceNote, string>;
  greatest: { title: string; subtitle: string; description: string; position: string; recitation: string; recitationNote: string };
  surah: {
    title: string;
    subtitle: string;
    description: string;
    prayerDate: string;
    intention: string;
    intentionPlaceholder: string;
    chipsLabel: string;
    result: string; // "Sūrah {n}: {name}"
    ayat: string; // "{n} āyāt"
    loading: string;
    loadError: string;
    attribution: string;
    attributionLink: string;
  };
  ghalib: {
    title: string;
    subtitle: string;
    description: string;
    matter: string;
    matterPlaceholder: string;
    matterType: string;
    types: Record<MatterType, string>;
    afterMaghrib: string;
    sideGhalib: string;
    sideMaghlub: string;
    resultNumber: string; // "Result {n} of 30"
    headingFor: Record<MatterType, string>;
  };
}

const EN: HisabStrings = {
  toolkit: 'Classical ʿIlm al-Ḥisāb toolkit',
  hubIntro:
    'Three classical calculations from the ʿIlm al-Ḥisāb tradition, worked out with Asrār’s own Abjad totals and the letter table you chose (Mashriqi or Maghribi). Each result shows every step.',
  disclaimer: 'Traditional numerical science for study and reflection — only Allah knows the unseen.',
  leadIn: 'According to the traditional calculation…',
  plusBadge: 'Asrār Plus',
  open: 'Open',
  backToToolkit: 'ʿIlm al-Ḥisāb toolkit',
  yourName: 'Your name (Arabic)',
  motherName: 'Your mother’s name (Arabic)',
  calculate: 'Calculate',
  sample: 'Sample',
  sampleNote: 'Preview with the sample names محمد and فاطمة.',
  lockedTitle: 'Part of Asrār Plus',
  lockedBody: 'With Asrār Plus you can run this calculation with your own names. The step-by-step working stays free for everyone.',
  unlock: 'See Asrār Plus',
  checking: 'Checking your plan…',
  howCalculated: 'How this was calculated',
  showWorking: 'Show working',
  totalBeforeReduction: 'Total before reduction',
  reduceLine: '{total} reduced to 1–{n} → {result}',
  multiplyLine: '{a} × {b} = {result}',
  hijriDayValue: 'Hijri day {day}',
  labels: {
    yourName: 'Your name',
    motherName: 'Mother’s name',
    intention: 'Intention',
    matter: 'Matter',
    hijriDay: 'Day of the Hijri month',
    constant328: 'Fixed number of the method',
    constant20: 'Fixed number of the method',
    nameValue: 'Name',
    motherNameValue: 'Mother’s name',
    rootValue: 'Abjad value of the Name',
    abjadTotal: 'Letters',
  },
  notes: {
    dependsOnHijriDay: 'The result depends on the day of the Hijri month (Umm al-Qura calendar).',
    afterMaghrib: 'After Maghrib the Islamic day has begun, so the next day was counted.',
    surahRange: 'Reduced to the 114 sūrahs: a total that is an exact multiple gives 114.',
    nameRange: 'Reduced to the 99 Names: a total that is an exact multiple gives 99.',
    ghalibRange: 'Reduced to 30. 1–3, 7–9, 13–15, 19–21 and 25–27 are Ghālib; the other numbers are Maghlūb.',
    burjRange: 'Reduced to the 12 burūj: a total that is an exact multiple gives 12 (Pisces).',
  },
  greatest: {
    title: 'The Greatest Name',
    subtitle: 'Ismullāhil Aʿẓam',
    description: 'Finds one of the 99 Names from your name and your mother’s name, with the traditional recitation count.',
    position: 'Name {n} of 99',
    recitation: 'Recitation count',
    recitationNote: 'The Abjad value of the Name × 55.',
  },
  surah: {
    title: 'Qur’an Sūrah for a Need',
    subtitle: 'Qaḍāʾ al-Ḥājah',
    description: 'Finds a sūrah from your name, your mother’s name, the Hijri day and your intention, and shows the whole sūrah.',
    prayerDate: 'Date of the prayer',
    intention: 'Your intention (Arabic)',
    intentionPlaceholder: 'e.g. الزواج',
    chipsLabel: 'Common intentions',
    result: 'Sūrah {n}: {name}',
    ayat: '{n} āyāt',
    loading: 'Loading the sūrah…',
    loadError: 'The sūrah text could not be loaded. Please try again.',
    attribution: 'Qur’an text: Tanzil Project (tanzil.net), CC BY 3.0',
    attributionLink: 'tanzil.net',
  },
  ghalib: {
    title: 'Ghālib wal-Maghlūb',
    subtitle: 'Victor & Vanquished',
    description: 'The classical reckoning of the prevailing and the prevailed-over side, for a decision, a business matter, a contest or a dispute.',
    matter: 'The matter (Arabic)',
    matterPlaceholder: 'e.g. العمل',
    matterType: 'Type of matter',
    types: { decision: 'Decision', business: 'Business', contest: 'Contest or sport', dispute: 'Dispute' },
    afterMaghrib: 'It is after Maghrib (the Islamic day has begun)',
    sideGhalib: 'Ghālib — the prevailing side (favourable in the tradition)',
    sideMaghlub: 'Maghlūb — the prevailed-over side (unfavourable in the tradition)',
    resultNumber: 'Result {n} of 30',
    headingFor: {
      decision: 'For a decision',
      business: 'For a business matter',
      contest: 'For a contest or sport',
      dispute: 'For a dispute',
    },
  },
};

const FR: HisabStrings = {
  toolkit: 'Outils classiques de ʿIlm al-Ḥisāb',
  hubIntro:
    'Trois calculs classiques de la tradition de ʿIlm al-Ḥisāb, faits avec les totaux Abjad d’Asrār et la table de lettres que vous avez choisie (mashriqi ou maghribi). Chaque résultat montre toutes les étapes.',
  disclaimer: 'Science numérique traditionnelle, pour l’étude et la réflexion — seul Allah connaît l’invisible.',
  leadIn: 'Selon le calcul traditionnel…',
  plusBadge: 'Asrār Plus',
  open: 'Ouvrir',
  backToToolkit: 'Outils de ʿIlm al-Ḥisāb',
  yourName: 'Votre prénom (en arabe)',
  motherName: 'Le prénom de votre mère (en arabe)',
  calculate: 'Calculer',
  sample: 'Exemple',
  sampleNote: 'Aperçu avec les prénoms d’exemple محمد et فاطمة.',
  lockedTitle: 'Inclus dans Asrār Plus',
  lockedBody: 'Avec Asrār Plus, vous pouvez faire ce calcul avec vos propres prénoms. Le détail du calcul reste gratuit pour tous.',
  unlock: 'Voir Asrār Plus',
  checking: 'Vérification de votre formule…',
  howCalculated: 'Comment ce résultat a été calculé',
  showWorking: 'Afficher le détail',
  totalBeforeReduction: 'Total avant réduction',
  reduceLine: '{total} ramené à 1–{n} → {result}',
  multiplyLine: '{a} × {b} = {result}',
  hijriDayValue: 'Jour hégirien {day}',
  labels: {
    yourName: 'Votre prénom',
    motherName: 'Prénom de la mère',
    intention: 'Intention',
    matter: 'Affaire',
    hijriDay: 'Jour du mois hégirien',
    constant328: 'Nombre fixe de la méthode',
    constant20: 'Nombre fixe de la méthode',
    nameValue: 'Prénom',
    motherNameValue: 'Prénom de la mère',
    rootValue: 'Valeur Abjad du Nom',
    abjadTotal: 'Lettres',
  },
  notes: {
    dependsOnHijriDay: 'Le résultat dépend du jour du mois hégirien (calendrier Umm al-Qura).',
    afterMaghrib: 'Après le Maghrib, le jour islamique a commencé : le jour suivant a été compté.',
    surahRange: 'Ramené aux 114 sourates : un total multiple exact donne 114.',
    nameRange: 'Ramené aux 99 Noms : un total multiple exact donne 99.',
    ghalibRange: 'Ramené à 30. 1–3, 7–9, 13–15, 19–21 et 25–27 sont Ghālib ; les autres nombres sont Maghlūb.',
    burjRange: 'Ramené aux 12 burūj : un total multiple exact donne 12 (Poissons).',
  },
  greatest: {
    title: 'Le Nom suprême',
    subtitle: 'Ismullāhil Aʿẓam',
    description: 'Trouve l’un des 99 Noms à partir de votre prénom et de celui de votre mère, avec le nombre de récitations traditionnel.',
    position: 'Nom {n} sur 99',
    recitation: 'Nombre de récitations',
    recitationNote: 'La valeur Abjad du Nom × 55.',
  },
  surah: {
    title: 'Sourate du Coran pour un besoin',
    subtitle: 'Qaḍāʾ al-Ḥājah',
    description: 'Trouve une sourate à partir de votre prénom, de celui de votre mère, du jour hégirien et de votre intention, et affiche la sourate entière.',
    prayerDate: 'Date de la prière',
    intention: 'Votre intention (en arabe)',
    intentionPlaceholder: 'ex. الزواج',
    chipsLabel: 'Intentions courantes',
    result: 'Sourate {n} : {name}',
    ayat: '{n} versets',
    loading: 'Chargement de la sourate…',
    loadError: 'Le texte de la sourate n’a pas pu être chargé. Veuillez réessayer.',
    attribution: 'Texte du Coran : Tanzil Project (tanzil.net), CC BY 3.0',
    attributionLink: 'tanzil.net',
  },
  ghalib: {
    title: 'Ghālib wal-Maghlūb',
    subtitle: 'Le vainqueur et le vaincu',
    description: 'Le calcul classique du côté qui l’emporte et du côté qui cède, pour une décision, une affaire, une compétition ou un différend.',
    matter: 'L’affaire (en arabe)',
    matterPlaceholder: 'ex. العمل',
    matterType: 'Type d’affaire',
    types: { decision: 'Décision', business: 'Affaires', contest: 'Compétition ou sport', dispute: 'Différend' },
    afterMaghrib: 'C’est après le Maghrib (le jour islamique a commencé)',
    sideGhalib: 'Ghālib — le côté qui l’emporte (favorable dans la tradition)',
    sideMaghlub: 'Maghlūb — le côté qui cède (défavorable dans la tradition)',
    resultNumber: 'Résultat {n} sur 30',
    headingFor: {
      decision: 'Pour une décision',
      business: 'Pour une affaire',
      contest: 'Pour une compétition ou un sport',
      dispute: 'Pour un différend',
    },
  },
};

// AR: DRAFT — pending Language Reviewer PASS.
const AR: HisabStrings = {
  toolkit: 'أدوات علم الحساب الكلاسيكية',
  hubIntro:
    'ثلاثة حسابات كلاسيكية من تراث علم الحساب، تُحسب بمجاميع الأبجد في «أسرار» وبجدول الحروف الذي اخترته (المشرقي أو المغربي). وتُعرض كل خطوة مع كل نتيجة.',
  disclaimer: 'علم عددي تقليدي للدراسة والتأمّل — ولا يعلم الغيب إلا الله.',
  leadIn: 'بحسب الحساب التقليدي…',
  plusBadge: 'أسرار بلس',
  open: 'افتح',
  backToToolkit: 'أدوات علم الحساب',
  yourName: 'اسمك (بالعربية)',
  motherName: 'اسم والدتك (بالعربية)',
  calculate: 'احسب',
  sample: 'مثال',
  sampleNote: 'معاينة بالاسمين النموذجيين محمد وفاطمة.',
  lockedTitle: 'ضمن «أسرار بلس»',
  lockedBody: 'مع «أسرار بلس» يمكنك إجراء هذا الحساب بأسمائك. وتبقى خطوات الحساب مجانية للجميع.',
  unlock: 'اطّلع على «أسرار بلس»',
  checking: 'جارٍ التحقق من اشتراكك…',
  howCalculated: 'كيف حُسبت هذه النتيجة',
  showWorking: 'إظهار التفاصيل',
  totalBeforeReduction: 'المجموع قبل الطرح',
  reduceLine: '{total} يُرَدّ إلى 1–{n} ← {result}',
  multiplyLine: '{a} × {b} = {result}',
  hijriDayValue: 'اليوم الهجري {day}',
  labels: {
    yourName: 'اسمك',
    motherName: 'اسم الوالدة',
    intention: 'النيّة',
    matter: 'الأمر',
    hijriDay: 'يوم الشهر الهجري',
    constant328: 'العدد الثابت في الطريقة',
    constant20: 'العدد الثابت في الطريقة',
    nameValue: 'الاسم',
    motherNameValue: 'اسم الوالدة',
    rootValue: 'القيمة الأبجدية للاسم',
    abjadTotal: 'الحروف',
  },
  notes: {
    dependsOnHijriDay: 'تتوقف النتيجة على يوم الشهر الهجري (تقويم أم القرى).',
    afterMaghrib: 'بعد المغرب يبدأ اليوم الإسلامي، لذلك حُسب اليوم التالي.',
    surahRange: 'يُرَدّ إلى السور الـ114: المجموع الذي يقبل القسمة تمامًا يعطي 114.',
    nameRange: 'يُرَدّ إلى الأسماء الـ99: المجموع الذي يقبل القسمة تمامًا يعطي 99.',
    ghalibRange: 'يُرَدّ إلى 30. الأعداد 1–3 و7–9 و13–15 و19–21 و25–27 غالب، وسائر الأعداد مغلوب.',
    burjRange: 'يُرَدّ إلى البروج الـ12: المجموع الذي يقبل القسمة تمامًا يعطي 12 (الحوت).',
  },
  greatest: {
    title: 'الاسم الأعظم',
    subtitle: 'Ismullāhil Aʿẓam',
    description: 'يستخرج اسمًا من الأسماء الحسنى الـ99 من اسمك واسم والدتك، مع عدد الذكر التقليدي.',
    position: 'الاسم {n} من 99',
    recitation: 'عدد الذكر',
    recitationNote: 'القيمة الأبجدية للاسم × 55.',
  },
  surah: {
    title: 'سورة من القرآن لقضاء الحاجة',
    subtitle: 'قضاء الحاجة',
    description: 'يستخرج سورة من اسمك واسم والدتك واليوم الهجري ونيّتك، ويعرض السورة كاملة.',
    prayerDate: 'تاريخ الصلاة',
    intention: 'نيّتك (بالعربية)',
    intentionPlaceholder: 'مثلًا: الزواج',
    chipsLabel: 'نيّات شائعة',
    result: 'السورة {n}: {name}',
    ayat: '{n} آية',
    loading: 'جارٍ تحميل السورة…',
    loadError: 'تعذّر تحميل نص السورة. يُرجى المحاولة مرة أخرى.',
    attribution: 'نص القرآن: مشروع تنزيل (tanzil.net)، CC BY 3.0',
    attributionLink: 'tanzil.net',
  },
  ghalib: {
    title: 'الغالب والمغلوب',
    subtitle: 'Ghālib wal-Maghlūb',
    description: 'الحساب الكلاسيكي للجهة الغالبة والجهة المغلوبة، في قرار أو تجارة أو منافسة أو خصومة.',
    matter: 'الأمر (بالعربية)',
    matterPlaceholder: 'مثلًا: العمل',
    matterType: 'نوع الأمر',
    types: { decision: 'قرار', business: 'تجارة', contest: 'منافسة أو رياضة', dispute: 'خصومة' },
    afterMaghrib: 'الوقت بعد المغرب (بدأ اليوم الإسلامي)',
    sideGhalib: 'غالب — الجهة الغالبة (محمودة في التراث)',
    sideMaghlub: 'مغلوب — الجهة المغلوبة (غير محمودة في التراث)',
    resultNumber: 'النتيجة {n} من 30',
    headingFor: {
      decision: 'في قرار',
      business: 'في أمر تجاري',
      contest: 'في منافسة أو رياضة',
      dispute: 'في خصومة',
    },
  },
};

// UR: DRAFT — pending Language Reviewer PASS.
const UR: HisabStrings = {
  toolkit: 'کلاسیکی علمِ حساب کے اوزار',
  hubIntro:
    'علمِ حساب کی روایت سے تین کلاسیکی حساب، اسرار کے اپنے ابجدی مجموعوں اور آپ کے منتخب کردہ حروف کے جدول (مشرقی یا مغربی) کے ساتھ۔ ہر نتیجے کے ساتھ ہر مرحلہ دکھایا جاتا ہے۔',
  disclaimer: 'روایتی عددی علم، مطالعے اور غور و فکر کے لیے — غیب کا علم صرف اللہ کو ہے۔',
  leadIn: 'روایتی حساب کے مطابق…',
  plusBadge: 'اسرار پلس',
  open: 'کھولیں',
  backToToolkit: 'علمِ حساب کے اوزار',
  yourName: 'آپ کا نام (عربی میں)',
  motherName: 'آپ کی والدہ کا نام (عربی میں)',
  calculate: 'حساب کریں',
  sample: 'نمونہ',
  sampleNote: 'نمونے کے ناموں محمد اور فاطمة کے ساتھ جھلک۔',
  lockedTitle: 'اسرار پلس کا حصہ',
  lockedBody: 'اسرار پلس کے ساتھ آپ یہ حساب اپنے ناموں سے کر سکتے ہیں۔ مرحلہ وار حساب سب کے لیے مفت رہتا ہے۔',
  unlock: 'اسرار پلس دیکھیں',
  checking: 'آپ کا پلان دیکھا جا رہا ہے…',
  howCalculated: 'یہ نتیجہ کیسے نکالا گیا',
  showWorking: 'تفصیل دکھائیں',
  totalBeforeReduction: 'تفریق سے پہلے کا مجموعہ',
  reduceLine: '{total} کو 1–{n} تک لایا گیا ← {result}',
  multiplyLine: '{a} × {b} = {result}',
  hijriDayValue: 'ہجری تاریخ {day}',
  labels: {
    yourName: 'آپ کا نام',
    motherName: 'والدہ کا نام',
    intention: 'نیت',
    matter: 'معاملہ',
    hijriDay: 'ہجری مہینے کی تاریخ',
    constant328: 'طریقے کا مقررہ عدد',
    constant20: 'طریقے کا مقررہ عدد',
    nameValue: 'نام',
    motherNameValue: 'والدہ کا نام',
    rootValue: 'اسم کی ابجدی قیمت',
    abjadTotal: 'حروف',
  },
  notes: {
    dependsOnHijriDay: 'نتیجہ ہجری مہینے کی تاریخ پر منحصر ہے (ام القریٰ کیلنڈر)۔',
    afterMaghrib: 'مغرب کے بعد اسلامی دن شروع ہو جاتا ہے، اس لیے اگلا دن شمار کیا گیا۔',
    surahRange: '114 سورتوں تک لایا گیا: جو مجموعہ پورا تقسیم ہو وہ 114 دیتا ہے۔',
    nameRange: '99 اسماء تک لایا گیا: جو مجموعہ پورا تقسیم ہو وہ 99 دیتا ہے۔',
    ghalibRange: '30 تک لایا گیا۔ 1–3، 7–9، 13–15، 19–21 اور 25–27 غالب ہیں؛ باقی اعداد مغلوب۔',
    burjRange: '12 بروج تک لایا گیا: جو مجموعہ پورا تقسیم ہو وہ 12 (حوت) دیتا ہے۔',
  },
  greatest: {
    title: 'اسمِ اعظم',
    subtitle: 'Ismullāhil Aʿẓam',
    description: 'آپ کے نام اور آپ کی والدہ کے نام سے اسمائے حسنیٰ میں سے ایک اسم، روایتی تعدادِ ذکر کے ساتھ۔',
    position: '99 میں سے اسم نمبر {n}',
    recitation: 'تعدادِ ذکر',
    recitationNote: 'اسم کی ابجدی قیمت × 55۔',
  },
  surah: {
    title: 'حاجت کے لیے قرآن کی سورت',
    subtitle: 'قضاء الحاجة',
    description: 'آپ کے نام، والدہ کے نام، ہجری تاریخ اور آپ کی نیت سے ایک سورت، اور پوری سورت کا متن۔',
    prayerDate: 'نماز کی تاریخ',
    intention: 'آپ کی نیت (عربی میں)',
    intentionPlaceholder: 'مثلاً: الزواج',
    chipsLabel: 'عام نیتیں',
    result: 'سورت {n}: {name}',
    ayat: '{n} آیات',
    loading: 'سورت لوڈ ہو رہی ہے…',
    loadError: 'سورت کا متن لوڈ نہیں ہو سکا۔ دوبارہ کوشش کریں۔',
    attribution: 'قرآن کا متن: تنزیل پروجیکٹ (tanzil.net)، CC BY 3.0',
    attributionLink: 'tanzil.net',
  },
  ghalib: {
    title: 'غالب و مغلوب',
    subtitle: 'Ghālib wal-Maghlūb',
    description: 'غالب اور مغلوب فریق کا کلاسیکی حساب، کسی فیصلے، کاروبار، مقابلے یا تنازع کے لیے۔',
    matter: 'معاملہ (عربی میں)',
    matterPlaceholder: 'مثلاً: العمل',
    matterType: 'معاملے کی قسم',
    types: { decision: 'فیصلہ', business: 'کاروبار', contest: 'مقابلہ یا کھیل', dispute: 'تنازع' },
    afterMaghrib: 'مغرب کے بعد کا وقت ہے (اسلامی دن شروع ہو چکا ہے)',
    sideGhalib: 'غالب — غالب آنے والا فریق (روایت میں موافق)',
    sideMaghlub: 'مغلوب — مغلوب ہونے والا فریق (روایت میں ناموافق)',
    resultNumber: '30 میں سے نتیجہ {n}',
    headingFor: {
      decision: 'کسی فیصلے کے لیے',
      business: 'کسی کاروباری معاملے کے لیے',
      contest: 'کسی مقابلے یا کھیل کے لیے',
      dispute: 'کسی تنازع کے لیے',
    },
  },
};

export const HISAB_STRINGS: Record<HisabLang, HisabStrings> = { en: EN, fr: FR, ar: AR, ur: UR };

export function hisabStrings(lang: string): HisabStrings {
  return HISAB_STRINGS[(lang as HisabLang) in HISAB_STRINGS ? (lang as HisabLang) : 'en'];
}

export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k) => String(values[k] ?? ''));
}
