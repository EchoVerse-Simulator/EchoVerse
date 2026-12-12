import type { MessageKey } from './en';

/** Plural messages: English needs one/other; Arabic needs one/two/few/many/other (zero is optional). */
export type PluralBase = 'measure.placeMore' | 'catalogue.completed' | 'debrief.hintsUsed' | 'debrief.landmarksUsed';
type EnPlural = `${PluralBase}.one` | `${PluralBase}.other`;
type ArabicTable = Record<Exclude<MessageKey, EnPlural>, string> & Record<`${PluralBase}.${'one' | 'two' | 'few' | 'many' | 'other'}`, string> & Partial<Record<`${PluralBase}.zero`, string>>;

/**
 * Arabic interface text (Modern Standard Arabic). Written by the software team: it MUST be reviewed by a native speaker, and the
 * privacy notice and scoring wording by someone who also understands the data-protection and clinical meaning. Numbers stay Western digits (0–9).
 */
export const ar: ArabicTable = {
  'app.name': 'EchoVerse', 'app.tagline': '(للتعليم فقط · ليس جهازًا طبيًّا)', 'app.loading': 'جارٍ التحميل…',
  'app.storageUnavailable.title': 'مساحة التخزين غير متاحة',
  'app.storageUnavailable.body': 'تعذّر فتح مساحة التخزين على هذا الجهاز، لذلك لا يمكن تشغيل التطبيق. أغلق أي نسخ أخرى من التطبيق ثم حاول مرة أخرى.',
  'nav.settings': 'الإعدادات', 'nav.history': 'السجل', 'nav.back': '→ رجوع', 'nav.backToCases': '→ العودة إلى الحالات',
  'lang.switchTo': 'تغيير اللغة إلى {language}',

  'difficulty.beginner': 'مبتدئ', 'difficulty.intermediate': 'متوسط', 'difficulty.advanced': 'متقدّم',
  'fidelity.synthetic': 'اصطناعي', 'fidelity.real': 'حقيقي', 'fidelity.derived': 'مشتق', 'fidelity.hybrid': 'مختلط',

  'demo.label': 'محتوى تجريبي.', 'demo.synthetic': 'صور اصطناعية وليست بيانات مرضى حقيقيين.', 'demo.unreviewed': 'لم تتم مراجعته سريريًّا؛ لا تستخدمه للتعليم أو التقييم السريري.',

  'catalogue.title': 'الحالات', 'catalogue.empty': 'لا توجد حالات متاحة في هذا الإصدار من التطبيق بعد.',
  'catalogue.meta': '{specialty} · {difficulty} · مستوى الواقعية: {fidelity}', 'catalogue.progress': 'التقدّم: {status}',
  'catalogue.notStarted': 'لم تبدأ', 'catalogue.inProgress': 'قيد التنفيذ',
  'catalogue.completed.one': 'أُنجزت مرة واحدة · أفضل درجة {score}', 'catalogue.completed.two': 'أُنجزت مرتين · أفضل درجة {score}',
  'catalogue.completed.few': 'أُنجزت {count} مرات · أفضل درجة {score}', 'catalogue.completed.many': 'أُنجزت {count} مرة · أفضل درجة {score}', 'catalogue.completed.other': 'أُنجزت {count} مرة · أفضل درجة {score}',
  'catalogue.viewBriefing': 'عرض الملخص',

  'history.title': 'محاولاتك', 'history.empty': 'لم تقم بأي محاولة بعد. افتح حالة وابدأ المسح؛ ستظهر محاولاتك هنا.',
  'history.started': 'بدأت في {date}', 'history.status.submitted': 'تم التسليم', 'history.status.in_progress': 'غير مكتملة', 'history.status.abandoned': 'متروكة',
  'history.score': 'الدرجة: {score} من {possible}', 'history.viewDebrief': 'عرض التقييم', 'history.backToHistory': 'العودة إلى محاولاتك',
  'history.versions': 'إصدار الحالة {caseVersion} · قواعد التقييم {rules}',

  'briefing.objectives': 'أهداف التعلّم', 'briefing.begin': 'اقرأ الملخص السريري وابدأ', 'briefing.starting': 'جارٍ البدء…', 'briefing.error': 'تعذّر بدء الحالة. يرجى المحاولة مرة أخرى.',
  'clinical.title': 'الملخص السريري', 'clinical.open': 'افتح مساحة المسح',
  'clinical.patient': 'المريض', 'clinical.presentation': 'العرض', 'clinical.history': 'القصة المرضية', 'clinical.vitals': 'العلامات الحيوية', 'clinical.clinicalQuestion': 'السؤال السريري', 'clinical.protocol': 'البروتوكول',

  'settings.display': 'العرض', 'settings.textSize': 'حجم النص', 'settings.textSize.normal': 'عادي', 'settings.textSize.large': 'كبير',
  'settings.privacy': 'الخصوصية', 'settings.privacyOpen': 'افتح شاشة الخصوصية',

  'privacy.title': 'الخصوصية',
  'privacy.noData.label': 'لا تُجمَع أي بيانات', 'privacy.noData.text': 'لا يجمع EchoVerse أي بيانات. لا يتطلب التطبيق تسجيل دخول ولا تسجيلًا، ولا يتضمّن تحليلات ولا تقارير أعطال ولا فحصًا للتحديثات.',
  'privacy.network.label': 'لا اتصالات بالشبكة', 'privacy.network.text': 'لا يُجري التطبيق أي اتصالات بالشبكة، ويعمل دون اتصال بالإنترنت بالكامل.',
  'privacy.local.label': 'مخزَّنة على هذا الجهاز', 'privacy.local.text': 'تُحفظ محاولاتك وجلسات المسح المسجّلة والصور المحفوظة وإعدادات اللغة والعرض على هذا الجهاز فقط، داخل مساحة التخزين الخاصة بالتطبيق.',
  'privacy.unencrypted.label': 'غير مشفّرة', 'privacy.unencrypted.text': 'البيانات المحلية غير مشفّرة ولا يحميها سوى فصل المستخدمين في جهازك (يفصل نظام التشغيل بيانات تطبيقات كل مستخدم عن الآخر). وقد يتمكّن أي شخص يستطيع تسجيل الدخول إلى جهازك بصفتك من قراءتها.',
  'privacy.uninstall.label': 'حذف بياناتك', 'privacy.uninstall.text': 'إزالة التطبيق تحذف جميع بياناته. ويمكنك أيضًا حذف كل شيء من الإعدادات في أي وقت.',
  'privacy.medical.label': 'ليس جهازًا طبيًا', 'privacy.medical.text': 'EchoVerse محاكٍ تعليمي، وليس جهازًا طبيًا ولا أداة تشخيص.',
  'privacy.contact.label': 'جهة الدعم', 'privacy.contact.text': 'للأسئلة أو المشكلات، افتح بلاغًا في صفحة المشكلات (Issues) العامة للمشروع على العنوان {address} (اكتب هذا العنوان في متصفح الويب؛ لا يحتوي التطبيق على روابط ولا يتصل بالإنترنت). البلاغات علنية، ولنشر بلاغ يلزم تسجيل الدخول إلى GitHub مجانًا، فلا تنشر معلومات شخصية أو معلومات عن مرضى.',

  'notice.title': 'قبل أن تبدأ',
  'notice.collects': 'لا يجمع EchoVerse أي بيانات. كل شيء — تقدّمك ومحاولاتك وصورك المحفوظة — يبقى على هذا الجهاز.',
  'notice.network': 'لا يُجري التطبيق أي اتصالات بالشبكة.',
  'notice.local': 'البيانات المحلية غير مشفّرة ولا يحميها سوى فصل المستخدمين في جهازك. إزالة التطبيق تحذف جميع البيانات.',
  'notice.medical': 'هذا التطبيق محاكٍ تعليمي، وليس جهازًا طبيًا ولا أداة تشخيص.',
  'notice.readPrivacy': 'اقرأ شاشة الخصوصية كاملةً', 'notice.ok': 'حسنًا',

  'settings.title': 'الإعدادات', 'settings.about': 'حول التطبيق','settings.version': 'إصدار التطبيق',
  'settings.language': 'اللغة', 'settings.data': 'بياناتك على هذا الجهاز',
  'settings.dataText': 'محاولاتك ودرجاتك وجلساتك المسجّلة مخزّنة على هذا الجهاز فقط. التطبيق لا يرفعها.',
  'settings.delete': 'حذف جميع البيانات على هذا الجهاز…', 'settings.deleteConfirm': 'سيؤدي هذا إلى حذف جميع محاولاتك وجلساتك المسجّلة وإعداداتك من هذا الجهاز نهائيًّا. لا يمكن التراجع عن ذلك، وسيظهر إشعار البدء مرة أخرى.',
  'settings.deleteConfirmLabel': 'تأكيد الحذف', 'settings.deleteYes': 'نعم، احذف كل شيء', 'settings.cancel': 'إلغاء',
  'settings.deleted': 'تم حذف جميع البيانات على هذا الجهاز.', 'settings.deleteFailed': 'تعذّر حذف البيانات. يرجى المحاولة مرة أخرى.',

  'workspace.aria': 'مساحة المسح. استخدم مفاتيح الأسهم لتحريك المسبار.', 'workspace.task': 'المهمة:', 'workspace.lowPerf': 'وضع الأداء المنخفض',
  'scene.loading': 'جارٍ تحميل العرض ثلاثي الأبعاد…', 'scene.aria': 'عرض ثلاثي الأبعاد للمريض النموذجي والمسبار',
  'scene.unavailable': 'العرض ثلاثي الأبعاد غير متاح على هذا الجهاز. ما زالت صورة الموجات فوق الصوتية وأدوات التحكم بالمسبار تعمل.',
  'image.empty': 'لا توجد صورة بعد. اختر مسبارًا وإعدادًا مسبقًا.',
  'image.aria': 'صورة موجات فوق صوتية محاكاة (نموذج اصطناعي، غير سريرية)', 'image.ariaFrozen': 'صورة موجات فوق صوتية مجمّدة (نموذج اصطناعي، غير سريرية)',
  'image.caption': 'نموذج اصطناعي · غير سريري · {probe} · العمق {depth} مم · {freq} ميغاهرتز · الكسب {gain}', 'image.frozenPrefix': 'مجمّدة · ',
  'freeze.freeze': 'تجميد', 'freeze.unfreeze': 'إلغاء التجميد', 'freeze.save': 'حفظ الصورة', 'freeze.statusFrozen': 'الصورة مجمّدة.', 'freeze.statusSaved': 'تم حفظ الصورة ({id}).',

  'machine.title': 'أدوات التحكم بالجهاز', 'machine.choose': 'اختر مسبارًا وإعدادًا مسبقًا لبدء التصوير.', 'machine.locked': 'إعدادات الجهاز مقفلة أثناء تجميد الصورة.',
  'machine.chooseProbe': '— اختر مسبارًا —', 'machine.choosePreset': '— اختر إعدادًا مسبقًا —', 'machine.notModelled': '(غير مُحاكى)', 'machine.changes': 'يغيّر: {list}',
  'control.probe': 'المسبار', 'control.preset': 'الإعداد المسبق', 'control.depthMm': 'العمق', 'control.gain': 'الكسب', 'control.frequencyMHz': 'التردد',
  'control.focus': 'البؤرة', 'control.tgc': 'التعويض الزمني للكسب (TGC)', 'control.harmonics': 'التصوير التوافقي للأنسجة',
  'control.focus.note': 'غير مُحاكى هنا. في الجهاز الحقيقي تُوضع منطقة البؤرة عند العمق المطلوب لزيادة وضوح التفاصيل فيه.',
  'control.tgc.note': 'غير مُحاكى هنا؛ المُحاكى هو الكسب العام فقط. في الجهاز الحقيقي يضخّم التعويض الزمني للكسب الأصداء الأعمق أكثر من الأصداء السطحية لتوحيد الصورة.',
  'control.harmonics.note': 'غير مُحاكى هنا. في الجهاز الحقيقي قد يقلّل التصوير التوافقي بعض الأصداء الكاذبة (الشوائب)؛ وهو غير مُحاكى.',
  'effect.field-of-view': 'مجال الرؤية', 'effect.image-scale': 'مقياس الصورة', 'effect.brightness': 'السطوع', 'effect.penetration': 'عمق الاختراق', 'effect.resolution': 'الدقة',
  'effect.scoring-probe': 'اختيار المسبار (يُحتسب في الدرجة)', 'effect.scoring-preset': 'اختيار الإعداد المسبق (يُحتسب في الدرجة)',
  'probe.curvilinear': 'محدَّب (هندسة تجريبية)', 'probe.linear': 'خطي (هندسة تجريبية)', 'preset.abdomen': 'البطن (تجريبي)', 'preset.superficial': 'سطحي (تجريبي)',

  'probeCtl.title': 'أدوات التحكم بالمسبار', 'probeCtl.reset': 'إعادة ضبط المسبار', 'probeCtl.locked': 'المسبار مقفل أثناء تجميد الصورة. ألغِ التجميد (F) للمسح.',
  'probeCtl.hint': 'الفأرة: اسحب للتحريك · Shift مع السحب للتدوير/الإمالة · السحب بالزر الأيمن لتدوير الكاميرا · العجلة للتكبير. لوحة المفاتيح: انقر على مساحة العمل أولًا؛ Shift = خطوات دقيقة.',
  'probeCtl.slideLeft': 'تحريك لليسار', 'probeCtl.slideRight': 'تحريك لليمين', 'probeCtl.slideUp': 'تحريك للأعلى', 'probeCtl.slideDown': 'تحريك للأسفل',
  'probeCtl.rotateCcw': 'تدوير عكس عقارب الساعة', 'probeCtl.rotateCw': 'تدوير باتجاه عقارب الساعة', 'probeCtl.tiltBack': 'إمالة للخلف', 'probeCtl.tiltForward': 'إمالة للأمام',
  'probeCtl.rockLeft': 'تأرجح لليسار', 'probeCtl.rockRight': 'تأرجح لليمين', 'probeCtl.lessPressure': 'ضغط أقل', 'probeCtl.morePressure': 'ضغط أكثر',
  'readout.aria': 'موضع المسبار', 'readout.slide': 'الانزلاق X / Z', 'readout.rotation': 'التدوير', 'readout.tilt': 'الإمالة', 'readout.rock': 'التأرجح', 'readout.pressure': 'الضغط',

  'measure.title': 'القياسات', 'measure.freezeFirst': 'جمّد الصورة (اضغط F) لوضع الفرجار.', 'measure.tool': 'الأداة', 'measure.unit': 'الوحدة', 'measure.task': 'المهمة',
  'tool.distance': 'المسافة', 'tool.ellipse': 'قطع ناقص (مساحة)',
  'measure.readout': '{tool}: {value} {unit}',
  'measure.placeMore.one': 'ضع نقطة واحدة أخرى.', 'measure.placeMore.two': 'ضع نقطتين أخريين.', 'measure.placeMore.few': 'ضع {count} نقاط أخرى.', 'measure.placeMore.many': 'ضع {count} نقطة أخرى.', 'measure.placeMore.other': 'ضع {count} نقطة أخرى.',
  'measure.removeLast': 'إزالة آخر نقطة', 'measure.clear': 'مسح الفرجار', 'measure.record': 'تسجيل القياس', 'measure.recorded': 'المسجَّل', 'measure.none': 'لم يُسجَّل شيء بعد.',
  'measure.item': '{task} — {value} {unit} ({tool}، الصورة {id})',
  'caliper.aria': 'طبقة الفرجار. انقر أو المس لوضع النقاط. بلوحة المفاتيح استخدم مفاتيح الأسهم لتحريك المؤشر، وEnter لوضع نقطة، وBackspace لإزالة آخر نقطة.',
  'unit.mm': 'مم', 'unit.cm': 'سم', 'unit.mm2': 'مم²', 'unit.cm2': 'سم²', 'unit.m': 'م', 'unit.deg': '°', 'unit.ratio': 'نسبة', 'unit.ml': 'مل', 'unit.MHz': 'ميغاهرتز',

  'help.title': 'المساعدة', 'help.intro': 'المساعدة تكلّف نقاطًا. لا يُستخدم شيء حتى تؤكّد.', 'help.loading': 'جارٍ تحميل المساعدة…', 'help.error': 'تعذّر تحميل المساعدة.',
  'help.hint1': 'تلميح 1', 'help.hint2': 'تلميح 2', 'help.landmark': 'كشف معلَم', 'help.targetView': 'عرض المنظر المستهدف', 'help.answer': 'عرض التشخيص', 'help.noMore': 'لا توجد معالم أخرى للكشف.',
  'help.cost.acq': 'يكلّفك هذا {percent}% من درجة الحصول على الصورة ({points} من {total} نقطة).',
  'help.cost.view': 'يُسقط هذا كامل درجة الحصول على الصورة ({total} نقطة). قياساتك وتشخيصك لا يتأثران.',
  'help.cost.answer': 'يُسقط هذا كامل درجة التشخيص ({total} نقطة).',
  'help.confirmTitle': 'استخدام هذه المساعدة؟', 'help.confirmYes': 'نعم، استخدمها', 'help.confirmCancel': 'إلغاء',
  'help.revealed': 'ما كشفتَه', 'help.targetCaption': 'المنظر المستهدف (مكشوف)', 'help.answerShown': 'التشخيص: {label}',
  'help.cost.none': 'لا يؤثر هذا على درجتك.',
  'help.targetNote': 'هذا هو المنظر المرجعي للخبير لهذه الحالة، مرسوم بالمسبار والإعداد الموصى بهما.',

  'submit.open': 'إنهاء وتسليم…', 'submit.title': 'تسليم حالتك', 'submit.keyImage': 'الصورة التي ستُقيَّم', 'submit.noImageOption': 'بلا',
  'submit.noImages': 'لم تحفظ أي صورة. ستكون درجة الحصول على الصورة صفرًا.', 'submit.findings': 'الموجودات التي تراها', 'submit.diagnosis': 'التشخيص الأرجح',
  'submit.missingMeasurement': 'لم يُسجَّل أي قياس لـ: {task}', 'submit.warn': 'لا يمكنك تغيير إجاباتك بعد التسليم.',
  'submit.go': 'تسليم', 'submit.cancel': 'إلغاء', 'submit.working': 'جارٍ التقييم…', 'submit.error': 'تعذّر تسليم حالتك. لم يضِع شيء؛ يرجى المحاولة مرة أخرى.',
  'submit.imageOption': '{id}: {probe}، {depth} مم', 'submit.needDiagnosis': 'اختر تشخيصًا قبل التسليم.',

  'debrief.title': 'مراجعة الأداء', 'debrief.score': 'درجتك', 'debrief.outOf': '{score} من {total}',
  'debrief.notOfficial': 'هذه الدرجة ملاحظات شخصية محسوبة على جهازك. وليست درجة رسمية.',
  'debrief.domains': 'الدرجة حسب المجال', 'debrief.feedback': 'ما يمكن تحسينه', 'debrief.feedbackNone': 'لا شيء يحتاج إلى تحسين هنا.',
  'domain.acquisition': 'الحصول على الصورة', 'domain.interpretation': 'قراءة الصورة', 'domain.measurements': 'القياسات', 'domain.diagnosis': 'التشخيص', 'domain.reasoning': 'الاستدلال',
  'debrief.measurements': 'قياساتك', 'debrief.yourValue': 'قيمتك', 'debrief.expected': 'المتوقع', 'debrief.tolerance': 'درجة كاملة ضمن ±{tol} {unit}', 'debrief.notMeasured': 'لم تُقَس',
  'part.method': 'الأداة الصحيحة', 'part.unit': 'الوحدة الصحيحة', 'part.placement': 'وضع الفرجار', 'part.number': 'الرقم',
  'debrief.images': 'صورتك ومنظر الخبير', 'debrief.yourImage': 'صورتك', 'debrief.expertImage': 'منظر الخبير', 'debrief.noImage': 'لم تُحفظ أي صورة.',
  'debrief.expectedCalipers': 'مواضع الفرجار المتوقعة ظاهرة بالأصفر على منظر الخبير.', 'debrief.yourCalipers': 'الفرجار الذي وضعتَه ظاهر بالأصفر.',
  'debrief.findings': 'الموجودات', 'debrief.yourFindings': 'ما اخترتَه', 'debrief.expectedFindings': 'المتوقع', 'debrief.none': 'لا شيء',
  'debrief.diagnosisTitle': 'التشخيص', 'debrief.yourDiagnosis': 'إجابتك', 'debrief.expectedDiagnosis': 'الإجابة المتوقعة',
  'debrief.explanation': 'الشرح', 'debrief.help': 'المساعدة التي استخدمتَها', 'debrief.helpNone': 'لم تستخدم أي تلميحات أو كشف.',
  'debrief.hintsUsed.one': 'استخدمتَ تلميحًا واحدًا.', 'debrief.hintsUsed.two': 'استخدمتَ تلميحين.', 'debrief.hintsUsed.few': 'استخدمتَ {count} تلميحات.', 'debrief.hintsUsed.many': 'استخدمتَ {count} تلميحًا.', 'debrief.hintsUsed.other': 'استخدمتَ {count} تلميحًا.',
  'debrief.landmarksUsed.one': 'كشفتَ معلَمًا واحدًا.', 'debrief.landmarksUsed.two': 'كشفتَ معلَمين.', 'debrief.landmarksUsed.few': 'كشفتَ {count} معالم.', 'debrief.landmarksUsed.many': 'كشفتَ {count} معلَمًا.', 'debrief.landmarksUsed.other': 'كشفتَ {count} معلَمًا.',
  'debrief.viewRevealed': 'كشفتَ المنظر المستهدف، لذلك درجة الحصول على الصورة صفر.', 'debrief.answerRevealed': 'كشفتَ التشخيص، لذلك درجة التشخيص صفر.',
  'debrief.error': 'تعذّر فتح هذه المحاولة.',
  'debrief.back': 'العودة إلى الحالات',

  'feedback.view.revealed': 'تم كشف المنظر المستهدف؛ خُفضت درجة الحصول على الصورة كما هو معلَن.',
  'feedback.view.none': 'لم يتم الحصول على أي منظر.',
  'feedback.view.mismatch': 'المستوى الذي حصلتَ عليه لا يطابق منظرًا مقبولًا بدرجة كافية.',
  'feedback.view.mirrored': 'الصورة معكوسة: اتجاه علامة المسبار معاكس للمعتاد.',
  'feedback.probe.notRecommended': 'المسبار المختار غير موصى به لهذه الدراسة.',
  'feedback.preset.notRecommended': 'الإعداد المسبق المختار غير موصى به لهذه الدراسة.',
  'feedback.meas.missing': 'لم يتم تسليم أي قياس.',
  'feedback.meas.wrongMethod': 'كان المتوقع استخدام أداة «{expected}»، لكن استُخدمت أداة «{got}».',
  'feedback.meas.badUnit': 'الوحدة {got} لا تتوافق مع {expected}.',
  'feedback.meas.needsCalipers': 'تتطلب هذه المهمة وضع الفرجار على الصورة.',
  'feedback.meas.wrongPoints': 'عدد نقاط الفرجار غير صحيح.',
  'feedback.meas.endpointsOutside': 'بعض نهايات الفرجار خارج المنطقة المقبولة للمَعلَم.',
  'feedback.meas.outOfTolerance': 'القيمة خارج حدّ الدرجة الكاملة (الخطأ {error} {unit}).',
  'feedback.dx.disabled': 'أُلغيت درجة التشخيص لأن الإجابة كُشفت.',
  'feedback.dx.wrong': 'التشخيص الأرجح لا يطابق الإجابة المتوقعة.',
};
