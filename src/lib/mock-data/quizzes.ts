import type { QuizQuestion } from "@/lib/schemas";

export type { QuizQuestion };

const q = (id: string, qEn: string, qAr: string, opts: [string, string][], answer: number): QuizQuestion => ({
  id, q: { en: qEn, ar: qAr }, options: opts.map(([en, ar]) => ({ en, ar })), answer,
});

/** One short quiz per category; every course in the category uses it. */
export const quizBank: Record<string, QuizQuestion[]> = {
  development: [
    q("dev-1", "Which language adds interactivity to web pages?", "أي لغة تضيف التفاعلية إلى صفحات الويب؟", [["HTML", "HTML"], ["CSS", "CSS"], ["JavaScript", "جافاسكريبت"], ["SQL", "SQL"]], 2),
    q("dev-2", "What does API stand for?", "ماذا تعني كلمة API؟", [["Application Programming Interface", "واجهة برمجة التطبيقات"], ["Applied Program Integration", "تكامل البرامج التطبيقية"], ["Automated Process Input", "إدخال العمليات الآلي"], ["Advanced Page Index", "فهرس الصفحات المتقدم"]], 0),
    q("dev-3", "What does the HTTP status code 404 mean?", "ماذا يعني رمز الحالة 404 في HTTP؟", [["Server error", "خطأ في الخادم"], ["Not found", "غير موجود"], ["Unauthorized", "غير مصرّح"], ["Success", "نجاح"]], 1),
    q("dev-4", "Which tool tracks changes in source code?", "أي أداة تتتبّع التغييرات في الكود المصدري؟", [["Git", "Git"], ["Photoshop", "فوتوشوب"], ["Excel", "إكسل"], ["Zoom", "زوم"]], 0),
  ],
  design: [
    q("des-1", "Which colour model do screens use?", "أي نموذج ألوان تستخدمه الشاشات؟", [["CMYK", "CMYK"], ["RGB", "RGB"], ["Pantone", "بانتون"], ["Greyscale", "تدرّج الرمادي"]], 1),
    q("des-2", "What is kerning?", "ما هو التقريب بين الحروف (Kerning)؟", [["Space between letter pairs", "المسافة بين أزواج الحروف"], ["Line height", "ارتفاع السطر"], ["Font weight", "سُمك الخط"], ["Image resolution", "دقة الصورة"]], 0),
    q("des-3", "A wireframe is…", "الهيكل التخطيطي (Wireframe) هو…", [["A final polished design", "تصميم نهائي متقن"], ["A low-fidelity layout sketch", "مخطط تخطيطي منخفض الدقة"], ["A colour palette", "لوحة ألوان"], ["A brand logo", "شعار علامة تجارية"]], 1),
    q("des-4", "Which principle guides the eye to the most important element?", "أي مبدأ يوجّه العين إلى أهم عنصر؟", [["Visual hierarchy", "التسلسل البصري"], ["Repetition", "التكرار"], ["Transparency", "الشفافية"], ["Texture", "الملمس"]], 0),
  ],
  "computer-science": [
    q("cs-1", "Which digits does binary use?", "ما الأرقام التي يستخدمها النظام الثنائي؟", [["0 and 1", "0 و 1"], ["1 to 9", "من 1 إلى 9"], ["0 to 9", "من 0 إلى 9"], ["A to F", "من A إلى F"]], 0),
    q("cs-2", "Which data structure is LIFO (last in, first out)?", "أي بنية بيانات تعمل بنظام LIFO (آخر من يدخل أول من يخرج)؟", [["Queue", "الطابور"], ["Stack", "المكدّس"], ["Array", "المصفوفة"], ["Graph", "الرسم البياني"]], 1),
    q("cs-3", "What does a loop do?", "ماذا تفعل الحلقة التكرارية؟", [["Repeats instructions", "تكرّر التعليمات"], ["Stores data", "تخزّن البيانات"], ["Draws images", "ترسم الصور"], ["Deletes memory", "تمحو الذاكرة"]], 0),
    q("cs-4", "What is the time complexity of binary search?", "ما التعقيد الزمني للبحث الثنائي؟", [["O(n)", "O(n)"], ["O(log n)", "O(log n)"], ["O(n²)", "O(n²)"], ["O(1)", "O(1)"]], 1),
  ],
  "data-science": [
    q("ds-1", "Which language is most popular for data analysis?", "أي لغة هي الأكثر شيوعاً لتحليل البيانات؟", [["Python", "بايثون"], ["HTML", "HTML"], ["Swift", "Swift"], ["Bash", "Bash"]], 0),
    q("ds-2", "Which SQL command retrieves data?", "أي أمر SQL يسترجع البيانات؟", [["GET", "GET"], ["SELECT", "SELECT"], ["FETCH ALL", "FETCH ALL"], ["PULL", "PULL"]], 1),
    q("ds-3", "What is overfitting?", "ما هو فرط التوفيق (Overfitting)؟", [["A model that is too simple", "نموذج بسيط جداً"], ["A model that memorises training data and generalises poorly", "نموذج يحفظ بيانات التدريب ويعمّم بشكل سيئ"], ["Training that is too fast", "تدريب سريع جداً"], ["Missing data", "بيانات مفقودة"]], 1),
    q("ds-4", "Which chart shows the distribution of one numeric variable?", "أي مخطط يعرض توزيع متغير رقمي واحد؟", [["Histogram", "المدرّج التكراري"], ["Flowchart", "مخطط انسيابي"], ["Gantt chart", "مخطط جانت"], ["Org chart", "مخطط هيكلي"]], 0),
  ],
  business: [
    q("biz-1", "What does ROI stand for?", "ماذا تعني ROI؟", [["Return on Investment", "العائد على الاستثمار"], ["Rate of Income", "معدل الدخل"], ["Ratio of Impact", "نسبة الأثر"], ["Rule of Interest", "قاعدة الفائدة"]], 0),
    q("biz-2", "In startups, what is an MVP?", "في الشركات الناشئة، ما هو MVP؟", [["Most Valuable Player", "اللاعب الأكثر قيمة"], ["Minimum Viable Product", "الحد الأدنى من المنتج القابل للتطبيق"], ["Maximum Value Plan", "خطة القيمة القصوى"], ["Main Vision Paper", "ورقة الرؤية الرئيسية"]], 1),
    q("biz-3", "Which statement shows profit or loss over a period?", "أي قائمة تعرض الربح أو الخسارة خلال فترة؟", [["Balance sheet", "الميزانية العمومية"], ["Income statement", "قائمة الدخل"], ["Invoice", "الفاتورة"], ["Budget", "الموازنة"]], 1),
    q("biz-4", "Which are the three constraints of the project management triangle?", "ما القيود الثلاثة لمثلث إدارة المشاريع؟", [["Scope, time and cost", "النطاق والوقت والتكلفة"], ["Price, place and promotion", "السعر والمكان والترويج"], ["People, process and product", "الأفراد والعملية والمنتج"], ["Plan, do and check", "خطط ونفّذ وتحقّق"]], 0),
  ],
  marketing: [
    q("mkt-1", "What does SEO stand for?", "ماذا تعني SEO؟", [["Search Engine Optimization", "تحسين محركات البحث"], ["Social Email Outreach", "التواصل عبر البريد الاجتماعي"], ["Site Engagement Order", "ترتيب تفاعل الموقع"], ["Search Email Operations", "عمليات البريد البحثي"]], 0),
    q("mkt-2", "What does CTR measure?", "ماذا يقيس CTR؟", [["Click-through rate", "نسبة النقر إلى الظهور"], ["Cost to revenue", "التكلفة إلى الإيرادات"], ["Content traffic ratio", "نسبة زيارات المحتوى"], ["Customer trust rating", "تقييم ثقة العملاء"]], 0),
    q("mkt-3", "Which is NOT a stage of the marketing funnel?", "أي مما يلي ليس من مراحل قمع التسويق؟", [["Awareness", "الوعي"], ["Consideration", "التفكير"], ["Decision", "القرار"], ["Compilation", "التجميع"]], 3),
    q("mkt-4", "What is the best first step when a customer raises an objection?", "ما أفضل خطوة أولى عندما يعترض العميل؟", [["Ignore it", "تجاهل الاعتراض"], ["Listen and ask questions", "الاستماع وطرح الأسئلة"], ["Lower the price immediately", "خفض السعر فوراً"], ["End the call", "إنهاء المكالمة"]], 1),
  ],
  "personal-development": [
    q("pd-1", "Which technique uses 25-minute focus blocks with short breaks?", "أي تقنية تعتمد على فترات تركيز 25 دقيقة مع استراحات قصيرة؟", [["Pomodoro", "بومودورو"], ["Kanban", "كانبان"], ["Eisenhower matrix", "مصفوفة أيزنهاور"], ["Feynman", "فاينمان"]], 0),
    q("pd-2", "Spaced repetition mainly improves…", "التكرار المتباعد يحسّن بشكل أساسي…", [["Long-term memory", "الذاكرة طويلة المدى"], ["Typing speed", "سرعة الكتابة"], ["Eyesight", "البصر"], ["Sleep", "النوم"]], 0),
    q("pd-3", "Which is a good public speaking habit?", "أي مما يلي عادة جيدة في الخطابة؟", [["Reading slides word for word", "قراءة الشرائح حرفياً"], ["Practising and pausing", "التدرّب واستخدام الوقفات"], ["Speaking as fast as possible", "التحدث بأسرع ما يمكن"], ["Avoiding eye contact", "تجنّب التواصل البصري"]], 1),
    q("pd-4", "What does the “M” in SMART goals stand for?", "ماذا يعني حرف “M” في أهداف SMART؟", [["Measurable", "قابل للقياس"], ["Motivated", "محفّز"], ["Massive", "ضخم"], ["Mandatory", "إلزامي"]], 0),
  ],
  "art-culture": [
    q("art-1", "What are the traditional primary colours?", "ما الألوان الأساسية التقليدية؟", [["Red, yellow, blue", "الأحمر والأصفر والأزرق"], ["Orange, green, purple", "البرتقالي والأخضر والبنفسجي"], ["Black, white, grey", "الأسود والأبيض والرمادي"], ["Pink, brown, teal", "الوردي والبني والأخضر المزرق"]], 0),
    q("art-2", "In photography, aperture controls…", "في التصوير، فتحة العدسة تتحكم في…", [["How much light enters the lens", "كمية الضوء الداخلة إلى العدسة"], ["Battery life", "عمر البطارية"], ["File format", "صيغة الملف"], ["Zoom speed", "سرعة التكبير"]], 0),
    q("art-3", "How many beats are in a bar of 4/4 time?", "كم عدد النبضات في الميزان 4/4؟", [["2", "2"], ["3", "3"], ["4", "4"], ["6", "6"]], 2),
    q("art-4", "The rule of thirds helps with…", "قاعدة الأثلاث تساعد في…", [["Composition", "التكوين"], ["Exposure", "التعريض"], ["Colour grading", "تدرّج الألوان"], ["Printing", "الطباعة"]], 0),
  ],
};

export const quizFor = (category: string): QuizQuestion[] => quizBank[category] ?? quizBank.development;

/** A course's own quiz if the instructor wrote one, otherwise the category bank. */
export const quizForCourse = (course: { category: string; quiz?: QuizQuestion[] }): QuizQuestion[] =>
  course.quiz && course.quiz.length > 0 ? course.quiz : quizFor(course.category);
