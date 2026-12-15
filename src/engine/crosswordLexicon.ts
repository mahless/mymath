import type { CrosswordLexiconEntry } from './types';

export const ARABIC_CROSSWORD_ALPHABET = new Set<string>([
  'ا',
  'أ',
  'إ',
  'آ',
  'ب',
  'ت',
  'ث',
  'ج',
  'ح',
  'خ',
  'د',
  'ذ',
  'ر',
  'ز',
  'س',
  'ش',
  'ص',
  'ض',
  'ط',
  'ظ',
  'ع',
  'غ',
  'ف',
  'ق',
  'ك',
  'ل',
  'م',
  'ن',
  'ه',
  'ة',
  'و',
  'ي',
  'ى',
  'ء',
  'ئ',
  'ؤ',
]);

export const ARABIC_EQUIVALENT_CHAR_GROUPS: readonly (readonly string[])[] = [
  ['ا', 'أ', 'إ', 'آ'],
  ['ه', 'ة'],
  ['ي', 'ى'],
  ['ء', 'ئ', 'ؤ'],
];

const CHAR_TO_CANONICAL = new Map<string, string>();
for (const group of ARABIC_EQUIVALENT_CHAR_GROUPS) {
  const canonical = group[0];
  for (const ch of group) {
    CHAR_TO_CANONICAL.set(ch, canonical);
  }
}

export function normalizeArabicKeyboardChar(ch: string): string {
  return CHAR_TO_CANONICAL.get(ch) ?? ch;
}

export function areEquivalentArabicChars(a: string, b: string): boolean {
  if (a === b) return true;
  return normalizeArabicKeyboardChar(a) === normalizeArabicKeyboardChar(b);
}

/**
 * Resolves an entered Arabic letter against the cell's target solution letter.
 * If both belong to the same visual/orthographic group (e.g. ا ↔ أ/إ/آ, ه ↔ ة,
 * ي ↔ ى, ء ↔ ئ/ؤ), returns the exact solution character so it is counted as
 * correct and rendered in its proper Arabic form.
 */
export function resolveCrosswordCharForCell(
  inputChar: string,
  solutionChar: string | null
): string {
  if (solutionChar && areEquivalentArabicChars(inputChar, solutionChar)) {
    return solutionChar;
  }
  return inputChar;
}

type RawEntry = Omit<CrosswordLexiconEntry, 'length'>;

const RAW_CROSSWORD_ENTRIES: RawEntry[] = [
  // ==================== 3 LETTERS ====================
  // Nature & Astronomy
  {
    word: 'شمس',
    category: 'nature',
    tier: 'common',
    clues: [
      { text: 'النجم الذي يمد الأرض بالضوء والدفء', level: 1 },
      { text: 'جرم سماوي تشرق منه أشعة النهار', level: 2 },
    ],
  },
  {
    word: 'قمر',
    category: 'nature',
    tier: 'common',
    clues: [
      { text: 'الجرم السماوي الذي يدور حول الأرض ويضيء ليلًا', level: 1 },
      { text: 'تابع الأرض الطبيعي في الفضاء', level: 2 },
    ],
  },
  {
    word: 'نجم',
    category: 'nature',
    tier: 'common',
    clues: [
      { text: 'جرم سماوي مضيء بذاته يلمع في السماء ليلًا', level: 1 },
      { text: 'جسم فضائي ملتهب يشع نورًا وحرارة', level: 2 },
    ],
  },
  {
    word: 'بحر',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'مسطح مائي مالح أصغر من المحيط', level: 1 },
      { text: 'مجمع مياه مالحة تجري فيه السفن', level: 2 },
    ],
  },
  {
    word: 'نهر',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'مجرى مائي عذب طبيعي يصب في بحر أو بحيرة', level: 1 },
      { text: 'ماء عذب يجري بين ضفتين كالنيل ودجلة', level: 2 },
    ],
  },
  {
    word: 'جبل',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'كتلة صخرية مرتفعة من الأرض لها قمة بارزة', level: 1 },
      { text: 'تضريس أرضي شاهق الارتفاع', level: 2 },
    ],
  },
  {
    word: 'سهل',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'أرض منبسطة واسعة قليلة الارتفاع', level: 1 },
      { text: 'تضريس مستوٍ مناسب للزراعة وضد الصعب', level: 2 },
    ],
  },
  {
    word: 'وهد',
    category: 'geography',
    tier: 'advanced',
    clues: [
      { text: 'منخفض عميق من الأرض بين المرتفعات', level: 3 },
      { text: 'أرض منخفضة غائرة تحيط بها الهضاب', level: 2 },
    ],
  },
  {
    word: 'ريح',
    category: 'nature',
    tier: 'common',
    clues: [
      { text: 'حركة الهواء في الغلاف الجوي', level: 1 },
      { text: 'تيار هوائي طبيعي يحرك السحب والأشجار', level: 2 },
    ],
  },
  {
    word: 'مطر',
    category: 'nature',
    tier: 'common',
    clues: [
      { text: 'قطرات الماء المتساقطة من السحب نحو الأرض', level: 1 },
      { text: 'غيث ينزل من الغيوم فيروي التربة', level: 2 },
    ],
  },
  {
    word: 'ثلج',
    category: 'nature',
    tier: 'common',
    clues: [
      { text: 'بلورات مائية بيضاء متجمدة تتساقط شتاءً', level: 1 },
      { text: 'ماء متجمد يكسو قمم الجبال الباردة بالبياض', level: 2 },
    ],
  },
  {
    word: 'رعد',
    category: 'nature',
    tier: 'common',
    clues: [
      { text: 'الصوت القوي الذي يعقب وميض البرق في العاصفة', level: 1 },
      { text: 'دويّ سحابي ينتج عن تمدد الهواء أثناء البرق', level: 2 },
    ],
  },
  {
    word: 'برق',
    category: 'nature',
    tier: 'common',
    clues: [
      { text: 'وميض كهربائي لامع يظهر في السماء عند العواصف', level: 1 },
      { text: 'شرارة ضوئية سريعة تسبق سماع الرعد', level: 2 },
    ],
  },
  {
    word: 'ندى',
    category: 'nature',
    tier: 'common',
    clues: [
      { text: 'قطرات ماء رقيقة تتجمع على أوراق الشجر فجرًا', level: 1 },
      { text: 'رطوبة تتكثف على النباتات في الصباح الباكر', level: 2 },
    ],
  },
  {
    word: 'غيم',
    category: 'nature',
    tier: 'common',
    clues: [
      { text: 'سحاب متجمع في السماء يحمل بخار الماء', level: 1 },
      { text: 'تجمع مرئي من قطيرات الماء الدقيقة في الجو', level: 2 },
    ],
  },
  {
    word: 'فجر',
    category: 'nature',
    tier: 'common',
    clues: [
      { text: 'أول ضوء يلوح في الأفق قبل شروق الشمس', level: 1 },
      { text: 'بداية انقشاع ظلام الليل ووقت الصبح الأول', level: 2 },
    ],
  },
  {
    word: 'ليل',
    category: 'nature',
    tier: 'common',
    clues: [
      { text: 'الوقت الممتد من غروب الشمس حتى طلوع الفجر', level: 1 },
      { text: 'فترة الظلام والهدوء التي تعقب النهار', level: 2 },
    ],
  },
  {
    word: 'نور',
    category: 'nature',
    tier: 'common',
    clues: [
      { text: 'ضوء ساطع يكشف الأشياء وضد الظلام', level: 1 },
      { text: 'إشعاع يبدد العتمة ويساعد العين على الرؤية', level: 2 },
    ],
  },
  {
    word: 'أرض',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'الكوكب الثالث بعدًا عن الشمس وموطن البشر', level: 1 },
      { text: 'اليابسة التي نعيش ونمشي عليها', level: 2 },
    ],
  },
  {
    word: 'رمل',
    category: 'nature',
    tier: 'common',
    clues: [
      { text: 'حبيبات دقيقة من الصخور تغطي الصحاري والشواطئ', level: 1 },
      { text: 'فتات صخري ناعم تتكون منه الكثبان الصحراوية', level: 2 },
    ],
  },
  {
    word: 'صخر',
    category: 'nature',
    tier: 'common',
    clues: [
      { text: 'مادة طبيعية صلبة تتكون من معادن وتبني الجبال', level: 1 },
      { text: 'حجر قاسٍ يشكل القشرة الأرضية', level: 2 },
    ],
  },
  {
    word: 'نار',
    category: 'nature',
    tier: 'common',
    clues: [
      { text: 'لهب وحرارة ناتجان عن الاحتراق', level: 1 },
      { text: 'طاقة مشتعلة استعملها الإنسان للطهي والتدفئة', level: 2 },
    ],
  },
  {
    word: 'ماء',
    category: 'nature',
    tier: 'common',
    clues: [
      { text: 'سائل شفاف لا لون له ولا طعم وهو أساس الحياة', level: 1 },
      { text: 'مركب كيميائي يتكون من الهيدروجين والأكسجين', level: 2 },
    ],
  },
  // Animals & Plants (3 letters)
  {
    word: 'أسد',
    category: 'animals',
    tier: 'common',
    clues: [
      { text: 'حيوان مفترس ضخم يُلقب بملك الغابة', level: 1 },
      { text: 'أكبر السنوريات الأفريقية ويتميز الذكر بلبدة كثيفة', level: 2 },
    ],
  },
  {
    word: 'نمر',
    category: 'animals',
    tier: 'common',
    clues: [
      { text: 'حيوان مفترس رشيق يتميز بجلده المنقط أو المخطط', level: 1 },
      { text: 'مفترس من فصيلة السنوريات سريع الانقضاض', level: 2 },
    ],
  },
  {
    word: 'فهد',
    category: 'animals',
    tier: 'common',
    clues: [
      { text: 'أسرع حيوان بري على وجه الأرض', level: 1 },
      { text: 'مفترس مرقط تتجاوز سرعته مئة كيلومتر في الساعة', level: 2 },
    ],
  },
  {
    word: 'ذئب',
    category: 'animals',
    tier: 'common',
    clues: [
      { text: 'حيوان بري مفترس يعيش في قطعان ويعوي ليلًا', level: 1 },
      { text: 'سلف الكلاب البرية يعيش في الغابات والسهوب', level: 2 },
    ],
  },
  {
    word: 'ضبع',
    category: 'animals',
    tier: 'standard',
    clues: [
      { text: 'حيوان بري مفترس قوي الفكين ينشط ليلًا في البوادي والسافانا', level: 2 },
      { text: 'مفترس بري معروف بضحكته الصوتية وقدرته على تحطيم العظام', level: 3 },
    ],
  },
  {
    word: 'جمل',
    category: 'animals',
    tier: 'common',
    clues: [
      { text: 'حيوان صحراوي يتحمل العطش ويُلقب بسفينة الصحراء', level: 1 },
      { text: 'دابة ذات سنام تقطع الصحاري الطويلة', level: 2 },
    ],
  },
  {
    word: 'فيل',
    category: 'animals',
    tier: 'common',
    clues: [
      { text: 'أكبر حيوان بري معاصر وله خرطوم طويل', level: 1 },
      { text: 'ثديي ضخم يتميز بأنيابه العاجية وأذنيه الكبيرتين', level: 2 },
    ],
  },
  {
    word: 'صقر',
    category: 'animals',
    tier: 'common',
    clues: [
      { text: 'طائر جارح حاد البصر وسريع الانقضاض في الصيد', level: 1 },
      { text: 'طير اشتهر العرب بتدريبه على الصيد في البادية', level: 2 },
    ],
  },
  {
    word: 'نسر',
    category: 'animals',
    tier: 'common',
    clues: [
      { text: 'طائر جارح ضخم يحلق على ارتفاعات شاهقة', level: 1 },
      { text: 'طائر كاسر قوي الجناحين يرمز للشجاعة والشموخ', level: 2 },
    ],
  },
  {
    word: 'بوم',
    category: 'animals',
    tier: 'common',
    clues: [
      { text: 'طائر ليلي واسع العينين يدير رأسه بزاوية كبيرة', level: 1 },
      { text: 'طائر يصطاد القوارض في الظلام بصمت تام', level: 2 },
    ],
  },
  {
    word: 'بطة',
    category: 'animals',
    tier: 'common',
    clues: [
      { text: 'طائر مائي ذو منقار عريض يسبح في البحيرات', level: 1 },
      { text: 'طائر داجن يحسن السباحة والغوص في البرك', level: 2 },
    ],
  },
  {
    word: 'نحل',
    category: 'animals',
    tier: 'common',
    clues: [
      { text: 'حشرة منظمة تعيش في خلايا وتنتج العسل', level: 1 },
      { text: 'حشرة تنقل حبوب اللقاح بين الأزهار وتصنع الشمع', level: 2 },
    ],
  },
  {
    word: 'نمل',
    category: 'animals',
    tier: 'common',
    clues: [
      { text: 'حشرة صغيرة دؤوبة تعيش في مستعمرات تحت الأرض', level: 1 },
      { text: 'حشرة يضرب بها المثل في العمل الجماعي والادخار', level: 2 },
    ],
  },
  {
    word: 'سمك',
    category: 'animals',
    tier: 'common',
    clues: [
      { text: 'كائن فقاري مائي يتنفس بالخياشيم ويسبح بالزعانف', level: 1 },
      { text: 'حيوان بحري أو نهري يغطي جسمه القشور', level: 2 },
    ],
  },
  {
    word: 'حوت',
    category: 'animals',
    tier: 'common',
    clues: [
      { text: 'أضخم الكائنات الحية على الأرض وهو من الثدييات البحرية', level: 1 },
      { text: 'حيوان بحري عملاق يتنفس الهواء من فتحة أعلى رأسه', level: 2 },
    ],
  },
  {
    word: 'قرش',
    category: 'animals',
    tier: 'common',
    clues: [
      { text: 'سمك بحري مفترس ذو هيكل غضروفي وأسنان حادة', level: 1 },
      { text: 'مفترس بحري شهير بزعنفته الظهرية المثلثة', level: 2 },
    ],
  },
  {
    word: 'ورد',
    category: 'plants',
    tier: 'common',
    clues: [
      { text: 'زهر جميل الرائحة متعدد الألوان يُهدى في المناسبات', level: 1 },
      { text: 'نبات عطري تُستخرج منه العطور والماء العطري', level: 2 },
    ],
  },
  {
    word: 'نخل',
    category: 'plants',
    tier: 'common',
    clues: [
      { text: 'أشجار باسقة تشتهر في الواحات وتنتج التمر', level: 1 },
      { text: 'شجر صحراوي ساقه طويلة وأوراقه سعفية', level: 2 },
    ],
  },
  {
    word: 'تين',
    category: 'plants',
    tier: 'common',
    clues: [
      { text: 'فاكهة حلوة المذاق ذُكرت في القرآن مع الزيتون', level: 1 },
      { text: 'ثمر صيفي طري يؤكل طازجًا أو مجففًا', level: 2 },
    ],
  },
  {
    word: 'عنب',
    category: 'plants',
    tier: 'common',
    clues: [
      { text: 'فاكهة تنمو في عناقيد على شجرة الكرم', level: 1 },
      { text: 'ثمر يُجفف ليصبح زبيبًا أو يُعصر', level: 2 },
    ],
  },
  {
    word: 'موز',
    category: 'plants',
    tier: 'common',
    clues: [
      { text: 'فاكهة استوائية صفراء مقوسة الشكل غنية بالبوتاسيوم', level: 1 },
      { text: 'ثمرة طرية سهلة التقشير تنمو في سباطة', level: 2 },
    ],
  },
  {
    word: 'خوخ',
    category: 'plants',
    tier: 'common',
    clues: [
      { text: 'فاكهة صيفية ذات نواة صلبة وقشرة مخملية', level: 1 },
      { text: 'ثمرة لذيذة تنمو في البساتين المعتدلة', level: 2 },
    ],
  },
  {
    word: 'قمح',
    category: 'plants',
    tier: 'common',
    clues: [
      { text: 'محصول حبوب رئيسي يُطحن لصناعة الخبز', level: 1 },
      { text: 'سنابل ذهبية تمثل الغذاء الأساسي في العالم', level: 2 },
    ],
  },
  {
    word: 'ذرة',
    category: 'plants',
    tier: 'common',
    clues: [
      { text: 'نبات حبوب صفراء معروفة وتُصنع منه الفشار', level: 1 },
      { text: 'أصغر جزء يحمل خصائص العنصر أو محصول حبوب شهير', level: 2 },
    ],
  },
  {
    word: 'قطن',
    category: 'plants',
    tier: 'common',
    clues: [
      { text: 'نبات أبيض الألياف يُنسج منه أجود أنواع الملابس', level: 1 },
      { text: 'محصول صناعي يُلقب بالذهب الأبيض', level: 2 },
    ],
  },
  {
    word: 'تمر',
    category: 'plants',
    tier: 'common',
    clues: [
      { text: 'ثمر النخيل الناضج حلو المذاق وغني بالطاقة', level: 1 },
      { text: 'غذاء تقليدي عربي يُفطر عليه الصائمون', level: 2 },
    ],
  },
  {
    word: 'عسل',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'مادة غذائية حلوة ينتجها النحل من رحيق الأزهار', level: 1 },
      { text: 'رحيق مركز مخزن في أقراص شمعية', level: 2 },
    ],
  },
  {
    word: 'ملح',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'مركب بلوري يضاف للطعام لإبراز النكهة ويستخرج من البحار', level: 1 },
      { text: 'كلوريد الصوديوم المستخدم في المطبخ وحفظ الأطعمة', level: 2 },
    ],
  },
  {
    word: 'خبز',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'طعام أساسي يُصنع من الدقيق والماء ويُطهى في الفرن', level: 1 },
      { text: 'رغيف يومي يعد عماد المائدة العربية', level: 2 },
    ],
  },
  // Geography (3 letters)
  {
    word: 'مصر',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'دولة عربية تقع في شمال شرق أفريقيا وتشتهر بالأهرامات', level: 1 },
      { text: 'أرض الكنانة التي يجري فيها نهر النيل', level: 2 },
    ],
  },
  {
    word: 'نيل',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'أطول نهر في أفريقيا ويمر بالسودان ومصر', level: 1 },
      { text: 'نهر عظيم يصب في البحر الأبيض المتوسط', level: 2 },
    ],
  },
  {
    word: 'شام',
    category: 'geography',
    tier: 'standard',
    clues: [
      { text: 'اسم تاريخي يطلق على المنطقة التي تضم سوريا ولبنان والأردن وفلسطين', level: 2 },
      { text: 'أحد الأسماء الشهيرة لمدينة دمشق وبلادها', level: 3 },
    ],
  },
  {
    word: 'عدن',
    category: 'geography',
    tier: 'standard',
    clues: [
      { text: 'مدينة وميناء يمني شهير على خليج يحمل اسمها', level: 2 },
      { text: 'مدينة ساحلية عربية عند المدخل الجنوبي للبحر الأحمر', level: 3 },
    ],
  },
  {
    word: 'صين',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'دولة آسيوية كبرى تشتهر بسورها العظيم وعاصمتها بكين', level: 1 },
      { text: 'من أكثر دول العالم سكانًا وتنتج الحرير قديمًا', level: 2 },
    ],
  },
  {
    word: 'هند',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'دولة آسيوية شاسعة تشتهر بتاج محل وعاصمتها نيودلهي', level: 1 },
      { text: 'شبه قارة في جنوب آسيا مشهورة بالتوابل', level: 2 },
    ],
  },
  {
    word: 'فاس',
    category: 'geography',
    tier: 'standard',
    clues: [
      { text: 'مدينة مغربية عريقة تضم جامعة القرويين', level: 2 },
      { text: 'أقدم المدن الإمبراطورية في المغرب', level: 3 },
    ],
  },
  // Science, Body, Literature, Sports, General (3 letters)
  {
    word: 'عين',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'عضو الإبصار في الإنسان أو نبع ماء طبيعي', level: 1 },
      { text: 'حاسة البصر في الوجه أو الحرف الثامن عشر أبجديًا', level: 2 },
    ],
  },
  {
    word: 'أذن',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'عضو السمع والتوازن في رأس الإنسان', level: 1 },
      { text: 'العضو الذي يلتقط الموجات الصوتية', level: 2 },
    ],
  },
  {
    word: 'أنف',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'عضو الشم والتنفس في وسط الوجه', level: 1 },
      { text: 'بداية مجرى الهواء إلى الرئتين', level: 2 },
    ],
  },
  {
    word: 'قلب',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'العضو العضلي الذي يضخ الدم إلى أنحاء الجسم', level: 1 },
      { text: 'مركز الدورة الدموية في الصدر', level: 2 },
    ],
  },
  {
    word: 'عظم',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'نسيج صلب يشكل الهيكل الداعم لجسم الإنسان', level: 1 },
      { text: 'مكون رئيسي في العمود الفقري والأضلاع غني بالكالسيوم', level: 2 },
    ],
  },
  {
    word: 'عقل',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'قدرة الإنسان على التفكير والفهم والاستنتاج', level: 1 },
      { text: 'مناط الإدراك والحكمة في الإنسان', level: 2 },
    ],
  },
  {
    word: 'علم',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'المعرفة المنظمة أو الراية التي ترمز للدولة', level: 1 },
      { text: 'إدراك الحقائق بالبحث والتجربة، ونقيض الجهل', level: 2 },
    ],
  },
  {
    word: 'قلم',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'أداة للكتابة والرسم بالحبر أو الرصاص', level: 1 },
      { text: 'وسيلة تدوين الأفكار على الورق', level: 2 },
    ],
  },
  {
    word: 'ورق',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'صفائح رقيقة يُكتب عليها وتُصنع من لب الخشب', level: 1 },
      { text: 'المادة التي تتألف منها صفحات الكتب والدفاتر', level: 2 },
    ],
  },
  {
    word: 'حبر',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'سائل ملون يُستخدم في الأقلام والطابعات للكتابة', level: 1 },
      { text: 'مادة صبغية تملأ الخراطيش والأقلام', level: 2 },
    ],
  },
  {
    word: 'كتاب',
    category: 'literature',
    tier: 'common',
    clues: [
      { text: 'مجموعة أوراق مطبوعة ومجلدة تحوي نصوصًا أو معارف', level: 1 },
      { text: 'مصدر قراءة يضم فصولًا وصفحات بين غلافين', level: 2 },
    ],
  },
  {
    word: 'شعر',
    category: 'literature',
    tier: 'common',
    clues: [
      { text: 'كلام موزون ومقفى يعبر عن المشاعر والأفكار', level: 1 },
      { text: 'فن أدبي عربي أصيل يعتمد على الأبيات والقافية', level: 2 },
    ],
  },
  {
    word: 'نثر',
    category: 'literature',
    tier: 'standard',
    clues: [
      { text: 'الكلام الأدبي غير الملتزم بالوزن والقافية', level: 2 },
      { text: 'نوع كتابي يشمل المقالة والقصة والخطابة', level: 3 },
    ],
  },
  {
    word: 'أدب',
    category: 'literature',
    tier: 'common',
    clues: [
      { text: 'فن التعبير الجميل بالشعر والنثر، وحسن الخلق', level: 1 },
      { text: 'مجال إبداعي يشمل الرواية والشعر والمسرح', level: 2 },
    ],
  },
  {
    word: 'بيت',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'مسكن يأوي إليه الإنسان أو سطر من قصيدة شعرية', level: 1 },
      { text: 'منزل الأسرة أو وحدة البناء في القصيدة', level: 2 },
    ],
  },
  {
    word: 'باب',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'مدخل الغرفة أو المنزل الذي يُفتح ويُغلق', level: 1 },
      { text: 'ممر مغلق بمصراع للدخول والخروج', level: 2 },
    ],
  },
  {
    word: 'سقف',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'الجزء العلوي الذي يغطي الغرفة أو المبنى', level: 1 },
      { text: 'الحد الأعلى للحجرة ويحمي من المطر والشمس', level: 2 },
    ],
  },
  {
    word: 'قصر',
    category: 'history',
    tier: 'common',
    clues: [
      { text: 'بناء فخم واسع كان مقرًا للملوك والأمراء', level: 1 },
      { text: 'صرح معماري كبير ذو قاعات وحدائق فسيحة', level: 2 },
    ],
  },
  {
    word: 'سيف',
    category: 'history',
    tier: 'common',
    clues: [
      { text: 'سلاح أبيض طويل ذو نصل حاد استعمله الفرسان قديمًا', level: 1 },
      { text: 'أداة قتال تاريخية تُحفظ في غمد', level: 2 },
    ],
  },
  {
    word: 'رمح',
    category: 'history',
    tier: 'standard',
    clues: [
      { text: 'سلاح تاريخي طويل له سن حديدي مدبب في رأسه', level: 2 },
      { text: 'قناة خشبية ذات نصل تُرمى أو يُطعن بها قديمًا', level: 3 },
    ],
  },
  {
    word: 'درع',
    category: 'history',
    tier: 'common',
    clues: [
      { text: 'غطاء معدني أو جلدي يقي المقاتل من الضربات', level: 1 },
      { text: 'وقاية حربية أو جائزة تذكارية للتكريم', level: 2 },
    ],
  },
  {
    word: 'تاج',
    category: 'history',
    tier: 'common',
    clues: [
      { text: 'غطاء رأس مرصع يرتديه الملوك رمزًا للسلطة', level: 1 },
      { text: 'إكليل ملكي أو أعلى جزء في السن', level: 2 },
    ],
  },
  {
    word: 'ذهب',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'معدن ثمين أصفر اللون لا يصدأ ويُصنع منه الحلي', level: 1 },
      { text: 'فلز نفيس رمزه الكيميائي Au', level: 2 },
    ],
  },
  {
    word: 'نحاس',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'معدن أحمر اللون موصل جيد للكهرباء والحرارة', level: 1 },
      { text: 'فلز تُصنع منه الأسلاك الكهربائية وبعض الأواني', level: 2 },
    ],
  },
  {
    word: 'ماس',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'أصلب حجر كريم طبيعي يتكون من الكربون النقي', level: 1 },
      { text: 'جوهرة شفافة شديدة البريق والصلابة', level: 2 },
    ],
  },
  {
    word: 'لؤلؤ',
    category: 'nature',
    tier: 'standard',
    clues: [
      { text: 'درّ ثمين يتكون داخل أصداف المحار في أعماق البحار', level: 2 },
      { text: 'حبات بيضاء لامعة اشتهرت الخليج بصيدها قديمًا', level: 3 },
    ],
  },
  {
    word: 'فحم',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'مادة سوداء غنية بالكربون تُستعمل وقودًا', level: 1 },
      { text: 'بقايا خشب أو نباتات محترقة ببطء تنتج حرارة عالية', level: 2 },
    ],
  },
  {
    word: 'زيت',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'سائل دهني لا يمتزج بالماء يُعصر من الثمار أو البذور', level: 1 },
      { text: 'مادة دهنية نباتية أو معدنية تُستخدم في الطهي والتشحيم', level: 2 },
    ],
  },
  {
    word: 'كأس',
    category: 'sports',
    tier: 'common',
    clues: [
      { text: 'إناء للشرب أو جائزة يحصل عليها بطل البطولة', level: 1 },
      { text: 'جائزة كبرى تُرفع عند الفوز بالمسابقات الرياضية', level: 2 },
    ],
  },
  {
    word: 'كرة',
    category: 'sports',
    tier: 'common',
    clues: [
      { text: 'جسم مستدير يُلعب به في القدم والسلة والطائرة', level: 1 },
      { text: 'شكل هندسي دائري ثلاثي الأبعاد', level: 2 },
    ],
  },
  {
    word: 'هدف',
    category: 'sports',
    tier: 'common',
    clues: [
      { text: 'غاية يسعى إليها الإنسان، أو إصابة مرمى الخصم', level: 1 },
      { text: 'تسجيل نقطة بدخول الكرة في شباك المرمى', level: 2 },
    ],
  },
  {
    word: 'فوز',
    category: 'sports',
    tier: 'common',
    clues: [
      { text: 'تحقيق الانتصار والظفر في مباراة أو مسابقة', level: 1 },
      { text: 'نتيجة التفوق على المنافس وضد الخسارة', level: 2 },
    ],
  },
  {
    word: 'لعب',
    category: 'sports',
    tier: 'common',
    clues: [
      { text: 'نشاط ترفيهي أو رياضي يمارس للمتعة والمنافسة', level: 1 },
      { text: 'ممارسة الألعاب والتسلية', level: 2 },
    ],
  },
  {
    word: 'سبح',
    category: 'sports',
    tier: 'common',
    clues: [
      { text: 'تحرك في الماء باليدين والرجلين دون غرق', level: 1 },
      { text: 'مارس رياضة الطفو والحركة داخل الحوض المائي', level: 2 },
    ],
  },
  {
    word: 'جري',
    category: 'sports',
    tier: 'common',
    clues: [
      { text: 'عدو سريع بالقدمين أسرع من المشي', level: 1 },
      { text: 'رياضة الركض في المضمار أو الطريق', level: 2 },
    ],
  },
  {
    word: 'رمز',
    category: 'technology',
    tier: 'common',
    clues: [
      { text: 'إشارة أو علامة تدل على معنى أو كلمة مرور', level: 1 },
      { text: 'شفرة أو أيقونة تمثل فكرة أو أمرًا تقنيًا', level: 2 },
    ],
  },
  {
    word: 'ملف',
    category: 'technology',
    tier: 'common',
    clues: [
      { text: 'وحدة تخزين رقمية تحفظ بيانات أو مستندات على الحاسوب', level: 1 },
      { text: 'حافظة تجمع الأوراق أو البيانات المرتبطة', level: 2 },
    ],
  },
  {
    word: 'نسخ',
    category: 'technology',
    tier: 'common',
    clues: [
      { text: 'إنتاج صورة مطابقة لنص أو ملف دون نقله من مكانه', level: 1 },
      { text: 'أمر حاسوبي متكرر يقابله اللصق', level: 2 },
    ],
  },
  {
    word: 'حذف',
    category: 'technology',
    tier: 'common',
    clues: [
      { text: 'إزالة نص أو ملف من الجهاز أو المستند', level: 1 },
      { text: 'مسح وإسقاط شيء من السجل', level: 2 },
    ],
  },
  {
    word: 'ضبط',
    category: 'technology',
    tier: 'common',
    clues: [
      { text: 'تعديل الإعدادات بدقة لتعمل بالشكل المطلوب', level: 1 },
      { text: 'معايرة وتنظيم معايير الجهاز', level: 2 },
    ],
  },
  {
    word: 'بحث',
    category: 'technology',
    tier: 'common',
    clues: [
      { text: 'تقصّي المعلومات في الكتب أو محركات الإنترنت', level: 1 },
      { text: 'دراسة علمية منظمة أو استعلام عن كلمة في الشبكة', level: 2 },
    ],
  },
  {
    word: 'وقت',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'مقدار من الزمن يقاس بالساعات والدقائق', level: 1 },
      { text: 'عمر اللحظات المتعاقبة التي تقاس بالساعة', level: 2 },
    ],
  },
  {
    word: 'يوم',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'فترة زمنية مدتها أربع وعشرون ساعة', level: 1 },
      { text: 'مدة دوران الأرض دورة كاملة حول محورها', level: 2 },
    ],
  },
  {
    word: 'شهر',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'جزء من السنة يبلغ نحو ثلاثين يومًا', level: 1 },
      { text: 'وحدة تقويمية اثنا عشر منها تؤلف سنة', level: 2 },
    ],
  },
  {
    word: 'عام',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'سنة كاملة مدتها اثنا عشر شهرًا', level: 1 },
      { text: 'شامل ومشترك للجميع، وضد الخاص', level: 2 },
    ],
  },
  {
    word: 'أمل',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'تفاؤل ورجاء في تحقق الخير مستقبلًا', level: 1 },
      { text: 'شعور يدفع الإنسان للاستمرار وضد اليأس', level: 2 },
    ],
  },
  {
    word: 'صدق',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'مطابقة القول للواقع والحقيقة وضد الكذب', level: 1 },
      { text: 'قيمة أخلاقية رفيعة تعني الأمانة في الكلام', level: 2 },
    ],
  },
  {
    word: 'عدل',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'إعطاء كل ذي حق حقه وإنصاف المظلوم', level: 1 },
      { text: 'المساواة والإنصاف وضد الظلم', level: 2 },
    ],
  },
  {
    word: 'حلم',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'ما يراه النائم في منامه أو أمنية كبيرة يطمح إليها', level: 1 },
      { text: 'أناة وضبط نفس عند الغضب', level: 2 },
    ],
  },
  {
    word: 'صبر',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'تحمل الشدائد بهدوء وثبات دون جزع', level: 1 },
      { text: 'فضيلة نفسية تعين على الانتظار والمثابرة', level: 2 },
    ],
  },
  {
    word: 'كرم',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'جود وسخاء في العطاء وحسن الضيافة', level: 1 },
      { text: 'صفة عربية أصيلة نقيضها البخل', level: 2 },
    ],
  },
  {
    word: 'سفر',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'انتقال المرء من بلد إلى آخر أو كتاب كبير قديم', level: 1 },
      { text: 'الترحال عبر الطرق والمطارات', level: 2 },
    ],
  },
  {
    word: 'طير',
    category: 'animals',
    tier: 'common',
    clues: [
      { text: 'كائن ذو ريش وجناحين ومنقار يبيض ولا يلد', level: 1 },
      { text: 'مخلوق يحلق في السماء بأجنحته', level: 2 },
    ],
  },
  {
    word: 'بدر',
    category: 'nature',
    tier: 'common',
    clues: [
      { text: 'القمر عندما يكتمل استدارته في منتصف الشهر القمري', level: 1 },
      { text: 'طور القمر المكتمل ليلة الرابع عشر', level: 2 },
    ],
  },
  {
    word: 'شفق',
    category: 'nature',
    tier: 'standard',
    clues: [
      { text: 'حمرة تظهر في الأفق بعد غروب الشمس أو قبل شروقها', level: 2 },
      { text: 'ضوء برتقالي دافئ يلون السماء عند الغروب', level: 3 },
    ],
  },
  {
    word: 'أفق',
    category: 'nature',
    tier: 'common',
    clues: [
      { text: 'الخط الظاهري الذي يلتقي عنده نظرًا سطح الأرض بالسماء', level: 1 },
      { text: 'منتهى البصر بين السماء والبحر أو اليابسة', level: 2 },
    ],
  },

  // ==================== 4 LETTERS ====================
  // Geography & Capitals
  {
    word: 'تونس',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'دولة عربية في شمال أفريقيا وعاصمتها تحمل الاسم نفسه', level: 1 },
      { text: 'البلد العربي المعروف بالخضراء وتقع فيه القيروان', level: 2 },
    ],
  },
  {
    word: 'دمشق',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'عاصمة سوريا ومن أقدم المدن المأهولة في التاريخ', level: 1 },
      { text: 'مدينة عربية شهيرة بالجامع الأموي ونهر بردى', level: 2 },
    ],
  },
  {
    word: 'عمان',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'سلطنة عربية في شرق شبه الجزيرة أو عاصمة الأردن', level: 1 },
      { text: 'عاصمة أردنية مبنية على تلال أو دولة خليجية عاصمتها مسقط', level: 2 },
    ],
  },
  {
    word: 'مكة',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'أقدس مدن المسلمين وفيها المسجد الحرام والكعبة', level: 1 },
      { text: 'مدينة سعودية يتجه إليها الحجاج من كل أنحاء العالم', level: 2 },
    ],
  },
  {
    word: 'مسقط',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'عاصمة سلطنة عُمان وميناؤها الرئيسي', level: 1 },
      { text: 'مدينة خليجية تطل على بحر عُمان', level: 2 },
    ],
  },
  {
    word: 'صنعاء',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'عاصمة اليمن وتشتهر بعمارتها الطينية التاريخية', level: 1 },
      { text: 'مدينة يمنية مرتفعة من أقدم مدن الجزيرة العربية', level: 2 },
    ],
  },
  {
    word: 'بابل',
    category: 'history',
    tier: 'common',
    clues: [
      { text: 'حضارة قديمة في العراق اشتهرت بالحدائق المعلقة وشريعة حمورابي', level: 1 },
      { text: 'مدينة تاريخية عريقة على نهر الفرات', level: 2 },
    ],
  },
  {
    word: 'دجلة',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'نهر عظيم يمر عبر بغداد ويلتقي بالفرات في العراق', level: 1 },
      { text: 'أحد نهري بلاد الرافدين الشرقيين', level: 2 },
    ],
  },
  {
    word: 'بردى',
    category: 'geography',
    tier: 'standard',
    clues: [
      { text: 'النهر الشهير الذي يخترق مدينة دمشق ويسقي غوطتها', level: 2 },
      { text: 'نهر سوري ينبع من جبال لبنان الشرقية نحو دمشق', level: 3 },
    ],
  },
  {
    word: 'روما',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'عاصمة إيطاليا وتشتهر بمدرج الكولوسيوم', level: 1 },
      { text: 'المدينة الإيطالية الخالدة المقامة على سبع تلال', level: 2 },
    ],
  },
  {
    word: 'باريس',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'عاصمة فرنسا وتشتهر ببرج إيفل ومتحف اللوفر', level: 1 },
      { text: 'مدينة النور الأوروبية الواقعة على نهر السين', level: 2 },
    ],
  },
  {
    word: 'لندن',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'عاصمة المملكة المتحدة وتطل على نهر التايمز', level: 1 },
      { text: 'مدينة بريطانية مشهورة بساعة بيغ بن', level: 2 },
    ],
  },
  {
    word: 'طوكيو',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'عاصمة اليابان وأكبر مدنها الحديثة', level: 1 },
      { text: 'حاضرة آسيوية تقنية كبرى على جزيرة هونشو', level: 2 },
    ],
  },
  {
    word: 'سيناء',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'شبه جزيرة مصرية تقع بين خليجي السويس والعقبة', level: 1 },
      { text: 'أرض الفيروز في شمال شرق مصر وتربط آسيا بأفريقيا', level: 2 },
    ],
  },
  // Science & Space (4 letters)
  {
    word: 'كوكب',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'جرم سماوي معتم يدور حول نجم في مدار محدد', level: 1 },
      { text: 'جسم فضائي مثل المريخ وزحل والمشتري', level: 2 },
    ],
  },
  {
    word: 'زحل',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'الكوكب السادس في المجموعة الشمسية ويمتاز بحلقاته الواسعة', level: 1 },
      { text: 'عملاق غازي تحيط به حلقات من الجليد والصخور', level: 2 },
    ],
  },
  {
    word: 'عطارد',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'أقرب كواكب المجموعة الشمسية إلى الشمس وأصغرها', level: 1 },
      { text: 'كوكب صخري يدور حول الشمس في 88 يومًا فقط', level: 2 },
    ],
  },
  {
    word: 'مجرة',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'تجمع هائل من مليارات النجوم والغبار الكوني كدرب التبانة', level: 1 },
      { text: 'منظومة كونية عملاقة تضم شمسنا ومجموعات نجمية', level: 2 },
    ],
  },
  {
    word: 'فضاء',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'الفراغ الكوني الشاسع خارج الغلاف الجوي للأرض', level: 1 },
      { text: 'المجال الذي تسبح فيه الكواكب والنجوم والمركبات المدارية', level: 2 },
    ],
  },
  {
    word: 'ضغط',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'القوة المؤثرة عموديًا على وحدة المساحة', level: 1 },
      { text: 'كمية فيزيائية تُقاس بالباسكال أو البار', level: 2 },
    ],
  },
  {
    word: 'طاقة',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'القدرة على بذل شغل وتتحول من صورة لأخرى', level: 1 },
      { text: 'قوة محركة قد تكون شمسية أو كهربائية أو حرارية', level: 2 },
    ],
  },
  {
    word: 'حرارة',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'صورة من الطاقة تنتقل من الجسم الساخن إلى البارد', level: 1 },
      { text: 'تأثير فيزيائي يُقاس بالدرجة المئوية أو الكلفن', level: 2 },
    ],
  },
  {
    word: 'حديد',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'معدن صلب رمادي ينجذب للمغناطيس ويُصنع منه الفولاذ', level: 1 },
      { text: 'عنصر كيميائي رمزه Fe يدخل في صناعة البناء والهيموغلوبين', level: 2 },
    ],
  },
  {
    word: 'فضة',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'معدن أبيض لامع ثمين يلي الذهب في الشهرة', level: 1 },
      { text: 'فلز نفيس عالي التوصيل الكهربائي رمزه Ag', level: 2 },
    ],
  },
  {
    word: 'زجاج',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'مادة صلبة شفافة تُصنع من صهر الرمل السيليسي', level: 1 },
      { text: 'مادة تُستخدم في صناعة النوافذ والمرايا والأكواب', level: 2 },
    ],
  },
  {
    word: 'زئبق',
    category: 'science',
    tier: 'standard',
    clues: [
      { text: 'المعدن السائل الوحيد في درجة حرارة الغرفة ويستخدم في موازين الحرارة', level: 2 },
      { text: 'عنصر فلزي فضي ثقيل رمزه الكيميائي Hg', level: 3 },
    ],
  },
  {
    word: 'عدسة',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'قطعة شفافة تكسر الضوء وتُستخدم في النظارات والكاميرات', level: 1 },
      { text: 'عنصر بصري محدب أو مقعر يركز الأشعة الضوئية', level: 2 },
    ],
  },
  {
    word: 'مختبر',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'مكان مجهز لإجراء التجارب العلمية والتحاليل', level: 1 },
      { text: 'معمل يحتوي على مجاهر وأنابيب اختبار', level: 2 },
    ],
  },
  {
    word: 'مجهر',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'جهاز بصري يكبر الكائنات والخلايا الدقيقة التي لا تُرى بالعين', level: 1 },
      { text: 'أداة علمية أساسية في دراسة الميكروبات والأنسجة', level: 2 },
    ],
  },
  {
    word: 'خلية',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'أصغر وحدة بنائية ووظيفية في جسم الكائن الحي', level: 1 },
      { text: 'وحدة الحياة الأساسية أو مسكن النحل السداسي', level: 2 },
    ],
  },
  {
    word: 'دماغ',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'العضو الرئيسي للجهاز العصبي داخل الجمجمة', level: 1 },
      { text: 'مركز التحكم في التفكير والذاكرة والحركة', level: 2 },
    ],
  },
  {
    word: 'رئة',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'عضو التنفس الأساسي الذي يزود الدم بالأكسجين', level: 1 },
      { text: 'أحد عضوي القفص الصدري المسؤولين عن الشهيق والزفير', level: 2 },
    ],
  },
  {
    word: 'كبد',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'أكبر غدة في جسم الإنسان ينقي الدم وينتج الصفراء', level: 1 },
      { text: 'عضو حيوي في البطن يخزن الغلايكوجين ويزيل السموم', level: 2 },
    ],
  },
  {
    word: 'معدة',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'عضو عضلي في الجهاز الهضمي يفرز الأحماض لهضم الطعام', level: 1 },
      { text: 'كيس هضمي يستقبل الغذاء من المريء', level: 2 },
    ],
  },
  {
    word: 'شريان',
    category: 'science',
    tier: 'standard',
    clues: [
      { text: 'وعاء دموي ينقل الدم من القلب إلى أنحاء الجسم', level: 2 },
      { text: 'مجرى دموي نابض يحمل عادة دمًا مؤكسجًا', level: 3 },
    ],
  },
  {
    word: 'وريد',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'وعاء دموي يعيد الدم من أعضاء الجسم نحو القلب', level: 1 },
      { text: 'أحد أنواع الأوعية الدموية المزودة بصمامات', level: 2 },
    ],
  },
  // Animals & Plants (4 letters)
  {
    word: 'غزال',
    category: 'animals',
    tier: 'common',
    clues: [
      { text: 'حيوان عشبي رشيق وسريع الجري يتميز بجمال عينيه', level: 1 },
      { text: 'ظبي صحراوي سريع العدْو ذو قرنين مقوسين', level: 2 },
    ],
  },
  {
    word: 'زرافة',
    category: 'animals',
    tier: 'common',
    clues: [
      { text: 'أطول حيوان بري في العالم وتتميز برقبتها الطويلة', level: 1 },
      { text: 'حيوان أفريقي مرقط يتغذى على أوراق الأشجار العالية', level: 2 },
    ],
  },
  {
    word: 'حصان',
    category: 'animals',
    tier: 'common',
    clues: [
      { text: 'حيوان أصيل سريع العدو استُخدم في الركوب والسباقات', level: 1 },
      { text: 'جواد عربي شهير بالوفاء والسرعة', level: 2 },
    ],
  },
  {
    word: 'ثعلب',
    category: 'animals',
    tier: 'common',
    clues: [
      { text: 'حيوان بري ذو ذيل كثيف يضرب به المثل في المكر', level: 1 },
      { text: 'من فصيلة الكلبيات صغير الحجم وماكر في الصيد', level: 2 },
    ],
  },
  {
    word: 'قنفذ',
    category: 'animals',
    tier: 'common',
    clues: [
      { text: 'حيوان صغير يغطي ظهره أشواك حادة ويتكور عند الخطر', level: 1 },
      { text: 'ثديي شائك ينشط ليلًا للبحث عن الحشرات', level: 2 },
    ],
  },
  {
    word: 'أرنب',
    category: 'animals',
    tier: 'common',
    clues: [
      { text: 'حيوان لطيف طويل الأذنين سريع القفز يحب الجزر', level: 1 },
      { text: 'ثديي صغير ذو ذيل قصير وفراء ناعم', level: 2 },
    ],
  },
  {
    word: 'ضفدع',
    category: 'animals',
    tier: 'common',
    clues: [
      { text: 'كائن برمائي يقفز على اليابسة ويسبح في الماء وينقّ', level: 1 },
      { text: 'حيوان ذو جلد رطب يتنفس في صغره بالخياشيم', level: 2 },
    ],
  },
  {
    word: 'تمساح',
    category: 'animals',
    tier: 'common',
    clues: [
      { text: 'زاحف مائي ضخم ذو فك قوي وجلد حرشفي صلب', level: 1 },
      { text: 'مفترس نهري قديم البقاء يعيش في الأنهار الاستوائية', level: 2 },
    ],
  },
  {
    word: 'حمام',
    category: 'animals',
    tier: 'common',
    clues: [
      { text: 'طائر أليف اشتهر بنقل الرسائل قديمًا ويرمز للسلام', level: 1 },
      { text: 'طير هديله معروف في الساحات والمدن', level: 2 },
    ],
  },
  {
    word: 'هدهد',
    category: 'animals',
    tier: 'common',
    clues: [
      { text: 'طائر ملون على رأسه تاج من الريش وذُكر في قصة سليمان', level: 1 },
      { text: 'طائر مميز بعرفه الريشي ومنقاره الطويل الرفيع', level: 2 },
    ],
  },
  {
    word: 'بلبل',
    category: 'animals',
    tier: 'common',
    clues: [
      { text: 'طائر صغير مغرد مشهور بعذوبة صوته في البساتين', level: 1 },
      { text: 'عصفور ذو شدو رخيم يظهر في الحدائق العربية', level: 2 },
    ],
  },
  {
    word: 'غراب',
    category: 'animals',
    tier: 'common',
    clues: [
      { text: 'طائر ذكي أسود الريش يُعرف بصوته النعاق', level: 1 },
      { text: 'طائر داكن اللون ذكر في القرآن وهو يعلم الدفن', level: 2 },
    ],
  },
  {
    word: 'نعام',
    category: 'animals',
    tier: 'common',
    clues: [
      { text: 'أكبر طائر حي في العالم لا يطير لكنه سريع الجري', level: 1 },
      { text: 'طائر ضخم طويل الساقين والعنق يضع أكبر بيضة', level: 2 },
    ],
  },
  {
    word: 'فراش',
    category: 'animals',
    tier: 'common',
    clues: [
      { text: 'حشرات جميلة ذات أجنحة ملونة تتنقل بين الأزهار', level: 1 },
      { text: 'ما يبسط للنوم عليه، أو جمع حشرة رشيقة الأجنحة', level: 2 },
    ],
  },
  {
    word: 'شجرة',
    category: 'plants',
    tier: 'common',
    clues: [
      { text: 'نبات معمر ذو ساق خشبية وأغصان وأوراق', level: 1 },
      { text: 'كائن نباتي يعطي الظل والثمار والأكسجين', level: 2 },
    ],
  },
  {
    word: 'زهرة',
    category: 'plants',
    tier: 'common',
    clues: [
      { text: 'الجزء الملون العطري من النبات الذي يتحول إلى ثمرة', level: 1 },
      { text: 'نورة نباتية جميلة البتلات تجذب النحل', level: 2 },
    ],
  },
  {
    word: 'نبات',
    category: 'plants',
    tier: 'common',
    clues: [
      { text: 'كائن حي يصنع غذاءه بنفسه بعملية البناء الضوئي', level: 1 },
      { text: 'كل ما ينبت من الأرض من عشب وشجر', level: 2 },
    ],
  },
  {
    word: 'بذرة',
    category: 'plants',
    tier: 'common',
    clues: [
      { text: 'حبة صغيرة تنمو داخل الثمرة وتنبت لتصبح نباتًا جديدًا', level: 1 },
      { text: 'أصل النبتة الذي يُغرس في التربة للإنبات', level: 2 },
    ],
  },
  {
    word: 'غصن',
    category: 'plants',
    tier: 'common',
    clues: [
      { text: 'فرع يتشعب من جذع الشجرة يحمل الأوراق والثمار', level: 1 },
      { text: 'شعبة خشبية تتدلى من تاج الشجرة', level: 2 },
    ],
  },
  {
    word: 'تفاح',
    category: 'plants',
    tier: 'common',
    clues: [
      { text: 'فاكهة مستديرة حمراء أو خضراء ترتبط بقصة جاذبية نيوتن', level: 1 },
      { text: 'ثمرة مقرمشة شهيرة تنمو في المناطق المعتدلة', level: 2 },
    ],
  },
  {
    word: 'رمان',
    category: 'plants',
    tier: 'common',
    clues: [
      { text: 'فاكهة كروية قشرتها سميكة بداخلها حبات حمراء ياقوتية', level: 1 },
      { text: 'ثمر لذيذ يفصل بذوره أغشية بيضاء', level: 2 },
    ],
  },
  {
    word: 'بطيخ',
    category: 'plants',
    tier: 'common',
    clues: [
      { text: 'فاكهة صيفية كبيرة خضراء القشرة وحمراء اللب غنية بالماء', level: 1 },
      { text: 'ثمر منعش يُقطع شرائح في فصل الصيف', level: 2 },
    ],
  },
  {
    word: 'أرز',
    category: 'plants',
    tier: 'common',
    clues: [
      { text: 'أحد أهم محاصيل الحبوب البيضاء في العالم أو شجر لبناني شهير', level: 1 },
      { text: 'شجر معمر شعار علم لبنان أو حبوب تُزرع في حقول مغمورة بالماء', level: 2 },
    ],
  },
  {
    word: 'نعناع',
    category: 'plants',
    tier: 'common',
    clues: [
      { text: 'نبات عشبي أخضر عطري منعش يُضاف للشاي', level: 1 },
      { text: 'عشبة طبية عطرية رائحتها نفاذة ومهدئة', level: 2 },
    ],
  },
  {
    word: 'ريحان',
    category: 'plants',
    tier: 'common',
    clues: [
      { text: 'نبات عطري طيب الرائحة يُزرع في الحدائق ويُستخدم في الطهي', level: 1 },
      { text: 'نبتة خضراء عطرة ذُكرت في القرآن الكريم', level: 2 },
    ],
  },
  // Nature, Weather & Culture (4 letters)
  {
    word: 'سماء',
    category: 'nature',
    tier: 'common',
    clues: [
      { text: 'الفضاء الأزرق المرتفع فوق الأرض وتسبح فيه السحب', level: 1 },
      { text: 'كل ما علا فوقنا وامتد فيه البصر نهارًا وليلًا', level: 2 },
    ],
  },
  {
    word: 'سحاب',
    category: 'nature',
    tier: 'common',
    clues: [
      { text: 'كتل بيضاء أو رمادية من بخار الماء المتكثف في الجو', level: 1 },
      { text: 'تشكيلات هوائية عالية تجلب المطر', level: 2 },
    ],
  },
  {
    word: 'ضباب',
    category: 'nature',
    tier: 'common',
    clues: [
      { text: 'سحاب منخفض يلامس سطح الأرض ويقلل مدى الرؤية', level: 1 },
      { text: 'ظاهرة جوية صباحية تحجب الطرقات بغلالة بيضاء', level: 2 },
    ],
  },
  {
    word: 'شتاء',
    category: 'nature',
    tier: 'common',
    clues: [
      { text: 'أبرد فصول السنة الأربعة وتكثر فيه الأمطار', level: 1 },
      { text: 'الموسم الذي يلي الخريف ويسبق الربيع', level: 2 },
    ],
  },
  {
    word: 'ربيع',
    category: 'nature',
    tier: 'common',
    clues: [
      { text: 'فصل الاعتدال وتفتح الأزهار واخضرار الأرض', level: 1 },
      { text: 'الموسم الذي يعقب الشتاء ويسبق الصيف', level: 2 },
    ],
  },
  {
    word: 'خريف',
    category: 'nature',
    tier: 'common',
    clues: [
      { text: 'فصل تتساقط فيه أوراق الأشجار وتعتدل الحرارة', level: 1 },
      { text: 'الموسم الذي يلي الصيف ويمهد للشتاء', level: 2 },
    ],
  },
  {
    word: 'صحراء',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'أرض شاسعة جافة نادرة الأمطار تغطيها الرمال أو الحصى', level: 1 },
      { text: 'بيئة قاحلة تتوزع فيها الواحات والكثبان', level: 2 },
    ],
  },
  {
    word: 'واحة',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'بقعة خضراء خصبة في قلب الصحراء تحتوي على ماء ونخيل', level: 1 },
      { text: 'ملاذ صحراوي يزدهر حول العيون والآبار', level: 2 },
    ],
  },
  {
    word: 'جزيرة',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'قطعة من اليابسة تحيط بها المياه من جميع الجهات', level: 1 },
      { text: 'أرض معزولة وسط البحر أو المحيط', level: 2 },
    ],
  },
  {
    word: 'خليج',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'ذراع مائي من البحر يتوغل داخل اليابسة', level: 1 },
      { text: 'مسطح بحري تحيط به الأرض من ثلاث جهات', level: 2 },
    ],
  },
  {
    word: 'مضيق',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'ممر مائي ضيق يصل بين بحرين أو محيطين مثل جبل طارق', level: 1 },
      { text: 'قناة طبيعية تفصل بين يابستين وتربط مسطحين مائيين', level: 2 },
    ],
  },
  {
    word: 'ميناء',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'مرفأ بحري ترسو فيه السفن للشحن والتفريغ', level: 1 },
      { text: 'محطة ساحلية لاستقبال البواخر والبضائع', level: 2 },
    ],
  },
  {
    word: 'بركان',
    category: 'nature',
    tier: 'common',
    clues: [
      { text: 'جبل ذو فوهة تخرج منها الحمم المنصهرة والرماد', level: 1 },
      { text: 'تصدع في القشرة الأرضية يقذف الصهارة من الباطن', level: 2 },
    ],
  },
  {
    word: 'زلزال',
    category: 'nature',
    tier: 'common',
    clues: [
      { text: 'اهتزاز مفاجئ في القشرة الأرضية يُقاس بمقياس ريختر', level: 1 },
      { text: 'هزة أرضية ناتجة عن تحرك الصفائح التكتونية', level: 2 },
    ],
  },
  // Technology, Literature, History, Sports, General (4 letters)
  {
    word: 'شاشة',
    category: 'technology',
    tier: 'common',
    clues: [
      { text: 'الجزء الذي يعرض الصور والنصوص في الهاتف والحاسوب', level: 1 },
      { text: 'لوح عرض إلكتروني يعمل بعضه باللمس', level: 2 },
    ],
  },
  {
    word: 'شبكة',
    category: 'technology',
    tier: 'common',
    clues: [
      { text: 'منظومة تربط الأجهزة لتبادل البيانات، أو شباك المرمى', level: 1 },
      { text: 'اتصال مترابط كالإنترنت أو أداة صيد السمك', level: 2 },
    ],
  },
  {
    word: 'موقع',
    category: 'technology',
    tier: 'common',
    clues: [
      { text: 'مكان جغرافي محدد، أو صفحات منشورة على الإنترنت بعنوان واحد', level: 1 },
      { text: 'موضع على الخريطة أو منصة إلكترونية على الويب', level: 2 },
    ],
  },
  {
    word: 'مؤشر',
    category: 'technology',
    tier: 'standard',
    clues: [
      { text: 'سهم صغير يتحرك على الشاشة بتحريك الفأرة، أو مقياس أداء', level: 2 },
      { text: 'علامة توجيه رقمية أو إحصائية', level: 3 },
    ],
  },
  {
    word: 'طابعة',
    category: 'technology',
    tier: 'common',
    clues: [
      { text: 'جهاز يخرج النصوص والصور الرقمية مطبوعة على الورق', level: 1 },
      { text: 'آلة مكتبية تحول المستندات إلى نسخ ورقية', level: 2 },
    ],
  },
  {
    word: 'خادم',
    category: 'technology',
    tier: 'standard',
    clues: [
      { text: 'حاسوب مركزي يزوّد الشبكة والمستخدمين بالبيانات والخدمات', level: 2 },
      { text: 'جهاز قوي يستضيف المواقع الإلكترونية وقواعد البيانات', level: 3 },
    ],
  },
  {
    word: 'ذاكرة',
    category: 'technology',
    tier: 'common',
    clues: [
      { text: 'قدرة العقل أو الحاسوب على حفظ المعلومات واسترجاعها', level: 1 },
      { text: 'وحدة تخزين البيانات المؤقتة أو الدائمة في الأجهزة', level: 2 },
    ],
  },
  {
    word: 'ملعب',
    category: 'sports',
    tier: 'common',
    clues: [
      { text: 'ساحة مخصصة لإقامة المباريات الرياضية وتحيط بها المدرجات', level: 1 },
      { text: 'أرضية عشبية أو صلبة تجري فيها المنافسات الكروية', level: 2 },
    ],
  },
  {
    word: 'سباق',
    category: 'sports',
    tier: 'common',
    clues: [
      { text: 'منافسة في السرعة لبلوغ خط النهاية أولًا', level: 1 },
      { text: 'تحدي جري أو سيارات لتحديد الأسرع', level: 2 },
    ],
  },
  {
    word: 'مرمى',
    category: 'sports',
    tier: 'common',
    clues: [
      { text: 'الشباك التي يحرسها الحارس ويسعى المهاجم للتسجيل فيها', level: 1 },
      { text: 'هدف يوضع في طرفي ملعب كرة القدم', level: 2 },
    ],
  },
  {
    word: 'تسلل',
    category: 'sports',
    tier: 'standard',
    clues: [
      { text: 'مخالفة شهيرة في كرة القدم عند تقدم المهاجم خلف المدافعين', level: 2 },
      { text: 'دخول خفي أو حالة تحكيمية توقف الهجمة الكروية', level: 3 },
    ],
  },
  {
    word: 'مدرب',
    category: 'sports',
    tier: 'common',
    clues: [
      { text: 'الشخص الذي يقود الفريق ويضع الخطط الفنية للمباريات', level: 1 },
      { text: 'مسؤول الإعداد البدني والتكتيكي للاعبين', level: 2 },
    ],
  },
  {
    word: 'بطل',
    category: 'sports',
    tier: 'common',
    clues: [
      { text: 'الفائز بالمركز الأول أو الشخصية الرئيسية في قصة', level: 1 },
      { text: 'من يتفوق في المنافسة أو يتحلى بالشجاعة', level: 2 },
    ],
  },
  {
    word: 'حكم',
    category: 'sports',
    tier: 'common',
    clues: [
      { text: 'الشخص الذي يدير المباراة ويطبق القوانين بالصافرة', level: 1 },
      { text: 'قاضٍ يفصل في النزاعات أو يدير اللقاء الرياضي', level: 2 },
    ],
  },
  {
    word: 'رواية',
    category: 'literature',
    tier: 'common',
    clues: [
      { text: 'عمل أدبي سردي طويل يتضمن شخصيات وأحداثًا مترابطة', level: 1 },
      { text: 'قصة نثرية مطولة تروي سيرة أبطال متخيلين أو واقعيين', level: 2 },
    ],
  },
  {
    word: 'قصة',
    category: 'literature',
    tier: 'common',
    clues: [
      { text: 'سرد أدبي قصير يروي حدثًا أو تجربة محددة', level: 1 },
      { text: 'حكاية مشوقة لها بداية وعقدة ونهاية', level: 2 },
    ],
  },
  {
    word: 'شاعر',
    category: 'literature',
    tier: 'common',
    clues: [
      { text: 'أديب ينظم القصائد الموزونة والمقفاة كالمتنبي', level: 1 },
      { text: 'مبدع الأبيات الشعرية وصاحب الدواوين', level: 2 },
    ],
  },
  {
    word: 'ديوان',
    category: 'literature',
    tier: 'standard',
    clues: [
      { text: 'كتاب يجمع قصائد شاعر واحد، أو مجلس إداري قديم', level: 2 },
      { text: 'مجموعة شعرية مطبوعة باسم ناظمها', level: 3 },
    ],
  },
  {
    word: 'مقال',
    category: 'literature',
    tier: 'common',
    clues: [
      { text: 'قطعة نثرية قصيرة تعالج فكرة أو موضوعًا في صحيفة أو مجلة', level: 1 },
      { text: 'نص صحفي أو أدبي يعبر عن رأي كاتبه', level: 2 },
    ],
  },
  {
    word: 'معجم',
    category: 'literature',
    tier: 'standard',
    clues: [
      { text: 'كتاب يضم مفردات اللغة مرتبة ويشرح معانيها', level: 2 },
      { text: 'قاموس لغوي كلسان العرب والصحاح', level: 3 },
    ],
  },
  {
    word: 'قلعة',
    category: 'history',
    tier: 'common',
    clues: [
      { text: 'حصن حجري منيع بُني فوق المرتفعات للدفاع عن المدن', level: 1 },
      { text: 'بناء عسكري أثري ذو أبراج وأسوار عالية', level: 2 },
    ],
  },
  {
    word: 'متحف',
    category: 'history',
    tier: 'common',
    clues: [
      { text: 'مبنى يعرض الآثار التاريخية والتحف الفنية للزوار', level: 1 },
      { text: 'مؤسسة تحفظ التراث الإنساني والمقتنيات النادرة', level: 2 },
    ],
  },
  {
    word: 'هرم',
    category: 'history',
    tier: 'common',
    clues: [
      { text: 'بناء حجري ضخم مثلث الأوجه من عجائب مصر القديمة', level: 1 },
      { text: 'صرح فرعوني ذو قاعدة مربعة وقمة مدببة', level: 2 },
    ],
  },
  {
    word: 'معبد',
    category: 'history',
    tier: 'common',
    clues: [
      { text: 'بناء أثري كان مخصصًا للعبادة في الحضارات القديمة كالكرنك', level: 1 },
      { text: 'صرح تاريخي ديني في مصر أو اليونان القديمة', level: 2 },
    ],
  },
  {
    word: 'ساعة',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'آلة لقياس الوقت وتحديد الدقائق والثواني', level: 1 },
      { text: 'وحدة زمنية تتألف من ستين دقيقة', level: 2 },
    ],
  },
  {
    word: 'مفتاح',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'أداة معدنية تُستخدم لفتح الأقفال والأبواب', level: 1 },
      { text: 'رمز لحل اللغز أو أداة لفتح القفل', level: 2 },
    ],
  },
  {
    word: 'مرآة',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'سطح زجاجي مصقول يعكس الصورة بوضوح', level: 1 },
      { text: 'أداة تعكس الضوء وتظهر وجه الناظر إليها', level: 2 },
    ],
  },
  {
    word: 'سفينة',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'مركبة بحرية ضخمة تبحر لنقل الركاب والبضائع', level: 1 },
      { text: 'عائمة كبيرة تمخر عباب البحار والمحيطات', level: 2 },
    ],
  },
  {
    word: 'قطار',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'وسيلة نقل طويلة تسير على قضبان حديدية', level: 1 },
      { text: 'عربات متصلة يجرها محرك على سكة الحديد', level: 2 },
    ],
  },
  {
    word: 'طريق',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'ممر معبد تسلكه السيارات والمارة للتنقل', level: 1 },
      { text: 'سبيل ومسار يصل بين مكانين', level: 2 },
    ],
  },
  {
    word: 'جسر',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'منشأة هندسية تمتد فوق نهر أو وادٍ لتسهيل العبور', level: 1 },
      { text: 'معبر معلق يربط بين ضفتين أو طريقين', level: 2 },
    ],
  },
  {
    word: 'منارة',
    category: 'geography',
    tier: 'standard',
    clues: [
      { text: 'برج ساحلي عالٍ يبعث ضوءًا لإرشاد السفن ليلًا', level: 2 },
      { text: 'مئذنة مسجد أو برج إرشاد بحري مثل إسكندرية القديمة', level: 3 },
    ],
  },
  {
    word: 'بستان',
    category: 'plants',
    tier: 'common',
    clues: [
      { text: 'أرض مسيجة تزرع فيها أشجار الفاكهة والزهور', level: 1 },
      { text: 'حديقة مثمرة غناء', level: 2 },
    ],
  },
  {
    word: 'حديقة',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'مساحة خضراء منسقة بالأشجار والأزهار للتنزه', level: 1 },
      { text: 'متنزه مفتوح تكسوه الأعشاب والورود', level: 2 },
    ],
  },
  {
    word: 'مكتبة',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'مكان يضم رفوف الكتب والمراجع للقراءة والبحث', level: 1 },
      { text: 'دار تجمع المصادر الورقية والرقمية للمطالعة', level: 2 },
    ],
  },
  {
    word: 'مدرسة',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'مؤسسة تعليمية يتلقى فيها الطلاب العلم والمعرفة', level: 1 },
      { text: 'مكان يجمع المعلمين والتلاميذ في فصول دراسية', level: 2 },
    ],
  },
  {
    word: 'جامعة',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'صرح للتعليم العالي يمنح الدرجات الأكاديمية في الكليات', level: 1 },
      { text: 'مؤسسة أكاديمية عليا للبحث العلمي والتخصص', level: 2 },
    ],
  },
  {
    word: 'مستشفى',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'مرفق طبي مجهز لعلاج المرضى وإجراء العمليات', level: 1 },
      { text: 'مركز صحي يعمل فيه الأطباء والممرضون', level: 2 },
    ],
  },
  {
    word: 'مطار',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'محطة تقلع منها الطائرات وتهبط على مدارجها', level: 1 },
      { text: 'بوابة السفر الجوي الدولية والمحلية', level: 2 },
    ],
  },

  // ==================== 5 LETTERS ====================
  // Geography & Cities
  {
    word: 'بغداد',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'عاصمة العراق وتُلقب بدار السلام ويقسمها نهر دجلة', level: 1 },
      { text: 'حاضرة الخلافة العباسية التاريخية', level: 2 },
    ],
  },
  {
    word: 'بيروت',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'عاصمة لبنان الساحلية على البحر الأبيض المتوسط', level: 1 },
      { text: 'مدينة لبنانية تشتهر بصخرة الروشة', level: 2 },
    ],
  },
  {
    word: 'القدس',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'مدينة تاريخية مقدسة تضم المسجد الأقصى وقبة الصخرة', level: 1 },
      { text: 'أولى القبلتين وثالث الحرمين الشريفين', level: 2 },
    ],
  },
  {
    word: 'رياض',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'بساتين خضراء، أو اسم عاصمة المملكة العربية السعودية', level: 1 },
      { text: 'جمع روضة، واسم أكبر مدن نجد', level: 2 },
    ],
  },
  {
    word: 'دوحة',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'شجرة عظيمة متشعبة الأغصان، واسم عاصمة دولة قطر', level: 1 },
      { text: 'حاضرة خليجية مطلة على الخليج العربي', level: 2 },
    ],
  },
  {
    word: 'رباط',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'عاصمة المملكة المغربية الواقعة على المحيط الأطلسي', level: 1 },
      { text: 'قيد يشد به الشيء، أو مدينة مغربية شهيرة بصومعة حسان', level: 2 },
    ],
  },
  {
    word: 'خرطوم',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'عاصمة السودان حيث يلتقي النيل الأزرق بالأبيض، أو عضو الفيل', level: 1 },
      { text: 'مدينة المقرن العربية أو أنف الفيل الطويل', level: 2 },
    ],
  },
  {
    word: 'قاهرة',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'عاصمة جمهورية مصر العربية ومدينة الألف مئذنة', level: 1 },
      { text: 'أكبر مدينة عربية سكانًا على ضفاف النيل', level: 2 },
    ],
  },
  {
    word: 'حلب',
    category: 'geography',
    tier: 'standard',
    clues: [
      { text: 'مدينة سورية تاريخية شهيرة بقلعتها وأسواقها القديمة', level: 2 },
      { text: 'ثاني أكبر المدن السورية وتعرف بالشهباء', level: 3 },
    ],
  },
  {
    word: 'أطلس',
    category: 'geography',
    tier: 'standard',
    clues: [
      { text: 'كتاب يضم خرائط جغرافية، أو سلسلة جبال في شمال أفريقيا', level: 2 },
      { text: 'أحد المحيطات الخمسة الكبرى، أو جبال تمتد عبر المغرب والجزائر وتونس', level: 3 },
    ],
  },
  {
    word: 'أوروبا',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'إحدى قارات العالم السبع تقع شمال البحر المتوسط', level: 1 },
      { text: 'قارة تضم فرنسا وإيطاليا وألمانيا وإسبانيا', level: 2 },
    ],
  },
  {
    word: 'أمريكا',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'اسم يُطلق على قارتي العالم الجديد الشمالية والجنوبية', level: 1 },
      { text: 'قارة تقع غرب المحيط الأطلسي وشرق الهادئ', level: 2 },
    ],
  },
  // Science & Technology (5 letters)
  {
    word: 'جاذبية',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'قوة طبيعية تجذب الأجسام نحو مركز الأرض والكتل الكبيرة', level: 1 },
      { text: 'ظاهرة فيزيائية صاغ قوانينها العالم إسحاق نيوتن', level: 2 },
    ],
  },
  {
    word: 'كهرباء',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'طاقة ناتجة عن تدفق الشحنات والإلكترونات تشغّل الأجهزة', level: 1 },
      { text: 'تيار يضيء المصابيح ويدير المحركات الحديثة', level: 2 },
    ],
  },
  {
    word: 'مريخ',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'الكوكب الرابع في المجموعة الشمسية ويُعرف بالكوكب الأحمر', level: 1 },
      { text: 'كوكب غني بأكاسيد الحديد تجوب سطحه مركبات استكشاف', level: 2 },
    ],
  },
  {
    word: 'مشتري',
    category: 'science',
    tier: 'standard',
    clues: [
      { text: 'أكبر كواكب المجموعة الشمسية ويتميز ببقعته الحمراء العظيمة', level: 2 },
      { text: 'كوكب غازي عملاق يقع بعد حزام الكويكبات', level: 3 },
    ],
  },
  {
    word: 'أكسجين',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'غاز حيوي يشكل نحو خُمس الهواء الجوي ويلزم للتنفس', level: 1 },
      { text: 'عنصر كيميائي رمزه O تنتجه النباتات نهارًا', level: 2 },
    ],
  },
  {
    word: 'كربون',
    category: 'science',
    tier: 'standard',
    clues: [
      { text: 'عنصر كيميائي أساس المركبات العضوية ويُكوّن الماس والجرافيت', level: 2 },
      { text: 'عنصر لافلزي عدده الذري 6 ورمزه C', level: 3 },
    ],
  },
  {
    word: 'هيليوم',
    category: 'science',
    tier: 'standard',
    clues: [
      { text: 'غاز خامل خفيف الوزن تُملأ به المناطيد والبالونات لترتفع', level: 2 },
      { text: 'ثاني أخف عنصر في الكون وعدده الذري 2', level: 3 },
    ],
  },
  {
    word: 'بوصلة',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'أداة ملاحية ذات إبرة ممغنطة تشير دائمًا نحو الشمال', level: 1 },
      { text: 'جهاز يحدد الاتجاهات الأربعة في البحر والصحراء', level: 2 },
    ],
  },
  {
    word: 'حاسوب',
    category: 'technology',
    tier: 'common',
    clues: [
      { text: 'جهاز إلكتروني يعالج البيانات وينفذ البرامج الحسابية', level: 1 },
      { text: 'كمبيوتر مكتبي أو محمول للعمل والدراسة', level: 2 },
    ],
  },
  {
    word: 'برمجة',
    category: 'technology',
    tier: 'common',
    clues: [
      { text: 'كتابة تعليمات وأكواد رقمية لتشغيل التطبيقات والأنظمة', level: 1 },
      { text: 'صياغة الخوارزميات بلغات يفهمها الحاسوب', level: 2 },
    ],
  },
  {
    word: 'بيانات',
    category: 'technology',
    tier: 'common',
    clues: [
      { text: 'معلومات وحقائق أولية تُخزن وتعالج رقميًا', level: 1 },
      { text: 'مدخلات ومخرجات قواعد المعلومات الرقمية', level: 2 },
    ],
  },
  {
    word: 'تطبيق',
    category: 'technology',
    tier: 'common',
    clues: [
      { text: 'برنامج مخصص يعمل على الهواتف الذكية أو الحواسيب', level: 1 },
      { text: 'تنفيذ عملي لفكرة، أو أداة رقمية على الهاتف', level: 2 },
    ],
  },
  {
    word: 'محرك',
    category: 'technology',
    tier: 'common',
    clues: [
      { text: 'آلة تحول الطاقة إلى حركة ميكانيكية في السيارة أو الطائرة', level: 1 },
      { text: 'جزء أساسي يولّد الدفع، أو برنامج بحث على الويب', level: 2 },
    ],
  },
  {
    word: 'سماعة',
    category: 'technology',
    tier: 'common',
    clues: [
      { text: 'أداة إلكترونية توضع على الأذن لسماع الصوت أو الفحص الطبي', level: 1 },
      { text: 'وسيلة يستخدمها الطبيب لسماع نبض القلب أو المستمع للموسيقى', level: 2 },
    ],
  },
  {
    word: 'لوحة',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'عمل فني مرسوم بالألوان، أو سطح مفاتيح للكتابة', level: 1 },
      { text: 'إطار يحمل رسمًا تشكيليًا أو إعلانًا', level: 2 },
    ],
  },
  // Animals, Plants & Food (5 letters)
  {
    word: 'دلفين',
    category: 'animals',
    tier: 'common',
    clues: [
      { text: 'ثديي بحري ذكي واجتماعي يشتهر بالقفز فوق الأمواج', level: 1 },
      { text: 'حيوان بحري يتواصل بالصفير ويحدد المواقع بالصدى', level: 2 },
    ],
  },
  {
    word: 'بطريق',
    category: 'animals',
    tier: 'common',
    clues: [
      { text: 'طائر بحري لا يطير يعيش في القطب الجنوبي ويمشي منتصبًا', level: 1 },
      { text: 'طائر أبيض وأسود اللون يتقن الغوص في المياه المتجمدة', level: 2 },
    ],
  },
  {
    word: 'طاووس',
    category: 'animals',
    tier: 'common',
    clues: [
      { text: 'طائر جميل يفرد ذيله المروحي المزدان بالعيون الملونة', level: 1 },
      { text: 'طير مشهور بريشه الزاهي وبهائه اللافت', level: 2 },
    ],
  },
  {
    word: 'كنغر',
    category: 'animals',
    tier: 'common',
    clues: [
      { text: 'حيوان جرابي أسترالي يقفز برجلين قويتين ويحمل صغاره في جراب', level: 1 },
      { text: 'رمز من رموز الحياة البرية في قارة أستراليا', level: 2 },
    ],
  },
  {
    word: 'ببغاء',
    category: 'animals',
    tier: 'common',
    clues: [
      { text: 'طائر ملون الذكاء يستطيع تقليد أصوات البشر وكلماتهم', level: 1 },
      { text: 'طائر ذو منقار معقوف وريش زاهٍ', level: 2 },
    ],
  },
  {
    word: 'خفاش',
    category: 'animals',
    tier: 'common',
    clues: [
      { text: 'الثديي الوحيد القادر على الطيران الحقيقي وينشط ليلًا', level: 1 },
      { text: 'مخلوق ليلي يتنقل في الظلام بالموجات الصوتية', level: 2 },
    ],
  },
  {
    word: 'سلحفاة',
    category: 'animals',
    tier: 'common',
    clues: [
      { text: 'زاحف بطيء الحركة يحمل درعًا صلبًا فوق ظهره', level: 1 },
      { text: 'حيوان معمر يختبئ داخل صدفته عند الخطر', level: 2 },
    ],
  },
  {
    word: 'فراشة',
    category: 'animals',
    tier: 'common',
    clues: [
      { text: 'حشرة رقيقة ذات أجنحة مزخرفة تتغذى على رحيق الزهور', level: 1 },
      { text: 'مخلوق يتحول من شرنقة إلى طائر صغير ملون', level: 2 },
    ],
  },
  {
    word: 'يعسوب',
    category: 'animals',
    tier: 'standard',
    clues: [
      { text: 'حشرة رشيقة ذات أربعة أجنحة شفافة تطير قرب البحيرات', level: 2 },
      { text: 'حشرة سريعة الطيران تفترس البعوض وتُلقب بطائرة المستنقع', level: 3 },
    ],
  },
  {
    word: 'زيتون',
    category: 'plants',
    tier: 'common',
    clues: [
      { text: 'شجرة مباركة معمرة يُعصر من ثمرها أجود أنواع الزيوت', level: 1 },
      { text: 'نبات متوسطي رمزه الغصن الأخضر للسلام', level: 2 },
    ],
  },
  {
    word: 'ليمون',
    category: 'plants',
    tier: 'common',
    clues: [
      { text: 'فاكهة حمضية صفراء أو خضراء غنية بفيتامين ج', level: 1 },
      { text: 'ثمرة حامضة تُعصر في السلطات والمشروبات المنعشة', level: 2 },
    ],
  },
  {
    word: 'ياسمين',
    category: 'plants',
    tier: 'common',
    clues: [
      { text: 'نبات متسلق ذو أزهار بيضاء فواحة الرائحة تشتهر به دمشق وتونس', level: 1 },
      { text: 'زهرة بيضاء عطرية تُصنع منها أطواق وعطور راقية', level: 2 },
    ],
  },
  {
    word: 'زعفران',
    category: 'plants',
    tier: 'standard',
    clues: [
      { text: 'أغلى أنواع التوابل في العالم يُستخرج من مياسم زهرة بنفسجية', level: 2 },
      { text: 'بهار ذهبي اللون عطري المذاق يُسمى بالذهب الأحمر', level: 3 },
    ],
  },
  {
    word: 'صنوبر',
    category: 'plants',
    tier: 'standard',
    clues: [
      { text: 'شجر حرجي دائم الخضرة أوراقه إبرية وثماره مخروطية', level: 2 },
      { text: 'شجرة جبلية تُستخرج من مخاريطها بذور غنية تستخدم في الحلويات', level: 3 },
    ],
  },
  {
    word: 'كستناء',
    category: 'plants',
    tier: 'standard',
    clues: [
      { text: 'ثمرة شتوية بنية القشرة تُشوى على النار وتُعرف بأبي فروة', level: 2 },
      { text: 'مكسرات خريفية غنية بالنشويات تنمو في قشرة شائكة', level: 3 },
    ],
  },
  // History, Culture, Literature & Sports (5 letters)
  {
    word: 'تاريخ',
    category: 'history',
    tier: 'common',
    clues: [
      { text: 'علم يدرس أحداث الماضي وتطور الحضارات الإنسانية', level: 1 },
      { text: 'تحديد اليوم والشهر والسنة، أو سجل الأمم السابقة', level: 2 },
    ],
  },
  {
    word: 'حضارة',
    category: 'history',
    tier: 'common',
    clues: [
      { text: 'مظهر الرقي العلمي والعمراني والثقافي لأمة من الأمم', level: 1 },
      { text: 'إرث مجتمعي متقدم في العلوم والفنون والعمارة', level: 2 },
    ],
  },
  {
    word: 'أندلس',
    category: 'history',
    tier: 'common',
    clues: [
      { text: 'الاسم العربي التاريخي لشبه الجزيرة الإيبيرية في عهدها الإسلامي', level: 1 },
      { text: 'موطن الحمراء وقرطبة وغرناطة في التاريخ العربي', level: 2 },
    ],
  },
  {
    word: 'قرطبة',
    category: 'history',
    tier: 'standard',
    clues: [
      { text: 'عاصمة الخلافة الأموية في الأندلس ومدينة الجامع الكبير', level: 2 },
      { text: 'مدينة إسبانية تاريخية كانت منارة العلم في أوروبا الوسطى', level: 3 },
    ],
  },
  {
    word: 'تراث',
    category: 'history',
    tier: 'common',
    clues: [
      { text: 'ما خلّفته الأجيال السابقة من علوم وآداب وآثار وعادات', level: 1 },
      { text: 'إرث ثقافي وتاريخي تنتقله الأجيال', level: 2 },
    ],
  },
  {
    word: 'خطوط',
    category: 'literature',
    tier: 'common',
    clues: [
      { text: 'جمع خط وهو فن الكتابة الهندسية الجميلة أو المسارات', level: 1 },
      { text: 'رسم الحروف بأشكال فنية كالنسخ والرقعة والثلث', level: 2 },
    ],
  },
  {
    word: 'قصيدة',
    category: 'literature',
    tier: 'common',
    clues: [
      { text: 'مجموعة أبيات شعرية مترابطة في الوزن والقافية والموضوع', level: 1 },
      { text: 'عمل شعري متكامل يعبر عن غرض أدبي', level: 2 },
    ],
  },
  {
    word: 'قافية',
    category: 'literature',
    tier: 'standard',
    clues: [
      { text: 'الحرف والأصوات المتكررة في أواخر أبيات القصيدة العربية', level: 2 },
      { text: 'إيقاع ختامي يمنح الشعر العربي جرسه الموسيقي', level: 3 },
    ],
  },
  {
    word: 'بلاغة',
    category: 'literature',
    tier: 'standard',
    clues: [
      { text: 'حسن التعبير وفصاحة اللسان ومطابقة الكلام لمقتضى الحال', level: 2 },
      { text: 'علم عربي يشمل البيان والمعاني والبديع', level: 3 },
    ],
  },
  {
    word: 'حكمة',
    category: 'literature',
    tier: 'common',
    clues: [
      { text: 'وضع الشيء في موضعه الصحيح وقول صائب موجز من التجربة', level: 1 },
      { text: 'رشد وبصيرة في الفكر والعمل', level: 2 },
    ],
  },
  {
    word: 'مسرح',
    category: 'literature',
    tier: 'common',
    clues: [
      { text: 'مكان تُقدَّم فيه التمثيليات الحية أمام الجمهور', level: 1 },
      { text: 'فن درامي يُعرض على خشبة أمام المشاهدين', level: 2 },
    ],
  },
  {
    word: 'رياضة',
    category: 'sports',
    tier: 'common',
    clues: [
      { text: 'مجهود بدني منتظم يُمارس للحفاظ على الصحة والمنافسة', level: 1 },
      { text: 'نشاط حركي يشمل ألعاب القوى والكرة والسباحة', level: 2 },
    ],
  },
  {
    word: 'مباراة',
    category: 'sports',
    tier: 'common',
    clues: [
      { text: 'لقاء تنافسي بين فريقين أو لاعبين ضمن قواعد محددة', level: 1 },
      { text: 'منافسة رياضية رسمية من شوطين أو أكثر', level: 2 },
    ],
  },
  {
    word: 'بطولة',
    category: 'sports',
    tier: 'common',
    clues: [
      { text: 'مسابقة كبرى تجمع الفرق والأبطال للتنافس على اللقب', level: 1 },
      { text: 'شجاعة نادرة أو دوري رياضي منظم', level: 2 },
    ],
  },
  {
    word: 'فريق',
    category: 'sports',
    tier: 'common',
    clues: [
      { text: 'مجموعة لاعبين يتعاونون لتحقيق هدف مشترك في الملعب', level: 1 },
      { text: 'تشكيلة منظمة تمثل ناديًا أو منتخبًا', level: 2 },
    ],
  },
  {
    word: 'جمهور',
    category: 'sports',
    tier: 'common',
    clues: [
      { text: 'حشد من المشاهدين والمشجعين في المدرجات أو المسارح', level: 1 },
      { text: 'عامة الناس المتابعون لحدث رياضي أو فني', level: 2 },
    ],
  },
  {
    word: 'ميدان',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'ساحة عامة واسعة في المدينة أو مكان المنافسة', level: 1 },
      { text: 'حقل عمل أو حلبة سباق فسيحة', level: 2 },
    ],
  },
  {
    word: 'شطرنج',
    category: 'sports',
    tier: 'common',
    clues: [
      { text: 'لعبة ذكاء استراتيجية تُلعب على رقعة من 64 مربعًا', level: 1 },
      { text: 'مبارزة ذهنية بالملك والوزير والرخ والحصان والفيل', level: 2 },
    ],
  },
  // General & Daily Life (5 letters)
  {
    word: 'مصباح',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'جهاز يبعث الضوء لإضاءة الغرف والشوارع ليلًا', level: 1 },
      { text: 'فانوس أو لمبة كهربائية تنير المكان', level: 2 },
    ],
  },
  {
    word: 'منبه',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'ساعة تصدر رنينًا في وقت محدد لإيقاظ النائم', level: 1 },
      { text: 'جهاز يوقظك صباحًا أو ينبهك لموعد مهم', level: 2 },
    ],
  },
  {
    word: 'نافذة',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'فتحة في جدار المبنى تدخل منها الشمس والهواء', level: 1 },
      { text: 'شباك زجاجي يطل على الخارج', level: 2 },
    ],
  },
  {
    word: 'وسادة',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'مخدة محشوة ناعمة يُستند عليها الرأس عند النوم', level: 1 },
      { text: 'قطعة قماشية لينة توضع على السرير للراحة', level: 2 },
    ],
  },
  {
    word: 'سيارة',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'مركبة ذات أربع عجلات تسير على الطرق لنقل الركاب', level: 1 },
      { text: 'آلة تنقل برية تعمل بمحرك وقود أو كهرباء', level: 2 },
    ],
  },
  {
    word: 'طائرة',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'مركبة جوية ذات أجنحة تحلق في السماء لنقل المسافرين', level: 1 },
      { text: 'أسرع وسيلة سفر جماعية بين القارات', level: 2 },
    ],
  },
  {
    word: 'دراجة',
    category: 'sports',
    tier: 'common',
    clues: [
      { text: 'مركبة خفيفة ذات عجلتين تُدفع بالدواسات', level: 1 },
      { text: 'وسيلة تنقل رياضية صديقة للبيئة', level: 2 },
    ],
  },
  {
    word: 'مظلة',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'أداة محمولة تقي من المطر أو أشعة الشمس الحارة', level: 1 },
      { text: 'شمسية أو جهاز قماشي للهبوط من الجو بأمان', level: 2 },
    ],
  },
  {
    word: 'صداقة',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'علاقة إنسانية قائمة على المودة والوفاء والثقة المتبادلة', level: 1 },
      { text: 'رابطة أخوية بين الأصحاب في السراء والضراء', level: 2 },
    ],
  },
  {
    word: 'ابتسام',
    category: 'general',
    tier: 'standard',
    clues: [
      { text: 'انفراج الشفتين عن سرور ولطف دون صوت ضحك', level: 2 },
      { text: 'تعبير وجهي دافئ يدل على البشاشة والترحيب', level: 3 },
    ],
  },
  {
    word: 'تعاون',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'تشارك الأفراد بالجهد والعمل لتحقيق مصلحة جماعية', level: 1 },
      { text: 'تكاتف وتآزر ينجز المهام الصعبة بسهولة', level: 2 },
    ],
  },
  {
    word: 'نجاح',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'بلوغ الغاية وتحقيق التوفيق والتفوق بعد الاجتهاد', level: 1 },
      { text: 'ثمرة المثابرة والعمل الدؤوب ونقيض الإخفاق', level: 2 },
    ],
  },

  // ==================== 6 LETTERS ====================
  {
    word: 'الكويت',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'دولة عربية خليجية تشتهر بأبراجها الثلاثة وعاصمتها باسمها', level: 1 },
      { text: 'إمارة خليجية تقع على الطرف الشمالي الغربي للخليج العربي', level: 2 },
    ],
  },
  {
    word: 'الأردن',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'مملكة عربية تضم مدينة البتراء الأثرية والبحر الميت', level: 1 },
      { text: 'دولة عربية في بلاد الشام عاصمتها عمّان', level: 2 },
    ],
  },
  {
    word: 'المغرب',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'مملكة عربية في أقصى شمال غرب أفريقيا عاصمتها الرباط', level: 1 },
      { text: 'الدولة التي تضم فاس ومراكش وطنجة وجبال الأطلس', level: 2 },
    ],
  },
  {
    word: 'الجزائر',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'أكبر دولة عربية وإفريقية من حيث المساحة وتُلقب ببلد المليون شهيد', level: 1 },
      { text: 'دولة مغاربية تطل على المتوسط وتضم صحراء الهقار', level: 2 },
    ],
  },
  {
    word: 'فلسطين',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'أرض عربية في قلب الشام تضم القدس والخليل ويافا', level: 1 },
      { text: 'موطن المسجد الأقصى وأقدم مدن الأرض أريحا', level: 2 },
    ],
  },
  {
    word: 'العراق',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'بلاد الرافدين التي يجري فيها دجلة والفرات', level: 1 },
      { text: 'دولة عربية عاصمتها بغداد ومهد حضارتي سومر وبابل', level: 2 },
    ],
  },
  {
    word: 'لبنان',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'دولة عربية على المتوسط شعار علمها شجرة الأرز', level: 1 },
      { text: 'بلد جبلي عاصمته بيروت وتقع فيه آثار بعلبك', level: 2 },
    ],
  },
  {
    word: 'سوريا',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'دولة عربية في بلاد الشام عاصمتها دمشق وتضم تدمر', level: 1 },
      { text: 'بلد عربي يطل على المتوسط ويمر به الفرات والعاصي', level: 2 },
    ],
  },
  {
    word: 'مكتشف',
    category: 'history',
    tier: 'standard',
    clues: [
      { text: 'باحث أو رحالة يجد أرضًا أو قانونًا علميًا لم يكن معروفًا', level: 2 },
      { text: 'من يكشف المجهول كابن بطوطة أو كولومبوس', level: 3 },
    ],
  },
  {
    word: 'موسوعة',
    category: 'literature',
    tier: 'common',
    clues: [
      { text: 'مرجع شامل يضم معلومات مرتبة في مختلف فروع المعرفة', level: 1 },
      { text: 'دائرة معارف ورقية أو رقمية تجمع العلوم والآداب', level: 2 },
    ],
  },
  {
    word: 'خوارزم',
    category: 'history',
    tier: 'standard',
    clues: [
      { text: 'إقليم تاريخي في آسيا الوسطى يُنسب إليه مؤسس علم الجبر', level: 2 },
      { text: 'البلد الذي ينتسب إليه العالم محمد بن موسى واضع علم الجبر والحساب', level: 3 },
    ],
  },
  {
    word: 'فيزياء',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'علم طبيعي يدرس المادة والطاقة والحركة والقوى', level: 1 },
      { text: 'أحد العلوم الأساسية التي تفسر قوانين الكون والضوء والصوت', level: 2 },
    ],
  },
  {
    word: 'كيمياء',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'علم يدرس تركيب المواد وتفاعلات العناصر والمركبات', level: 1 },
      { text: 'علم مختبري يرتبط بالجدول الدوري والذرات', level: 2 },
    ],
  },
  {
    word: 'فلك',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'علم رصد الأجرام السماوية والنجوم والكواكب والمجرات', level: 1 },
      { text: 'مدار الكواكب أو دراسة الكون عبر التلسكوبات', level: 2 },
    ],
  },
  {
    word: 'تلسكوب',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'مقراب بصري يستخدمه الفلكيون لرصد النجوم والكواكب البعيدة', level: 1 },
      { text: 'منظار فضائي ضخم مثل هابل وجيمس ويب', level: 2 },
    ],
  },
  {
    word: 'إلكترون',
    category: 'science',
    tier: 'standard',
    clues: [
      { text: 'جسيم دون ذري يحمل شحنة كهربائية سالبة يدور حول النواة', level: 2 },
      { text: 'حامل الشحنة السالبة المسؤول عن التيار الكهربائي', level: 3 },
    ],
  },
  {
    word: 'بطارية',
    category: 'technology',
    tier: 'common',
    clues: [
      { text: 'جهاز يخزن الطاقة الكيميائية ويحولها إلى تيار كهربائي', level: 1 },
      { text: 'مصدر شحن الهاتف المحمول وأجهزة التحكم', level: 2 },
    ],
  },
  {
    word: 'إنترنت',
    category: 'technology',
    tier: 'common',
    clues: [
      { text: 'شبكة اتصالات عالمية تربط ملايين الحواسيب والهواتف', level: 1 },
      { text: 'الشبكة العنكبوتية التي نتصفح عبرها المواقع', level: 2 },
    ],
  },
  {
    word: 'هاتف',
    category: 'technology',
    tier: 'common',
    clues: [
      { text: 'جهاز اتصال صوتي ومرئي محمول أو ثابت', level: 1 },
      { text: 'وسيلة تواصل ذكية شائعة في يد الجميع', level: 2 },
    ],
  },
  {
    word: 'صخور',
    category: 'nature',
    tier: 'common',
    clues: [
      { text: 'كتل معدنية صلبة تتألف منها القشرة الأرضية والجبال', level: 1 },
      { text: 'مكونات طبيعية نارية أو رسوبية أو متحولة', level: 2 },
    ],
  },
  {
    word: 'صحراوي',
    category: 'nature',
    tier: 'standard',
    clues: [
      { text: 'صفة لما ينتمي إلى المناطق القاحلة أو المناخ الجاف', level: 2 },
      { text: 'وصف للبيئة أو النبات المتأقلم مع ندرة المياه', level: 3 },
    ],
  },
  {
    word: 'محيطات',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'أكبر المسطحات المائية المالحة على سطح الأرض كالهادئ والأطلسي', level: 1 },
      { text: 'جمع محيط وهو ما يغطي أكثر من ثلثي مساحة الكوكب', level: 2 },
    ],
  },
  {
    word: 'غابات',
    category: 'nature',
    tier: 'common',
    clues: [
      { text: 'مساحات شاسعة كثيفة الأشجار تعد رئة الأرض', level: 1 },
      { text: 'بيئات خضراء مطيرة أو معتدلة تأوي تنوعًا حيويًا كبيرًا', level: 2 },
    ],
  },
  {
    word: 'أهرامات',
    category: 'history',
    tier: 'common',
    clues: [
      { text: 'صروح مصرية قديمة في الجيزة بناها الفراعنة', level: 1 },
      { text: 'أشهر عجائب العالم القديم الباقية حتى اليوم', level: 2 },
    ],
  },
  {
    word: 'فسيفساء',
    category: 'history',
    tier: 'standard',
    clues: [
      { text: 'فن زخرفي تتكون لوحاته من قطع صغيرة ملونة من الحجر أو الزجاج', level: 2 },
      { text: 'زخرفة تاريخية تزين أرضيات القصور والمساجد القديمة', level: 3 },
    ],
  },
  {
    word: 'زخرفة',
    category: 'history',
    tier: 'common',
    clues: [
      { text: 'فن تزيين الجدران والكتب بنقوش هندسية أو نباتية', level: 1 },
      { text: 'تنميق جمالي اشتهر به الفن الإسلامي', level: 2 },
    ],
  },
  {
    word: 'سرداب',
    category: 'history',
    tier: 'standard',
    clues: [
      { text: 'ممر أو حجرة أرضية سرية تحت القصور والبيوت القديمة', level: 2 },
      { text: 'قبو قديم مبني تحت الأرض للحفظ أو التبريد صيفًا', level: 3 },
    ],
  },
  {
    word: 'ماراثون',
    category: 'sports',
    tier: 'standard',
    clues: [
      { text: 'سباق جري طويل المسافة يبلغ أكثر من 42 كيلومترًا', level: 2 },
      { text: 'أشهر سباقات التحمل في ألعاب القوى الأولمبية', level: 3 },
    ],
  },
  {
    word: 'سباحة',
    category: 'sports',
    tier: 'common',
    clues: [
      { text: 'رياضة التحرك والانسياب في الماء باستخدام الذراعين والساقين', level: 1 },
      { text: 'إحدى ألعاب الأولمبياد المائية المتنوعة كالحرة والفراشة', level: 2 },
    ],
  },
  {
    word: 'فروسية',
    category: 'sports',
    tier: 'common',
    clues: [
      { text: 'رياضة ومهارة ركوب الخيل وقفز الحواجز', level: 1 },
      { text: 'فن عربي أصيل يجمع بين الشجاعة والسيطرة على الجواد', level: 2 },
    ],
  },
  {
    word: 'رماية',
    category: 'sports',
    tier: 'common',
    clues: [
      { text: 'رياضة التصويب الدقيق نحو الهدف بالقوس أو السلاح الرياضي', level: 1 },
      { text: 'نشاط رياضي أولمبي يعتمد على ثبات اليد ودقة النظر', level: 2 },
    ],
  },
  {
    word: 'برتقال',
    category: 'plants',
    tier: 'common',
    clues: [
      { text: 'فاكهة حمضية شتوية حلوة وحامضة غنية بفيتامين سي', level: 1 },
      { text: 'ثمرة كروية زاهية اللون تشتهر بها يافا وفالنسيا', level: 2 },
    ],
  },
  {
    word: 'قرنفل',
    category: 'plants',
    tier: 'standard',
    clues: [
      { text: 'زهرة زاهية متعددة الألوان أو تابل مجفف عطري يستخدم للأسنان', level: 2 },
      { text: 'نبات عطري قوي الرائحة يستعمل في الزينة والبهارات', level: 3 },
    ],
  },
  {
    word: 'بنفسج',
    category: 'plants',
    tier: 'common',
    clues: [
      { text: 'زهرة رقيقة ذات لون أرجواني هادئ ورائحة لطيفة', level: 1 },
      { text: 'نبات مزهر أُخذ منه اسم أحد ألوان الطيف', level: 2 },
    ],
  },
  {
    word: 'سنجاب',
    category: 'animals',
    tier: 'common',
    clues: [
      { text: 'قارض رشيق ذو ذيل كثيف يتسلق الأشجار ويجمع البندق', level: 1 },
      { text: 'حيوان غابي صغير يدخر الجوز والبلوط لفصل الشتاء', level: 2 },
    ],
  },
  {
    word: 'أخطبوط',
    category: 'animals',
    tier: 'common',
    clues: [
      { text: 'كائن بحري ذكي له ثمانية أذرع وثلاثة قلوب', level: 1 },
      { text: 'رخوي بحري ينفث الحبر للتمويه عند الخطر', level: 2 },
    ],
  },
  {
    word: 'كوالا',
    category: 'animals',
    tier: 'standard',
    clues: [
      { text: 'حيوان جرابي أسترالي يشبه الدب الصغير يتغذى على أوراق الكافور', level: 2 },
      { text: 'مخلوق أسترالي يقضي معظم وقته نائمًا فوق الأشجار', level: 3 },
    ],
  },
  {
    word: 'نحام',
    category: 'animals',
    tier: 'standard',
    clues: [
      { text: 'طائر مائي وردي اللون طويل الساقين والعنق يقف غالبًا على ساق واحدة', level: 2 },
      { text: 'طائر مهاجر يعيش قرب البحيرات المالحة ويشتهر بريشه الوردي', level: 3 },
    ],
  },

  // ==================== EXTRA HIGH-CONNECTIVITY 3-5 LETTER ENTRIES ====================
  {
    word: 'دار',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'منزل وسكن، أو التف حول نفسه', level: 1 },
      { text: 'مسكن الأسرة أو مؤسسة كبرى للنشر', level: 2 },
    ],
  },
  {
    word: 'مال',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'ثروة ونقود وممتلكات، أو انحرف عن الاستقامة', level: 1 },
      { text: 'وسيلة التبادل التجاري والادخار', level: 2 },
    ],
  },
  {
    word: 'نام',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'أغمض عينيه واستغرق في الراحة والسبات ليلًا', level: 1 },
      { text: 'دخل في النوم ليستعيد نشاطه', level: 2 },
    ],
  },
  {
    word: 'قام',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'نهض ووقف على قدميه وضد جلس', level: 1 },
      { text: 'شرع في العمل أو انتصب واقفًا', level: 2 },
    ],
  },
  {
    word: 'طار',
    category: 'animals',
    tier: 'common',
    clues: [
      { text: 'ارتفع وحلّق في الجو بجناحيه كالعصفور', level: 1 },
      { text: 'اندفع في الهواء أو آلة إيقاعية دائرية', level: 2 },
    ],
  },
  {
    word: 'سار',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'مشى وتقدم في الطريق أو مبهج ومفرح', level: 1 },
      { text: 'خطا على الدرب أو خبر يبعث السرور', level: 2 },
    ],
  },
  {
    word: 'عاد',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'رجع إلى مكانه بعد غياب أو زار مريضًا', level: 1 },
      { text: 'انقلب راجعًا، أو قوم تاريخي قديم في الأحقاف', level: 2 },
    ],
  },
  {
    word: 'جاد',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'سخا وأعطى بكرم، أو أتقن عمله واجتهد', level: 1 },
      { text: 'حجر كريم أخضر أو صفة للمجتهد المثابر', level: 2 },
    ],
  },
  {
    word: 'زاد',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'طعام يتزود به المسافر، أو نما وارتفع قدره', level: 1 },
      { text: 'مؤونة الطريق أو نقيض نقص', level: 2 },
    ],
  },
  {
    word: 'مرفأ',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'مرسى بحري محمي ترسو فيه السفن والقوارب بأمان', level: 1 },
      { text: 'ميناء ساحلي هادئ تستقر فيه المراكب', level: 2 },
    ],
  },
  {
    word: 'صوت',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'موجات اهتزازية تلتقطها الأذن، أو رأي الناخب في الانتخاب', level: 1 },
      { text: 'تردد مسموع ينتقل في الهواء ولا ينتقل في الفراغ', level: 2 },
    ],
  },
  {
    word: 'لون',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'صفة بصرية تميز الأحمر والأزرق والأصفر في الطيف', level: 1 },
      { text: 'صبغة تميز الأشياء تدركها العين بوجود الضوء', level: 2 },
    ],
  },
  {
    word: 'حرف',
    category: 'literature',
    tier: 'common',
    clues: [
      { text: 'وحدة هجائية تتكون منها الكلمات كالباء والتاء', level: 1 },
      { text: 'رمز أبجدي أو حافة حادة لشيء', level: 2 },
    ],
  },
  {
    word: 'كلمة',
    category: 'literature',
    tier: 'common',
    clues: [
      { text: 'لفظ مفرد يدل على معنى، تتألف منه الجمل', level: 1 },
      { text: 'مجموعة حروف مترابطة ذات دلالة لغوية', level: 2 },
    ],
  },
  {
    word: 'جملة',
    category: 'literature',
    tier: 'common',
    clues: [
      { text: 'تركيب لغوي من كلمات يعطي معنى تامًا', level: 1 },
      { text: 'عبارة مفيدة اسمية أو فعلية في النحو', level: 2 },
    ],
  },
  {
    word: 'سؤال',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'استفهام يطلب إجابة وتوضيحًا', level: 1 },
      { text: 'جملة استفهامية تنتهي بعلامة (؟)', level: 2 },
    ],
  },
  {
    word: 'جواب',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'رد يوضح السؤال أو رسالة مكتوبة', level: 1 },
      { text: 'حل صحيح يزيل الاستفهام', level: 2 },
    ],
  },
  {
    word: 'مثال',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'نموذج توضيحي يقرب الفكرة ويفسر القاعدة', level: 1 },
      { text: 'قدوة حسنة أو حالة تطبيقية للدرس', level: 2 },
    ],
  },
  {
    word: 'سبب',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'ما يؤدي إلى وقوع نتيجة معينة أو يفسر حدوثها', level: 1 },
      { text: 'علة الشيء ودافعه', level: 2 },
    ],
  },
  {
    word: 'عمل',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'جهد أو مهنة يقوم بها الإنسان لإنجاز مهمة', level: 1 },
      { text: 'فعل منظم يكسب منه المرء رزقه', level: 2 },
    ],
  },
  {
    word: 'وطن',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'البلد الذي ينتمي إليه الإنسان ويحبه ويدافع عنه', level: 1 },
      { text: 'مهد النشأة والأرض التي تحتضن أبناءها', level: 2 },
    ],
  },
  {
    word: 'سلام',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'أمان ووئام بين الناس وضد الحرب', level: 1 },
      { text: 'تحية طيبة تعني الطمأنينة والسكينة', level: 2 },
    ],
  },
  {
    word: 'فكر',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'إعمال العقل للتأمل والاستنباط والإبداع', level: 1 },
      { text: 'تأمل ذهني ينتج الآراء والحلول', level: 2 },
    ],
  },
  {
    word: 'ذكاء',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'سرعة الفهم والقدرة على التحليل وحل المشكلات', level: 1 },
      { text: 'فطنة ذهنية يختص بها البشر أو تحاكيها الحواسيب', level: 2 },
    ],
  },
  {
    word: 'سرعة',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'معدل تغير المسافة بالنسبة للزمن وتقاس بالمتر في الثانية', level: 1 },
      { text: 'نقيض البطء في الحركة والعدو', level: 2 },
    ],
  },
  {
    word: 'قوة',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'مؤثر يغير حالة الجسم الحركية ويقاس بالنيوتن', level: 1 },
      { text: 'شدة وصلابة وقدرة وضد الضعف', level: 2 },
    ],
  },
  {
    word: 'كتلة',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'مقدار ما يحتويه الجسم من مادة وتقاس بالكيلوغرام', level: 1 },
      { text: 'خاصية فيزيائية ثابتة للمادة لا تتغير بتغير المكان', level: 2 },
    ],
  },
  {
    word: 'حجم',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'الحيز الذي يشغله الجسم في الفراغ ويقاس بالمتر المكعب', level: 1 },
      { text: 'سعة ومقدار اتساع جسم ثلاثي الأبعاد', level: 2 },
    ],
  },
  {
    word: 'مثلث',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'مضلع هندسي له ثلاثة أضلاع ومجموع زواياه 180 درجة', level: 1 },
      { text: 'شكل هندسي يشبه وجه الهرم', level: 2 },
    ],
  },
  {
    word: 'مربع',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'شكل هندسي رباعي أضلاعه متساوية وزواياه قائمة', level: 1 },
      { text: 'حاصل ضرب العدد في نفسه أو وحدة رقعة الشطرنج', level: 2 },
    ],
  },
  {
    word: 'دائرة',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'منحنى هندسي مغلق تبعد كل نقاطه مسافة متساوية عن المركز', level: 1 },
      { text: 'شكل مستدير مسطح يشبه العجلة', level: 2 },
    ],
  },
  {
    word: 'زاوية',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'انفراج ينشأ عن التقاء شعاعين في نقطة واحدة ويقاس بالدرجات', level: 1 },
      { text: 'ركن في غرفة أو مفهوم هندسي حاد أو قائم أو منفرج', level: 2 },
    ],
  },
  {
    word: 'محور',
    category: 'science',
    tier: 'standard',
    clues: [
      { text: 'خط وهمي يدور حوله الجسم كقطب الأرض المائل', level: 2 },
      { text: 'موضوع رئيسي ترتكز عليه الفكرة أو الإحداثيات', level: 3 },
    ],
  },
  {
    word: 'نصف',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'أحد جزأين متساويين تمامًا من الشيء الواحد', level: 1 },
      { text: 'كسر يساوي خمسين بالمئة', level: 2 },
    ],
  },
  {
    word: 'ربع',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'جزء ينتج عن قسمة الكل مرتين متتاليتين على اثنين، أو مسكن ودار', level: 1 },
      { text: 'كسر يساوي خمسة وعشرين بالمئة', level: 2 },
    ],
  },
  {
    word: 'ثلث',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'جزء واحد من ثلاثة أجزاء متساوية', level: 1 },
      { text: 'نسبة تساوي قسمة الكل على ثلاثة', level: 2 },
    ],
  },
  {
    word: 'خمس',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'أحد أجزاء الشيء عند تقسيمه إلى أقسام متساوية عددها يوازي أصابع اليد', level: 1 },
      { text: 'كسر يساوي عشرين بالمئة من الكل', level: 2 },
    ],
  },
  {
    word: 'ساحل',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'شريط اليابسة المحاذي للبحر أو المحيط', level: 1 },
      { text: 'ضفة بحرية تمتد عليها الشواطئ والموانئ', level: 2 },
    ],
  },
  {
    word: 'مصب',
    category: 'geography',
    tier: 'standard',
    clues: [
      { text: 'المكان الذي ينتهي عنده النهر ويفرغ مياهه في البحر أو البحيرة', level: 2 },
      { text: 'نهاية مجرى النهر المائية', level: 3 },
    ],
  },
  {
    word: 'منبع',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'النقطة التي تبدأ منها مياه النهر بالجريان أو أصل الشيء', level: 1 },
      { text: 'بداية الجدول أو مصدر المعلومات الموثوق', level: 2 },
    ],
  },
  {
    word: 'شلال',
    category: 'nature',
    tier: 'common',
    clues: [
      { text: 'انحدار مائي قوي يسقط فيه النهر من جرف صخري عالٍ', level: 1 },
      { text: 'مسقط ماء طبيعي صاخب الجريان مثل نياغارا', level: 2 },
    ],
  },
  {
    word: 'بحيرة',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'مسطح مائي عذب أو مالح تحيط به اليابسة من كل جانب', level: 1 },
      { text: 'حوض مائي داخلي هادئ كفيكتوريا أو طبريا', level: 2 },
    ],
  },
  {
    word: 'غدير',
    category: 'nature',
    tier: 'standard',
    clues: [
      { text: 'قطعة من الماء العذب يتركها السيل في منخفض', level: 2 },
      { text: 'مجمع ماء صغير صافٍ في الطبيعة', level: 3 },
    ],
  },
  {
    word: 'ينبوع',
    category: 'nature',
    tier: 'common',
    clues: [
      { text: 'نبع ماء طبيعي يتدفق من باطن الأرض إلى السطح', level: 1 },
      { text: 'عين ماء صافية جارية', level: 2 },
    ],
  },
  {
    word: 'وادي',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'منخفض طبيعي بين جبلين أو تلتين تسيل فيه المياه', level: 1 },
      { text: 'تضريس منخفض طويل يمر عبره السيل أو النهر', level: 2 },
    ],
  },
  {
    word: 'تلة',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'مرتفع أرضي طبيعي أصغر وأقل ارتفاعًا من الجبل', level: 1 },
      { text: 'ربوة صغيرة تعلو السهول المحيطة بها', level: 2 },
    ],
  },
  {
    word: 'هضبة',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'أرض مرتفعة ذات سطح مستوٍ أو متموج تحدها منحدرات', level: 1 },
      { text: 'تضريس مرتفع منبسط القمة مثل التبت ونجد', level: 2 },
    ],
  },
  {
    word: 'قمة',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'أعلى نقطة في الجبل، أو اجتماع رفيع المستوى', level: 1 },
      { text: 'ذروة الارتفاع وضد السفح', level: 2 },
    ],
  },
  {
    word: 'سفح',
    category: 'geography',
    tier: 'standard',
    clues: [
      { text: 'الجزء الأسفل المائل من الجبل حيث يبدأ الارتفاع', level: 2 },
      { text: 'أسفل الجبل عند التقائه بالسهل', level: 3 },
    ],
  },
  {
    word: 'كهف',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'تجويف طبيعي واسع داخل الجبل أو الصخور', level: 1 },
      { text: 'مغارة عميقة لجأ إليها الإنسان القديم', level: 2 },
    ],
  },
  {
    word: 'صحو',
    category: 'nature',
    tier: 'common',
    clues: [
      { text: 'صفاء السماء وخلوها من السحب والأمطار', level: 1 },
      { text: 'حالة جوية مشمسة وصافية', level: 2 },
    ],
  },
  {
    word: 'برد',
    category: 'nature',
    tier: 'common',
    clues: [
      { text: 'انخفاض درجة الحرارة شتاءً، أو حبيبات جليدية تسقط مع المطر', level: 1 },
      { text: 'إحساس الشتاء وضد الحر', level: 2 },
    ],
  },
  {
    word: 'حرر',
    category: 'general',
    tier: 'standard',
    clues: [
      { text: 'أطلق سراح الأسير أو نقّى النص وراجعه للنشر', level: 2 },
      { text: 'أزال القيود أو صاغ المقالة الصحفية', level: 3 },
    ],
  },
  {
    word: 'كتب',
    category: 'literature',
    tier: 'common',
    clues: [
      { text: 'جمع كتاب، أو فعل تدوين الكلمات بالقلم', level: 1 },
      { text: 'سطّر وألّف بالحروف على الورق', level: 2 },
    ],
  },
  {
    word: 'قرأ',
    category: 'literature',
    tier: 'common',
    clues: [
      { text: 'طالع النصوص وتلا الكلمات بالبصر والفهم', level: 1 },
      { text: 'أول فعل نزل في القرآن الكريم أمرًا بالمعرفة', level: 2 },
    ],
  },
  {
    word: 'رسم',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'فن التعبير بالخطوط والألوان على الورق أو القماش', level: 1 },
      { text: 'تصوير الأشكال بالقلم والفرشاة', level: 2 },
    ],
  },
  {
    word: 'نحت',
    category: 'history',
    tier: 'common',
    clues: [
      { text: 'فن تشكيل الحجر أو الخشب لصناعة المجسمات والآثار', level: 1 },
      { text: 'حفر الصخر بدقة لصنع التماثيل والزخارف كالبتراء', level: 2 },
    ],
  },
  {
    word: 'فخار',
    category: 'history',
    tier: 'common',
    clues: [
      { text: 'أوانٍ تُصنع من الطين المشوي في الأفران منذ أقدم العصور', level: 1 },
      { text: 'خزف طيني تقليدي تُشكل منه الجرار والأباريق', level: 2 },
    ],
  },
  {
    word: 'حرير',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'خيط طبيعي ناعم ولامع تنتجه دودة القز', level: 1 },
      { text: 'نسيج فاخر اشتهر به طريق التجارة القديم من الصين', level: 2 },
    ],
  },
  {
    word: 'صوف',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'ألياف دافئة تُجز من الأغنام وتُغزل لصنع الملابس الشتوية', level: 1 },
      { text: 'نسيج طبيعي يحفظ الدفء في البرد', level: 2 },
    ],
  },
  {
    word: 'كتان',
    category: 'plants',
    tier: 'standard',
    clues: [
      { text: 'نبات ليفي قديم تُنسج من سيقانه أقمشة خفيفة ومتينة', level: 2 },
      { text: 'أحد أقدم الأنسجة النباتية التي عرفها المصريون القدماء', level: 3 },
    ],
  },
  {
    word: 'بلور',
    category: 'science',
    tier: 'standard',
    clues: [
      { text: 'زجاج نقي لامع أو جسم صلب ذراته مرتبة هندسيًا', level: 2 },
      { text: 'معدن شفاف كالكريستال يكسر الضوء بألوان الطيف', level: 3 },
    ],
  },
  {
    word: 'تاجر',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'شخص يعمل في البيع والشراء وتبادل السلع', level: 1 },
      { text: 'من يمارس مهنة التجارة في الأسواق', level: 2 },
    ],
  },
  {
    word: 'عالم',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'باحث متخصص في العلوم، أو الكون بأسره', level: 1 },
      { text: 'من يكرس حياته للاكتشاف والبحث المعرفي', level: 2 },
    ],
  },
  {
    word: 'طبيب',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'مختص في تشخيص الأمراض ووصف العلاج للمرضى', level: 1 },
      { text: 'من يعمل في العيادة أو المستشفى لعلاج الإنسان', level: 2 },
    ],
  },
  {
    word: 'مهندس',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'مختص يصمم المباني أو الجسور أو الأنظمة التقنية', level: 1 },
      { text: 'من يطبق العلوم والرياضيات في البناء والابتكار', level: 2 },
    ],
  },
  {
    word: 'معلم',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'مربٍّ يدرس الطلاب ويزودهم بالمعرفة والقيم', level: 1 },
      { text: 'أستاذ الفصل الدراسي وباني العقول', level: 2 },
    ],
  },
  {
    word: 'فلاح',
    category: 'plants',
    tier: 'common',
    clues: [
      { text: 'من يزرع الأرض ويرعى المحاصيل في الحقول', level: 1 },
      { text: 'عامل الزراعة الذي يجني الثمار والقمح', level: 2 },
    ],
  },
  {
    word: 'صياد',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'من يطرح الشباك أو السنارة لصيد الأسماك من البحر', level: 1 },
      { text: 'محترف صيد السمك أو الطرائد البرية', level: 2 },
    ],
  },
  {
    word: 'بحار',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'عضو طاقم السفينة الخبير بالملاحة في أعالي الأمواج', level: 1 },
      { text: 'جمع بحر، أو ملاح يبحر عبر المحيطات', level: 2 },
    ],
  },
  {
    word: 'رحالة',
    category: 'history',
    tier: 'common',
    clues: [
      { text: 'مسافر كثير الترحال يدوّن مشاهداته في البلدان مثل ابن بطوطة', level: 1 },
      { text: 'مكتشف الطرق والمدن الذي يسجل أخبار الشعوب', level: 2 },
    ],
  },
  {
    word: 'كشاف',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'مصباح يدوي قوي الضوء، أو عضو في الحركة الكشفية', level: 1 },
      { text: 'أداة إنارة محمولة أو مستطلع للطريق', level: 2 },
    ],
  },
  {
    word: 'منظار',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'أداة بصرية تقرب الأشياء البعيدة أو يفحص بها الطبيب', level: 1 },
      { text: 'عدستان متوازيتان للرؤية عن بعد', level: 2 },
    ],
  },
  {
    word: 'مقود',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'عجلة القيادة التي يوجه بها السائق السيارة', level: 1 },
      { text: 'أداة التحكم في اتجاه المركبة أو الدراجة', level: 2 },
    ],
  },
  {
    word: 'شراع',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'قماش عريض يثبت على صاري القارب لتدفعه الريح', level: 1 },
      { text: 'أداة التسيير الهوائي في السفن والمراكب التقليدية', level: 2 },
    ],
  },
  {
    word: 'مرساة',
    category: 'general',
    tier: 'standard',
    clues: [
      { text: 'أداة حديدية ثقيلة تلقى في قاع البحر لتثبيت السفينة', level: 2 },
      { text: 'هلب معدني يمنع القارب من الانجراف مع التيار', level: 3 },
    ],
  },
  {
    word: 'مقعد',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'كرسي أو مكان مخصص للجلوس في الفصل أو القطار', level: 1 },
      { text: 'موضع جلوس مريح', level: 2 },
    ],
  },
  {
    word: 'طاولة',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'قطعة أثاث ذات سطح مستوٍ وأرجل يوضع عليها الطعام أو الكتب', level: 1 },
      { text: 'منضدة للاجتماعات أو الدراسة أو الطعام', level: 2 },
    ],
  },
  {
    word: 'مكتب',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'طاولة العمل والدراسة أو مقر إداري لإنجاز المهام', level: 1 },
      { text: 'مكان للكتابة وإدارة الأعمال', level: 2 },
    ],
  },
  {
    word: 'خزانة',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'دولاب مغلق لحفظ الملابس أو الكتب والأغراض', level: 1 },
      { text: 'قطعة أثاث ذات أرفف وأبواب للتخزين', level: 2 },
    ],
  },
  {
    word: 'سجادة',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'بساط منسوج مزخرف يُفرش على أرضيات الغرف', level: 1 },
      { text: 'قطعة نسيجية فنية تغطي الأرض أو يُصلى عليها', level: 2 },
    ],
  },
  {
    word: 'فنجان',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'كوب صغير تُقدم فيه القهوة العربية أو التركية', level: 1 },
      { text: 'إناء خزفي صغير للضيافة بالقهوة', level: 2 },
    ],
  },
  {
    word: 'إبريق',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'وعاء له مقبض وفوهة مائلة لصب الشاي أو الماء', level: 1 },
      { text: 'أداة تقليدية لتخمير وسكب المشروبات الساخنة', level: 2 },
    ],
  },
  {
    word: 'ملعقة',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'أداة طعام ذات تجويف بيضاوي تُستخدم لتناول الحساء', level: 1 },
      { text: 'أداة مائدة لتحريك الشاي وتناول الطعام', level: 2 },
    ],
  },
  {
    word: 'سكين',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'أداة مطبخ ذات نصل حاد لتقطيع الخضار والفاكهة', level: 1 },
      { text: 'وسيلة قطع معدنية بمقبض خشبي أو بلاستيكي', level: 2 },
    ],
  },
  {
    word: 'مقص',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'أداة ذات شفرتين متقاطعتين لقص الورق والقماش', level: 1 },
      { text: 'أداة مكتبية وحرفية للقطع الدقيق', level: 2 },
    ],
  },
  {
    word: 'إبرة',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'أداة معدنية دقيقة ذات ثقب للخيط تُستخدم في الخياطة', level: 1 },
      { text: 'مؤشر البوصلة الرفيع أو أداة حياكة القماش', level: 2 },
    ],
  },
  {
    word: 'خيط',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'فتلة رفيعة من القطن أو الصوف تُستعمل في الخياطة والنسج', level: 1 },
      { text: 'سلك نسيجي يدخل في ثقب الإبرة', level: 2 },
    ],
  },
  {
    word: 'فرشاة',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'أداة ذات شعيرات تُستخدم للرسم أو تنظيف الأسنان والشعر', level: 1 },
      { text: 'أداة الرسام لتوزيع الألوان على اللوحة', level: 2 },
    ],
  },
  {
    word: 'عود',
    category: 'literature',
    tier: 'common',
    clues: [
      { text: 'آلة موسيقية عربية وترية شهيرة أو غصن خشبي طيب الرائحة', level: 1 },
      { text: 'آلة طرب شرقية من الخشب والأوتار', level: 2 },
    ],
  },
  {
    word: 'ناي',
    category: 'literature',
    tier: 'common',
    clues: [
      { text: 'آلة نفخ موسيقية تقليدية تُصنع من القصب المجوف', level: 1 },
      { text: 'مزمار شرقي حزين الصوت يعزف بالنفخ في طرفه', level: 2 },
    ],
  },
  {
    word: 'طبل',
    category: 'literature',
    tier: 'common',
    clues: [
      { text: 'آلة إيقاعية يُقرع على جلدها المشدود باليد أو العصا', level: 1 },
      { text: 'أداة موسيقية تقليدية تضبط الإيقاع في الاحتفالات', level: 2 },
    ],
  },
  {
    word: 'لحن',
    category: 'literature',
    tier: 'common',
    clues: [
      { text: 'نغمة موسيقية متناسقة، أو خطأ لغوي في الإعراب', level: 1 },
      { text: 'تتابع أنغام عذبة في قطعة موسيقية', level: 2 },
    ],
  },
  {
    word: 'نغم',
    category: 'literature',
    tier: 'common',
    clues: [
      { text: 'صوت موسيقي عذب متآلف الطبقات', level: 1 },
      { text: 'ترنيم صوتي جميل في الغناء والعزف', level: 2 },
    ],
  },
  {
    word: 'رمضان',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'الشهر التاسع في التقويم الهجري وشهر الصيام عند المسلمين', level: 1 },
      { text: 'الشهر الذي أُنزل فيه القرآن الكريم', level: 2 },
    ],
  },
  {
    word: 'شوال',
    category: 'general',
    tier: 'standard',
    clues: [
      { text: 'الشهر الهجري العاشر وأوله عيد الفطر المبارك', level: 2 },
      { text: 'الشهر الذي يلي رمضان مباشرة في السنة القمرية', level: 3 },
    ],
  },
  {
    word: 'محرم',
    category: 'general',
    tier: 'standard',
    clues: [
      { text: 'أول شهور السنة الهجرية وأحد الأشهر الحرم', level: 2 },
      { text: 'شهر يبدأ به التقويم الهجري القمري', level: 3 },
    ],
  },
  {
    word: 'جمعة',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'سيد الأيام عند المسلمين واليوم السادس في الأسبوع العربي', level: 1 },
      { text: 'يوم صلاة الجماعة الأسبوعية الكبرى', level: 2 },
    ],
  },
  {
    word: 'أحد',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'أول أيام الأسبوع بعد السبت، أو جبل شهير في المدينة المنورة', level: 1 },
      { text: 'جبل تاريخي شهد غزوة شهيرة في السنة الثالثة للهجرة', level: 2 },
    ],
  },
  {
    word: 'سبت',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'آخر أيام الأسبوع العربي قبل الأحد', level: 1 },
      { text: 'يوم عطلة أسبوعي يأتي بعد الجمعة', level: 2 },
    ],
  },
  // More rich 3 & 4 letter Arabic words for high grid intersection yield
  {
    word: 'رأس',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'أعلى جزء في الجسم يضم الدماغ والحواس، أو قمة الجبل', level: 1 },
      { text: 'شبه لسان يابسة ممتد في البحر كأقصى نقطة بالخريطة', level: 2 },
    ],
  },
  {
    word: 'وجه',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'مقدمة الرأس التي تحوي العينين والأنف والفم', level: 1 },
      { text: 'أحد أسطح المجسم الهندسي أو واجهة الشيء', level: 2 },
    ],
  },
  {
    word: 'جيد',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'مقبول وحسن الصنع وضد السيئ', level: 1 },
      { text: 'عنق جميل في اللغة الفصحى، أو تقدير دراسي حسن', level: 2 },
    ],
  },
  {
    word: 'جميل',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'حسن المنظر بهي الطلعة وضد القبيح', level: 1 },
      { text: 'صنيع معروف أو مظهر جذاب', level: 2 },
    ],
  },
  {
    word: 'كبير',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'عظيم الحجم أو القدر وضد الصغير', level: 1 },
      { text: 'واسع النطاق والمقدار', level: 2 },
    ],
  },
  {
    word: 'صغير',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'قليل الحجم أو السن وضد الكبير', level: 1 },
      { text: 'محدود القدر والمقاس', level: 2 },
    ],
  },
  {
    word: 'طويل',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'ممتد المسافة أو القامة وضد القصير', level: 1 },
      { text: 'أحد بحور الشعر العربي الستة عشر، ونقيض الموجز', level: 2 },
    ],
  },
  {
    word: 'قصير',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'قليل الامتداد في الطول أو الزمن وضد الطويل', level: 1 },
      { text: 'موجز المدة أو القامة', level: 2 },
    ],
  },
  {
    word: 'سريع',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'عاجل الحركة قليل الزمن وضد البطيء', level: 1 },
      { text: 'خفيف الخطو ومتقد الذهن', level: 2 },
    ],
  },
  {
    word: 'بطيء',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'متأنٍّ في حركته يستغرق وقتًا أطول وضد السريع', level: 1 },
      { text: 'ثقيل الخطو غير متعجل', level: 2 },
    ],
  },
  {
    word: 'جديد',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'حديث الصنع لم يُستعمل من قبل وضد القديم', level: 1 },
      { text: 'مبتكر ومستحدث لأول مرة', level: 2 },
    ],
  },
  {
    word: 'قديم',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'عتيق مر عليه زمن طويل وضد الجديد', level: 1 },
      { text: 'أثري يعود إلى عصور ماضية', level: 2 },
    ],
  },
  {
    word: 'نظيف',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'نقي خالٍ من الأوساخ والشوائب', level: 1 },
      { text: 'مرتب وطاهر وضد المتسخ', level: 2 },
    ],
  },
  {
    word: 'قريب',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'دانٍ في المسافة أو الزمن أو ذو صلة رحم', level: 1 },
      { text: 'غير بعيد والمرتقب حدوثه وشيكًا', level: 2 },
    ],
  },
  {
    word: 'بعيد',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'ناءٍ شاسع المسافة وضد القريب', level: 1 },
      { text: 'ممتد في الأفق والبعد', level: 2 },
    ],
  },
  {
    word: 'صحيح',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'سليم مطابق للحقيقة وضد الخطأ، أو معافى البدن', level: 1 },
      { text: 'عدد بلا كسور أو إجابة مطابقة للصواب', level: 2 },
    ],
  },
  {
    word: 'سليم',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'معافى خالٍ من العيوب والآفات', level: 1 },
      { text: 'صحيح البنية والمنطق', level: 2 },
    ],
  },
  {
    word: 'عميق',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'بعيد القعر كالبحر، أو رصين الفكر والتأمل', level: 1 },
      { text: 'غائر نحو الأسفل وضد السطحي', level: 2 },
    ],
  },
  {
    word: 'واسع',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'رحب فسيح المساحة وضد الضيق', level: 1 },
      { text: 'شامل وممتد الأرجاء', level: 2 },
    ],
  },
  {
    word: 'رفيع',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'دقيق السمك أو عالي المقام والشرف', level: 1 },
      { text: 'سامي المنزلة أو نحيل الحجم', level: 2 },
    ],
  },
  {
    word: 'نقي',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'صافٍ خالٍ من الشوائب والأكدار', level: 1 },
      { text: 'خالص المعدن أو طاهر الهواء', level: 2 },
    ],
  },
  {
    word: 'ذكي',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'سريع البديهة حاد الفهم والفطنة', level: 1 },
      { text: 'جهاز مزود ببرمجيات متطورة أو شخص نبيه', level: 2 },
    ],
  },
  {
    word: 'غني',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'وافر الموارد والمال وضد الفقير', level: 1 },
      { text: 'مليء بالعناصر المفيدة كطعام ثري بالفيتامينات', level: 2 },
    ],
  },
  {
    word: 'أمين',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'موثوق يحفظ الودائع والعهود والأسرار', level: 1 },
      { text: 'صادق المعاملة ونقيض الخائن', level: 2 },
    ],
  },
  {
    word: 'شجاع',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'مقدام جريء القلب لا يهاب الصعاب وضد الجبان', level: 1 },
      { text: 'باسل ثابت الجنان عند الشدائد', level: 2 },
    ],
  },
  {
    word: 'حكيم',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'ذي رأي سديد وتصرف صائب متزن', level: 1 },
      { text: 'عاقل بعيد النظر أو طبيب في التراث العربي', level: 2 },
    ],
  },
  {
    word: 'خبير',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'متمرس واسع المعرفة والاطلاع في مجاله', level: 1 },
      { text: 'أعلى مستويات التحدي أو مختص محنك', level: 2 },
    ],
  },
  {
    word: 'أمير',
    category: 'history',
    tier: 'common',
    clues: [
      { text: 'حاكم إمارة أو قائد عسكري رفيع المقام', level: 1 },
      { text: 'لقب شوقي الشهير في عالم الشعر العربي', level: 2 },
    ],
  },
  {
    word: 'ملك',
    category: 'history',
    tier: 'common',
    clues: [
      { text: 'حاكم دولة ذات نظام وراثي يحكمه عرش، أو قطعة رئيسية في الشطرنج', level: 1 },
      { text: 'صاحب التاج والعرش أو قطعة حاسمة على رقعة الشطرنج', level: 2 },
    ],
  },
  {
    word: 'وزير',
    category: 'history',
    tier: 'common',
    clues: [
      { text: 'عضو في الحكومة يتولى إدارة حقيبة أو وزارة، أو أقوى قطعة في الشطرنج', level: 1 },
      { text: 'مستشار الحاكم الأول أو قطعة شطرنجية تتحرك في كل الاتجاهات', level: 2 },
    ],
  },
  // ==================== ENRICHED STANDARD & ADVANCED 3-7 LETTER ENTRIES ====================
  {
    word: 'سراب',
    category: 'nature',
    tier: 'standard',
    clues: [
      { text: 'خداع بصري يظهر في الصحراء والطرق الحارة وكأنه ماء لامع', level: 2 },
      { text: 'انعكاس ضوئي في الطبقات الهوائية الساخنة يوهم الناظر بالماء', level: 3 },
    ],
  },
  {
    word: 'غسق',
    category: 'nature',
    tier: 'advanced',
    clues: [
      { text: 'أول ظلمة الليل بعد اختفاء الشفق الأحمر', level: 2 },
      { text: 'اشتداد العتمة في بداية المساء', level: 3 },
    ],
  },
  {
    word: 'فلق',
    category: 'nature',
    tier: 'advanced',
    clues: [
      { text: 'انشقاق الصبح وبزوغ أول نور النهار', level: 2 },
      { text: 'اسم سورة في القرآن الكريم تعني الصبح المنبثق من الظلام', level: 3 },
    ],
  },
  {
    word: 'أريج',
    category: 'nature',
    tier: 'standard',
    clues: [
      { text: 'رائحة طيبة زكية تنتشر من الأزهار والعطور', level: 2 },
      { text: 'عبق فواح يملأ الأجواء نضارة', level: 3 },
    ],
  },
  {
    word: 'عبير',
    category: 'nature',
    tier: 'standard',
    clues: [
      { text: 'عطر فواح طيب الرائحة يفوح من الورود', level: 2 },
      { text: 'أريج رقيق يرتبط بالمسك والزهور', level: 3 },
    ],
  },
  {
    word: 'زمرد',
    category: 'science',
    tier: 'standard',
    clues: [
      { text: 'حجر كريم نفيس يتميز بلونه الأخضر الزاهي', level: 2 },
      { text: 'جوهرة خضراء شفافة من معدن البيريل', level: 3 },
    ],
  },
  {
    word: 'ياقوت',
    category: 'science',
    tier: 'standard',
    clues: [
      { text: 'حجر كريم شديد الصلابة يشتهر بلونه الأحمر القاني أو الأزرق', level: 2 },
      { text: 'جوهرة ثمينة تأتي بعد الماس في الصلابة الطبيعية', level: 3 },
    ],
  },
  {
    word: 'مرجان',
    category: 'nature',
    tier: 'standard',
    clues: [
      { text: 'كائنات بحرية تبني شعابًا صخرية ملونة في البحار الدافئة كالبحر الأحمر', level: 2 },
      { text: 'مادة بحرية حمراء أو وردية ذُكرت في القرآن مع اللؤلؤ', level: 3 },
    ],
  },
  {
    word: 'فيروز',
    category: 'science',
    tier: 'standard',
    clues: [
      { text: 'حجر كريم أزرق مخضر اشتهرت به سيناء منذ العصور القديمة', level: 2 },
      { text: 'جوهرة سماوية اللون تمنح اسمها للدرجة اللونية الأزرق المخضر', level: 3 },
    ],
  },
  {
    word: 'عقيق',
    category: 'science',
    tier: 'advanced',
    clues: [
      { text: 'حجر شبه كريم مخطط الألوان تشتهر به اليمن في الخواتم', level: 2 },
      { text: 'معدن سيليسي مصقول ذو ألوان حمراء وبنية وزرقاء', level: 3 },
    ],
  },
  {
    word: 'كهرمان',
    category: 'science',
    tier: 'advanced',
    clues: [
      { text: 'راتنج نباتي متحجر ذهبي اللون قد يحفظ داخله حشرات قديمة', level: 2 },
      { text: 'صمغ أشجار متحجر عبر ملايين السنين يظهر ظاهرة الكهرباء الساكنة', level: 3 },
    ],
  },
  {
    word: 'ترياق',
    category: 'science',
    tier: 'advanced',
    clues: [
      { text: 'دواء شافٍ يُعطى لإبطال مفعول السموم', level: 2 },
      { text: 'علاج مضاد للسم استخدمه الأطباء القدماء', level: 3 },
    ],
  },
  {
    word: 'بلسم',
    category: 'science',
    tier: 'standard',
    clues: [
      { text: 'مادة عطرية مهدئة تُستعمل لتلطيف الجروح أو تنعيم الشعر', level: 2 },
      { text: 'دهان شافٍ يخفف الألم والالتهاب', level: 3 },
    ],
  },
  {
    word: 'منطق',
    category: 'science',
    tier: 'standard',
    clues: [
      { text: 'علم يضع قواعد التفكير الصحيح والاستدلال السليم', level: 2 },
      { text: 'أساس البراهين الفلسفية والحاسوبية بالصواب والخطأ', level: 3 },
    ],
  },
  {
    word: 'فلسفة',
    category: 'literature',
    tier: 'standard',
    clues: [
      { text: 'دراسة الأسئلة الكبرى حول المعرفة والوجود والعقل والأخلاق', level: 2 },
      { text: 'مصطلح يوناني الأصل يعني محبة الحكمة', level: 3 },
    ],
  },
  {
    word: 'نحو',
    category: 'literature',
    tier: 'standard',
    clues: [
      { text: 'علم يبحث في أواخر الكلمات العربية وإعرابها في الجملة', level: 2 },
      { text: 'فرع لغوي أسسه أبو الأسود الدؤلي لضبط اللسان العربي', level: 3 },
    ],
  },
  {
    word: 'صرف',
    category: 'literature',
    tier: 'standard',
    clues: [
      { text: 'علم يدرس بنية الكلمة العربية وأوزانها واشتقاقاتها', level: 2 },
      { text: 'علم الميزان اللغوي لتصريف الأفعال والأسماء', level: 3 },
    ],
  },
  {
    word: 'عروض',
    category: 'literature',
    tier: 'advanced',
    clues: [
      { text: 'علم أوزان الشعر وبحوره الذي وضعه الخليل بن أحمد الفراهيدي', level: 2 },
      { text: 'ميزان الموسيقى الشعرية العربية وتفعيلات الأبيات', level: 3 },
    ],
  },
  {
    word: 'بيان',
    category: 'literature',
    tier: 'standard',
    clues: [
      { text: 'أحد علوم البلاغة الثلاثة ويشمل التشبيه والاستعارة والكناية', level: 2 },
      { text: 'تصريح رسمي واضح أو وضوح وفصاحة في التعبير', level: 3 },
    ],
  },
  {
    word: 'بديع',
    category: 'literature',
    tier: 'advanced',
    clues: [
      { text: 'علم المحسنات اللفظية والمعنوية في البلاغة كالجناس والطباق', level: 2 },
      { text: 'مبتكر رائع الصنع لا نظير له', level: 3 },
    ],
  },
  {
    word: 'مقامة',
    category: 'literature',
    tier: 'advanced',
    clues: [
      { text: 'فن أدبي نثري مسجوع اشتهر به بديع الزمان الهمذاني والحريري', level: 2 },
      { text: 'حكاية أدبية بليغة تدور حول بطل فصيح وراوٍ يروي أخباره', level: 3 },
    ],
  },
  {
    word: 'قيثارة',
    category: 'literature',
    tier: 'standard',
    clues: [
      { text: 'آلة موسيقية وترية قديمة تُعزف بالنقر على أوتارها', level: 2 },
      { text: 'أقدم الآلات الوترية التاريخية في حضارتي سومر واليونان', level: 3 },
    ],
  },
  {
    word: 'ربابة',
    category: 'literature',
    tier: 'standard',
    clues: [
      { text: 'آلة موسيقية تراثية عربية ذات وتر واحد أو وترين تُعزف بقوس', level: 2 },
      { text: 'آلة شعبية تصاحب إنشاد القصائد في البادية والريف', level: 3 },
    ],
  },
  {
    word: 'نيزك',
    category: 'science',
    tier: 'standard',
    clues: [
      { text: 'جسم صخري أو معدني فضائي يخترق الغلاف الجوي ويصل إلى الأرض', level: 2 },
      { text: 'بقايا كويكب تسقط من الفضاء وتترك فوهة عند اصطدامها', level: 3 },
    ],
  },
  {
    word: 'شهاب',
    category: 'science',
    tier: 'standard',
    clues: [
      { text: 'خط ضوئي ساطع يظهر في السماء عند احتراق جسم فضائي صغير', level: 2 },
      { text: 'جرم يحترق في الغلاف الجوي قبل بلوغ سطح الأرض', level: 3 },
    ],
  },
  {
    word: 'مذنب',
    category: 'science',
    tier: 'standard',
    clues: [
      { text: 'جرم جليدي يدور حول الشمس ويظهر له ذيل طويل مضيء عند اقترابه', level: 2 },
      { text: 'جسم سماوي مثل هالي يلمع بذيل غازي وغباري', level: 3 },
    ],
  },
  {
    word: 'كسوف',
    category: 'science',
    tier: 'standard',
    clues: [
      { text: 'ظاهرة فلكية يحجب فيها القمر ضوء الشمس عن جزء من الأرض نهارًا', level: 2 },
      { text: 'اصطفاف الشمس والقمر والأرض على استقامة واحدة في المحاق', level: 3 },
    ],
  },
  {
    word: 'خسوف',
    category: 'science',
    tier: 'standard',
    clues: [
      { text: 'ظاهرة فلكية يقع فيها القمر داخل ظل الأرض ليلًا فيختفي ضوؤه', level: 2 },
      { text: 'احتجاب نور البدر عند مرور الأرض بينه وبين الشمس', level: 3 },
    ],
  },
  {
    word: 'مدار',
    category: 'science',
    tier: 'standard',
    clues: [
      { text: 'مسار منحنٍ يسلكه الكوكب أو القمر الصناعي حول جسم آخر', level: 2 },
      { text: 'دائرة جغرافية وهمية كخطي السرطان والجدي', level: 3 },
    ],
  },
  {
    word: 'نواة',
    category: 'science',
    tier: 'standard',
    clues: [
      { text: 'المركز الحيوي في الخلية أو قلب الذرة الحاوي على البروتونات', level: 2 },
      { text: 'لب البذرة الصلب داخل الثمرة أو مركز الكوكب الداخلي', level: 3 },
    ],
  },
  {
    word: 'تردد',
    category: 'science',
    tier: 'standard',
    clues: [
      { text: 'عدد الدورات أو الاهتزازات في الثانية الواحدة ويقاس بالهرتز', level: 2 },
      { text: 'خاصية فيزيائية للموجات الصوتية واللاسلكية، أو حيرة في اتخاذ القرار', level: 3 },
    ],
  },
  {
    word: 'صدى',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'ارتداد الصوت وعودته مسموعًا بعد اصطدامه بحاجز صلب', level: 1 },
      { text: 'انعكاس الموجات الصوتية في الجبال والوديان', level: 2 },
    ],
  },
  {
    word: 'طيف',
    category: 'science',
    tier: 'standard',
    clues: [
      { text: 'الألوان السبعة الناتجة عن تحلل الضوء الأبيض عبر المنشور', level: 2 },
      { text: 'خيال عابر في الحلم أو نطاق الترددات الكهرومغناطيسية', level: 3 },
    ],
  },
  {
    word: 'إشعاع',
    category: 'science',
    tier: 'standard',
    clues: [
      { text: 'انبعاث الطاقة وانتقالها على شكل موجات أو جسيمات في الفضاء', level: 2 },
      { text: 'انتقال الحرارة والضوء عبر الفراغ دون وسط مادي', level: 3 },
    ],
  },
  {
    word: 'انعكاس',
    category: 'science',
    tier: 'advanced',
    clues: [
      { text: 'ارتداد الأشعة الضوئية أو الصوتية عند سقوطها على سطح عاكس', level: 2 },
      { text: 'ظاهرة فيزيائية تتيح للمرآة إظهار الصورة بزاوية مساوية للسقوط', level: 3 },
    ],
  },
  {
    word: 'انكسار',
    category: 'science',
    tier: 'advanced',
    clues: [
      { text: 'انحراف مسار الضوء عند انتقاله من وسط شفاف إلى آخر مختلف الكثافة', level: 2 },
      { text: 'ظاهرة بصرية تجعل القلم في كوب الماء يبدو مكسورًا', level: 3 },
    ],
  },
  {
    word: 'مقاوم',
    category: 'technology',
    tier: 'advanced',
    clues: [
      { text: 'عنصر إلكتروني يحد من شدة مرور التيار الكهربائي في الدائرة', level: 2 },
      { text: 'مكون كهربائي تُقاس قيمته بالأوم', level: 3 },
    ],
  },
  {
    word: 'معالج',
    category: 'technology',
    tier: 'common',
    clues: [
      { text: 'الشريحة الرئيسية في الحاسوب والهاتف التي تنفذ العمليات الحسابية', level: 1 },
      { text: 'عقل الحاسوب الدقيق الذي يدير التعليمات والبيانات', level: 2 },
    ],
  },
  {
    word: 'شريحة',
    category: 'technology',
    tier: 'common',
    clues: [
      { text: 'قطعة سيليكون دقيقة تحوي ملايين الدوائر الإلكترونية، أو بطاقة الهاتف', level: 1 },
      { text: 'رقاقة إلكترونية أساسية في الهواتف والبطاقات الذكية', level: 2 },
    ],
  },
  {
    word: 'خوارزمي',
    category: 'technology',
    tier: 'advanced',
    clues: [
      { text: 'صفة لما يعتمد على خطوات منطقية متسلسلة لحل المسائل البرمجية', level: 2 },
      { text: 'نسبة إلى واضع علم الجبر والحساب العشري في بغداد', level: 3 },
    ],
  },
  {
    word: 'تشفير',
    category: 'technology',
    tier: 'standard',
    clues: [
      { text: 'تحويل البيانات إلى صيغة سرية لحمايتها من الاطلاع غير المصرح', level: 2 },
      { text: 'تقنية أمنية تحمي الرسائل وكلمات المرور عبر الشبكة', level: 3 },
    ],
  },
  {
    word: 'قرصان',
    category: 'history',
    tier: 'common',
    clues: [
      { text: 'قاطع طريق بحري في الماضي أو مخترق للأنظمة الرقمية حديثًا', level: 1 },
      { text: 'مهاجم للسفن التاريخية أو مقتحم للشبكات الإلكترونية', level: 2 },
    ],
  },
  {
    word: 'كروان',
    category: 'animals',
    tier: 'advanced',
    clues: [
      { text: 'طائر بري طويل الساقين يشتهر بتغريده المميز عند المساء', level: 2 },
      { text: 'طير صحراوي رشيق ذو صوت شجي ذكره الأدباء والشعراء', level: 3 },
    ],
  },
  {
    word: 'سنونو',
    category: 'animals',
    tier: 'standard',
    clues: [
      { text: 'طائر صغير مهاجر سريع الطيران ذو ذيل مشقوق كالمقص', level: 2 },
      { text: 'طائر يبشر بقدوم الربيع ويبني أعشاشه الطينية تحت السقوف', level: 3 },
    ],
  },
  {
    word: 'بلشون',
    category: 'animals',
    tier: 'advanced',
    clues: [
      { text: 'طائر مائي طويل العنق والساقين يصطاد الأسماك من المياه الضحلة', level: 2 },
      { text: 'طائر خواض رشيق يعرف أيضًا بمالك الحزين', level: 3 },
    ],
  },
  {
    word: 'نورس',
    category: 'animals',
    tier: 'common',
    clues: [
      { text: 'طائر بحري أبيض ورمادي يحلق فوق الموانئ والشواطئ', level: 1 },
      { text: 'طير ساحلي يتغذى على الأسماك القريبة من سطح البحر', level: 2 },
    ],
  },
  {
    word: 'يمام',
    category: 'animals',
    tier: 'common',
    clues: [
      { text: 'طائر وديع من فصيلة الحمام يشتهر بهديله الرقيق', level: 1 },
      { text: 'طائر بري هادئ يبني عشه في الأشجار والحدائق', level: 2 },
    ],
  },
  {
    word: 'أقحوان',
    category: 'plants',
    tier: 'standard',
    clues: [
      { text: 'زهرة برية بيضاء أو صفراء البتلات تشبه البابونج', level: 2 },
      { text: 'نبات مزهر تغنى الشعراء العرب ببتلاته البيضاء المنتظمة', level: 3 },
    ],
  },
  {
    word: 'خزامى',
    category: 'plants',
    tier: 'standard',
    clues: [
      { text: 'نبات عطري أرجواني الأزهار يُستخرج منه زيت مهدئ للأعصاب', level: 2 },
      { text: 'عشبة فواحة معروفة في المروج والصحاري بزهورها البنفسجية', level: 3 },
    ],
  },
  {
    word: 'سنديان',
    category: 'plants',
    tier: 'standard',
    clues: [
      { text: 'شجرة حرجية قوية طويلة العمر تنتج ثمر البلوط', level: 2 },
      { text: 'شجرة غابات صلبة الخشب رمز القوة والثبات', level: 3 },
    ],
  },
  {
    word: 'صفصاف',
    category: 'plants',
    tier: 'standard',
    clues: [
      { text: 'شجرة تنمو قرب ضفاف الأنهار وتتدلى أغصانها الرشيقة نحو الماء', level: 2 },
      { text: 'نبات حرجي استُخرج من لحائه مركب الأسبرين الأول', level: 3 },
    ],
  },
  {
    word: 'زنجبيل',
    category: 'plants',
    tier: 'common',
    clues: [
      { text: 'نبات جذري لاذع المذاق يُغلى شرابًا دافئًا ويُضاف للطعام', level: 1 },
      { text: 'جذمور عطري حار المذاق ذكره القرآن في وصف شراب الجنة', level: 2 },
    ],
  },
  {
    word: 'يانسون',
    category: 'plants',
    tier: 'common',
    clues: [
      { text: 'بذور عطرية حلوة النكهة تُغلى مشروبًا مهدئًا للسعال والمعدة', level: 1 },
      { text: 'نبات عشبي طبي ذو رائحة نفاذة مميزة', level: 2 },
    ],
  },
  {
    word: 'فستق',
    category: 'plants',
    tier: 'common',
    clues: [
      { text: 'مكسرات خضراء صغيرة داخل قشرة صلبة مفتوحة جزئيًا تشتهر بها حلب', level: 1 },
      { text: 'بذور شجرة معمرة تُستخدم في الحلويات الشرقية الفاخرة', level: 2 },
    ],
  },
  {
    word: 'بندق',
    category: 'plants',
    tier: 'common',
    clues: [
      { text: 'مكسرات مستديرة بنية القشرة تُضاف للشوكولاتة وتخزنها السناجب', level: 1 },
      { text: 'ثمرة شجرية خشبية الغلاف غنية بالزيوت المفيدة', level: 2 },
    ],
  },
  {
    word: 'كمون',
    category: 'plants',
    tier: 'common',
    clues: [
      { text: 'تابل عطري معروف يُضاف للبقوليات والأسماك لتحسين الهضم', level: 1 },
      { text: 'بهار عربي تقليدي ذو بذور مستطيلة بنية مخضرة', level: 2 },
    ],
  },
  {
    word: 'كركم',
    category: 'plants',
    tier: 'common',
    clues: [
      { text: 'بهار ذهبي أصفر اللون يمنح الأرز نكهته ولونه المميز', level: 1 },
      { text: 'جذمور نباتي من فصيلة الزنجبيل غني بمضادات الأكسدة', level: 2 },
    ],
  },
  {
    word: 'خردل',
    category: 'plants',
    tier: 'standard',
    clues: [
      { text: 'نبات ذو بذور دقيقة جدًا يُصنع منه صلصة صفراء لاذعة', level: 2 },
      { text: 'حبوب متناهية الصغر ضُرب بها المثل في القرآن للدقة المتناهية', level: 3 },
    ],
  },
  {
    word: 'إعصار',
    category: 'nature',
    tier: 'common',
    clues: [
      { text: 'عاصفة هوائية دوارة عنيفة تتشكل غالبًا فوق المحيطات الدافئة', level: 1 },
      { text: 'ظاهرة جوية ذات رياح عاتية تدور حول عين هادئة', level: 2 },
    ],
  },
  {
    word: 'صقيع',
    category: 'nature',
    tier: 'standard',
    clues: [
      { text: 'طبقة رقيقة من البلورات الجليدية تتجمد على السطوح في البرد القارس', level: 2 },
      { text: 'انخفاض الحرارة دون الصفر يتجمد معه الندى على المزروعات', level: 3 },
    ],
  },
  {
    word: 'نسيم',
    category: 'nature',
    tier: 'common',
    clues: [
      { text: 'ريح لطيفة رقيقة تهب بهدوء وتنعش الأجواء', level: 1 },
      { text: 'هواء عليل معتدل السرعة يهب من البحر نهارًا', level: 2 },
    ],
  },
  {
    word: 'أطلال',
    category: 'literature',
    tier: 'standard',
    clues: [
      { text: 'بقايا الديار المندرسة التي استهل بها الشعراء الجاهليون قصائدهم', level: 2 },
      { text: 'آثار المباني القديمة المتهدمة التي تثير الحنين', level: 3 },
    ],
  },
  {
    word: 'قرطاج',
    category: 'history',
    tier: 'standard',
    clues: [
      { text: 'مدينة فينيقية أثرية عريقة تقع قرب تونس العاصمة وتاريخها مرتبط بحنبعل', level: 2 },
      { text: 'حضارة متوسطية قديمة نافست روما في البحر الأبيض المتوسط', level: 3 },
    ],
  },
  {
    word: 'سندباد',
    category: 'literature',
    tier: 'common',
    clues: [
      { text: 'بحار أسطوري في ألف ليلة وليلة خاض سبع رحلات بحرية مثيرة', level: 1 },
      { text: 'شخصية تراثية بغدادية شهيرة بالمغامرات البحرية', level: 2 },
    ],
  },
  {
    word: 'تدمر',
    category: 'history',
    tier: 'standard',
    clues: [
      { text: 'مدينة أثرية سورية عريقة في البادية عُرفت بملكة زنوبيا', level: 2 },
      { text: 'واحة تاريخية اشتهرت بأعمدتها الرومانية ومسرحها القديم', level: 3 },
    ],
  },
  {
    word: 'بتراء',
    category: 'history',
    tier: 'common',
    clues: [
      { text: 'مدينة أردنية أثرية منحوتة في الصخر الوردي من عجائب الدنيا', level: 1 },
      { text: 'عاصمة الأنباط القديمة الشهيرة بمعلم الخزنة الصخري', level: 2 },
    ],
  },
  {
    word: 'أندلسي',
    category: 'history',
    tier: 'standard',
    clues: [
      { text: 'صفة للموشح والمعمار الذي ازدهر في قرطبة وغرناطة', level: 2 },
      { text: 'ينتسب إلى الحضارة العربية الإسلامية في شبه الجزيرة الإيبيرية', level: 3 },
    ],
  },
  {
    word: 'مئذنة',
    category: 'history',
    tier: 'common',
    clues: [
      { text: 'برج عالٍ يعلو المسجد يرفع منه النداء للصلاة', level: 1 },
      { text: 'منارة معمارية إسلامية تزين أفق المدن التاريخية', level: 2 },
    ],
  },
  {
    word: 'محراب',
    category: 'history',
    tier: 'standard',
    clues: [
      { text: 'تجويف في جدار المسجد يحدد اتجاه القبلة ويقف فيه الإمام', level: 2 },
      { text: 'موضع إمام المصلين في صدر المسجد', level: 3 },
    ],
  },
  {
    word: 'فسطاط',
    category: 'history',
    tier: 'advanced',
    clues: [
      { text: 'أول عاصمة إسلامية في مصر أسسها عمرو بن العاص قرب النيل', level: 2 },
      { text: 'خيمة كبيرة من الشعر أو المدينة التاريخية التي سبقت القاهرة', level: 3 },
    ],
  },
  {
    word: 'مراكش',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'مدينة مغربية سياحية شهيرة بلون مبانيها الأحمر وساحة جامع الفنا', level: 1 },
      { text: 'إحدى حواضر المغرب التاريخية الواقعة عند سفوح جبال الأطلس', level: 2 },
    ],
  },
  {
    word: 'طنجة',
    category: 'geography',
    tier: 'standard',
    clues: [
      { text: 'مدينة وميناء مغربي استراتيجي يطل على مضيق جبل طارق', level: 2 },
      { text: 'بوابة أفريقيا الشمالية ومسقط رأس الرحالة ابن بطوطة', level: 3 },
    ],
  },
  {
    word: 'أسوان',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'مدينة مصرية جنوبية تشتهر بالسد العالي ومعبد فيلة على النيل', level: 1 },
      { text: 'بوابة مصر الجنوبية المشهورة بالجرانيت والنوبة', level: 2 },
    ],
  },
  {
    word: 'أقصر',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'مدينة مصرية تضم الكرنك ووادي الملوك وتُعرف بمدينة المئة باب', level: 1 },
      { text: 'عاصمة مصر الفرعونية القديمة المعروفة قديمًا بطيبة', level: 2 },
    ],
  },
  {
    word: 'منامة',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'عاصمة مملكة البحرين وميناؤها الاقتصادي الرئيسي', level: 1 },
      { text: 'حاضرة خليجية تقع في شمال جزيرة البحرين', level: 2 },
    ],
  },
  {
    word: 'أبوظبي',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'عاصمة دولة الإمارات العربية المتحدة وأكبر إماراتها مساحة', level: 1 },
      { text: 'مدينة خليجية تضم جامع الشيخ زايد الكبير ومتحف اللوفر', level: 2 },
    ],
  },
  {
    word: 'صلالة',
    category: 'geography',
    tier: 'standard',
    clues: [
      { text: 'مدينة عُمانية جنوبية تشتهر بخريفها الأخضر وأشجار اللبان', level: 2 },
      { text: 'عاصمة محافظة ظفار المطلة على بحر العرب', level: 3 },
    ],
  },
  {
    word: 'نزوى',
    category: 'geography',
    tier: 'advanced',
    clues: [
      { text: 'مدينة عُمانية تاريخية شهيرة بقلعتها الدائرية وأفلاجها القديمة', level: 2 },
      { text: 'عاصمة عُمان القديمة الملقبة ببيضة الإسلام', level: 3 },
    ],
  },
  {
    word: 'قيروان',
    category: 'geography',
    tier: 'standard',
    clues: [
      { text: 'مدينة تونسية تاريخية أسسها عقبة بن نافع وتضم جامعها الشهير', level: 2 },
      { text: 'أول مدينة إسلامية شُيدت في بلاد المغرب العربي', level: 3 },
    ],
  },
  {
    word: 'غدامس',
    category: 'geography',
    tier: 'advanced',
    clues: [
      { text: 'واحة ليبية أثرية عريقة تُلقب بلؤلؤة الصحراء وتشتهر بمعمارها الأبيض', level: 2 },
      { text: 'مدينة صحراوية تاريخية على مثلث الحدود الليبية التونسية الجزائرية', level: 3 },
    ],
  },
  {
    word: 'رخام',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'صخر متحول مصقول جميل العروق يُستخدم في الأرضيات والتماثيل', level: 1 },
      { text: 'حجر كلسي متبلور اشتهرت به القصور والمساجد التاريخية', level: 2 },
    ],
  },
  {
    word: 'جرانيت',
    category: 'science',
    tier: 'standard',
    clues: [
      { text: 'صخر ناري شديد الصلابة يتكون من الكوارتز والفلسبار والميكا', level: 2 },
      { text: 'حجر صلب استخدمه قدماء المصريين في نحت المسلات والتماثيل', level: 3 },
    ],
  },
  {
    word: 'قصدير',
    category: 'science',
    tier: 'advanced',
    clues: [
      { text: 'معدن أبيض مرن يُخلط مع النحاس لصنع سبيكة البرونز', level: 2 },
      { text: 'عنصر فلزي رمزه Sn يدخل في لحام الدوائر الإلكترونية', level: 3 },
    ],
  },
  {
    word: 'رصاص',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'معدن ثقيل رمادي رمزه Pb، أو قلب قلم الكتابة القابل للمسح', level: 1 },
      { text: 'فلز كثيف يُستخدم في الحماية من الأشعة والبطاريات', level: 2 },
    ],
  },
  {
    word: 'برونز',
    category: 'history',
    tier: 'standard',
    clues: [
      { text: 'سبيكة معدنية من النحاس والقصدير أطلقت اسمها على عصر تاريخي', level: 2 },
      { text: 'معدن الميدالية المخصصة للمركز الثالث في الأولمبياد', level: 3 },
    ],
  },
  {
    word: 'فولاذ',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'سبيكة شديدة الصلابة من الحديد والكربون تُبنى بها الجسور وناطحات السحاب', level: 1 },
      { text: 'معدن صلب مقاوم للالتواء يصنع منه الصلب والهياكل المعدنية', level: 2 },
    ],
  },
  {
    word: 'سباقات',
    category: 'sports',
    tier: 'common',
    clues: [
      { text: 'منافسات متعددة في الجري أو السباحة أو السيارات لقياس السرعة', level: 1 },
      { text: 'جمع سباق في مضمار ألعاب القوى والحلبات', level: 2 },
    ],
  },
  {
    word: 'تجديف',
    category: 'sports',
    tier: 'standard',
    clues: [
      { text: 'رياضة مائية يُدفع فيها القارب باستخدام المجاديف في الأنهار والبحيرات', level: 2 },
      { text: 'سباق قوارب أولمبي يعتمد على قوة الذراعين وتناسق الفريق', level: 3 },
    ],
  },
  {
    word: 'مبارزة',
    category: 'sports',
    tier: 'standard',
    clues: [
      { text: 'رياضة قتالية أولمبية تُلعب بالسيف الرياضي مع قناع واقٍ', level: 2 },
      { text: 'منازلة رياضية بسلاح الشيش أو السيف وفق قواعد دقيقة', level: 3 },
    ],
  },
  {
    word: 'جمباز',
    category: 'sports',
    tier: 'common',
    clues: [
      { text: 'رياضة تعتمد على المرونة والتوازن والحركات البهلوانية الرشيقة', level: 1 },
      { text: 'مسابقة أولمبية تُؤدى على الحصان والحلقات والبساط الأرضي', level: 2 },
    ],
  },
  {
    word: 'عداء',
    category: 'sports',
    tier: 'common',
    clues: [
      { text: 'رياضي محترف يتسابق في الجري على المضمار أو الماراثون', level: 1 },
      { text: 'متسابق سريع الخطو في ألعاب القوى', level: 2 },
    ],
  },
  {
    word: 'حارس',
    category: 'sports',
    tier: 'common',
    clues: [
      { text: 'اللاعب الوحيد المسموح له بلمس الكرة بيديه داخل منطقة الجزاء', level: 1 },
      { text: 'حامي المرمى أو المكلف بالسهر على أمن المكان', level: 2 },
    ],
  },
  {
    word: 'قناص',
    category: 'general',
    tier: 'standard',
    clues: [
      { text: 'ماهر في إصابة الأهداف البعيدة بدقة عالية، أو هداف متيقظ', level: 2 },
      { text: 'مصوب دقيق يترصد الفرصة السانحة', level: 3 },
    ],
  },
  {
    word: 'نديم',
    category: 'literature',
    tier: 'advanced',
    clues: [
      { text: 'جليس ومسامر يشارك صاحبه الحديث والأدب والشعر', level: 2 },
      { text: 'رفيق المجالس الأدبية في التراث العربي', level: 3 },
    ],
  },
  {
    word: 'سمير',
    category: 'literature',
    tier: 'standard',
    clues: [
      { text: 'من يتبادل الحديث والقصص الجميلة في ليالي السمر', level: 2 },
      { text: 'رفيق الليل الذي يأنس به الأصدقاء في الحكايات', level: 3 },
    ],
  },
  {
    word: 'أصيل',
    category: 'general',
    tier: 'standard',
    clues: [
      { text: 'عريق الجذور والمنبت، أو وقت اصفرار الشمس قبل الغروب', level: 2 },
      { text: 'نقي النسب وثابت القيم وضد الدخيل', level: 3 },
    ],
  },
  {
    word: 'وقور',
    category: 'general',
    tier: 'standard',
    clues: [
      { text: 'رزين هادئ الطبع يتحلى بالهيبة والاتزان', level: 2 },
      { text: 'رصين المظهر والقول بعيد عن الطيش', level: 3 },
    ],
  },
  {
    word: 'نبيل',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'شريف المقصد وكريم الأخلاق، أو حامل جائزة عالمية للسلام والعلوم', level: 1 },
      { text: 'رفيع الخلق وشهم في تعامله مع الناس', level: 2 },
    ],
  },
  {
    word: 'غزير',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'كثير التدفق والوفرة كالمطر المنهمر أو العلم الوافر', level: 1 },
      { text: 'وافر الكثرة وضد القليل الشحيح', level: 2 },
    ],
  },
  // ==================== EXTRA 7-LETTER & ADVANCED ARABIC ENTRIES ====================
  {
    word: 'مغناطيس',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'جسم يولد مجالًا يجذب الحديد والنيكل والكوبالت وله قطبان', level: 1 },
      { text: 'أداة فيزيائية قطباها شمالي وجنوبي تستعمل في البوصلة والمولدات', level: 2 },
    ],
  },
  {
    word: 'ديناصور',
    category: 'animals',
    tier: 'common',
    clues: [
      { text: 'زاحف عملاق منقرض ساد الأرض قبل ملايين السنين', level: 1 },
      { text: 'كائن أحفوري ضخم من عصور ما قبل التاريخ مثل التيرانوصور', level: 2 },
    ],
  },
  {
    word: 'سيليكون',
    category: 'science',
    tier: 'standard',
    clues: [
      { text: 'عنصر شبه فلزي أساس صناعة الرقائق الإلكترونية والزجاج والرمل', level: 2 },
      { text: 'عنصر كيميائي عدده الذري 14 يشكل نحو ربع قشرة الأرض', level: 3 },
    ],
  },
  {
    word: 'كالسيوم',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'عنصر معدني ضروري لبناء العظام والأسنان ومتوفر في الحليب', level: 1 },
      { text: 'فلز قلوي ترابي رمزه الكيميائي Ca يبني قشور البيض والأصداف', level: 2 },
    ],
  },
  {
    word: 'مختبرات',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'معامل مجهزة لإجراء الفحوصات الطبية والتجارب العلمية', level: 1 },
      { text: 'أماكن متخصصة للتحاليل والأبحاث الكيميائية والحيوية', level: 2 },
    ],
  },
  {
    word: 'الصومال',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'دولة عربية تقع في القرن الأفريقي وعاصمتها مقديشو', level: 1 },
      { text: 'بلد عربي يمتلك أطول ساحل في قارة أفريقيا على المحيط الهندي', level: 2 },
    ],
  },
  {
    word: 'إفريقيا',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'ثاني أكبر قارات العالم مساحة وسكانًا وتضم الصحراء الكبرى ونهر النيل', level: 1 },
      { text: 'القارة السمراء التي تضم أربعًا وخمسين دولة ومهد الحضارة المصرية', level: 2 },
    ],
  },
  {
    word: 'ماليزيا',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'دولة في جنوب شرق آسيا عاصمتها كوالالمبور وتشتهر ببرجي بتروناس', level: 1 },
      { text: 'بلد آسيوي ينقسم إلى شبه جزيرة وجزء من جزيرة بورنيو', level: 2 },
    ],
  },
  {
    word: 'فينيقيا',
    category: 'history',
    tier: 'standard',
    clues: [
      { text: 'حضارة بحرية قديمة على ساحل الشام ابتكرت الأبجدية الأولى', level: 2 },
      { text: 'موطن التجار الملاحين في صور وصيدا وجبيل الذين نشروا الحروف الهجائية', level: 3 },
    ],
  },
  {
    word: 'إشبيلية',
    category: 'history',
    tier: 'standard',
    clues: [
      { text: 'مدينة أندلسية تاريخية تشتهر بمنارة الخيرالدا ونهر الوادي الكبير', level: 2 },
      { text: 'حاضرة أندلسية عريقة حكمها بنو عباد والموحدون في جنوب إسبانيا', level: 3 },
    ],
  },
  {
    word: 'بورسعيد',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'مدينة وميناء مصري عند المدخل الشمالي لقناة السويس على المتوسط', level: 1 },
      { text: 'مدينة الباسلة التي تربط البحر المتوسط بقناة السويس', level: 2 },
    ],
  },
  {
    word: 'المتنبي',
    category: 'literature',
    tier: 'common',
    clues: [
      { text: 'شاعر عربي عباسي شهير قائل بيت الخيل والليل والبيداء تعرفني', level: 1 },
      { text: 'أحمد بن الحسين الكوفي أحد أعظم شعراء الحكمة والفخر في العربية', level: 2 },
    ],
  },
  {
    word: 'برمجيات',
    category: 'technology',
    tier: 'common',
    clues: [
      { text: 'مجموعة التطبيقات والأنظمة التي تشغل الحواسيب والهواتف الذكية', level: 1 },
      { text: 'شفرات وتطبيقات رقمية تقابل العتاد الصلب في الحاسوب', level: 2 },
    ],
  },
  {
    word: 'فقاريات',
    category: 'animals',
    tier: 'standard',
    clues: [
      { text: 'حيوانات تمتلك عمودًا فقريًا كالأسماك والطيور والزواحف والثدييات', level: 2 },
      { text: 'شعبة حيوانية تتميز بهيكل عظمي أو غضروفي داخلي داعم', level: 3 },
    ],
  },
  {
    word: 'موسيقار',
    category: 'literature',
    tier: 'common',
    clues: [
      { text: 'فنان يؤلف الألحان أو يعزف باحتراف على الآلات الموسيقية', level: 1 },
      { text: 'ملحن ومبدع في فنون الأنغام والإيقاع', level: 2 },
    ],
  },
  {
    word: 'الغزالي',
    category: 'history',
    tier: 'standard',
    clues: [
      { text: 'مفكر وفيلسوف مسلم شهير بلقب حجة الإسلام ومؤلف إحياء علوم الدين', level: 2 },
      { text: 'صاحب كتاب تهافت الفلاسفة والمنقذ من الضلال', level: 3 },
    ],
  },
  {
    word: 'تضاريس',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'أشكال سطح الأرض الطبيعية من جبال وهضاب وسهول ووديان', level: 1 },
      { text: 'ملامح القشرة الأرضية المرتفعة والمنخفضة على الخرائط', level: 2 },
    ],
  },
  {
    word: 'استوائي',
    category: 'geography',
    tier: 'standard',
    clues: [
      { text: 'مناخ حار رطب غزير الأمطار يسود المناطق القريبة من خط الاستواء', level: 2 },
      { text: 'صفة للغابات المطيرة الكثيفة في الأمازون والكونغو', level: 3 },
    ],
  },
  {
    word: 'رياضيات',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'علم الأعداد والهندسة والجبر والتحليل والمنطق الكمي', level: 1 },
      { text: 'لغة العلوم الدقيقة التي تدرس الكميات والعلاقات والفضاء', level: 2 },
    ],
  },
  {
    word: 'بصريات',
    category: 'science',
    tier: 'standard',
    clues: [
      { text: 'فرع من الفيزياء يدرس طبيعة الضوء وانعكاسه وانكساره والعدسات', level: 2 },
      { text: 'علم أسسه ابن الهيثم في كتابه الشهير المناظر', level: 3 },
    ],
  },
  {
    word: 'معلومات',
    category: 'technology',
    tier: 'common',
    clues: [
      { text: 'بيانات منظمة ومعالجة تعطي معنى واضحًا ومفيدًا للإنسان', level: 1 },
      { text: 'حصيلة المعارف والأخبار المنقولة عبر الشبكات والكتب', level: 2 },
    ],
  },
  {
    word: 'اتصالات',
    category: 'technology',
    tier: 'common',
    clues: [
      { text: 'أنظمة نقل الصوت والصورة والبيانات عبر الأسلاك أو الأقمار الصناعية', level: 1 },
      { text: 'شبكات الربط اللاسلكية والألياف الضوئية بين الأجهزة', level: 2 },
    ],
  },
  {
    word: 'مستقبل',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'الزمن الآتي الذي لم يأتِ بعد وضد الماضي', level: 1 },
      { text: 'أفق الأيام القادمة وما يخطط له الإنسان', level: 2 },
    ],
  },
  {
    word: 'ابتكار',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'تقديم فكرة أو طريقة جديدة مبدعة لم تُسبق', level: 1 },
      { text: 'إبداع حلول أصيلة تطور العمل والعلوم', level: 2 },
    ],
  },
  {
    word: 'اختراع',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'ابتكار آلة أو تقنية جديدة تحل مشكلة عملية كالمصباح والهاتف', level: 1 },
      { text: 'إيجاد جهاز أو أسلوب غير مسبوق يُسجل ببراءة', level: 2 },
    ],
  },
  {
    word: 'اكتشاف',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'كشف حقيقة أو ظاهرة طبيعية أو مكان لم يكن معروفًا من قبل', level: 1 },
      { text: 'بلوغ مجهول علمي أو جغرافي بالبحث والتجربة', level: 2 },
    ],
  },
  {
    word: 'عبقرية',
    category: 'general',
    tier: 'standard',
    clues: [
      { text: 'قدرة عقلية وإبداعية فائقة تتجاوز المألوف في العلوم أو الفنون', level: 2 },
      { text: 'نبوغ فكري متميز ينتج أعمالًا خالدة', level: 3 },
    ],
  },
  {
    word: 'عنكبوت',
    category: 'animals',
    tier: 'common',
    clues: [
      { text: 'كائن مفصلي ذو ثماني أرجل ينسج خيوطًا حريرية لصيد فرائسه', level: 1 },
      { text: 'مخلوق صغير ليس من الحشرات يُعرف بشباكه الهندسية الدقيقة', level: 2 },
    ],
  },
  {
    word: 'كيميائي',
    category: 'science',
    tier: 'standard',
    clues: [
      { text: 'عالم يدرس التفاعلات بين العناصر والمركبات، أو وصف لتفاعل المادة', level: 2 },
      { text: 'متخصص في المختبرات والجدول الدوري والروابط الذرية', level: 3 },
    ],
  },
  {
    word: 'زبرجد',
    category: 'science',
    tier: 'advanced',
    clues: [
      { text: 'حجر كريم قديم بلون أخضر مصفر أو أزرق بحري صافي', level: 2 },
      { text: 'معدن ثمين يُعد في الجواهر رفيع القيمة ويشبه الزمرد لونًا', level: 3 },
    ],
  },
  {
    word: 'لجين',
    category: 'science',
    tier: 'advanced',
    clues: [
      { text: 'اسم أدبي عربي أصيل يطلق على معدن الفضة الخالصة', level: 2 },
      { text: 'لفظ فصيح للفضة المذابة أو اللامعة في الشعر العربي', level: 3 },
    ],
  },
  {
    word: 'عسجد',
    category: 'science',
    tier: 'advanced',
    clues: [
      { text: 'لفظ عربي فصيح يطلق على الذهب الخالص أو الجواهر النفيسة', level: 2 },
      { text: 'اسم قديم للذهب الأصفر في المعاجم العربية', level: 3 },
    ],
  },
  {
    word: 'نضار',
    category: 'science',
    tier: 'advanced',
    clues: [
      { text: 'الذهب الخالص الصافي أو الخشب الجيد الصلب', level: 2 },
      { text: 'معدن نفيس أصفر البريق يصفه الشعراء بنقائه', level: 3 },
    ],
  },
  {
    word: 'أثير',
    category: 'science',
    tier: 'advanced',
    clues: [
      { text: 'وسط لطيف افترضه القدماء لنقل الموجات، أو مجال البث الإذاعي', level: 2 },
      { text: 'فضاء الموجات اللاسلكية أو المفضّل المقرّب عند صاحبه', level: 3 },
    ],
  },
  {
    word: 'فيافي',
    category: 'geography',
    tier: 'advanced',
    clues: [
      { text: 'جمع فيفاء وهي الصحاري الواسعة الفسيحة التي لا ماء فيها', level: 2 },
      { text: 'مفاوز وقفار ممتدة في الشعر العربي القديم', level: 3 },
    ],
  },
  {
    word: 'جلمود',
    category: 'nature',
    tier: 'advanced',
    clues: [
      { text: 'صخر عظيم صلب شديد القساوة ذكره امرؤ القيس في معلقته', level: 2 },
      { text: 'حجر ضخم أملس حطّه السيل من علٍ في البيت الشعري الشهير', level: 3 },
    ],
  },
  {
    word: 'صوان',
    category: 'science',
    tier: 'advanced',
    clues: [
      { text: 'حجر صلب قاسٍ يتطاير منه الشرر عند قدحه استُخدم في العصر الحجري', level: 2 },
      { text: 'صخر كوارتزي دقيق الحبيبات صنع منه الإنسان الأول رؤوس السهام', level: 3 },
    ],
  },

  // ==================== EXPANDED RICH DIVERSITY ENTRIES (5..7 LETTERS) ====================
  // 5-Letter Expansion across all domains
  {
    word: 'أمواج',
    category: 'nature',
    tier: 'common',
    clues: [
      { text: 'تلاطم مياه البحر صعودًا وهبوطًا بفعل حركة الرياح', level: 1 },
      { text: 'تيارات سطحية متعاقبة تعلو وتنخفض فوق البحار والمحيطات', level: 2 },
    ],
  },
  {
    word: 'ملاحم',
    category: 'literature',
    tier: 'standard',
    clues: [
      { text: 'قصائد سردية طويلة تروي بطولات تاريخية وأساطير خالدة', level: 2 },
      { text: 'أعمال شعرية كبرى تسرد معارك الأبطال مثل الإلياذة', level: 3 },
    ],
  },
  {
    word: 'روافد',
    category: 'geography',
    tier: 'standard',
    clues: [
      { text: 'مجارٍ مائية وجداول تصب في النهر الرئيسي فتزيد منسوبه', level: 2 },
      { text: 'أنهار فرعية تغذي النهر الأكبر على طول مجراه', level: 3 },
    ],
  },
  {
    word: 'مجرات',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'تجمعات هائلة من مليارات النجوم والكواكب والغبار الكوني', level: 1 },
      { text: 'جزر كونية عملاقة تدور فيها المنظومات النجمية مثل درب التبانة', level: 2 },
    ],
  },
  {
    word: 'بواخر',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'سفن بحرية كبيرة تعمل بالمحركات وتنقل الركاب والبضائع', level: 1 },
      { text: 'مراكب ضخمة تمخر عباب البحار والمحيطات', level: 2 },
    ],
  },
  {
    word: 'مراعي',
    category: 'nature',
    tier: 'common',
    clues: [
      { text: 'مساحات عشبية خضراء تتغذى فيها القطعان والمواشي', level: 1 },
      { text: 'أراضٍ طبيعية غنية بالكلأ ترعاها الإبل والأغنام', level: 2 },
    ],
  },
  {
    word: 'سواحل',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'المناطق والشواطئ الممتدة على حافة البحار والمحيطات', level: 1 },
      { text: 'شريط اليابسة الملاصق للمسطحات المائية الكبيرة', level: 2 },
    ],
  },
  {
    word: 'معادن',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'مواد طبيعية صلبة تُستخرج من باطن الأرض كالحديد والنحاس', level: 1 },
      { text: 'عناصر ومواد متبلورة تدخل في الصناعات والتغذية الحيوية', level: 2 },
    ],
  },
  {
    word: 'أعمدة',
    category: 'history',
    tier: 'common',
    clues: [
      { text: 'دعائم حجرية طويلة تحمل الأسقف في المعابد والقصور القديمة', level: 1 },
      { text: 'أساطين معمارية مزخرفة شُيّدت في الحضارات الإغريقية والرومانية', level: 2 },
    ],
  },
  {
    word: 'خمائل',
    category: 'nature',
    tier: 'advanced',
    clues: [
      { text: 'شجر كثيف ملتف الأغصان ورياض نضرة وارفة الظلال', level: 2 },
      { text: 'أجمات خضراء وارفة يتغنى بها الشعراء في وصف الطبيعة', level: 3 },
    ],
  },
  {
    word: 'سبائك',
    category: 'science',
    tier: 'standard',
    clues: [
      { text: 'كتل معدنية مصهورة أو مخلوطة تُصب في قوالب منتظمة', level: 2 },
      { text: 'مزيج من معدنين أو أكثر يُصهر معًا لزيادة الصلابة والمتانة', level: 3 },
    ],
  },
  {
    word: 'ثعالب',
    category: 'animals',
    tier: 'common',
    clues: [
      { text: 'حيوانات برية ماكرة من الفصيلة الكلبية ذات ذيل كثيف', level: 1 },
      { text: 'مخلوقات صحراوية وغابية ضُرب المثل بدهائها في الحكايات', level: 2 },
    ],
  },
  {
    word: 'نسائم',
    category: 'nature',
    tier: 'common',
    clues: [
      { text: 'هبات هواء رقيقة لطيفة تهب في الصباح والأصيل', level: 1 },
      { text: 'تيارات هوائية عليلة تنعش الأجواء بلا عصف', level: 2 },
    ],
  },
  {
    word: 'مراسم',
    category: 'general',
    tier: 'standard',
    clues: [
      { text: 'تقاليد وبروتوكولات رسمية تُتبع في الاستقبالات والاحتفالات', level: 2 },
      { text: 'طقوس منظمة تسبق المهرجانات الرسمية وتختتمها', level: 3 },
    ],
  },
  {
    word: 'مؤتمر',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'اجتماع موسع يضم باحثين أو قادة لمناقشة قضية مشتركة', level: 1 },
      { text: 'لقاء علمي أو دولي تُعرض فيه الأبحاث وتصدر التوصيات', level: 2 },
    ],
  },
  {
    word: 'تحكيم',
    category: 'sports',
    tier: 'common',
    clues: [
      { text: 'إدارة المباريات الرياضية وتطبيق قوانينها بين المتنافسين', level: 1 },
      { text: 'مهمة إطلاق الصافرة واحتساب الأخطاء في الملاعب', level: 2 },
    ],
  },
  {
    word: 'مضمار',
    category: 'sports',
    tier: 'standard',
    clues: [
      { text: 'مسار وساحة مخصصة لسباقات الخيل أو ألعاب القوى', level: 2 },
      { text: 'حلبة دائرية أو مستقيمة يتنافس عليها العدّاؤون', level: 3 },
    ],
  },
  {
    word: 'شاشات',
    category: 'technology',
    tier: 'common',
    clues: [
      { text: 'ألواح العرض المرئية في الحواسيب والهواتف الذكية والتلفاز', level: 1 },
      { text: 'واجهات بصرية تعمل بعضها باللمس لعرض البيانات والصور', level: 2 },
    ],
  },
  {
    word: 'خوادم',
    category: 'technology',
    tier: 'standard',
    clues: [
      { text: 'حواسيب مركزية تستضيف المواقع وتزود الشبكات بالبيانات', level: 2 },
      { text: 'أنظمة رقمية فائقة القدرة تعالج طلبات المستخدمين عبر الشبكة', level: 3 },
    ],
  },
  {
    word: 'سرايا',
    category: 'history',
    tier: 'advanced',
    clues: [
      { text: 'فرق عسكرية استطلاعية في التاريخ العربي الإسلامي', level: 2 },
      { text: 'طلائع وكتائب خفيفة الحركة تسير ليلًا أو نهارًا في المهام الحربية', level: 3 },
    ],
  },
  {
    word: 'شعراء',
    category: 'literature',
    tier: 'common',
    clues: [
      { text: 'أدباء ينظمون الكلام الموزون المقفى للتعبير عن المشاعر والأفكار', level: 1 },
      { text: 'أصحاب الدواوين والقصائد في سوق عكاظ والمجالس الأدبية', level: 2 },
    ],
  },
  {
    word: 'حدائق',
    category: 'plants',
    tier: 'common',
    clues: [
      { text: 'مساحات منسقة تُغرس فيها الأزهار والأشجار للنزهة والراحة', level: 1 },
      { text: 'متنزهات خضراء عامة تجمع بين الظلال والنباتات المزهرة', level: 2 },
    ],
  },
  {
    word: 'سنابل',
    category: 'plants',
    tier: 'common',
    clues: [
      { text: 'أطراف سيقان القمح والشعير التي تحمل الحبوب الذهبية', level: 1 },
      { text: 'أجزاء مثمرة تتمايل في الحقول قبيل موسم الحصاد', level: 2 },
    ],
  },
  {
    word: 'عناكب',
    category: 'animals',
    tier: 'common',
    clues: [
      { text: 'مفصليات ثمانية الأرجل تنسج خيوطًا حريرية لاصطياد فرائسها', level: 1 },
      { text: 'كائنات دقيقة تبني شباكًا هندسية متقنة من الخيوط الحريرية', level: 2 },
    ],
  },
  {
    word: 'عقارب',
    category: 'animals',
    tier: 'common',
    clues: [
      { text: 'مفصليات صحراوية سامة تحمل إبرة لاسعة في نهاية ذيلها', level: 1 },
      { text: 'كائنات ليلية من فصيلة العنكبيات تعيش تحت الصخور وفي الرمال', level: 2 },
    ],
  },

  // 6-Letter Expansion across all domains
  {
    word: 'شلالات',
    category: 'nature',
    tier: 'common',
    clues: [
      { text: 'مساقط مياه طبيعية تنحدر بقوة من حافة المرتفعات الصخرية', level: 1 },
      { text: 'انهيارات مائية نهرية شهيرة مثل نياجرا وفيكتوريا', level: 2 },
    ],
  },
  {
    word: 'بحيرات',
    category: 'nature',
    tier: 'common',
    clues: [
      { text: 'مسطحات مائية عذبة أو مالحة تحيط بها اليابسة من كل جانب', level: 1 },
      { text: 'أحواض مائية طبيعية ساكنة تتغذى من الأنهار والينابيع', level: 2 },
    ],
  },
  {
    word: 'ينابيع',
    category: 'nature',
    tier: 'common',
    clues: [
      { text: 'عيون مياه طبيعية عذبة تتدفق من باطن الأرض تلقائيًا', level: 1 },
      { text: 'مخارج جوفية للمياه الجارية عند سفوح الجبال والوديان', level: 2 },
    ],
  },
  {
    word: 'عواصف',
    category: 'nature',
    tier: 'common',
    clues: [
      { text: 'اضطرابات جوية عنيفة تصحبها رياح قوية وأمطار أو رمال', level: 1 },
      { text: 'تقلبات مناخية شديدة تضرب البحار أو الصحاري', level: 2 },
    ],
  },
  {
    word: 'أعاصير',
    category: 'nature',
    tier: 'common',
    clues: [
      { text: 'دوامات رياح عنيفة سريعة الدوران تتشكل فوق المحيطات الاستوائية', level: 1 },
      { text: 'منظومات جوية دوارة شديدة التدمير ذات عين هادئة في مركزها', level: 2 },
    ],
  },
  {
    word: 'براكين',
    category: 'nature',
    tier: 'common',
    clues: [
      { text: 'فوهات جبلية تقذف الحمم المنصهرة والرماد من باطن الأرض', level: 1 },
      { text: 'فتحات في القشرة الأرضية تندفع منها الصهارة والغازات', level: 2 },
    ],
  },
  {
    word: 'محميات',
    category: 'nature',
    tier: 'common',
    clues: [
      { text: 'مناطق طبيعية محمية قانونيًا للحفاظ على الحياة البرية والنباتية', level: 1 },
      { text: 'ملاذات بيئية تصون الكائنات النادرة من الصيد والانقراض', level: 2 },
    ],
  },
  {
    word: 'تيارات',
    category: 'nature',
    tier: 'standard',
    clues: [
      { text: 'حركات منتظمة ومستمرة للكتل المائية أو الهوائية في الطبيعة', level: 2 },
      { text: 'أنهر غير مرئية من الماء الدافئ أو البارد تجري وسط المحيطات', level: 3 },
    ],
  },
  {
    word: 'نباتات',
    category: 'plants',
    tier: 'common',
    clues: [
      { text: 'كائنات حية خضراء تصنع غذاءها بنفسها عبر البناء الضوئي', level: 1 },
      { text: 'مملكة حية جذرية تثبت التربة وتنتج الأكسجين والثمار', level: 2 },
    ],
  },
  {
    word: 'بساتين',
    category: 'plants',
    tier: 'common',
    clues: [
      { text: 'أراضٍ زراعية واسعة مغروسة بأشجار الفاكهة والنخيل والزهور', level: 1 },
      { text: 'جنان مثمرة تحيط بها الأسوار وتروى بالسواقي والأفلاج', level: 2 },
    ],
  },
  {
    word: 'أزاهير',
    category: 'plants',
    tier: 'standard',
    clues: [
      { text: 'جمع زهرة وهي الأجزاء الملونة العطرة التي تتفتح في الربيع', level: 2 },
      { text: 'نوّار النبات الذي يجذب النحل والفراشات بألوانه وعبقه', level: 3 },
    ],
  },
  {
    word: 'زيتونة',
    category: 'plants',
    tier: 'common',
    clues: [
      { text: 'شجرة مباركة معمرة دائمة الخضرة يُستخرج من ثمارها زيت شهير', level: 1 },
      { text: 'شجرة متوسطية عريقة يرمز غصنها إلى السلام العالمي', level: 2 },
    ],
  },
  {
    word: 'خيزران',
    category: 'plants',
    tier: 'standard',
    clues: [
      { text: 'نبات خشبي مجوف سريع النمو تتغذى عليه حيوانات الباندا', level: 2 },
      { text: 'سيقان مرنة متينة يُصنع منها الأثاث الخفيف والسلال اليدوية', level: 3 },
    ],
  },
  {
    word: 'صفصافة',
    category: 'plants',
    tier: 'standard',
    clues: [
      { text: 'شجرة وارفة الظلال تنبت عادة على ضفاف الأنهار والينابيع', level: 2 },
      { text: 'شجرة رشيقة الأغصان تتدلى فروعها الطويلة نحو الماء', level: 3 },
    ],
  },
  {
    word: 'عصافير',
    category: 'animals',
    tier: 'common',
    clues: [
      { text: 'طيور صغيرة رشيقة تشتهر بالزقزقة والتغريد بين الأغصان', level: 1 },
      { text: 'جواثم مغردة تبني أعشاشها في الأشجار وشرفات المنازل', level: 2 },
    ],
  },
  {
    word: 'خفافيش',
    category: 'animals',
    tier: 'common',
    clues: [
      { text: 'الثدييات الوحيدة القادرة على الطيران وتستخدم الصدى للتوجيه ليلًا', level: 1 },
      { text: 'كائنات ليلية تسكن الكهوف وتبصر طريقها بالموجات الصوتية', level: 2 },
    ],
  },
  {
    word: 'فراشات',
    category: 'animals',
    tier: 'common',
    clues: [
      { text: 'حشرات رقيقة ذات أجنحة ملونة زاهية تتنقل بين الأزهار', level: 1 },
      { text: 'كائنات تتحول من يرقات وشرانق إلى مخلوقات مجنحة بديعة', level: 2 },
    ],
  },
  {
    word: 'دلافين',
    category: 'animals',
    tier: 'common',
    clues: [
      { text: 'ثدييات بحرية ذكية تجيد السباحة والقفز فوق أمواج البحر', level: 1 },
      { text: 'كائنات بحرية اجتماعية تتواصل بالصفير وتساعد التائهين أحيانًا', level: 2 },
    ],
  },
  {
    word: 'ثعابين',
    category: 'animals',
    tier: 'common',
    clues: [
      { text: 'زواحف طويلة مرنة الجسم تزحف على بطنها بلا قوائم', level: 1 },
      { text: 'حيات سامة أو عاصرة تبدل جلدها بشكل دوري عند النمو', level: 2 },
    ],
  },
  {
    word: 'بطاريق',
    category: 'animals',
    tier: 'common',
    clues: [
      { text: 'طيور بحرية لا تطير لكنها تسبح بمهارة في المياه القطبية', level: 1 },
      { text: 'طيور ترتدي حلة سوداء وبيضاء وتعيش غالبًا في نصف الأرض الجنوبي', level: 2 },
    ],
  },
  {
    word: 'نعامات',
    category: 'animals',
    tier: 'common',
    clues: [
      { text: 'أضخم الطيور حجمًا على الإطلاق وأسرعها عدوًا على اليابسة', level: 1 },
      { text: 'طيور إفريقية طويلة العنق والساقين تضع أكبر بيضة في عالم الطيور', level: 2 },
    ],
  },
  {
    word: 'زرافات',
    category: 'animals',
    tier: 'common',
    clues: [
      { text: 'أطول الحيوانات البرية قامةً ورقبةً تتغذى على قمم الأشجار', level: 1 },
      { text: 'ثدييات إفريقية مرقطة الجلد تعيش في سهول السافانا', level: 2 },
    ],
  },
  {
    word: 'ثدييات',
    category: 'animals',
    tier: 'common',
    clues: [
      { text: 'طائفة من الفقاريات تلد صغارها وترضعهم وتنظم حرارة جسمها', level: 1 },
      { text: 'كائنات حية يغطي جسمها الشعر أو الفراء وتتنفس بالرئتين', level: 2 },
    ],
  },
  {
    word: 'البصرة',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'مدينة عراقية عريقة وميناء تاريخي عند شط العرب جنوب العراق', level: 1 },
      { text: 'المدينة التي ارتبطت بفيحاء الأدب وملتقى نهري دجلة والفرات', level: 2 },
    ],
  },
  {
    word: 'الرباط',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'عاصمة المملكة المغربية المطلة على المحيط الأطلسي', level: 1 },
      { text: 'مدينة مغربية عريقة تضم صومعة حسان وقصبة الأوداية', level: 2 },
    ],
  },
  {
    word: 'الدوحة',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'عاصمة دولة قطر المطلة على الخليج العربي', level: 1 },
      { text: 'حاضرة خليجية حديثة اشتهرت بكورنيشها ومتحف الفن الإسلامي', level: 2 },
    ],
  },
  {
    word: 'الأقصر',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'مدينة مصرية تاريخية تُلقب بمدينة المائة باب وتضم معبد الكرنك', level: 1 },
      { text: 'عاصمة مصر القديمة طيبة التي تحتضن وادي الملوك والملكات', level: 2 },
    ],
  },
  {
    word: 'الموصل',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'مدينة عراقية كبرى على ضفاف دجلة عُرفت قديمًا بالحدباء', level: 1 },
      { text: 'ثاني أكبر مدن العراق وتجاور أطلال نينوى الآشورية', level: 2 },
    ],
  },
  {
    word: 'بنغازي',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'ثاني أكبر المدن الليبية وتطل على خليج سرت بالبحر المتوسط', level: 1 },
      { text: 'مدينة ليبية شرقية عريقة في إقليم برقة التاريخي', level: 2 },
    ],
  },
  {
    word: 'إفريقي',
    category: 'geography',
    tier: 'standard',
    clues: [
      { text: 'منسوب إلى القارة السمراء ثاني أكبر قارات العالم مساحةً', level: 2 },
      { text: 'صفة لما ينتمي إلى قارة النيل والصحراء الكبرى وسهول السافانا', level: 3 },
    ],
  },
  {
    word: 'بغدادي',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'منسوب إلى عاصمة العراق الواقعة على ضفاف نهر دجلة', level: 1 },
      { text: 'صفة لمن ينتمي إلى حاضرة الخلافة العباسية ومدينة السلام', level: 2 },
    ],
  },
  {
    word: 'مماليك',
    category: 'history',
    tier: 'common',
    clues: [
      { text: 'سلالة حكمت مصر والشام وصدت الغزو المغولي في معركة عين جالوت', level: 1 },
      { text: 'دولة إسلامية تاريخية برزت فيها العمارة البديعة في القاهرة وحلب', level: 2 },
    ],
  },
  {
    word: 'فرعوني',
    category: 'history',
    tier: 'common',
    clues: [
      { text: 'منسوب إلى ملوك مصر القديمة وبناة الأهرامات والمعابد', level: 1 },
      { text: 'طراز حضاري ومعماري عريق ازدهر على ضفاف النيل منذ آلاف السنين', level: 2 },
    ],
  },
  {
    word: 'عباسية',
    category: 'history',
    tier: 'standard',
    clues: [
      { text: 'منسوبة إلى الخلافة الإسلامية التي بلغت ذروتها العلمية في بغداد', level: 2 },
      { text: 'حقبة تاريخية ازدهرت فيها الترجمة وبيت الحكمة والفنون العربية', level: 3 },
    ],
  },
  {
    word: 'فينيقي',
    category: 'history',
    tier: 'standard',
    clues: [
      { text: 'منسوب إلى البحارة القدماء الذين نشروا الأبجدية على سواحل المتوسط', level: 2 },
      { text: 'شعب ملاحي قديم ازدهر في صور وصيدا وأسس قرطاج', level: 3 },
    ],
  },
  {
    word: 'تاريخي',
    category: 'history',
    tier: 'common',
    clues: [
      { text: 'مرتبط بأحداث الماضي المسجلة وتراث الحضارات الإنسانية', level: 1 },
      { text: 'صفة للأحداث والمآثر الكبرى التي خلّدها سجل الزمن', level: 2 },
    ],
  },
  {
    word: 'مؤرخون',
    category: 'history',
    tier: 'standard',
    clues: [
      { text: 'علماء يدرسون ويوثقون وقائع الأمم والحضارات عبر العصور', level: 2 },
      { text: 'باحثون يحققون الروايات والآثار لتدوين سيرة الماضي مثل الطبري', level: 3 },
    ],
  },
  {
    word: 'حضارات',
    category: 'history',
    tier: 'common',
    clues: [
      { text: 'مراحل الرقي الثقافي والعمراني والعلمي التي بنتها الشعوب قديمًا وحديثًا', level: 1 },
      { text: 'إنجازات إنسانية متكاملة كالبابلية والمصرية القديمة والأندلسية', level: 2 },
    ],
  },
  {
    word: 'فارابي',
    category: 'history',
    tier: 'standard',
    clues: [
      { text: 'فيلسوف وعالم موسيقى إسلامي بارز لُقّب بالمعلم الثاني', level: 2 },
      { text: 'صاحب كتاب آراء أهل المدينة الفاضلة ومن كبار مفكري العصر الذهبي', level: 3 },
    ],
  },
  {
    word: 'موشحات',
    category: 'literature',
    tier: 'standard',
    clues: [
      { text: 'قصائد غنائية أندلسية ذات أوزان وقوافٍ متعددة متناغمة', level: 2 },
      { text: 'فن شعري نشأ في الأندلس واشتهر بالإنشاد والطرب مثل جادك الغيث', level: 3 },
    ],
  },
  {
    word: 'معلقات',
    category: 'literature',
    tier: 'common',
    clues: [
      { text: 'أشهر قصائد الشعر العربي الجاهلي التي عُلّقت بأذهان العرب', level: 1 },
      { text: 'سبع أو عشر قصائد عصماء لامرئ القيس وطرفة وعنترة وغيرهم', level: 2 },
    ],
  },
  {
    word: 'أقصوصة',
    category: 'literature',
    tier: 'standard',
    clues: [
      { text: 'قصة أدبية قصيرة مكثفة الأحداث والشخصيات تركز على لحظة مؤثرة', level: 2 },
      { text: 'فن سردي نثري وجيز يلتقط موقفًا إنسانيًا بلغة رشيقة', level: 3 },
    ],
  },
  {
    word: 'أساطير',
    category: 'literature',
    tier: 'common',
    clues: [
      { text: 'حكايات خرافية وتراثية قديمة تفسر الظواهر أو تمجد الأبطال', level: 1 },
      { text: 'مرويات خيالية تناقلتها الشعوب عبر الأجيال في الملاحم القديمة', level: 2 },
    ],
  },
  {
    word: 'مكتبات',
    category: 'literature',
    tier: 'common',
    clues: [
      { text: 'دور ومؤسسات تُحفظ فيها الكتب والمخطوطات للقراءة والبحث', level: 1 },
      { text: 'خزائن المعرفة التي تجمع أمهات الكتب والمراجع للدارسين', level: 2 },
    ],
  },
  {
    word: 'مؤلفات',
    category: 'literature',
    tier: 'common',
    clues: [
      { text: 'كتب ومصنفات يبدعها العلماء والأدباء في شتى الفنون', level: 1 },
      { text: 'الأعمال المكتوبة المنشورة التي يتركها الكاتب أو الباحث', level: 2 },
    ],
  },
  {
    word: 'روايات',
    category: 'literature',
    tier: 'common',
    clues: [
      { text: 'أعمال سردية نثرية طويلة تتشابك فيها الشخصيات والأحداث', level: 1 },
      { text: 'قصص ممتدة تعكس الواقع أو الخيال في فصول مترابطة', level: 2 },
    ],
  },
  {
    word: 'بروتون',
    category: 'science',
    tier: 'standard',
    clues: [
      { text: 'جسيم دون ذري يحمل شحنة كهربائية موجبة داخل نواة الذرة', level: 2 },
      { text: 'مكوّن نووي يحدد عدده هوية العنصر الكيميائي في الجدول الدوري', level: 3 },
    ],
  },
  {
    word: 'معادلة',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'عبارة رياضية تساوي بين طرفين وتحتوي على مجاهيل وقيم', level: 1 },
      { text: 'صيغة جبرية أو كيميائية تصف التوازن بين المقادير أو المواد', level: 2 },
    ],
  },
  {
    word: 'مصفوفة',
    category: 'science',
    tier: 'standard',
    clues: [
      { text: 'ترتيب مستطيل من الأعداد والرموز في صفوف وأعمدة منتظمة', level: 2 },
      { text: 'بنية رياضية وبرمجية أساسية في الجبر الخطي ومعالجة الصور', level: 3 },
    ],
  },
  {
    word: 'مناظير',
    category: 'science',
    tier: 'standard',
    clues: [
      { text: 'أجهزة بصرية مكبّرة تُستخدم لرصد الأجسام البعيدة أو الفحص الطبي', level: 2 },
      { text: 'آلات عدسية تُستعمل في الملاحة والفلك والجراحة الدقيقة', level: 3 },
    ],
  },
  {
    word: 'جزيئات',
    category: 'science',
    tier: 'standard',
    clues: [
      { text: 'وحدات كيميائية دقيقة تتكون من اتحاد ذرتين أو أكثر بروابط', level: 2 },
      { text: 'أصغر تجمع مترابط من الذرات يحتفظ بخصائص المادة الكيميائية', level: 3 },
    ],
  },
  {
    word: 'برمجية',
    category: 'technology',
    tier: 'common',
    clues: [
      { text: 'منظومة تعليمات رقمية تُشغّل الحواسيب وتؤدي وظائف محددة', level: 1 },
      { text: 'أداة أو حزمة تطبيقات مطوّرة بلغات البرمجة لإنجاز المهام', level: 2 },
    ],
  },
  {
    word: 'ذاكرات',
    category: 'technology',
    tier: 'standard',
    clues: [
      { text: 'وحدات تخزين إلكترونية تحفظ البيانات والملفات في الأجهزة الرقمية', level: 2 },
      { text: 'مكونات صلبة مؤقتة أو دائمة للاحتفاظ بالمعلومات داخل الحاسوب', level: 3 },
    ],
  },
  {
    word: 'رقاقات',
    category: 'technology',
    tier: 'standard',
    clues: [
      { text: 'شرائح سيليكونية بالغة الصغر تحتوي على ملايين الترانزستورات', level: 2 },
      { text: 'دارات متكاملة تشكل العقل الإلكتروني للهواتف والحواسيب', level: 3 },
    ],
  },
  {
    word: 'مستشعر',
    category: 'technology',
    tier: 'standard',
    clues: [
      { text: 'جهاز تقني يلتقط الإشارات الفيزيائية كالحرارة والضوء ويحولها لبيانات', level: 2 },
      { text: 'عنصر إلكتروني دقيق يرصد التغيرات البيئية في الأجهزة الذكية', level: 3 },
    ],
  },
  {
    word: 'سماعات',
    category: 'technology',
    tier: 'common',
    clues: [
      { text: 'أجهزة صوتية صغيرة توضع على الأذن أو في الغرفة للاستماع بوضوح', level: 1 },
      { text: 'ملحقات تقنية تحول الإشارات الكهربائية إلى موجات صوتية مسموعة', level: 2 },
    ],
  },
  {
    word: 'أولمبي',
    category: 'sports',
    tier: 'common',
    clues: [
      { text: 'منسوب إلى أكبر دورة ألعاب رياضية عالمية تُقام كل أربع سنوات', level: 1 },
      { text: 'صفة للبطل أو الرقم القياسي في دورة الحلقات الخمس المتشابكة', level: 2 },
    ],
  },
  {
    word: 'مصارعة',
    category: 'sports',
    tier: 'common',
    clues: [
      { text: 'رياضة قتالية فردية تعتمد على التثبيت والرمي والمناورة دون ضرب', level: 1 },
      { text: 'رياضة أولمبية عريقة يتنافس فيها الرياضيان داخل بساط دائري', level: 2 },
    ],
  },
  {
    word: 'ملاكمة',
    category: 'sports',
    tier: 'common',
    clues: [
      { text: 'رياضة قتالية يتبادل فيها المتنافسان اللكمات داخل حلبة بقفازات مبطنة', level: 1 },
      { text: 'فن نبيل من فنون القتال برع فيه محمد علي كلاي', level: 2 },
    ],
  },
  {
    word: 'بطولات',
    category: 'sports',
    tier: 'common',
    clues: [
      { text: 'مسابقات ومنافسات كبرى يتنافس فيها الرياضيون على الكؤوس والألقاب', level: 1 },
      { text: 'مواجهات رسمية تتوج أصحاب المركز الأول بالميداليات الذهبية', level: 2 },
    ],
  },

  // 7-Letter Expansion across all domains
  {
    word: 'القاهرة',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'عاصمة جمهورية مصر العربية وتُعرف بمدينة الألف مئذنة', level: 1 },
      { text: 'حاضرة كبرى على ضفاف النيل أسسها جوهر الصقلي وتضم الجامع الأزهر', level: 2 },
    ],
  },
  {
    word: 'المنامة',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'عاصمة مملكة البحرين الواقعة في الخليج العربي', level: 1 },
      { text: 'مدينة خليجية ساحلية وتُعد المركز التجاري والمالي للبحرين', level: 2 },
    ],
  },
  {
    word: 'الخرطوم',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'عاصمة السودان عند ملتقى النيلين الأبيض والأزرق', level: 1 },
      { text: 'مدينة مثلثة تقع في قلب السودان وتضم أم درمان وبحري', level: 2 },
    ],
  },
  {
    word: 'البحرين',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'دولة عربية خليجية أرخبيلية عاصمتها المنامة واشتهرت بصيد اللؤلؤ', level: 1 },
      { text: 'مملكة جزرية في الخليج العربي يرتبط بها جسر الملك فهد', level: 2 },
    ],
  },
  {
    word: 'إسطنبول',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'مدينة تركية تاريخية كبرى تمتد بين قارتي آسيا وأوروبا على مضيق البوسفور', level: 1 },
      { text: 'المدينة التاريخية التي عُرفت قديمًا بالقسطنطينية والآستانة', level: 2 },
    ],
  },
  {
    word: 'الأطلسي',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'المحيط الواسع الذي يفصل بين إفريقيا وأوروبا شرقًا والأمريكتين غربًا', level: 1 },
      { text: 'ثاني أكبر محيطات العالم مساحةً ويعرف أيضًا ببحر الظلمات قديمًا', level: 2 },
    ],
  },
  {
    word: 'جغرافيا',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'علم يدرس تضاريس الأرض ومناخها ومواردها وتوزيع السكان', level: 1 },
      { text: 'معرفة الخرائط والأقاليم الطبيعية والسياسية لكوكب الأرض', level: 2 },
    ],
  },
  {
    word: 'فلسطيني',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'منسوب إلى بلاد كنعان والقدس والمسجد الأقصى في قلب الشام', level: 1 },
      { text: 'صفة لما ينتمي إلى أرض الزيتون ويافا وحيفا وغزة والخليل', level: 2 },
    ],
  },
  {
    word: 'متوسطية',
    category: 'nature',
    tier: 'standard',
    clues: [
      { text: 'صفة للمناطق المعتدلة ذات الصيف الحار والشتاء الممطر حول البحر الأبيض', level: 2 },
      { text: 'بيئة مناخية تشتهر بأشجار الزيتون والحمضيات والسواحل الدافئة', level: 3 },
    ],
  },
  {
    word: 'صحراوية',
    category: 'nature',
    tier: 'common',
    clues: [
      { text: 'صفة للبيئة الجافة القاحلة ذات الرمال الكثيفة والأمطار النادرة', level: 1 },
      { text: 'مناطق متكيفة مع الحر الشديد تنمو فيها الصباريات والنخيل في الواحات', level: 2 },
    ],
  },
  {
    word: 'فيضانات',
    category: 'nature',
    tier: 'common',
    clues: [
      { text: 'طغيان مياه الأنهار والأمطار الغزيرة فوق السهول واليابس', level: 1 },
      { text: 'ظاهرة طبيعية تغمر خلالها المياه الجارية ضفاف الوديان والمدن', level: 2 },
    ],
  },
  {
    word: 'نيوترون',
    category: 'science',
    tier: 'standard',
    clues: [
      { text: 'جسيم دون ذري متعادل الشحنة الكهربائية يستقر في نواة الذرة', level: 2 },
      { text: 'جسيم نووي لا يحمل شحنة موجبة ولا سالبة واكتشفه جيمس شادويك', level: 3 },
    ],
  },
  {
    word: 'تفاعلات',
    category: 'science',
    tier: 'standard',
    clues: [
      { text: 'عمليات كيميائية تتكسر فيها الروابط وتتحول المواد لمركبات جديدة', level: 2 },
      { text: 'تغيرات مخبرية وحيوية تنتج حرارة أو غازات أو رواسب جديدة', level: 3 },
    ],
  },
  {
    word: 'أكسيدات',
    category: 'science',
    tier: 'advanced',
    clues: [
      { text: 'مركبات كيميائية ناتجة عن اتحاد عنصر الأكسجين بعنصر آخر', level: 2 },
      { text: 'فئة واسعة من المركبات المعدنية واللامعدنية منها صدأ الحديد', level: 3 },
    ],
  },
  {
    word: 'فيتامين',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'مركب غذائي عضوي حيوي يحتاجه الجسم بكميات قليلة للنمو والمناعة', level: 1 },
      { text: 'عنصر غذائي أساسي تتنوع أشكاله بالحروف مثل أ وب وج ود', level: 2 },
    ],
  },
  {
    word: 'فوتونات',
    category: 'science',
    tier: 'advanced',
    clues: [
      { text: 'كمات وجسيمات الضوء الأولية الحاملة للطاقة الكهرومغناطيسية', level: 2 },
      { text: 'وحدات إشعاعية عديمة الكتلة تسير بأقصى سرعة في الكون', level: 3 },
    ],
  },
  {
    word: 'بكتيريا',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'كائنات حية دقيقة وحيدة الخلية لا تُرى بالعين المجردة', level: 1 },
      { text: 'ميكروبات بدائية النواة بعضها نافع للهضم وبعضها مسبب للأمراض', level: 2 },
    ],
  },
  {
    word: 'تطبيقات',
    category: 'technology',
    tier: 'common',
    clues: [
      { text: 'برامج رقمية مصممة للعمل على الهواتف الذكية والأجهزة اللوحية', level: 1 },
      { text: 'برمجيات موجهة للمستخدم لإنجاز مهام كالتعليم والتواصل والملاحة', level: 2 },
    ],
  },
  {
    word: 'معالجات',
    category: 'technology',
    tier: 'standard',
    clues: [
      { text: 'شرائح إلكترونية تنفذ التعليمات الحسابية والمنطقية داخل الحاسوب', level: 2 },
      { text: 'العقول المركزية للأجهزة الذكية التي تقاس سرعتها بالغيغاهرتز', level: 3 },
    ],
  },
  {
    word: 'روبوتات',
    category: 'technology',
    tier: 'common',
    clues: [
      { text: 'آلات ميكانيكية ذكية مبرمجة لتنفيذ مهام دقيقة تلقائيًا', level: 1 },
      { text: 'أجهزة آلية تُستخدم في المصانع والطب واستكشاف الكواكب', level: 2 },
    ],
  },
  {
    word: 'متصفحات',
    category: 'technology',
    tier: 'common',
    clues: [
      { text: 'برامج تُستخدم لفتح صفحات الشبكة العنكبوتية والبحث فيها', level: 1 },
      { text: 'أدوات برمجية تعرض نصوص الويب وصوره وتطبيقاته التفاعلية', level: 2 },
    ],
  },
  {
    word: 'منظومات',
    category: 'technology',
    tier: 'standard',
    clues: [
      { text: 'أنظمة متكاملة من العناصر التقنية المترابطة التي تعمل بتناسق', level: 2 },
      { text: 'شبكات وهياكل مترابطة من البرمجيات أو الأقمار الاصطناعية', level: 3 },
    ],
  },
  {
    word: 'الأندلس',
    category: 'history',
    tier: 'common',
    clues: [
      { text: 'الاسم التاريخي لشبه الجزيرة الإيبيرية في عصر الحضارة الإسلامية', level: 1 },
      { text: 'موطن قرطبة وغرناطة وإشبيلية والحمراء ورواد العلم والفن قديمًا', level: 2 },
    ],
  },
  {
    word: 'حمورابي',
    category: 'history',
    tier: 'standard',
    clues: [
      { text: 'ملك بابلي قديم اشتهر بوضع أقدم مدونة قوانين مكتوبة على مسلة حجرية', level: 2 },
      { text: 'سادس ملوك بابل الأموريين ومشرّع الشريعة المسمارية الشهيرة', level: 3 },
    ],
  },
  {
    word: 'قرطاجنة',
    category: 'history',
    tier: 'standard',
    clues: [
      { text: 'مدينة فينيقية تاريخية عظيمة قامت على سواحل تونس ونازعت روما', level: 2 },
      { text: 'إحدى أبرز حواضر المتوسط القديمة وموطن القائد حنبعل', level: 3 },
    ],
  },
  {
    word: 'تاريخية',
    category: 'history',
    tier: 'common',
    clues: [
      { text: 'صفة للوقائع والمعالم العريقة المرتبطة بسجل العصور الماضية', level: 1 },
      { text: 'شواهد ومواقف موثقة في ذاكرة الأمم عبر القرون', level: 2 },
    ],
  },
  {
    word: 'معاهدات',
    category: 'history',
    tier: 'standard',
    clues: [
      { text: 'اتفاقيات رسمية مكتوبة تُبرم بين الدول لتنظيم السلم أو الحدود', level: 2 },
      { text: 'مواثيق دولية موقعة تختم النزاعات أو ترسم التعاون المشترك', level: 3 },
    ],
  },
  {
    word: 'تحالفات',
    category: 'history',
    tier: 'standard',
    clues: [
      { text: 'اتفاقات تعاون وتضامن عسكري أو سياسي بين دولتين أو أكثر', level: 2 },
      { text: 'تكتلات تاريخية توحّد قوى الأطراف في السلم والحرب', level: 3 },
    ],
  },
  {
    word: 'بلاغيات',
    category: 'literature',
    tier: 'advanced',
    clues: [
      { text: 'فنون البيان والبديع والمعاني وجماليات التعبير في العربية', level: 2 },
      { text: 'علوم الفصاحة والتشبيه والاستعارة التي تزين النثر والشعر', level: 3 },
    ],
  },
  {
    word: 'مترجمات',
    category: 'literature',
    tier: 'standard',
    clues: [
      { text: 'كتب ونصوص أدبية وعلمية منقولة بأمانة من لغة إلى أخرى', level: 2 },
      { text: 'مصنفات عُرّبت في بيت الحكمة والعصر الحديث لنشر المعرفة', level: 3 },
    ],
  },
  {
    word: 'مقصورات',
    category: 'literature',
    tier: 'advanced',
    clues: [
      { text: 'قصائد عربية طويلة تنتهي قوافيها بألف لينة مثل قصيدة ابن دريد', level: 2 },
      { text: 'منظومات تراثية شهيرة تجمع الحكمة والنصيحة على قافية الألف المقصورة', level: 3 },
    ],
  },
  {
    word: 'قاموسية',
    category: 'literature',
    tier: 'standard',
    clues: [
      { text: 'صفة للمفردات والمعاني المشروحة بدقة في المعاجم اللغوية', level: 2 },
      { text: 'مناهج ترتيب الجذور اللغوية وتفسير دلالاتها عبر العصور', level: 3 },
    ],
  },
  {
    word: 'كاراتيه',
    category: 'sports',
    tier: 'common',
    clues: [
      { text: 'فن قتالي ياباني يعتمد على الضربات السريعة والركلات والدفاع باليد الفارغة', level: 1 },
      { text: 'رياضة دفاع عن النفس تُقاس مستوياتها بألوان الأحزمة حتى الأسود', level: 2 },
    ],
  },
  {
    word: 'أولمبية',
    category: 'sports',
    tier: 'common',
    clues: [
      { text: 'صفة للألعاب الرياضية العالمية التي يمثل شعارها خمس حلقات متشابكة', level: 1 },
      { text: 'منافسات صيفية وشتوية كبرى تستضيفها مدينة عالمية كل أربع سنوات', level: 2 },
    ],
  },
  {
    word: 'مباريات',
    category: 'sports',
    tier: 'common',
    clues: [
      { text: 'لقاءات ومنافسات رياضية منظمة بين اللاعبين أو الفرق', level: 1 },
      { text: 'مواجهات تُقام على الملاعب وفق قواعد زمنية وتحكيمية محددة', level: 2 },
    ],
  },
  {
    word: 'تمرينات',
    category: 'sports',
    tier: 'common',
    clues: [
      { text: 'تدريبات بدنية منتظمة ترفع اللياقة والمرونة والمهارة الرياضية', level: 1 },
      { text: 'حركات إحماء وإعداد عضلي يؤديها الرياضيون قبل البطولات', level: 2 },
    ],
  },
  {
    word: 'تشكيلات',
    category: 'sports',
    tier: 'standard',
    clues: [
      { text: 'توزيعات خططية للاعبين داخل الملعب يختارها المدرب قبل اللقاء', level: 2 },
      { text: 'رسوم تكتيكية تحدد مواقع الدفاع والوسط والهجوم في الفريق', level: 3 },
    ],
  },
  {
    word: 'لافقاري',
    category: 'animals',
    tier: 'standard',
    clues: [
      { text: 'كائن حي يخلو جسمه من العمود الفقري العظمي كالقنديل والأخطبوط', level: 2 },
      { text: 'تصنيف يضم الغالبية العظمى من أنواع الحيوانات والحشرات والرخويات', level: 3 },
    ],
  },
  {
    word: 'حيوانات',
    category: 'animals',
    tier: 'common',
    clues: [
      { text: 'كائنات حية متحركة تتنفس وتتغذى وتتنوع بين برية وبحرية وطائرة', level: 1 },
      { text: 'مملكة بيولوجية واسعة تشمل الثدييات والطيور والزواحف والأسماك', level: 2 },
    ],
  },
  {
    word: 'طفيليات',
    category: 'animals',
    tier: 'standard',
    clues: [
      { text: 'كائنات تعتمد في غذائها وحياتها على العيش فوق أو داخل كائن عائل آخر', level: 2 },
      { text: 'كائنات دقيقة أو ديدان تستمد بقاءها على حساب الكائن المضيف', level: 3 },
    ],
  },
  {
    word: 'شجيرات',
    category: 'plants',
    tier: 'common',
    clues: [
      { text: 'نباتات خشبية متفرعة من القاعدة وأقصر ارتفاعًا من الأشجار الكبيرة', level: 1 },
      { text: 'نباتات معمرة متوسطة الحجم تُزرع في الحدائق كالورد والياسمين', level: 2 },
    ],
  },
  {
    word: 'بقوليات',
    category: 'plants',
    tier: 'common',
    clues: [
      { text: 'عائلة نباتية غذائية غنية بالبروتين كالعدس والحمص والفول والفاصولياء', level: 1 },
      { text: 'محاصيل ذات قرون بذرية تُثري التربة الزراعية بالنيتروجين طبيعيًا', level: 2 },
    ],
  },
  {
    word: 'حمضيات',
    category: 'plants',
    tier: 'common',
    clues: [
      { text: 'فصيلة أشجار مثمرة غنية بفيتامين ج كالبرتقال والليمون واليوسفي', level: 1 },
      { text: 'ثمار عطرية القشرة منعشة العصير تنمو في الأحواض الدافئة', level: 2 },
    ],
  },
  {
    word: 'زهريات',
    category: 'plants',
    tier: 'standard',
    clues: [
      { text: 'نباتات متطورة تتكاثر عبر الأزهار وتنتج البذور داخل الثمار', level: 2 },
      { text: 'كاسيات البذور التي تمثل أكثر المجموعات النباتية تنوعًا على الأرض', level: 3 },
    ],
  },
  // ==================== EXPANDED 6-LETTER ARABIC VOCABULARY ====================
  {
    word: 'رياضية',
    category: 'sports',
    tier: 'common',
    clues: [
      { text: 'صفة للروح الشريفة في التنافس أو للألعاب البدنية', level: 1 },
      { text: 'تتعلق باللياقة والنشاط البدني والمباريات', level: 2 },
    ],
  },
  {
    word: 'منافسة',
    category: 'sports',
    tier: 'common',
    clues: [
      { text: 'سعي متكافئ بين طرفين أو أكثر لإحراز الصدارة والفوز', level: 1 },
      { text: 'تحدٍ ودي أو رسمي في البطولات والأسواق', level: 2 },
    ],
  },
  {
    word: 'شطرنجي',
    category: 'sports',
    tier: 'standard',
    clues: [
      { text: 'نسبة إلى لعبة الرقعة الملكية ذات المربعات الأربعة والستين', level: 2 },
      { text: 'متصل بتكتيك النقلة والوزير والرخ على لوحة اللعب', level: 3 },
    ],
  },
  {
    word: 'سباحون',
    category: 'sports',
    tier: 'common',
    clues: [
      { text: 'رياضيون يتقنون الطفو والاندفاع السريع داخل الأحواض المائية', level: 1 },
      { text: 'متسابقو الحرة والفراشة والصدر في البطولات المائية', level: 2 },
    ],
  },
  {
    word: 'مهارات',
    category: 'sports',
    tier: 'common',
    clues: [
      { text: 'قدرات مكتسبة يتفوق بها اللاعب أو الحرفي بدقة وإتقان', level: 1 },
      { text: 'براعة فردية تُصقل بالتدريب المتواصل', level: 2 },
    ],
  },
  {
    word: 'تدريبي',
    category: 'sports',
    tier: 'standard',
    clues: [
      { text: 'معسكر أو برنامج يهدف إلى رفع الكفاءة وصقل الأداء', level: 2 },
      { text: 'متعلق بتمرين الفريق وتأهيله قبل المواجهات', level: 3 },
    ],
  },
  {
    word: 'تسلقات',
    category: 'sports',
    tier: 'standard',
    clues: [
      { text: 'صعود المرتفعات والجدران الصخرية بالحبال والتركيز البدني', level: 2 },
      { text: 'منافسات الوصول إلى القمم الشاهقة بالاعتماد على قوة القبضة', level: 3 },
    ],
  },
  {
    word: 'حاسوبي',
    category: 'technology',
    tier: 'common',
    clues: [
      { text: 'متعلق بالأجهزة الرقمية ومعالجة البيانات عبر المعالجات', level: 1 },
      { text: 'نظام يعتمد على العتاد والبرمجة الإلكترونية', level: 2 },
    ],
  },
  {
    word: 'تشفيري',
    category: 'technology',
    tier: 'advanced',
    clues: [
      { text: 'منهج أمني يحول النصوص إلى رموز سرية لحماية الخصوصية', level: 3 },
      { text: 'خوارزمية تعتمد على المفاتيح الرقمية لمنع التطفل', level: 2 },
    ],
  },
  {
    word: 'مبرمجة',
    category: 'technology',
    tier: 'common',
    clues: [
      { text: 'مختصة في كتابة التعليمات المنطقية لتشغيل التطبيقات والأنظمة', level: 1 },
      { text: 'مطورة شيفرات رقمية تبني المواقع والبرامج', level: 2 },
    ],
  },
  {
    word: 'تقنيات',
    category: 'technology',
    tier: 'common',
    clues: [
      { text: 'أساليب علمية وعملية حديثة تُسهل الحياة اليومية والاتصال', level: 1 },
      { text: 'وسائل وابتكارات هندسية ورقمية متطورة', level: 2 },
    ],
  },
  {
    word: 'مفاتيح',
    category: 'technology',
    tier: 'common',
    clues: [
      { text: 'أزرار الإدخال في اللوحة الرقمية، أو أدوات فتح الأقفال', level: 1 },
      { text: 'رموز رقمية أو معدنية تمنح صلاحية الدخول والتشغيل', level: 2 },
    ],
  },
  {
    word: 'تشغيلي',
    category: 'technology',
    tier: 'standard',
    clues: [
      { text: 'نظام أساسي يدير الذاكرة والموارد داخل الجهاز الذكي', level: 2 },
      { text: 'متعلق بإدارة العمليات اليومية وتنسيق عمل العتاد', level: 3 },
    ],
  },
  {
    word: 'محركات',
    category: 'technology',
    tier: 'common',
    clues: [
      { text: 'آلات تحول الطاقة إلى حركة، أو برامج للبحث في الشبكة العنكبوتية', level: 1 },
      { text: 'قلب المركبات والمصانع الذي يولد الدفع والعزم', level: 2 },
    ],
  },
  {
    word: 'واجهات',
    category: 'technology',
    tier: 'standard',
    clues: [
      { text: 'نقاط التفاعل المرئية التي يرى المستخدم عبرها القوائم والأزرار', level: 2 },
      { text: 'مقدمات المباني أو شاشات التواصل بين الإنسان والآلة', level: 3 },
    ],
  },
  {
    word: 'أمويون',
    category: 'history',
    tier: 'standard',
    clues: [
      { text: 'سلالة حكمت الدولة الإسلامية من عاصمتها دمشق ثم قرطبة', level: 2 },
      { text: 'أسرة تاريخية أسس خلافتها معاوية بن أبي سفيان', level: 3 },
    ],
  },
  {
    word: 'بابلية',
    category: 'history',
    tier: 'standard',
    clues: [
      { text: 'حضارة عريقة قامت على الفرات واشتهرت بحدائقها المعلقة', level: 2 },
      { text: 'نسبة إلى المدينة القديمة التي وضع ملكها حمورابي شريعته', level: 3 },
    ],
  },
  {
    word: 'آشورية',
    category: 'history',
    tier: 'advanced',
    clues: [
      { text: 'حضارة قديمة في شمال بلاد الرافدين اشتهرت بمكتبة نينوى', level: 3 },
      { text: 'إمبراطورية تاريخية نحتت الثيران المجنحة بالحجارة', level: 2 },
    ],
  },
  {
    word: 'تدمرية',
    category: 'history',
    tier: 'advanced',
    clues: [
      { text: 'مملكة صحراوية أثرية في بادية الشام اشتهرت بأعمدتها الحجرية', level: 3 },
      { text: 'منسوبة إلى مدينة القوافل التاريخية التي حكمتها زنوبيا', level: 2 },
    ],
  },
  {
    word: 'مخطوطة',
    category: 'history',
    tier: 'common',
    clues: [
      { text: 'كتاب أثري نادر مكتوب بخط اليد على الرق أو الورق القديم', level: 1 },
      { text: 'وثيقة تراثية محفوظة قبل اختراع الطباعة الحديثة', level: 2 },
    ],
  },
  {
    word: 'سلاطين',
    category: 'history',
    tier: 'common',
    clues: [
      { text: 'جمع حاكم مسلم ذي نفوذ وملك واسع في العصور الوسطى', level: 1 },
      { text: 'ملوك وأصحاب سلطة قادت الجيوش وشيدت القلاع', level: 2 },
    ],
  },
  {
    word: 'فتوحات',
    category: 'history',
    tier: 'common',
    clues: [
      { text: 'حملات تاريخية وسّعت رقعة الدول والحضارات في العالم القديم', level: 1 },
      { text: 'انتصارات كبرى غيرت خريطة الممالك والأقاليم', level: 2 },
    ],
  },
  {
    word: 'دواوين',
    category: 'literature',
    tier: 'common',
    clues: [
      { text: 'مجموعات شعرية مطبوعة، أو إدارات الحكومة في التراث', level: 1 },
      { text: 'سجلات تجمع قصائد الشاعر في كتاب واحد', level: 2 },
    ],
  },
  {
    word: 'مناظرة',
    category: 'literature',
    tier: 'standard',
    clues: [
      { text: 'حوار فكري رفيع يتبادل فيه متحدثان الحجج والبراهين', level: 2 },
      { text: 'مجادلة علمية أو أدبية تبرز قوة المنطق والبيان', level: 3 },
    ],
  },
  {
    word: 'ترجمات',
    category: 'literature',
    tier: 'common',
    clues: [
      { text: 'نقل الكتب والعلوم بأمانة من لغة أجنبية إلى العربية أو العكس', level: 1 },
      { text: 'جسر معرفي بين الثقافات ازدهر في بيت الحكمة ببغداد', level: 2 },
    ],
  },
  {
    word: 'بلاغية',
    category: 'literature',
    tier: 'standard',
    clues: [
      { text: 'فنون التعبير المؤثر كالتشبيه والاستعارة والكناية', level: 2 },
      { text: 'متعلقة بعلم البيان والمعاني والبديع في اللغة العربية', level: 3 },
    ],
  },
  {
    word: 'تراثية',
    category: 'literature',
    tier: 'common',
    clues: [
      { text: 'أعمال وحكايات أصيلة متوارثة عبر الأجيال عن الأجداد', level: 1 },
      { text: 'متصلة بالإرث الثقافي والمعماري والأدبي العريق', level: 2 },
    ],
  },
  {
    word: 'قواميس',
    category: 'literature',
    tier: 'common',
    clues: [
      { text: 'معاجم لغوية مرتبة تشرح معاني المفردات وأصولها', level: 1 },
      { text: 'مراجع أساسية للبحث عن المرادفات والترجمة', level: 2 },
    ],
  },
  {
    word: 'خطابات',
    category: 'literature',
    tier: 'common',
    clues: [
      { text: 'رسائل رسمية أو كلمات بليغة تُلقى أمام الجمهور', level: 1 },
      { text: 'كلمات مكتوبة أو منطوقة موجهة إلى مستمعين محددين', level: 2 },
    ],
  },
  {
    word: 'بقدونس',
    category: 'plants',
    tier: 'common',
    clues: [
      { text: 'نبات عشبي أخضر عطري مكون أساسي في سلطة التبولة', level: 1 },
      { text: 'ورقيات خضراء تُضاف طازجة لتزيين الأطباق والطبخ', level: 2 },
    ],
  },
  {
    word: 'صنوبري',
    category: 'plants',
    tier: 'standard',
    clues: [
      { text: 'صفة لغابة أو شجر دائم الخضرة ذي أوراق إبرية ومخاريط', level: 2 },
      { text: 'نسبة إلى الشجرة الجبلية التي تنتج حبات ثمينة للحلويات', level: 3 },
    ],
  },
  {
    word: 'زراعية',
    category: 'plants',
    tier: 'common',
    clues: [
      { text: 'أراضٍ خصبة أو أدوات مختصة بغراسة الحقول وإنتاج المحاصيل', level: 1 },
      { text: 'نسبة إلى مهنة الفلاحة والعناية بالبساتين', level: 2 },
    ],
  },
  {
    word: 'محاصيل',
    category: 'plants',
    tier: 'common',
    clues: [
      { text: 'غلّات الحبوب والفواكه التي تُحصد من الحقول في مواسمها', level: 1 },
      { text: 'ثمار الإنتاج الفلاحي كالقمح والذرة والقطن', level: 2 },
    ],
  },
  {
    word: 'نخيلات',
    category: 'plants',
    tier: 'standard',
    clues: [
      { text: 'أشجار باسقة صغيرة في الواحات تطرح الرطب والبلح', level: 2 },
      { text: 'تصغير جمع شجرة التمر العربية الأصيلة', level: 3 },
    ],
  },
  {
    word: 'أرزيات',
    category: 'plants',
    tier: 'advanced',
    clues: [
      { text: 'فصيلة شجرية دائمة الخضرة تُشبه شجر جبال لبنان', level: 3 },
      { text: 'نباتات حرجية معمرة قوية الأخشاب زكية الرائحة', level: 2 },
    ],
  },
  {
    word: 'تفاحات',
    category: 'plants',
    tier: 'common',
    clues: [
      { text: 'ثمار مقرمشة حمراء أو خضراء تشتهر في البساتين المعتدلة', level: 1 },
      { text: 'فاكهة ألهمت نيوتن فكرة الجاذبية عند سقوطها', level: 2 },
    ],
  },
  {
    word: 'صخورية',
    category: 'nature',
    tier: 'common',
    clues: [
      { text: 'تكوينات جيولوجية صلبة تشكل الجبال والمنحدرات الساحلية', level: 1 },
      { text: 'تضاريس قاسية قليلة التربة أو كواكب داخلية كالأرض والمريخ', level: 2 },
    ],
  },
  {
    word: 'سماوية',
    category: 'nature',
    tier: 'common',
    clues: [
      { text: 'أجرام ونجوم تسبح في الفضاء الخارجي أو زرقة تعلو الأفق', level: 1 },
      { text: 'نسبة إلى القبة العليا ذات السحب والشمس والقمر', level: 2 },
    ],
  },
  {
    word: 'أخاديد',
    category: 'nature',
    tier: 'standard',
    clues: [
      { text: 'شقوق عميقة ووديان ضيقة محفورة في سطح الأرض والصخور', level: 2 },
      { text: 'حفر طولية عظيمة تشقها الأنهار أو الصدوع التكتونية', level: 3 },
    ],
  },
  {
    word: 'مدارات',
    category: 'nature',
    tier: 'common',
    clues: [
      { text: 'مسارات إهليلجية تدور فيها الكواكب حول الشمس والأقمار حول الأرض', level: 1 },
      { text: 'خطوط عرض جغرافية أو مسارات فلكية منتظمة', level: 2 },
    ],
  },
  {
    word: 'سحابات',
    category: 'nature',
    tier: 'common',
    clues: [
      { text: 'تجمعات كثيفة من بخار الماء المتكاثف تسبح في الجو', level: 1 },
      { text: 'غيوم بيضاء أو ممطرة تحجب أشعة الشمس مؤقتًا', level: 2 },
    ],
  },
  {
    word: 'مجهرية',
    category: 'science',
    tier: 'standard',
    clues: [
      { text: 'كائنات وجسيمات بالغة الدقة لا تُرى بالعين المجردة', level: 2 },
      { text: 'فحوص مخبرية تتطلب عدسات مكبرة عالية الدقة', level: 3 },
    ],
  },
  {
    word: 'حرارية',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'طاقة تنتقل بين الأجسام بسبب اختلاف درجات السخونة والبرودة', level: 1 },
      { text: 'محطات توليد كهرباء أو كاميرات ترصد دفء الأجسام', level: 2 },
    ],
  },
  {
    word: 'كهربية',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'خصائص ودوائر تعتمد على تدفق الشحنات والإلكترونات', level: 1 },
      { text: 'متصلة بالطاقة التي تضيء المنازل وتشغل الأجهزة', level: 2 },
    ],
  },
  {
    word: 'ذائبية',
    category: 'science',
    tier: 'advanced',
    clues: [
      { text: 'قابلية مادة صلبة أو غازية للاندماج والذوبان داخل سائل مذيب', level: 3 },
      { text: 'مقياس كيميائي لتركيز الملح أو السكر في الماء عند حرارة معينة', level: 2 },
    ],
  },
  {
    word: 'بلورات',
    category: 'science',
    tier: 'standard',
    clues: [
      { text: 'مواد صلبة تترتب ذراتها في أشكال هندسية منتظمة ولامعة', level: 2 },
      { text: 'حبيبات شفافة متناسقة الأوجه كالثلج والكوارتز والملح', level: 3 },
    ],
  },
  {
    word: 'طواويس',
    category: 'animals',
    tier: 'standard',
    clues: [
      { text: 'طيور زاهية تنشر ذيولها الموشاة بالعيون الملونة كالمروحة', level: 2 },
      { text: 'طيور ملكية الزينة تشتهر بجمال ريشها الأزرق والأخضر', level: 3 },
    ],
  },
  {
    word: 'سنجابي',
    category: 'animals',
    tier: 'common',
    clues: [
      { text: 'لون رمادي مائل للبني، أو قارض غابي رشيق الذيل يعشق البندق', level: 1 },
      { text: 'نسبة إلى الحيوان المتسلق ذي الذيل الكثيف', level: 2 },
    ],
  },
  {
    word: 'تماسيح',
    category: 'animals',
    tier: 'common',
    clues: [
      { text: 'زواحف نهرية ضخمة مدرعة الجلد قوية الفكين تعيش في النيل والأنهار', level: 1 },
      { text: 'كائنات برمائية مفترسة من ذوات الدم البارد طويلة الذيل', level: 2 },
    ],
  },
  {
    word: 'حمامات',
    category: 'animals',
    tier: 'common',
    clues: [
      { text: 'طيور أليفة ترمز للسلام واشتهرت قديمًا بنقل الرسائل', level: 1 },
      { text: 'طيور هادلة تسكن الأبراج والساحات في أسراب', level: 2 },
    ],
  },
  {
    word: 'برمائي',
    category: 'animals',
    tier: 'common',
    clues: [
      { text: 'كائن يستطيع العيش والتنفس في الماء وعلى اليابسة كالضفدع', level: 1 },
      { text: 'حيوان أو مركبة تعمل في البيئتين المائية والبرية معًا', level: 2 },
    ],
  },
  {
    word: 'تونسية',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'نسبة إلى الجمهورية المغاربية الخضراء التي تحتضن قرطاج والقيروان', level: 1 },
      { text: 'أصيلة من البلد العربي المطل على البحر المتوسط قرب صقلية', level: 2 },
    ],
  },
  {
    word: 'لبناني',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'منسوب إلى بلد الأرز الواقع على الساحل الشرقي للمتوسط', level: 1 },
      { text: 'متعلق بالعاصمة بيروت وجبال الأرز الشامخة', level: 2 },
    ],
  },
  {
    word: 'عراقية',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'نسبة إلى بلاد الرافدين دجلة والفرات وعاصمتها بغداد', level: 1 },
      { text: 'أصيلة من أرض الحضارات السومرية والبابلية', level: 2 },
    ],
  },
  {
    word: 'أردنية',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'نسبة إلى المملكة الهاشمية التي تضم البتراء وعمان', level: 1 },
      { text: 'منسوبة إلى بلد عربي شرق النهر الشهير يطل على البحر الميت', level: 2 },
    ],
  },
  {
    word: 'إمارات',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'دولة خليجية اتحادية تضم سبع مناطق منها أبوظبي ودبي', level: 1 },
      { text: 'أقاليم يحكمها أمراء، أو اتحاد عربي متطور على الخليج', level: 2 },
    ],
  },
  {
    word: 'سعودية',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'نسبة إلى أكبر دولة في شبه الجزيرة العربية وعاصمتها الرياض', level: 1 },
      { text: 'متصلة بموطن الحرمين الشريفين ومشاريع المستقبل الكبرى', level: 2 },
    ],
  },
  {
    word: 'إبداعي',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'تفكير مبتكر ينتج أفكارًا جديدة غير مسبوقة في الفن أو العلم', level: 1 },
      { text: 'خلاق يخرج عن الأنماط التقليدية المألوفة', level: 2 },
    ],
  },
  {
    word: 'تعاوني',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'عمل مشترك يتكافل فيه الأفراد لتحقيق مصلحة جماعية', level: 1 },
      { text: 'قائم على المشاركة والمساعدة المتبادلة بين أعضاء الفريق', level: 2 },
    ],
  },
  {
    word: 'ثقافية',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'أنشطة وندوات تعزز الوعي والمعرفة والفنون في المجتمع', level: 1 },
      { text: 'مهرجانات أو مسابقات تختبر سعة الاطلاع العام', level: 2 },
    ],
  },
  {
    word: 'مشاريع',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'خطط ومبادرات عملية تُصمم وتُنفذ لتحقيق أهداف محددة', level: 1 },
      { text: 'أعمال هندسية أو تجارية تمر بمراحل التصميم والتنفيذ', level: 2 },
    ],
  },
  {
    word: 'طائرات',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'مركبات جوية ذات أجنحة ومحركات تنقل المسافرين بين القارات', level: 1 },
      { text: 'أسطول جوي يقلع من مدارج المطارات ويحلق فوق السحاب', level: 2 },
    ],
  },
  {
    word: 'قطارات',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'عربات متصلة تسير على قضبان حديدية بين المدن بسرعة عالية', level: 1 },
      { text: 'وسيلة نقل برية جماعية تنطلق من السكك والمحطات', level: 2 },
    ],
  },
  // ==================== EXPANDED 7-LETTER ARABIC VOCABULARY ====================
  {
    word: 'مسابقات',
    category: 'sports',
    tier: 'common',
    clues: [
      { text: 'منافسات منظمة يتبارى فيها المشاركون لنيل الجوائز والألقاب', level: 1 },
      { text: 'تحديات ثقافية أو رياضية تجري وفق قواعد وشروط محددة', level: 2 },
    ],
  },
  {
    word: 'جمبازية',
    category: 'sports',
    tier: 'standard',
    clues: [
      { text: 'حركات استعراضية مرنة تتطلب توازنًا وقوة على البساط والأجهزة', level: 2 },
      { text: 'تمارين رشاقة بدنية أولمبية تشمل القفز والتوازن', level: 3 },
    ],
  },
  {
    word: 'رياضيون',
    category: 'sports',
    tier: 'common',
    clues: [
      { text: 'لاعبون وأبطال يمارسون الألعاب البدنية بانتظام في الأندية', level: 1 },
      { text: 'أصحاب لياقة ومهارة يمثلون منتخباتهم في المحافل الدولية', level: 2 },
    ],
  },
  {
    word: 'منافسات',
    category: 'sports',
    tier: 'common',
    clues: [
      { text: 'مواجهات وبطولات تجمع المتسابقين للتفوق وإحراز الأرقام القياسية', level: 1 },
      { text: 'مباريات تمهيدية ونهائية في مختلف التخصصات', level: 2 },
    ],
  },
  {
    word: 'تدريبات',
    category: 'sports',
    tier: 'common',
    clues: [
      { text: 'حصص عملية متكررة لصقل المهارة ورفع الجاهزية البدنية', level: 1 },
      { text: 'تمارين منظمة تسبق خوض البطولات والمباريات الرسمية', level: 2 },
    ],
  },
  {
    word: 'منتخبات',
    category: 'sports',
    tier: 'common',
    clues: [
      { text: 'فرق وطنية تضم نخبة لاعبي الدولة لتمثيلها في كأس العالم', level: 1 },
      { text: 'تشكيلات قومية مختارة تخوض التصفيات القارية والعالمية', level: 2 },
    ],
  },
  {
    word: 'تشفيرية',
    category: 'technology',
    tier: 'advanced',
    clues: [
      { text: 'آليات معقدة لتأمين الرسائل والبيانات عبر الشبكات المفتوحة', level: 3 },
      { text: 'تقنيات حماية رقمية تمنع قراءة المعلومات دون المفتاح السري', level: 2 },
    ],
  },
  {
    word: 'حاسوبية',
    category: 'technology',
    tier: 'common',
    clues: [
      { text: 'عمليات منطقية ومعالجات رقمية تعتمد على الأنظمة الإلكترونية', level: 1 },
      { text: 'متصلة بعلوم البرمجة وتقنية المعلومات والذاكرة', level: 2 },
    ],
  },
  {
    word: 'تشغيلية',
    category: 'technology',
    tier: 'standard',
    clues: [
      { text: 'كفاءة أو أنظمة أساسية تدير عمل الأجهزة والبرامج بسلاسة', level: 2 },
      { text: 'متعلقة بتنفيذ المهام اليومية وإدارة الموارد البرمجية', level: 3 },
    ],
  },
  {
    word: 'مخترعات',
    category: 'technology',
    tier: 'common',
    clues: [
      { text: 'أجهزة وأدوات مبتكرة صنعها العقل البشري لأول مرة في التاريخ', level: 1 },
      { text: 'إنجازات هندسية كالمصباح والهاتف غيرت وجه العالم', level: 2 },
    ],
  },
  {
    word: 'تحديثات',
    category: 'technology',
    tier: 'common',
    clues: [
      { text: 'إصدارات برمجية جديدة تصلح الأخطاء وتضيف مزايا وأمانًا', level: 1 },
      { text: 'ترقيات دورية تصل للتطبيقات والأنظمة الذكية عبر الشبكة', level: 2 },
    ],
  },
  {
    word: 'رسوميات',
    category: 'technology',
    tier: 'standard',
    clues: [
      { text: 'تصاميم ومؤثرات بصرية ثلاثية الأبعاد تُعالج رقميًا على الشاشة', level: 2 },
      { text: 'عنصر أساسي في الألعاب الحديثة وتطبيقات التصميم الهندسي', level: 3 },
    ],
  },
  {
    word: 'عثمانية',
    category: 'history',
    tier: 'standard',
    clues: [
      { text: 'دولة تاريخية كبرى اتخذت القسطنطينية عاصمة لها لقرون', level: 2 },
      { text: 'نسبة إلى السلالة التي أسسها عثمان بن أرطغرل', level: 3 },
    ],
  },
  {
    word: 'أندلسية',
    category: 'history',
    tier: 'common',
    clues: [
      { text: 'حضارة وفنون وموشحات ازدهرت في شبه الجزيرة الإيبيرية قديمًا', level: 1 },
      { text: 'نسبة إلى قرطبة وإشبيلية وغرناطة وقصر الحمراء', level: 2 },
    ],
  },
  {
    word: 'فرعونية',
    category: 'history',
    tier: 'common',
    clues: [
      { text: 'حضارة مصرية قديمة شيدت الأهرامات والمعابد على ضفاف النيل', level: 1 },
      { text: 'نسبة إلى ملوك مصر القدماء وكتاباتهم الهيروغليفية', level: 2 },
    ],
  },
  {
    word: 'فينيقية',
    category: 'history',
    tier: 'standard',
    clues: [
      { text: 'حضارة بحرية قديمة على ساحل الشام نشرت الأبجدية في المتوسط', level: 2 },
      { text: 'نسبة إلى ملاحين قدماء اشتهروا بصناعة الأرجوان والسفن', level: 3 },
    ],
  },
  {
    word: 'مخطوطات',
    category: 'history',
    tier: 'common',
    clues: [
      { text: 'نفائس علمية وأدبية مدونة بخط اليد ومحفوظة في المتاحف والمكتبات', level: 1 },
      { text: 'مؤلفات تراثية قديمة نُسخت بالأقلام والحبر قبل عصر المطابع', level: 2 },
    ],
  },
  {
    word: 'موسوعات',
    category: 'literature',
    tier: 'common',
    clues: [
      { text: 'مراجع ضخمة من مجلدات تجمع شتى المعارف البشرية بأسلوب مرتب', level: 1 },
      { text: 'دوائر معارف شاملة تغطي التاريخ والعلوم والأدب', level: 2 },
    ],
  },
  {
    word: 'مسرحيات',
    category: 'literature',
    tier: 'common',
    clues: [
      { text: 'نصوص حوارية تُكتب للتمثيل المباشر أمام الجمهور على الخشبة', level: 1 },
      { text: 'أعمال درامية مأساوية أو فكاهية يؤديها الممثلون في فصول', level: 2 },
    ],
  },
  {
    word: 'مناظرات',
    category: 'literature',
    tier: 'standard',
    clues: [
      { text: 'مجالس حوار ونقاش منظمة تتقابل فيها الآراء بالدليل والحجة', level: 2 },
      { text: 'مساجلات فكرية وعلمية تشتهر في الجامعات والمنتديات', level: 3 },
    ],
  },
  {
    word: 'محاضرات',
    category: 'literature',
    tier: 'common',
    clues: [
      { text: 'دروس علمية وأكاديمية يلقيها الأساتذة في قاعات الجامعات', level: 1 },
      { text: 'أحاديث تثقيفية مركزة تتناول موضوعًا محددًا أمام الحضور', level: 2 },
    ],
  },
  {
    word: 'منشورات',
    category: 'literature',
    tier: 'common',
    clues: [
      { text: 'كتب ومقالات ومحتويات ورقية أو رقمية تُتاح للقراء والجمهور', level: 1 },
      { text: 'إصدارات صحفية أو تدوينات معرفية متداولة للعرض والقراءة', level: 2 },
    ],
  },
  {
    word: 'ياسمينة',
    category: 'plants',
    tier: 'common',
    clues: [
      { text: 'شجيرة متسلقة فواحة العطر اشتهرت بأزهارها البيضاء في دمشق', level: 1 },
      { text: 'زهرة ناعمة بيضاء تُصنع منها العطور الراقية والشاي المعطر', level: 2 },
    ],
  },
  {
    word: 'صنوبرية',
    category: 'plants',
    tier: 'standard',
    clues: [
      { text: 'غابات جبلية دائمة الخضرة تتحمل الصقيع وتنتج المخاريط', level: 2 },
      { text: 'نباتات حرجية إبرية الأوراق منتشرة في المرتفعات الشمالية', level: 3 },
    ],
  },
  {
    word: 'خضراوات',
    category: 'plants',
    tier: 'common',
    clues: [
      { text: 'نباتات غذائية طازجة كالجزر والخيار والطماطم غنية بالألياف', level: 1 },
      { text: 'أوراق وجذور وثمار غير حلوة تُعد عماد الغذاء الصحي اليومي', level: 2 },
    ],
  },
  {
    word: 'برتقالة',
    category: 'plants',
    tier: 'common',
    clues: [
      { text: 'ثمرة حمضية مستديرة حلوة العصير غنية بفيتامين ج', level: 1 },
      { text: 'حبة فاكهة شتوية عطرة القشرة سميت بلونها الزاهي المعروف', level: 2 },
    ],
  },
  {
    word: 'صحراوات',
    category: 'nature',
    tier: 'common',
    clues: [
      { text: 'مناطق قاحلة شاسعة قليلة المطر تغطيها الكثبان الرملية والحصى', level: 1 },
      { text: 'أراضٍ جافة تمتاز بحرارة النهار وبرودة الليل وندرة النبات', level: 2 },
    ],
  },
  {
    word: 'بركانية',
    category: 'nature',
    tier: 'standard',
    clues: [
      { text: 'صخور أو جزر تشكلت من تبرد الحمم المنصهرة الخارجة من باطن الأرض', level: 2 },
      { text: 'فوهات أو أراضٍ خصبة تكونت بفعل ثوران الصهارة الأرضية', level: 3 },
    ],
  },
  {
    word: 'زلزالية',
    category: 'nature',
    tier: 'standard',
    clues: [
      { text: 'موجات وأحزمة جيولوجية ترتبط باهتزاز القشرة الأرضية وتصدعها', level: 2 },
      { text: 'محطات رصد تقيس شدة الهزات الأرضية بمقياس ريختر', level: 3 },
    ],
  },
  {
    word: 'كيماوية',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'عناصر ومواد تتفاعل جزيئاتها لإنتاج مركبات جديدة ذات خواص مختلفة', level: 1 },
      { text: 'روابط ومعادلات تصف تحول المواد وتغير تركيبها الذري', level: 2 },
    ],
  },
  {
    word: 'فيزيائي',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'عالم يبحث في قوانين الطاقة والزمن والجاذبية والكهرباء', level: 1 },
      { text: 'صفة للتجارب والظواهر التي تفسر حركة المادة دون تغيير جوهرها', level: 2 },
    ],
  },
  {
    word: 'معادلات',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'عبارات رياضية أو علمية تربط بين طرفين متساويين بإشارة اليساوي', level: 1 },
      { text: 'أساس حل الألغاز الحسابية ووصف القوانين الفيزيائية', level: 2 },
    ],
  },
  {
    word: 'مختبرية',
    category: 'science',
    tier: 'standard',
    clues: [
      { text: 'تحاليل وتجارب دقيقة تُجرى داخل المعامل العلمية والمستشفيات', level: 2 },
      { text: 'أدوات زجاجية وعينات تُفحص للتأكد من النتائج العلمية', level: 3 },
    ],
  },
  {
    word: 'إشعاعات',
    category: 'science',
    tier: 'standard',
    clues: [
      { text: 'انبعاثات طاقة أو جسيمات تنتقل عبر الفراغ كالأشعة السينية والشمسية', level: 2 },
      { text: 'موجات غير مرئية تُستخدم في التصوير الطبي والفلكي', level: 3 },
    ],
  },
  {
    word: 'كهربائي',
    category: 'science',
    tier: 'common',
    clues: [
      { text: 'تيار أو مهندس فني يختص بتمديد الأسلاك وإصلاح الدوائر المضيئة', level: 1 },
      { text: 'جهاز يعمل بالطاقة المتدفقة عبر الموصلات والمحولات', level: 2 },
    ],
  },
  {
    word: 'برمائية',
    category: 'animals',
    tier: 'common',
    clues: [
      { text: 'كائنات من ذوات الدم البارد تعيش بين اليابسة والماء كالضفادع والسلمندر', level: 1 },
      { text: 'مركبات أو حيوانات قادرة على التنقل سباحة وسيرًا على الأرض', level: 2 },
    ],
  },
  {
    word: 'مفترسات',
    category: 'animals',
    tier: 'common',
    clues: [
      { text: 'حيوانات لاحمة تصطاد فرائسها كالأسود والنمور والنسور', level: 1 },
      { text: 'كائنات تقع في قمة السلسلة الغذائية في الغابات والبحار', level: 2 },
    ],
  },
  {
    word: 'سنوريات',
    category: 'animals',
    tier: 'advanced',
    clues: [
      { text: 'فصيلة ثديية رشيقة تضم القطط المنزلية والأسود والنمور والفهود', level: 3 },
      { text: 'حيوانات ذات مخالب قابلة للانكماش وبصر ليلي حاد', level: 2 },
    ],
  },
  {
    word: 'شمبانزي',
    category: 'animals',
    tier: 'common',
    clues: [
      { text: 'قرد ذكي يعيش في غابات أفريقيا الوسطى ويستطيع استخدام الأدوات البسيطة', level: 1 },
      { text: 'أحد القردة العليا المعروف بقدرته العالية على التعلم والتواصل', level: 2 },
    ],
  },
  {
    word: 'أفريقيا',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'ثاني أكبر قارات العالم وتحتضن نهر النيل والصحراء الكبرى', level: 1 },
      { text: 'قارة سمراء غنية بالحياة البرية وتقع جنوب البحر المتوسط', level: 2 },
    ],
  },
  {
    word: 'أسترالي',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'نسبة إلى القارة الجزيرة الواقعة في نصف الكرة الجنوبي موطن الكنغر', level: 1 },
      { text: 'منسوب إلى البلاد التي تضم مدينتي سيدني وملبورن', level: 2 },
    ],
  },
  {
    word: 'لبنانية',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'نسبة إلى بلاد الأرز الجميلة وعاصمتها بيروت', level: 1 },
      { text: 'متصلة بأصالة الساحل الشامي وجبال الشوف وبعلبك', level: 2 },
    ],
  },
  {
    word: 'سودانية',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'نسبة إلى بلد عربي أفريقي يلتقي فيه النيل الأبيض والأزرق بالخرطوم', level: 1 },
      { text: 'أصيلة من الأرض التي تحتضن أهرامات مروي والنوبة', level: 2 },
    ],
  },
  {
    word: 'بحرينية',
    category: 'geography',
    tier: 'common',
    clues: [
      { text: 'نسبة إلى المملكة الخليجية الجزرية الشهيرة بصيد اللؤلؤ والمنامة', level: 1 },
      { text: 'منسوبة إلى أرخبيل عربي في الخليج يرتبط بجسر الملك فهد', level: 2 },
    ],
  },
  {
    word: 'بغدادية',
    category: 'geography',
    tier: 'standard',
    clues: [
      { text: 'نسبة إلى دار السلام وعاصمة الخلافة العباسية على ضفاف دجلة', level: 2 },
      { text: 'متصلة بتراث شارع المتنبي والمدرسة المستنصرية الشهيرة', level: 3 },
    ],
  },
  {
    word: 'مواصلات',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'شبكة القطارات والحافلات والطرق التي تنقل الناس والبضائع يوميًا', level: 1 },
      { text: 'وسائل التنقل الحديثة والقديمة بين الأحياء والبلدان', level: 2 },
    ],
  },
  {
    word: 'مبتكرات',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'أفكار ومنتجات إبداعية مستحدثة تقدم حلولًا ذكية للحياة', level: 1 },
      { text: 'تصاميم وتطبيقات جديدة تخرج عن المألوف', level: 2 },
    ],
  },
  {
    word: 'إبداعات',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'روائع فنية وأدبية وعلمية تعبر عن موهبة فذة وأصالة', level: 1 },
      { text: 'ثمرات الخيال الخصب والمهارة المتقنة في مختلف الميادين', level: 2 },
    ],
  },
  {
    word: 'إنجازات',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'نجاحات ملموسة ومكاسب تُتحقق بالعمل الدؤوب والإصرار', level: 1 },
      { text: 'مهام صعبة أُتمت بنجاح واستحقت التكريم والتقدير', level: 2 },
    ],
  },
  {
    word: 'مؤتمرات',
    category: 'general',
    tier: 'common',
    clues: [
      { text: 'لقاءات موسعة يلتقي فيها المختصون والباحثون لمناقشة القضايا والتوصيات', level: 1 },
      { text: 'اجتماعات دولية أو علمية كبرى تُلقى فيها الأوراق والبحوث', level: 2 },
    ],
  },
];

// Exclude malformed, duplicate, <3 char, or self-leaking entries automatically at module load
const seenWords = new Set<string>();

export const CROSSWORD_LEXICON: readonly CrosswordLexiconEntry[] = RAW_CROSSWORD_ENTRIES.filter(
  (entry) => {
    const word = entry.word.trim();
    const len = Array.from(word).length;
    if (len < 3 || len > 7) return false;
    if (seenWords.has(word)) return false;
    for (const ch of word) {
      if (!ARABIC_CROSSWORD_ALPHABET.has(ch)) return false;
    }
    if (!entry.clues || entry.clues.length === 0) return false;
    const validClues = entry.clues.filter(
      (c) => c.text.trim().length >= 8 && !c.text.includes(word)
    );
    if (validClues.length === 0) return false;
    seenWords.add(word);
    return true;
  }
).map((entry) => {
  const word = entry.word.trim();
  const validClues = entry.clues
    .filter((c) => c.text.trim().length >= 8 && !c.text.includes(word))
    .map((c) => ({ ...c, text: c.text.trim() }));
  return {
    word,
    length: Array.from(word).length,
    category: entry.category,
    tier: entry.tier,
    clues: validClues,
  };
});

export function getLexiconStats() {
  const byLength: Record<number, number> = {};
  const byCategory: Record<string, number> = {};
  for (const item of CROSSWORD_LEXICON) {
    byLength[item.length] = (byLength[item.length] ?? 0) + 1;
    byCategory[item.category] = (byCategory[item.category] ?? 0) + 1;
  }
  return {
    total: CROSSWORD_LEXICON.length,
    byLength,
    byCategory,
  };
}
