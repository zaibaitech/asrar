# -*- coding: utf-8 -*-
"""
Native review of the Urdu (/ur) copy, Oct 2026: the reviewer's corrections
(56) and answers to the open questions, with how each was applied in the PR.
Rendered into docs/i18n/ur-review.md by build_review.py.

Sheet 2 (native review of the 2,336 AI-drafted strings, Oct 2026): per-string status
(reviewed-corrected / reviewed / reviewed-kept / reviewed-flagged, and the Batch 13/14
drafts) is in review_status.json next to this file.
"""

A = '✅ applied'

# (batch, string id, before, after, status)
CORRECTIONS = [
    # Batch 0: Qur'an / Divine Names
    ('0', 'Divine Names list, English label “Yā Wudd”', 'Yā Laṭīf (يا لطيف) · Yā Wudd (يا ودود)', 'Yā Laṭīf (يا لطيف) · Yā Wadūd (يا ودود)',
     A + ' (typo fixed in app/planetary-hours/PlanetaryHoursPage.tsx for EN and FR; the Urdu and Arabic catalog keys were updated to match the new English text).'),
    ('0', 'Burj table (burujData.json): all 12 rows', '6 rows vocalised, 6 bare', 'all 12 fully vocalised (يَا رَحْمٰنُ with dagger alif)',
     A + ' (display only: urDhikrDisplay() in urPages.ts; burujData.json, the calculator and EN/FR/AR unchanged)'),
    # Batch 1: Religious terms
    ('1', 'UR_POTD.rulers', 'نبی کریم ﷺ پر کثرت سے درود اور دعا کا دن ہے', 'نبی کریم ﷺ پر کثرت سے درود شریف پڑھنے اور دعا کا دن ہے', A + ' (+ glossary entry)'),
    ('1', 'catalog «Jumada al-Awwal»', 'جمادی الاول', 'جمادی الاولیٰ', A),
    ('1', 'catalog «Jumada al-Thani»', 'جمادی الثانی', 'جمادی الثانیہ', A),
    ('1', 'catalog «جيد (Jayyid)»', 'جيد', 'جیّد', A),
    ('1', 'catalog «ضعيف (Ḍaʿīf)»', 'ضعيف', 'ضعیف', A),
    ('1', 'catalog «O Most Subtle, Most Kind»', 'اے باریک بین، نہایت مہربان', 'اے لطیف، اے باریک بین و مہربان', A),
    ('1', 'catalog «O Most High, O Most Great»', 'اے سب سے بلند، اے سب سے عظیم', 'اے بلند و برتر، اے عظمت والے', A),
    ('1', "catalog «I understand — let's begin»", 'میں سمجھ گیا — شروع کریں', 'ٹھیک ہے، شروع کریں', A),
    ('1', 'catalog «All outcomes are determined by Allah alone (Qadr)»', 'ہر انجام کا فیصلہ صرف اللہ کی تقدیر سے ہوتا ہے۔', 'ہر نتیجہ اللہ ہی کی تقدیر سے ہے۔', A),
    # Batch 2: SEO
    ('2', '/ title', 'اسرار — ابجد، نام سے برج، ساعاتِ کواکب اور علم الاعداد اردو میں', 'اسرار — ابجد، نام سے برج، علم الاعداد اور ساعاتِ کواکب', A),
    ('2', '/ description', 'اسلامی روایت سے غور و فکر کے ٹولز: …', 'نام اور والدہ کے نام سے برج، ناموں کی مطابقت، ابجد، آج کی ساعاتِ کواکب اور اختیارات۔ …', A),
    ('2', '/name-and-mother-burj title', 'نام اور والدہ کے نام سے برج معلوم کریں: ابجد سے برج کا حساب', 'نام اور امی کے نام سے برج معلوم کریں (ابجد)', A),
    ('2', '/name-and-mother-burj description', 'اپنے نام اور امی (والدہ) کے نام کے ابجد اعداد سے …', 'اپنے اور امی کے نام کے ابجد اعداد سے برج معلوم کریں: …', A),
    ('2', '/compatibility description', 'علم الحروف کے “روحانی ربط” کے طریقے سے ابجد کے ذریعے …', 'ابجد اور علم الحروف کے “روحانی ربط” سے شادی، دوستی یا کام کے لیے …', A),
    ('2', '/abjad title', 'ابجد کیلکولیٹر: نام کے اعداد معلوم کریں (علم الاعداد)', 'ابجد کیلکولیٹر: نام کے اعداد معلوم کریں', A),
    ('2', '/abjad description', 'کسی بھی نام یا عربی عبارت کی ابجد (حسابِ جمل) قیمت …', 'کسی بھی نام یا عربی عبارت کے ابجد اعداد (حسابِ جمل) …', A),
    ('2', '/planetary-hours description', 'آج کے ساعات معلوم کریں: …', 'آج کی ساعاتِ کواکب: آپ کے شہر میں …', A + ' (also Q1)'),
    ('2', '/ikhtiyarat title', 'علمِ اختیارات: نکاح، سفر اور کاروبار کے لیے مناسب تاریخ کا انتخاب', 'نکاح، سفر اور کاروبار کے لیے مناسب تاریخ (اختیارات)', A + ' (also Q2)'),
    ('2', '/ikhtiyarat description', 'علمِ اختیارات کی روایت کے مطابق …', 'نکاح، سفر، نئے گھر میں منتقلی اور کاروبار کے لیے روایتی علمِ اختیارات کے مطابق …', A),
    # Batch 3A
    ('3A', 'catalog «Cutting ties»', 'تعلقات ختم کرنا', 'نقصان دہ معاملات یا شراکتیں ختم کرنا', A + ' (also Q4)'),
    ('3A', 'catalog «Seeking authority»', 'عہدے کی طلب', 'منصب اور ذمہ داری کے معاملات', A),
    ('3A', 'catalog planet-of-the-day intro', '…اس دن کی کیفیت کا رنگ متعین کرتا ہے', 'علم النجوم کی روایت میں ہفتے کے ہر دن کو ایک سیارے سے منسوب کیا جاتا ہے، اور اسی نسبت سے … اس دن کی کیفیت بیان کی جاتی ہے۔', A + ' (fuller Q5 wording)'),
    ('3A', 'catalog «Auspicious»', 'سعد', 'موافق', A),
    ('3A', 'catalog «Outlook» + Marriage/Friendship/Family/Work', 'منظرنامہ / شادی کا منظرنامہ…', 'پہلو / شادی کے پہلو، دوستی کے پہلو، خاندانی پہلو، کام کے پہلو', A),
    ('3A', 'catalog «Watch Out»', 'خبردار رہیں', 'احتیاط کے پہلو', A),
    ('3A', 'catalog «Most auspicious for important decisions»', 'اہم فیصلوں کے لیے سب سے موزوں', 'روایت میں اہم کاموں کے لیے موزوں سمجھا جاتا ہے', A),
    # Batch 3B
    ('3B', 'catalog «Air ♦ Neutral»', 'ہوا ♦ خنثیٰ', 'ہوا ♦ ممتزج', A),
    ('3B', 'catalog «No concern here — this factor looks neutral…»', '…یہ عنصر غیر جانبدار ہے۔', '…یہ عنصر معتدل ہے۔', A),
    ('3B', 'catalog re: «is neutral in» (both patterns)', '$1 برجِ $2 میں معتدل حالت میں ہے', '$1 برجِ $2 میں معتدل ہے', A),
    ('3B', 'catalog re: «is comfortable in» (both patterns)', '$1 برجِ $2 میں آرام کی حالت میں ہے', '$1 برجِ $2 میں موافق حالت میں ہے', A),
    ('3B', 'catalog «Moon Applying to Saturn/Mars (Hard Aspect)»', 'قمر کا زحل/مریخ سے سخت نظر کی طرف بڑھنا', 'قمر کا زحل/مریخ سے اتصال (سخت نظر)', A + ' (superseded 21 Oct 2026, sheet-3 spot-check: now «قمر کا زحل یا مریخ سے اتصال (تناؤ والی نسبت)»; «سخت نظر» removed catalog-wide)'),
    ('3B', 'catalog «Moon Applying to Venus or Jupiter»', 'قمر کا زہرہ یا مشتری کی طرف بڑھنا', 'قمر کا زہرہ یا مشتری سے اتصال', A),
    ('3B', 'catalog «Moon Separating from Benefics»', 'قمر کا سعد سیاروں سے جدا ہونا', 'قمر کا سعد سیاروں سے انصراف (جدا ہونا)', A),
    ('3B', 'catalog «Moon Void of Course»', 'قمر خالی السیر', 'قمر خالی السیر (کسی سیارے سے اتصال نہیں)', A + ' (Q6 gloss)'),
    ('3B', 'catalog «Via Combusta»', 'الطریقۃ المحترقۃ', 'الطریقۃ المحترقۃ (میزان و عقرب کا مخصوص حصہ)', A + ' (Q6 gloss)'),
    ('3B', 'catalog «Venus Dignified»', 'زہرہ قوت میں', 'زہرہ اپنی قوت میں', A),
    ('3B', 'catalog «Person to Person»', 'فرد سے فرد', 'دو افراد کا موازنہ', A),
    ('3B', 'catalog «Moment Alignment»', 'لمحے کی ہم آہنگی', 'اس وقت کی موافقت', A),
    ('3B', 'catalog «Live positions»', 'براہِ راست مقامات', 'سیاروں کے موجودہ مقامات', A),
    ('3B', 'catalog «Updated»', 'تازہ کاری', 'تازہ ترین', A),
    ('3B', 'catalog «Quick Tips»', 'فوری مشورے', 'مختصر مشورے', A),
    ('3B', 'catalog «Starts»', 'شروع', 'آغاز', A),
    ('3B', 'catalog «· Waxing Gibbous» / «· Waning Gibbous»', 'بڑھتا ہوا چاند / گھٹتا ہوا چاند', 'بڑھتا محدب چاند / گھٹتا محدب چاند', A + ' (native check still recommended)'),
    ('3B', 'catalog «Tropical» / «Sidereal»', 'ٹراپیکل / سائیڈریل', 'مداری (ٹراپیکل) / نجومی (سائیڈریل)', A + ' (native check still recommended)'),
    ('3B', 'UR_BURJ.dobNote', '(ٹراپیکل بروج)', '(مداری / ٹراپیکل بروج)', A),
    ('3B', 'UR_ABJAD.orders, faqs[1].a', '…دونوں ترتیبوں کو سپورٹ کرتا ہے… / …دونوں کو سپورٹ کرتا ہے…', '…دونوں ترتیبوں سے حساب کرتا ہے…', A),
    ('3B', 'UR_HOME.intro', '…اوقات کے روایتی اسلامی علوم کا ساتھی ہے۔', '…فلکی اوقات کے روایتی اسلامی علوم میں آپ کا رہنما ہے۔', A),
    ('3B', 'catalog «Avoid» / rating «اجتناب (Ijtanib)»', 'اجتناب کریں / اجتناب', 'اجتناب (both)', A),
    # Batch 3C
    ('3C', 'catalog «Best For» / «Best for»', 'کس کام کے لیے بہتر', 'موزوں کام', A),
    ('3C', 'ur.ts nav.calculator', 'حساب', 'کیلکولیٹر', A),
    ('3C', 'catalog «Type to search: Muhammad…» / «…Fatima…»', 'تلاش کے لیے لکھیں: Muhammad, Ali, Hassan...', 'تلاش کے لیے لکھیں: ⁦Muhammad, Ali, Hassan…⁩ (LRI…PDI)', A),
    ('3C', 'catalog «Get it on Google Play»', 'Google Play سے حاصل کریں', '⁦Google Play⁩ سے حاصل کریں (LRI…PDI)', A + ' (the only other catalog value mixing Latin and Urdu were the two search placeholders above)'),
    ('3C', 'catalog «Ḥadad Value»', 'حدد کی قیمت', 'عدد کی قیمت', A + ': the source confirms it is the count, burujData.json says “repeat Hadad times: your name + mother’s name”. Native check of the label still welcome.'),
    ('3C', 'UR_COMPAT.faqs[4].a', '…دعوت ہو سکتا ہے۔', '…دعوت ہو سکتی ہے۔', A),
    # Batch 4: wording after the Urdu-letter conversion
    ('4', 'UR_COMMON.spellingNote', 'نام اردو یا عربی املا میں لکھ سکتے ہیں۔ … ٹ، ڈ، ڑ اور ں کی ابجد میں کوئی قیمت نہیں …', 'آپ نام اردو یا عربی املا میں لکھ سکتے ہیں۔ … فاطمہ اور فاطمة کا عدد ایک ہی آتا ہے، اور علی اور علي کا بھی۔ ٹ، ڈ، ڑ، ں اور پ، چ، ژ، گ کی ابجد میں کوئی قیمت نہیں …', A),
    ('4', 'UR_COMMON.spellingNote rendering (/ur/abjad, /ur/compatibility, /ur/name-and-mother-burj)', 'Arabic ي ك ه ة فاطمة علي in the Nastaliq text', 'each in <span lang="ar" class="font-arabic"> (UrduSpellingNote)', A),
    ('4', 'UR_ABJAD.how', '…نام یا عبارت عربی حروف میں لکھیں…', '…نام یا عبارت اردو یا عربی حروف میں لکھیں…', A),
    ('4', 'UR_ABJAD.faqs[2].a', 'کیلکولیٹر میں اپنا نام عربی حروف میں لکھیں؛ …', 'کیلکولیٹر میں اپنا نام اردو یا عربی حروف میں لکھیں؛ …', A),
    ('4', 'catalog «Both names must be in Arabic script…»', 'درست تجزیے کے لیے دونوں نام عربی رسم الخط میں ہونے چاہییں', 'درست تجزیے کے لیے دونوں نام اردو یا عربی حروف میں لکھیں', A),
    ('4', 'docs Q7 note', 'old pre-change text', 'trimmed; status updated', A),
    ('4', 'code A: word-final ہ in اللہ', 'اللہ → اللة (same total, different elements)', 'اللہ / عبداللہ → الله / عبدالله', A + ' (approved by Mario)'),
    ('4', 'code C: پ چ ژ گ ٹ ڈ ڑ', 'uncounted', 'kept at 0 (Mario’s decision); the spelling note says so', A),
    # Batch 5: Abjad region wording and the last-letter sentence (Maghribi = the Maghreb from Morocco to Libya, al-Andalus, West Africa; Mashriqi = Egypt, the Middle East, Asia)
    ('5', 'catalog abjad system selector note (English source updated too)', 'مغربی (شمالی و مغربی افریقہ) · مشرقی (مشرقِ وسطیٰ اور ایشیا)', 'مغربی (مراکش تا لیبیا، اندلس اور مغربی افریقہ) · مشرقی (مصر، مشرقِ وسطیٰ اور برصغیر سمیت ایشیا)', A + '; English source is now “Maghribi (the Maghreb, al-Andalus & West Africa) · Mashriqi (Egypt, the Middle East & Asia)”'),
    ('5', 'UR_ABJAD.what', 'الف 1، ب 2، ج 3، اور اسی طرح ش 1000 تک، اس مغربی ترتیب میں جو یہاں پہلے سے منتخب ہے (مشرقی ترتیب میں، جو یہاں دستیاب بھی ہے، غ 1000 ہے)۔ … “حسابِ جمل”', 'الف 1، ب 2، ج 3، اور اسی طرح آخری حرف تک: یہاں پہلے سے منتخب مغربی ترتیب میں آخری حرف شین (ش) ہے جس کی قیمت 1000 ہے، جبکہ مشرقی ترتیب میں، جو یہاں بھی دستیاب ہے، غین (غ) کی قیمت 1000 ہے۔ … “حسابِ جُمَّل”', A),
    ('5', 'UR_COMPAT.faqs[1].a', 'آپ مغربی ترتیب (شمالی اور مغربی افریقہ) اور مشرقی ترتیب (مشرق، بشمول برصغیر) … جن ناموں میں ص، س، ش، ض، ظ یا غ جیسے حروف ہوں ان میں فرق ہو سکتا ہے۔', 'آپ مغربی ترتیب (مراکش تا لیبیا اور مغربی افریقہ) اور مشرقی ترتیب (مصر، عرب ممالک اور برصغیر) … جن ناموں میں ص، ض، س، ظ، غ یا ش میں سے کوئی حرف ہو ان کا مجموعہ مختلف آ سکتا ہے۔', A + '; English source updated to match'),
    ('5', 'UR_ABJAD.orders', '…اور مغربی ترتیب، جو شمالی اور مغربی افریقہ میں رائج ہے۔', '…اور مغربی ترتیب، جو مراکش سے لیبیا تک کے مغربِ عربی، تاریخی اندلس اور مغربی افریقہ میں رائج ہے۔', A + '; English source updated to match'),
    ('5', 'UR_BURJ.how[1]', 'ہر نام کو مغربی (شمالی افریقی) ترتیب کے حروف کی قیمتوں سے…', 'ہر نام کو مغربی ترتیب (مراکش و مغربی افریقہ) کے حروف کی قیمتوں سے…', A),
]

# Reviewer's answers to the 8 open questions and what was done.
ANSWERS = [
    ('آج کے ساعات', 'Change to the feminine آج کی ساعتیں / آج کی ساعاتِ کواکب.',
     A + ': /planetary-hours meta description and the first FAQ now read «آج کی ساعاتِ کواکب»; glossary updated.'),
    ('اختیارات', 'Keep, but plain language first in SEO titles; never alone as a nav label or button (use «بہترین تاریخیں»).',
     A + ': /ikhtiyarat title now leads with «نکاح، سفر اور کاروبار کے لیے مناسب تاریخ». The H1 stays «مناسب تاریخوں کا انتخاب (اختیارات)». Nav and buttons already use «بہترین تاریخیں»; no label uses اختیارات on its own.'),
    ('بدھ کی رات', 'Confirm the intended meaning in the source. Night before Wednesday → «شبِ بدھ (منگل کی شام)»; night after → «بدھ کی شام / رات (جمعرات کی شب)»; default «بدھ کی رات (مغرب کے بعد)».',
     A + ': the source data means the night before Wednesday (burujData.json: “Wednesday night (Saturn’s night), after Isha” and “Tuesday midnight (Wednesday night)”; the first night hour of Tuesday evening is Saturn’s). So «Wednesday night» → «شبِ بدھ (منگل کی شام)», per the reviewer’s rule for that meaning. Note the French data says “Mercredi soir”, which looks like the same ambiguity in French.'),
    ('تعلقات ختم کرنا', 'Change to «نقصان دہ معاملات یا شراکتیں ختم کرنا».', A),
    ('Planet-of-the-day intro', 'Do not make the planet the agent; use the fuller wording.', A + ' (fuller wording).'),
    ('Astro terms', 'محترق، تحت الشعاع، ہبوط، وبال، رجعت، شرف are understood. Gloss خالی السیر and الطریقۃ المحترقۃ; use اتصال / انصراف for Applying/Separating.', A),
    ('Urdu letters in Abjad', 'Recommends normalising ی→ي، ک→ك، ہ/ۃ→ه/ة (ے→ي) before counting, or until then an inline warning.',
     '✅ applied (approved by Mario, Oct 2026): src/lib/urduLetters.ts converts ی ے→ي, ک→ك, ھ ۂ→ه, ہ ۃ→ه (ة at the end of a word, so فاطمہ = فاطمة = 135) before every name/Abjad count (burj, compatibility, Abjad calculator, ʿilm al-ḥurūf). علی = 110, فاطمہ = 135, کریم = 270. ٹ ڈ ڑ ں and پ چ ژ گ have no value (0). Arabic input is untouched (src/lib/urduLetters.test.ts). The spelling note says so (batch 4 wording; Arabic letters in a Naskh span). Batch 4 decisions (Mario, Oct 2026): اللہ, also inside names (عبداللہ), → الله, so total (66) and elements match الله exactly; پ چ ژ گ ٹ ڈ ڑ ں stay at 0 (strict Arabic Abjad, no chronogram values); the hamza/ى rule and the differing letter tables, already on main, are fixed in a separate PR.'),
    ('English interpretive content', 'OK for a noindex phase 1 with UR_COMMON.toolUiNote; translate burj career texts and soul-connection meanings before indexing.',
     '✅ done for language: the section-5 and section-6 drafts were native-reviewed in sheets 2–4 (Oct 2026). Held religious items stay English (see “Still in English”). toolUiNote stays visible. Only /ur/abjad is indexable (PR #101).'),
]


# New strings added after the native review; not yet seen by the Language Reviewer.
# (where, English source, Urdu, note)
PENDING_REVIEW = [
    # Batch 5 reviewed the two strings that were pending here; see CORRECTIONS batch 5.
    # Sprint 1 (Dec 2026): reflection cards (shareCard.*) and saved family profiles (savedProfiles.*).
    # AI-drafted, not reviewed; keep here until the Language Reviewer (and, for wording about
    # religious practice, the scholar) has checked them.
    ("src/lib/i18n/ur.ts shareCard.cardLabel", "Reflection card", "غور و فکر کارڈ", "Sprint 1 (Dec 2026), AI draft: pending review"),
    ("src/lib/i18n/ur.ts shareCard.sendWhatsApp", "Send to WhatsApp", "واٹس ایپ پر بھیجیں", "Sprint 1 (Dec 2026), AI draft: pending review"),
    ("src/lib/i18n/ur.ts shareCard.shareImage", "Share image", "تصویر شیئر کریں", "Sprint 1 (Dec 2026), AI draft: pending review"),
    ("src/lib/i18n/ur.ts shareCard.saveImage", "Save image", "تصویر محفوظ کریں", "Sprint 1 (Dec 2026), AI draft: pending review"),
    ("src/lib/i18n/ur.ts shareCard.previewTitle", "Your reflection card", "آپ کا غور و فکر کارڈ", "Sprint 1 (Dec 2026), AI draft: pending review"),
    ("src/lib/i18n/ur.ts shareCard.previewAlt", "Preview of the reflection card", "غور و فکر کارڈ کا پیش منظر", "Sprint 1 (Dec 2026), AI draft: pending review"),
    ("src/lib/i18n/ur.ts shareCard.showFirstName", "Show my first name on the card", "کارڈ پر میرا پہلا نام دکھائیں", "Sprint 1 (Dec 2026), AI draft: pending review"),
    ("src/lib/i18n/ur.ts shareCard.privacyNote", "The card and its link never include your mother's name, birth date or location.", "کارڈ اور اس کے لنک میں آپ کی والدہ کا نام، تاریخِ پیدائش یا مقام کبھی شامل نہیں ہوتا۔", "Sprint 1 (Dec 2026), AI draft: pending review"),
    ("src/lib/i18n/ur.ts shareCard.preparing", "Preparing your card…", "کارڈ تیار ہو رہا ہے…", "Sprint 1 (Dec 2026), AI draft: pending review"),
    ("src/lib/i18n/ur.ts shareCard.error", "Could not create the image. Please try again.", "تصویر نہیں بن سکی۔ براہِ کرم دوبارہ کوشش کریں۔", "Sprint 1 (Dec 2026), AI draft: pending review"),
    ("src/lib/i18n/ur.ts shareCard.savedHint", "Image saved. Attach it in WhatsApp with the link.", "تصویر محفوظ ہو گئی۔ اسے لنک کے ساتھ واٹس ایپ میں منسلک کریں۔", "Sprint 1 (Dec 2026), AI draft: pending review"),
    ("src/lib/i18n/ur.ts shareCard.close", "Close", "بند کریں", "Sprint 1 (Dec 2026), AI draft: pending review"),
    ("src/lib/i18n/ur.ts shareCard.disclaimer", "For reflection, not prediction.", "غور و فکر کے لیے، پیش گوئی نہیں۔", "Sprint 1 (Dec 2026), AI draft: pending review"),
    ("src/lib/i18n/ur.ts shareCard.scanToTry", "Scan to try it", "آزمانے کے لیے اسکین کریں", "Sprint 1 (Dec 2026), AI draft: pending review"),
    ("src/lib/i18n/ur.ts shareCard.whatsappText", "A reflection from Asrār. Try it here:", "اسرار کی جانب سے غور و فکر۔ یہاں آزمائیں:", "Sprint 1: wording from Language Reviewer / Islamic Scholar fixes (Dec 2026)"),
    ("src/lib/i18n/ur.ts shareCard.elementLabel", "Element", "عنصر", "Sprint 1 (Dec 2026), AI draft: pending review"),
    ("src/lib/i18n/ur.ts shareCard.soulNumber", "Abjad comparison number {n}", "ابجدی موازنے کا عدد {n}", "Sprint 1: wording from Language Reviewer / Islamic Scholar fixes (Dec 2026)"),
    ("src/lib/i18n/ur.ts shareCard.mansionOf28", "Mansion {n} of 28", "28 میں سے منزل {n}", "Sprint 1 (Dec 2026), AI draft: pending review"),
    ("src/lib/i18n/ur.ts shareCard.tools.burj", "Burj of the Name", "نام کا برج", "Sprint 1 (Dec 2026), AI draft: pending review"),
    ("src/lib/i18n/ur.ts shareCard.tools.compatibility", "Name Comparison", "ناموں کا ابجدی موازنہ", "Sprint 1: wording from Language Reviewer / Islamic Scholar fixes (Dec 2026)"),
    ("src/lib/i18n/ur.ts shareCard.tools.planetOfTheDay", "Planet of the Day (Heritage)", "آج کا سیارہ (روایتی)", "Sprint 1: wording from Language Reviewer / Islamic Scholar fixes (Dec 2026)"),
    ("src/lib/i18n/ur.ts shareCard.tools.manazil", "Lunar Mansion of Today", "آج کی قمری منزل", "Sprint 1 (Dec 2026), AI draft: pending review"),
    ("src/lib/i18n/ur.ts savedProfiles.sectionTitle", "Saved profiles", "محفوظ پروفائلز", "Sprint 1 (Dec 2026), AI draft: pending review"),
    ("src/lib/i18n/ur.ts savedProfiles.sectionIntro", "Save yourself and family members so you do not have to retype names. Every calculation still works without an account.", "اپنی اور اہلِ خانہ کی معلومات محفوظ کریں تاکہ نام دوبارہ نہ لکھنے پڑیں۔ ہر حساب اکاؤنٹ کے بغیر بھی چلتا ہے۔", "Sprint 1 (Dec 2026), AI draft: pending review"),
    ("src/lib/i18n/ur.ts savedProfiles.saveThis", "Save this profile", "یہ پروفائل محفوظ کریں", "Sprint 1 (Dec 2026), AI draft: pending review"),
    ("src/lib/i18n/ur.ts savedProfiles.dialogTitle", "Save to my account", "میرے اکاؤنٹ میں محفوظ کریں", "Sprint 1 (Dec 2026), AI draft: pending review"),
    ("src/lib/i18n/ur.ts savedProfiles.whichPerson", "Which person?", "کون سا فرد؟", "Sprint 1 (Dec 2026), AI draft: pending review"),
    ("src/lib/i18n/ur.ts savedProfiles.person1", "First person", "پہلا فرد", "Sprint 1 (Dec 2026), AI draft: pending review"),
    ("src/lib/i18n/ur.ts savedProfiles.person2", "Second person", "دوسرا فرد", "Sprint 1 (Dec 2026), AI draft: pending review"),
    ("src/lib/i18n/ur.ts savedProfiles.label", "Label", "عنوان", "Sprint 1 (Dec 2026), AI draft: pending review"),
    ("src/lib/i18n/ur.ts savedProfiles.labelPlaceholder", "e.g. Mother, Spouse", "مثلاً والدہ، شریکِ حیات", "Sprint 1 (Dec 2026), AI draft: pending review"),
    ("src/lib/i18n/ur.ts savedProfiles.relationship", "Relationship", "تعلق", "Sprint 1: wording from Language Reviewer / Islamic Scholar fixes (Dec 2026)"),
    ("src/lib/i18n/ur.ts savedProfiles.personName", "Name", "نام", "Sprint 1 (Dec 2026), AI draft: pending review"),
    ("src/lib/i18n/ur.ts savedProfiles.motherName", "Mother's name", "والدہ کا نام", "Sprint 1 (Dec 2026), AI draft: pending review"),
    ("src/lib/i18n/ur.ts savedProfiles.dateOfBirth", "Date of birth", "تاریخِ پیدائش", "Sprint 1 (Dec 2026), AI draft: pending review"),
    ("src/lib/i18n/ur.ts savedProfiles.whatIsStored", "What is stored: only the label, name, mother's name and birth date shown here, linked to your account. Nothing else from the calculation is saved.", "کیا محفوظ ہوگا: صرف یہاں دکھایا گیا عنوان، نام، والدہ کا نام اور تاریخِ پیدائش، آپ کے اکاؤنٹ سے منسلک۔ حساب کی کوئی اور چیز محفوظ نہیں ہوتی۔", "Sprint 1 (Dec 2026), AI draft: pending review"),
    ("src/lib/i18n/ur.ts savedProfiles.consent", "I confirm I have permission to save this person's details in my Asrār account, and I can delete them at any time.", "میں تصدیق کرتا/کرتی ہوں کہ مجھے اس فرد کی معلومات اپنے اسرار اکاؤنٹ میں محفوظ کرنے کی اجازت ہے، اور میں انہیں کسی بھی وقت حذف کر سکتا/سکتی ہوں۔", "Sprint 1: wording from Language Reviewer / Islamic Scholar fixes (Dec 2026)"),
    ("src/lib/i18n/ur.ts savedProfiles.save", "Save", "محفوظ کریں", "Sprint 1 (Dec 2026), AI draft: pending review"),
    ("src/lib/i18n/ur.ts savedProfiles.saving", "Saving…", "محفوظ ہو رہا ہے…", "Sprint 1 (Dec 2026), AI draft: pending review"),
    ("src/lib/i18n/ur.ts savedProfiles.saved", "Saved to your account.", "آپ کے اکاؤنٹ میں محفوظ ہو گیا۔", "Sprint 1 (Dec 2026), AI draft: pending review"),
    ("src/lib/i18n/ur.ts savedProfiles.limitReached", "You have reached the free limit of 1 saved profile. Asrār Plus, coming soon, will allow up to 10.", "آپ مفت حد یعنی ایک محفوظ پروفائل تک پہنچ گئے ہیں۔ اسرار پلس جلد آ رہا ہے، جس میں 10 پروفائلز تک محفوظ کیے جا سکیں گے۔", "Sprint 1: wording from Language Reviewer / Islamic Scholar fixes (Dec 2026)"),
    ("src/lib/i18n/ur.ts savedProfiles.signInToSave", "Sign in to save profiles. Your calculation stays on this device.", "پروفائلز محفوظ کرنے کے لیے سائن ان کریں۔ آپ کا حساب اسی ڈیوائس پر رہتا ہے۔", "Sprint 1 (Dec 2026), AI draft: pending review"),
    ("src/lib/i18n/ur.ts savedProfiles.notConfigured", "Saving profiles is not available right now.", "پروفائلز محفوظ کرنا ابھی دستیاب نہیں۔", "Sprint 1 (Dec 2026), AI draft: pending review"),
    ("src/lib/i18n/ur.ts savedProfiles.empty", "No saved profiles yet.", "ابھی کوئی محفوظ پروفائل نہیں۔", "Sprint 1 (Dec 2026), AI draft: pending review"),
    ("src/lib/i18n/ur.ts savedProfiles.delete", "Delete", "حذف کریں", "Sprint 1 (Dec 2026), AI draft: pending review"),
    ("src/lib/i18n/ur.ts savedProfiles.deleteConfirm", "Delete this saved profile?", "یہ محفوظ پروفائل حذف کریں؟", "Sprint 1 (Dec 2026), AI draft: pending review"),
    ("src/lib/i18n/ur.ts savedProfiles.deleteAll", "Delete all", "سب حذف کریں", "Sprint 1 (Dec 2026), AI draft: pending review"),
    ("src/lib/i18n/ur.ts savedProfiles.deleteAllConfirm", "Delete all saved profiles? This cannot be undone.", "تمام محفوظ پروفائلز حذف کریں؟ یہ عمل واپس نہیں ہو سکتا۔", "Sprint 1 (Dec 2026), AI draft: pending review"),
    ("src/lib/i18n/ur.ts savedProfiles.exportJson", "Export (JSON)", "JSON میں ایکسپورٹ کریں", "Sprint 1: wording from Language Reviewer / Islamic Scholar fixes (Dec 2026)"),
    ("src/lib/i18n/ur.ts savedProfiles.usage", "{used} of {limit} used", "{limit} میں سے {used} استعمال شدہ", "Sprint 1 (Dec 2026), AI draft: pending review"),
    ("src/lib/i18n/ur.ts savedProfiles.error", "Something went wrong. Please try again.", "کچھ غلط ہو گیا۔ براہِ کرم دوبارہ کوشش کریں۔", "Sprint 1 (Dec 2026), AI draft: pending review"),
    ("src/lib/i18n/ur.ts savedProfiles.cancel", "Cancel", "منسوخ کریں", "Sprint 1 (Dec 2026), AI draft: pending review"),
    ("src/lib/i18n/ur.ts savedProfiles.relationships.self", "Me", "میں", "Sprint 1 (Dec 2026), AI draft: pending review"),
    ("src/lib/i18n/ur.ts savedProfiles.relationships.mother", "Mother", "والدہ", "Sprint 1 (Dec 2026), AI draft: pending review"),
    ("src/lib/i18n/ur.ts savedProfiles.relationships.father", "Father", "والد", "Sprint 1 (Dec 2026), AI draft: pending review"),
    ("src/lib/i18n/ur.ts savedProfiles.relationships.spouse", "Spouse", "شریکِ حیات", "Sprint 1 (Dec 2026), AI draft: pending review"),
    ("src/lib/i18n/ur.ts savedProfiles.relationships.child", "Child", "بیٹا یا بیٹی", "Sprint 1 (Dec 2026), AI draft: pending review"),
    ("src/lib/i18n/ur.ts savedProfiles.relationships.sibling", "Brother or sister", "بھائی یا بہن", "Sprint 1 (Dec 2026), AI draft: pending review"),
    ("src/lib/i18n/ur.ts savedProfiles.relationships.relative", "Relative", "رشتہ دار", "Sprint 1 (Dec 2026), AI draft: pending review"),
    ("src/lib/i18n/ur.ts savedProfiles.relationships.friend", "Friend", "دوست", "Sprint 1 (Dec 2026), AI draft: pending review"),
    ("src/lib/i18n/ur.ts savedProfiles.relationships.other", "Other", "دیگر", "Sprint 1 (Dec 2026), AI draft: pending review"),
]
