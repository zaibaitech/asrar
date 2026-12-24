/**
 * Paid text of the Name Comparison Dossier (PDF) ("Classical Abjad Name Comparison
 * & Reflection Dossier"). SERVER ONLY: imported by app/api/pdf/content
 * alone (a test checks that no client file imports it), so the paid wording
 * is not shipped in the site's JavaScript. The route sends it to the
 * browser only for a paid, not refunded order.
 *
 * Content rules: reflection, not prediction; no verdicts, no outcome
 * scores, no sun signs, no talismans / awfāq / ruqyah. Each number gets a
 * neutral virtue to reflect on (adapted from the `keyToSuccess` themes of
 * SOUL_CONNECTION_ARCHETYPES, never its marriage-context or severity text).
 *
 * EN and FR: reviewed by the Islamic Scholar, Dec 2026.
 * AR and UR: reviewed by the Language Reviewer and the Islamic Scholar, Dec 2026.
 */
import type { ElementKey } from './compute';

export type DossierLang = 'en' | 'fr' | 'ar' | 'ur';

export interface DossierPaidContent {
  theme: { title: string; body: string };
  elements: Record<ElementKey, { temperament: string; reflection: string }>;
  prompts: string[];
  reminder: { title: string; body: string };
}

type L = Record<DossierLang, string>;

const THEMES: Record<number, { title: L; body: L }> = {
  1: {
    title: { en: 'Renewal', fr: 'Le renouvellement', ar: 'التجدّد', ur: 'تجدید' },
    body: {
      en: 'This number is traditionally read through the theme of renewal: what begins easily is kept alive by care. Reflect together on the small, regular acts (gratitude, shared worship, charity given together) that keep a bond fresh.',
      fr: "Ce nombre est traditionnellement lu sous l'angle du renouvellement : ce qui commence facilement se garde vivant par le soin. Réfléchissez ensemble aux petits gestes réguliers (la gratitude, l'adoration partagée, l'aumône donnée ensemble) qui gardent un lien vivant.",
      ar: 'يُقرأ هذا العدد تقليديًا من باب التجدّد: ما يبدأ سهلًا تحفظه العناية الدائمة. تأمّلا معًا في الأعمال الصغيرة المنتظمة، كالشكر والعبادة المشتركة والصدقة معًا، التي تُبقي الرابطة حيّة.',
      ur: 'یہ عدد روایتی طور پر تجدید کے پہلو سے پڑھا جاتا ہے: جو آسانی سے شروع ہو، اسے مسلسل توجہ زندہ رکھتی ہے۔ مل کر ان چھوٹے، باقاعدہ کاموں پر غور کریں، جیسے شکر، مشترکہ عبادت اور مل کر صدقہ، جو تعلق کو تازہ رکھتے ہیں۔',
    },
  },
  2: {
    title: { en: 'Communication', fr: 'La communication', ar: 'حسن التواصل', ur: 'اچھی گفتگو' },
    body: {
      en: 'Traditionally read through cooperation and companionship. Reflect on how each of you speaks about difficult matters, how responsibility is shared, and how each keeps growing as a person within the bond.',
      fr: "Traditionnellement lu sous l'angle de la coopération et de la compagnie. Réfléchissez à la manière dont chacun parle des sujets difficiles, au partage des responsabilités, et à la façon dont chacun continue de grandir au sein du lien.",
      ar: 'يُقرأ تقليديًا من باب التعاون والصحبة. تأمّلا في طريقة حديث كلٍّ منكما عن الأمور الصعبة، وفي تقاسم المسؤولية، وفي نموّ كلٍّ منكما شخصيًا داخل هذه الرابطة.',
      ur: 'روایتی طور پر تعاون اور رفاقت کے پہلو سے پڑھا جاتا ہے۔ غور کریں کہ مشکل باتوں پر آپ میں سے ہر ایک کیسے بات کرتا ہے، ذمہ داری کیسے بانٹی جاتی ہے، اور اس تعلق میں ہر ایک کی ذاتی نشوونما کیسے جاری رہتی ہے۔',
    },
  },
  3: {
    title: { en: 'Patience (ṣabr)', fr: 'La patience (ṣabr)', ar: 'الصبر', ur: 'صبر' },
    body: {
      en: 'Traditionally read through patience and discipline. Reflect on how disagreements are handled, which routines bring calm, and whom you would turn to for wise counsel.',
      fr: "Traditionnellement lu sous l'angle de la patience et de la discipline. Réfléchissez à la manière de traverser les désaccords, aux habitudes qui apportent le calme, et aux personnes vers qui vous vous tourneriez pour un conseil sage.",
      ar: 'يُقرأ تقليديًا من باب الصبر والانضباط. تأمّلا في طريقة التعامل مع الخلاف، وفي العادات التي تجلب السكينة، وفي من تلجآن إليه طلبًا للنصح الحكيم.',
      ur: 'روایتی طور پر صبر اور نظم و ضبط کے پہلو سے پڑھا جاتا ہے۔ غور کریں کہ اختلاف کو کیسے سنبھالا جاتا ہے، کون سی عادتیں سکون لاتی ہیں، اور دانشمندانہ مشورے کے لیے آپ کس سے رجوع کریں گے۔',
    },
  },
  4: {
    title: { en: 'Care and wellbeing', fr: 'Le soin et le bien-être', ar: 'العناية والعافية', ur: 'خیال اور عافیت' },
    body: {
      en: "Traditionally read through care for wellbeing. Reflect on how each of you rests, how burdens are spoken about rather than carried silently, and how you look after one another's health.",
      fr: "Traditionnellement lu sous l'angle du soin porté au bien-être. Réfléchissez à la façon dont chacun se repose, dont les fardeaux sont dits plutôt que portés en silence, et dont vous prenez soin de la santé l'un de l'autre.",
      ar: 'يُقرأ تقليديًا من باب العناية بالعافية. تأمّلا في كيفية راحة كلٍّ منكما، وفي التصريح بالأعباء بدل حملها في صمت، وفي رعاية كلٍّ منكما لصحة الآخر.',
      ur: 'روایتی طور پر عافیت کے خیال کے پہلو سے پڑھا جاتا ہے۔ غور کریں کہ آپ میں سے ہر ایک کیسے آرام کرتا ہے، بوجھ خاموشی سے اٹھانے کے بجائے ان پر بات کیسے کی جاتی ہے، اور ایک دوسرے کی صحت کا خیال کیسے رکھا جاتا ہے۔',
    },
  },
  5: {
    title: { en: 'Gratitude (shukr)', fr: 'La gratitude (shukr)', ar: 'الشكر', ur: 'شکر' },
    body: {
      en: 'Traditionally read through gratitude. Reflect on the blessings you already see, how comfort can be shared with others, and how to stay mindful in times of ease.',
      fr: "Traditionnellement lu sous l'angle de la gratitude. Réfléchissez aux bienfaits que vous voyez déjà, à la manière de partager l'aisance avec d'autres, et de rester attentifs dans les moments faciles.",
      ar: 'يُقرأ تقليديًا من باب الشكر. تأمّلا في النعم التي تريانها الآن، وفي مشاركة الخير مع الآخرين، وفي البقاء على ذكرٍ ويقظة في أوقات اليسر.',
      ur: 'روایتی طور پر شکر کے پہلو سے پڑھا جاتا ہے۔ ان نعمتوں پر غور کریں جو آپ ابھی دیکھتے ہیں، آسائش کو دوسروں کے ساتھ کیسے بانٹا جائے، اور آسانی کے دنوں میں بھی یاد اور بیداری کیسے قائم رہے۔',
    },
  },
  6: {
    title: { en: 'Forgiveness', fr: 'Le pardon', ar: 'العفو', ur: 'معافی' },
    body: {
      en: 'Traditionally read through forgiveness and inner work. Reflect on how anger and pride are noticed and softened, how apologies are made, and the place of dhikr in calming the heart.',
      fr: "Traditionnellement lu sous l'angle du pardon et du travail sur soi. Réfléchissez à la manière de reconnaître et d'adoucir la colère et l'orgueil, de présenter des excuses, et à la place du dhikr pour apaiser le cœur.",
      ar: 'يُقرأ تقليديًا من باب العفو وتهذيب النفس. تأمّلا في كيفية التنبّه للغضب والكِبر وتليينهما، وفي طريقة الاعتذار، وفي أثر الذكر في تهدئة القلب.',
      ur: 'روایتی طور پر معافی اور اصلاحِ نفس کے پہلو سے پڑھا جاتا ہے۔ غور کریں کہ غصے اور تکبر کو کیسے پہچانا اور نرم کیا جائے، معذرت کیسے کی جائے، اور دل کو سکون دینے میں ذکر کا کیا مقام ہے۔',
    },
  },
  7: {
    title: { en: 'Humility', fr: "L'humilité", ar: 'التواضع', ur: 'عاجزی' },
    body: {
      en: "Traditionally read through humility and trust in Allah's timing. Reflect on shared values, how gratitude is expressed, and how effort continues even when things feel easy.",
      fr: "Traditionnellement lu sous l'angle de l'humilité et de la confiance dans le décret d'Allah. Réfléchissez aux valeurs partagées, à l'expression de la gratitude, et à l'effort qui continue même quand tout semble facile.",
      ar: 'يُقرأ تقليديًا من باب التواضع والثقة بتقدير الله. تأمّلا في القيم المشتركة، وفي التعبير عن الشكر، وفي مواصلة السعي حتى حين تبدو الأمور يسيرة.',
      ur: 'روایتی طور پر عاجزی اور اللہ کی تقدیر پر بھروسے کے پہلو سے پڑھا جاتا ہے۔ مشترکہ اقدار، شکر کے اظہار، اور آسانی کے وقت بھی کوشش جاری رکھنے پر غور کریں۔',
    },
  },
  8: {
    title: { en: 'Time and gentleness', fr: 'Le temps et la douceur', ar: 'الوقت واللين', ur: 'وقت اور نرمی' },
    body: {
      en: 'Traditionally read through patience over the long term. Reflect on giving understanding time to grow, gentle ways of speaking, and not judging too quickly.',
      fr: "Traditionnellement lu sous l'angle de la patience sur le long terme. Réfléchissez au temps à laisser à la compréhension pour grandir, aux paroles douces, et au fait de ne pas juger trop vite.",
      ar: 'يُقرأ تقليديًا من باب الصبر على المدى الطويل. تأمّلا في إعطاء التفاهم وقته لينمو، وفي لين الكلام، وفي عدم التعجّل في الحكم.',
      ur: 'روایتی طور پر طویل مدت کے صبر کے پہلو سے پڑھا جاتا ہے۔ غور کریں کہ باہمی سمجھ کو بڑھنے کا وقت دیا جائے، نرم لہجے میں بات کی جائے، اور جلد فیصلہ نہ کیا جائے۔',
    },
  },
  9: {
    title: { en: 'Counsel and duʿāʾ', fr: "Le conseil et l'invocation", ar: 'المشورة والدعاء', ur: 'مشورہ اور دعا' },
    body: {
      en: 'Traditionally read through seeking guidance. Reflect on whom you would ask for counsel and the place of duʿāʾ and charity in your decisions, and remember that mercy and free will remain: no number closes a door.',
      fr: "Traditionnellement lu sous l'angle de la recherche de guidance. Réfléchissez aux personnes que vous consulteriez et à la place de l'invocation (duʿāʾ) et de l'aumône dans vos décisions, et rappelez-vous que la miséricorde et le libre choix demeurent : aucun nombre ne ferme une porte.",
      ar: 'يُقرأ تقليديًا من باب طلب الهداية. تأمّلا في من تستشيرانه، وفي مكانة الدعاء والصدقة في قراراتكما، وتذكّرا أن الرحمة والاختيار باقيان: لا يُغلق عددٌ بابًا.',
      ur: 'روایتی طور پر رہنمائی طلب کرنے کے پہلو سے پڑھا جاتا ہے۔ غور کریں کہ آپ کس سے مشورہ کریں گے اور آپ کے فیصلوں میں دعا اور صدقے کا کیا مقام ہے، اور یاد رکھیں کہ رحمت اور اختیار باقی ہیں: کوئی عدد دروازہ بند نہیں کرتا۔',
    },
  },
};

const ELEMENTS: Record<ElementKey, { temperament: L; reflection: L }> = {
  fire: {
    temperament: {
      en: 'Fire: hot and dry (traditional temperament: choleric). A symbol of warmth, initiative and zeal.',
      fr: "Le Feu : chaud et sec (tempérament traditionnel : bilieux). Symbole de chaleur, d'initiative et d'ardeur.",
      ar: 'النار: حارّة يابسة (المزاج الصفراوي في الطب التقليدي). ترمز إلى الحرارة والمبادرة والحماسة.',
      ur: 'آگ: گرم اور خشک (روایتی مزاج: صفراوی)۔ حرارت، پہل اور جوش کی علامت۔',
    },
    reflection: {
      en: 'Where does this warmth help, and where might it need gentleness?',
      fr: 'Où cette chaleur aide-t-elle, et où demande-t-elle de la douceur ?',
      ar: 'أين تُعين هذه الحرارة، وأين تحتاج إلى لين؟',
      ur: 'یہ حرارت کہاں مدد دیتی ہے، اور کہاں نرمی چاہتی ہے؟',
    },
  },
  air: {
    temperament: {
      en: 'Air: hot and moist (sanguine). A symbol of movement, speech and connection.',
      fr: "L'Air : chaud et humide (sanguin). Symbole de mouvement, de parole et de lien.",
      ar: 'الهواء: حارّ رطب (المزاج الدموي). يرمز إلى الحركة والكلام والتواصل.',
      ur: 'ہوا: گرم اور تر (دموی)۔ حرکت، گفتگو اور رابطے کی علامت۔',
    },
    reflection: {
      en: 'How are thoughts and words shared, and is there also room for listening?',
      fr: "Comment les pensées et les mots sont-ils partagés, et reste-t-il de la place pour l'écoute ?",
      ar: 'كيف تُتبادل الأفكار والكلمات، وهل يبقى مكانٌ للإصغاء؟',
      ur: 'خیالات اور الفاظ کیسے بانٹے جاتے ہیں، اور کیا سننے کی گنجائش بھی ہے؟',
    },
  },
  water: {
    temperament: {
      en: 'Water: cold and moist (phlegmatic). A symbol of feeling, mercy and adaptability.',
      fr: "L'Eau : froide et humide (flegmatique). Symbole de sensibilité, de miséricorde et de souplesse.",
      ar: 'الماء: بارد رطب (المزاج البلغمي). يرمز إلى الشعور والرحمة والمرونة.',
      ur: 'پانی: سرد اور تر (بلغمی)۔ احساس، رحم اور لچک کی علامت۔',
    },
    reflection: {
      en: 'How are feelings expressed and received, and how is calm kept?',
      fr: 'Comment les sentiments sont-ils exprimés et accueillis, et comment le calme est-il préservé ?',
      ar: 'كيف يُعبَّر عن المشاعر وكيف تُستقبل، وكيف تُحفظ السكينة؟',
      ur: 'احساسات کیسے ظاہر اور قبول کیے جاتے ہیں، اور سکون کیسے قائم رہتا ہے؟',
    },
  },
  earth: {
    temperament: {
      en: 'Earth: cold and dry (melancholic). A symbol of steadiness, patience and care for detail.',
      fr: 'La Terre : froide et sèche (mélancolique). Symbole de stabilité, de patience et de soin du détail.',
      ar: 'التراب: بارد يابس (المزاج السوداوي). يرمز إلى الثبات والصبر والعناية بالتفاصيل.',
      ur: 'مٹی: سرد اور خشک (سوداوی)۔ ثابت قدمی، صبر اور تفصیل کے خیال کی علامت۔',
    },
    reflection: {
      en: 'What gives a sense of stability, and how is flexibility kept alongside it?',
      fr: "Qu'est-ce qui donne un sentiment de stabilité, et comment garder de la souplesse à côté ?",
      ar: 'ما الذي يمنح الإحساس بالاستقرار، وكيف تبقى المرونة إلى جانبه؟',
      ur: 'استحکام کا احساس کس چیز سے ملتا ہے، اور اس کے ساتھ لچک کیسے برقرار رہتی ہے؟',
    },
  },
};

const PROMPTS: L[] = [
  {
    en: 'What do each of you hope to build together in the years ahead, in this world and for the Hereafter?',
    fr: "Qu'espérez-vous chacun construire ensemble dans les années à venir, ici-bas et pour l'au-delà ?",
    ar: 'ما الذي يرجو كلٌّ منكما أن تبنياه معًا في السنوات المقبلة، في الدنيا وللآخرة؟',
    ur: 'آپ دونوں آنے والے برسوں میں، دنیا اور آخرت کے لیے، مل کر کیا بنانا چاہتے ہیں؟',
  },
  {
    en: 'How does each of you like to be spoken to when something is difficult?',
    fr: "Comment chacun de vous aime-t-il qu'on lui parle quand un sujet est difficile ?",
    ar: 'كيف يحبّ كلٌّ منكما أن يُخاطَب حين يكون الأمر صعبًا؟',
    ur: 'مشکل بات کے وقت آپ میں سے ہر ایک کس انداز میں مخاطب کیا جانا پسند کرتا ہے؟',
  },
  {
    en: 'What did you learn from your families about patience, forgiveness and generosity?',
    fr: "Qu'avez-vous appris de vos familles sur la patience, le pardon et la générosité ?",
    ar: 'ماذا تعلّمتما من أهلكما عن الصبر والعفو والكرم؟',
    ur: 'آپ نے اپنے گھر والوں سے صبر، معافی اور سخاوت کے بارے میں کیا سیکھا؟',
  },
  {
    en: 'How will you decide together about money, the home and the care of parents?',
    fr: "Comment déciderez-vous ensemble de l'argent, du foyer et du soin des parents ?",
    ar: 'كيف ستتخذان القرار معًا في شؤون المال والبيت ورعاية الوالدين؟',
    ur: 'پیسے، گھر اور والدین کی خدمت کے معاملات میں آپ مل کر فیصلہ کیسے کریں گے؟',
  },
  {
    en: 'Which acts of worship would you like to share, and how will you help each other keep them?',
    fr: "Quels actes d'adoration aimeriez-vous partager, et comment vous aiderez-vous à les garder ?",
    ar: 'أيّ العبادات تودّان أن تتشاركاها، وكيف يعين كلٌّ منكما الآخر على المداومة عليها؟',
    ur: 'کون سی عبادات آپ مل کر کرنا چاہیں گے، اور ان پر قائم رہنے میں ایک دوسرے کی مدد کیسے کریں گے؟',
  },
  {
    en: 'Whom do you both trust to give honest counsel, and when would you ask them?',
    fr: 'À qui faites-vous tous deux confiance pour un conseil sincère, et quand le consulteriez-vous ?',
    ar: 'مَن تثقان به معًا ليقدّم لكما نصحًا صادقًا، ومتى تستشيرانه؟',
    ur: 'آپ دونوں کس پر بھروسہ کرتے ہیں کہ وہ سچا مشورہ دے، اور آپ اس سے کب مشورہ کریں گے؟',
  },
];

const REMINDER: { title: L; body: L } = {
  title: { en: 'Before any decision', fr: 'Avant toute décision', ar: 'قبل أي قرار', ur: 'کسی بھی فیصلے سے پہلے' },
  body: {
    en: 'This dossier is a reflection from a classical tradition, not a decision. Before any important step, make dhikr, pray ṣalāt al-istikhāra, and seek mashwara (counsel) from your family and from knowledgeable, trustworthy people. Choose by dīn and character. Knowledge of the unseen belongs to Allah alone.',
    fr: "Ce dossier est une réflexion issue d'une tradition classique, pas une décision. Avant toute étape importante, faites du dhikr, priez la ṣalāt al-istikhāra et demandez conseil (mashwara) à votre famille et à des personnes savantes et dignes de confiance. Choisissez selon la religion et le caractère. La connaissance de l'invisible n'appartient qu'à Allah.",
    ar: 'هذا الملف تأمّلٌ من تراثٍ كلاسيكي، وليس قرارًا. قبل أي خطوة مهمة، أكثِرا من الذكر، وصلّيا صلاة الاستخارة، واطلبا المشورة من أهلكما ومن أهل العلم والثقة. والاختيار بالدين والخُلُق، وعلم الغيب عند الله وحده.',
    ur: 'یہ دستاویز ایک کلاسیکی روایت سے غور و فکر ہے، فیصلہ نہیں۔ کسی بھی اہم قدم سے پہلے ذکر کریں، نمازِ استخارہ پڑھیں، اور اپنے گھر والوں اور اہلِ علم و اعتماد سے مشورہ لیں۔ انتخاب دین اور اخلاق کی بنیاد پر کریں۔ غیب کا علم صرف اللہ کو ہے۔',
  },
};

/** The paid text for one language and one Abjad comparison number (1-9). */
export function getPaidContent(lang: DossierLang, n: number): DossierPaidContent {
  const theme = THEMES[n] ?? THEMES[9];
  const pick = (l: L) => l[lang];
  return {
    theme: { title: pick(theme.title), body: pick(theme.body) },
    elements: Object.fromEntries(
      (Object.keys(ELEMENTS) as ElementKey[]).map((k) => [k, { temperament: pick(ELEMENTS[k].temperament), reflection: pick(ELEMENTS[k].reflection) }]),
    ) as DossierPaidContent['elements'],
    prompts: PROMPTS.map(pick),
    reminder: { title: pick(REMINDER.title), body: pick(REMINDER.body) },
  };
}

/** Every paid string (tests: content rules in every language). */
export function allPaidStrings(): string[] {
  const out: string[] = [];
  const add = (l: L) => out.push(...Object.values(l));
  for (const t of Object.values(THEMES)) {
    add(t.title);
    add(t.body);
  }
  for (const e of Object.values(ELEMENTS)) {
    add(e.temperament);
    add(e.reflection);
  }
  PROMPTS.forEach(add);
  add(REMINDER.title);
  add(REMINDER.body);
  return out;
}
