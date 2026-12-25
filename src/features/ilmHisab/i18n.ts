/**
 * Strings for the classical ʿIlm al-Ḥisāb toolkit (Asrār Plus, Phase 1).
 *
 * EN is the source. FR is a draft. AR and UR follow the Language Reviewer
 * and Islamic Scholar wording for this toolkit.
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
  toolkit: 'Classical ʿIlm al-Ḥisāb study toolkit',
  hubIntro:
    'Three classical calculations from the ʿIlm al-Ḥisāb tradition, worked out with Asrār’s own Abjad totals and the letter table you chose (Mashriqi or Maghribi). Each result shows every step.',
  disclaimer:
    'Classical numerical tradition for historical study and reflection only — not prediction or a religious ruling. Only Allah knows the unseen.',
  leadIn: 'According to the traditional calculation…',
  plusBadge: 'Asrār Plus',
  open: 'Open',
  backToToolkit: 'ʿIlm al-Ḥisāb study toolkit',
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
    title: 'Traditional "Ismullāhil Aʿẓam" Calculation (Abjad)',
    subtitle: 'Ismullāhil Aʿẓam',
    description:
      'Pairs one of the 99 Names with your name and your mother’s name using a classical abjad method, along with its traditional count. This is a cultural study and personal dhikr suggestion — neither the pairing nor the count is from the Sunnah, and all of Allah’s Names may be called upon in any number.',
    position: 'Name {n} of 99',
    recitation: 'Recitation count',
    recitationNote: 'The Abjad value of the Name × 55.',
  },
  surah: {
    title: 'Qur’an Sūrah Pairing (Traditional Abjad)',
    subtitle: 'Qaḍāʾ al-Ḥājah',
    description:
      'Selects a sūrah using a classical abjad formula (name, mother’s name, Hijri day, and intention) and displays the complete sūrah for recitation. This selection is a traditional exercise, not a Sunnah prescription or a guarantee; all of the Qur’an is blessed, and needs are fulfilled by Allah alone through sincere duʿāʾ and effort.',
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
    subtitle: 'Classical table terms (historical study)',
    description:
      'A historical abjad-remainder exercise found in classical manuscripts, shown for study only — never use it to predict outcomes or make decisions. For real decisions, rely on istikhāra, sound counsel (mashwara), and due diligence.',
    matter: 'The matter (Arabic)',
    matterPlaceholder: 'e.g. العمل',
    matterType: 'Type of matter',
    types: { decision: 'Decision', business: 'Business', contest: 'Contest or sport', dispute: 'Dispute' },
    afterMaghrib: 'It is after Maghrib (the Islamic day has begun)',
    sideGhalib: 'Ghālib — classical table term (historical study only, not a prediction)',
    sideMaghlub: 'Maghlūb — classical table term (historical study only, not a prediction)',
    resultNumber: 'Result {n} of 30',
    headingFor: {
      decision: 'Decision',
      business: 'Business',
      contest: 'Contest or sport',
      dispute: 'Dispute',
    },
  },
};

const FR: HisabStrings = {
  toolkit: 'Outils d’étude classiques de ʿIlm al-Ḥisāb',
  hubIntro:
    'Trois calculs classiques de la tradition de ʿIlm al-Ḥisāb, faits avec les totaux Abjad d’Asrār et la table de lettres que vous avez choisie (mashriqi ou maghribi). Chaque résultat montre toutes les étapes.',
  disclaimer:
    'Tradition numérique classique, pour l’étude historique et la réflexion uniquement — ni prédiction ni avis religieux. Seul Allah connaît l’invisible.',
  leadIn: 'Selon le calcul traditionnel…',
  plusBadge: 'Asrār Plus',
  open: 'Ouvrir',
  backToToolkit: 'Outils d’étude de ʿIlm al-Ḥisāb',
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
    title: 'Calcul traditionnel « Ismullāhil Aʿẓam » (Abjad)',
    subtitle: 'Ismullāhil Aʿẓam',
    description:
      'Associe l’un des 99 Noms à votre prénom et à celui de votre mère selon une méthode abjad classique, avec son nombre traditionnel. Il s’agit d’une étude culturelle et d’une suggestion de dhikr personnel — ni cette association ni ce nombre ne proviennent de la Sunna, et tous les Noms d’Allah peuvent être invoqués sans nombre fixé.',
    position: 'Nom {n} sur 99',
    recitation: 'Nombre de récitations',
    recitationNote: 'La valeur Abjad du Nom × 55.',
  },
  surah: {
    title: 'Association de sourate du Coran (abjad traditionnel)',
    subtitle: 'Qaḍāʾ al-Ḥājah',
    description:
      'Sélectionne une sourate selon une formule abjad classique (prénom, prénom de la mère, jour hégirien et intention) et affiche la sourate entière pour la récitation. Ce choix est un exercice traditionnel, ni une prescription de la Sunna ni une garantie ; tout le Coran est béni, et les besoins sont exaucés par Allah seul par l’invocation sincère et l’effort.',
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
    subtitle: 'Termes du tableau classique (étude historique)',
    description:
      'Un exercice historique de reste abjad issu des manuscrits classiques, présenté uniquement pour l’étude — ne l’utilisez jamais pour prédire un résultat ni prendre une décision. Pour vos décisions réelles, appuyez-vous sur l’istikhāra, le bon conseil (mashwara) et la diligence.',
    matter: 'L’affaire (en arabe)',
    matterPlaceholder: 'ex. العمل',
    matterType: 'Type d’affaire',
    types: { decision: 'Décision', business: 'Affaires', contest: 'Compétition ou sport', dispute: 'Différend' },
    afterMaghrib: 'C’est après le Maghrib (le jour islamique a commencé)',
    sideGhalib: 'Ghālib — terme du tableau classique (étude historique uniquement, pas une prédiction)',
    sideMaghlub: 'Maghlūb — terme du tableau classique (étude historique uniquement, pas une prédiction)',
    resultNumber: 'Résultat {n} sur 30',
    headingFor: {
      decision: 'Décision',
      business: 'Affaires',
      contest: 'Compétition ou sport',
      dispute: 'Différend',
    },
  },
};

const AR: HisabStrings = {
  toolkit: 'أدوات دراسة علم الحساب الكلاسيكية',
  hubIntro:
    'ثلاثة حسابات كلاسيكية من تراث علم الحساب، تُحسب بمجاميع الأبجد في «أسرار» وبجدول الحروف الذي اخترته (المشرقي أو المغربي). وتُعرض كل خطوة مع كل نتيجة.',
  disclaimer: 'موروث عددي تقليدي للدراسة والتأمّل فقط — ليس تنبّؤًا ولا حكمًا شرعيًا، ولا يعلم الغيب إلا الله.',
  leadIn: 'بحسب الحساب التقليدي…',
  plusBadge: 'أسرار بلس',
  open: 'افتح',
  backToToolkit: 'أدوات دراسة علم الحساب',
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
  totalBeforeReduction: 'المجموع قبل الردّ',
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
    title: 'حساب تراثي «اسم الله الأعظم» (أبجد)',
    subtitle: '',
    description:
      'يربط أحد أسماء الله الحسنى باسمك واسم والدتك وفق طريقة أبجدية تراثية مع العدد المذكور فيها. هذا للدراسة والتأمّل واقتراح للذكر الشخصي؛ فهذا الربط والعدد ليسا من السُّنّة، ويجوز الدعاء بأسماء الله جميعها بأي عدد.',
    position: 'الاسم {n} من 99',
    recitation: 'عدد الذكر',
    recitationNote: 'القيمة الأبجدية للاسم × 55.',
  },
  surah: {
    title: 'اقتران سورة من القرآن (أبجد تراثي)',
    subtitle: 'قضاء الحاجة',
    description:
      'يختار سورةً وفق حساب أبجدي تراثي (الاسم واسم الأم واليوم الهجري والنيّة) ويعرض السورة كاملةً للتلاوة. هذا الاختيار تمرين تراثي لا تخصيصًا شرعيًا ولا ضمانًا؛ فالقرآن كلّه بركة، وقضاء الحاجات بيد الله وحده بالدعاء الصادق والأخذ بالأسباب.',
    prayerDate: 'تاريخ الصلاة',
    intention: 'نيّتك (بالعربية)',
    intentionPlaceholder: 'مثلًا: الزواج',
    chipsLabel: 'نيّات شائعة',
    result: 'السورة {n}: {name}',
    ayat: 'عدد الآيات: {n}',
    loading: 'جارٍ تحميل السورة…',
    loadError: 'تعذّر تحميل نص السورة. يُرجى المحاولة مرة أخرى.',
    attribution: 'نص القرآن: مشروع تنزيل (tanzil.net)، CC BY 3.0',
    attributionLink: 'tanzil.net',
  },
  ghalib: {
    title: 'الغالب والمغلوب',
    subtitle: '',
    description:
      'تمرين تاريخي لحساب الباقي الأبجدي ورد في المخطوطات التراثية، يُعرض للدراسة فقط — ولا يُستعمل أبدًا للتنبّؤ بالنتائج أو اتخاذ القرارات. وفي القرارات الحقيقية يُعتمد على الاستخارة والمشورة والأخذ بالأسباب.',
    matter: 'الأمر (بالعربية)',
    matterPlaceholder: 'مثلًا: العمل',
    matterType: 'نوع الأمر',
    types: { decision: 'قرار', business: 'تجارة', contest: 'منافسة أو رياضة', dispute: 'خصومة' },
    afterMaghrib: 'الوقت بعد المغرب (بدأ اليوم الإسلامي)',
    sideGhalib: 'غالب — مصطلح الجدول التراثي (للدراسة التاريخية فقط، وليس تنبّؤًا)',
    sideMaghlub: 'مغلوب — مصطلح الجدول التراثي (للدراسة التاريخية فقط، وليس تنبّؤًا)',
    resultNumber: 'النتيجة {n} من 30',
    headingFor: {
      decision: 'قرار',
      business: 'أمر تجاري',
      contest: 'منافسة أو رياضة',
      dispute: 'خصومة',
    },
  },
};

const UR: HisabStrings = {
  toolkit: 'کلاسیکی علمِ حساب کے مطالعے کے اوزار',
  hubIntro:
    'علمِ حساب کی روایت سے تین کلاسیکی حساب، اسرار کے اپنے ابجدی مجموعوں اور آپ کے منتخب کردہ حروف کے جدول (مشرقی یا مغربی) کے ساتھ۔ ہر نتیجے کے ساتھ ہر مرحلہ دکھایا جاتا ہے۔',
  disclaimer:
    'روایتی عددی طریقہ، صرف مطالعے اور غور و فکر کے لیے — یہ پیش گوئی یا شرعی حکم نہیں، غیب کا علم صرف اللہ کو ہے۔',
  leadIn: 'روایتی حساب کے مطابق…',
  plusBadge: 'اسرار پلس',
  open: 'کھولیں',
  backToToolkit: 'علمِ حساب کے مطالعے کے اوزار',
  yourName: 'آپ کا نام (عربی میں)',
  motherName: 'آپ کی والدہ کا نام (عربی میں)',
  calculate: 'حساب کریں',
  sample: 'نمونہ',
  sampleNote: 'نمونے کے ناموں محمد اور فاطمہ کے ساتھ جھلک۔',
  lockedTitle: 'اسرار پلس کا حصہ',
  lockedBody: 'اسرار پلس کے ساتھ آپ یہ حساب اپنے ناموں سے کر سکتے ہیں۔ مرحلہ وار حساب سب کے لیے مفت رہتا ہے۔',
  unlock: 'اسرار پلس دیکھیں',
  checking: 'آپ کا پلان دیکھا جا رہا ہے…',
  howCalculated: 'یہ نتیجہ کیسے نکالا گیا',
  showWorking: 'تفصیل دکھائیں',
  totalBeforeReduction: 'تخفیف سے پہلے کا مجموعہ',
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
    title: 'روایتی «اسمِ اعظم» حساب (ابجد)',
    subtitle: '',
    description:
      'روایتی ابجدی طریقے سے آپ کے اور والدہ کے نام کے مطابق اسمائے حسنیٰ میں سے ایک نام اور روایتی تعداد دکھاتا ہے۔ یہ صرف مطالعے اور ذاتی ذکر کی تجویز ہے؛ نہ یہ نسبت سنت سے ثابت ہے اور نہ یہ تعداد، اللہ کے تمام نام کسی بھی تعداد میں پڑھے جا سکتے ہیں۔',
    position: '99 میں سے اسم نمبر {n}',
    recitation: 'تعدادِ ذکر',
    recitationNote: 'اسم کی ابجدی قیمت × 55۔',
  },
  surah: {
    title: 'قرآن کی سورت کا روایتی ابجدی جوڑ',
    subtitle: 'قضائے حاجت',
    description:
      'روایتی ابجدی طریقے (نام، والدہ کا نام، ہجری دن اور نیت) سے ایک سورت منتخب کرتا ہے اور تلاوت کے لیے مکمل سورت دکھاتا ہے۔ یہ انتخاب صرف روایتی طریقہ ہے، سنت سے ثابت تخصیص یا ضمانت نہیں؛ پورا قرآن بابرکت ہے اور حاجات صرف اللہ کے حکم سے، سچی دعا اور تدبیر سے پوری ہوتی ہیں۔',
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
    subtitle: '',
    description:
      'کلاسیکی مخطوطات میں ملنے والا ایک تاریخی ابجدی باقی کا تمرینی حساب، جو صرف مطالعے کے لیے دکھایا گیا ہے — اسے کبھی نتائج کی پیش گوئی یا فیصلوں کے لیے استعمال نہ کریں۔ حقیقی فیصلوں کے لیے استخارہ، مشورے اور تدبیر پر بھروسہ کریں۔',
    matter: 'معاملہ (عربی میں)',
    matterPlaceholder: 'مثلاً: العمل',
    matterType: 'معاملے کی قسم',
    types: { decision: 'فیصلہ', business: 'کاروبار', contest: 'مقابلہ یا کھیل', dispute: 'تنازع' },
    afterMaghrib: 'مغرب کے بعد کا وقت ہے (اسلامی دن شروع ہو چکا ہے)',
    sideGhalib: 'غالب — روایتی جدول کی اصطلاح (صرف تاریخی مطالعے کے لیے، پیش گوئی نہیں)',
    sideMaghlub: 'مغلوب — روایتی جدول کی اصطلاح (صرف تاریخی مطالعے کے لیے، پیش گوئی نہیں)',
    resultNumber: '30 میں سے نتیجہ {n}',
    headingFor: {
      decision: 'فیصلہ',
      business: 'کاروبار',
      contest: 'مقابلہ یا کھیل',
      dispute: 'تنازع',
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
