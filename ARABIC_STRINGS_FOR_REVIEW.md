# Arabic strings for review

**Reviewer:** Arabic reviewer A (native Arabic speaker, medical doctor). The reviewer's name is deliberately not recorded in this repository. **Review of 2026-12-05: approved, with the two wording changes below (both applied).** The 4 strings marked REWORDED were re-written by the software team to apply those changes; **Arabic reviewer A read them and approved them ("OK") on 2026-12-06**, recorded in the last column. Second native co-reviewer is planned for high-stakes content.

**What this list covers:** every user-visible string that is new or changed since the registration-edition handoff (3 Dec 2026): the first-launch notice, the Privacy screen, the Settings changes, the History screen and its navigation link, the crash screen and the credits screen. Arabic was written by the software team, not by a person; every string in sections A to H has been approved by Arabic reviewer A (last column; section G on 2026-12-09, section H on 2026-12-10); sections I and J (3 strings, added 2026-12-11) were approved by Arabic reviewer A on 2026-12-13 ("OK"). The earlier Arabic (catalogue, workspace, scoring feedback, debrief) is not in this list; it was already flagged for review in `CONTENT_GAPS.md`.

**Counts:** 63 new strings, 7 changed strings (sections I and J add 3 more, approved). **Plural forms:** none of the strings below has plural variants. **Tooltips:** none are new (the only accessible label touched is the existing delete-confirmation dialog label, unchanged). **Error states:** `settings.deleteFailed` and the crash screen (section E). Placeholders in braces, e.g. `{date}`, are replaced by the app; keep them exactly.

**Wording decisions (settled by the reviewer on 2026-12-05):** (1) "profile" is not used: the app has no account and no profile; local settings are called "settings" or "local data", and the words "account" and "user account" are not used in the notice, Privacy screen or Settings (a test enforces this). (2) "saved images" is used, not "captured images": "captured" suggests automatic collection, which is the wrong signal in a no-collection notice, and it matches the blueprint's "saved screenshots".

For each row, write OK or the corrected Arabic in the last column.


## A. First-launch notice (shown once)

| Key | English | Arabic | Status | Note | Review (OK / correction) |
|---|---|---|---|---|---|
| `notice.title` | Before you start | قبل أن تبدأ | NEW |  | |
| `notice.collects` | EchoVerse collects no data. Everything — your progress, attempts and saved images — stays on this device. | لا يجمع EchoVerse أي بيانات. كل شيء — تقدّمك ومحاولاتك وصورك المحفوظة — يبقى على هذا الجهاز. | REWORDED 5 Dec (was: صورك الملتقطة) |  | OK (approved by Arabic reviewer A, 6 Dec 2026) |
| `notice.network` | The app makes no network connections. | لا يُجري التطبيق أي اتصالات بالشبكة. | NEW |  | |
| `notice.local` | Local data is unencrypted and protected only by your device's user separation. Uninstalling removes all data. | البيانات المحلية غير مشفّرة ولا يحميها سوى فصل المستخدمين في جهازك. إزالة التطبيق تحذف جميع البيانات. | NEW |  | |
| `notice.medical` | This app is an educational simulator, not a medical device or a diagnostic tool. | هذا التطبيق محاكٍ تعليمي، وليس جهازًا طبيًا ولا أداة تشخيص. | NEW |  | |
| `notice.readPrivacy` | Read the full Privacy screen | اقرأ شاشة الخصوصية كاملةً | NEW |  | |
| `notice.ok` | OK | حسنًا | NEW | The single button that dismisses the notice | |


## B. Privacy screen (Settings → Privacy)

| Key | English | Arabic | Status | Note | Review (OK / correction) |
|---|---|---|---|---|---|
| `privacy.noData.label` | No data is collected | لا تُجمَع أي بيانات | NEW |  | |
| `privacy.noData.text` | EchoVerse collects no data. It has no sign-in, no registration, no analytics, no crash reporting and no update checks. | لا يجمع EchoVerse أي بيانات. لا يتطلب التطبيق تسجيل دخول ولا تسجيلًا، ولا يتضمّن تحليلات ولا تقارير أعطال ولا فحصًا للتحديثات. | REWORDED 5 Dec (was: لا توجد حسابات ولا تسجيل ...) |  | OK (approved by Arabic reviewer A, 6 Dec 2026) |
| `privacy.network.label` | No network connections | لا اتصالات بالشبكة | NEW |  | |
| `privacy.network.text` | The app makes no network connections and works fully offline. | لا يُجري التطبيق أي اتصالات بالشبكة، ويعمل دون اتصال بالإنترنت بالكامل. | NEW |  | |
| `privacy.local.label` | Stored on this device | مخزَّنة على هذا الجهاز | NEW |  | |
| `privacy.local.text` | Your attempts, recorded scanning sessions, saved images, language and display settings are stored only on this device, in the app's own storage. | تُحفظ محاولاتك وجلسات المسح المسجّلة والصور المحفوظة وإعدادات اللغة والعرض على هذا الجهاز فقط، داخل مساحة التخزين الخاصة بالتطبيق. | REWORDED 5 Dec (was: الصور الملتقطة) |  | OK (approved by Arabic reviewer A, 6 Dec 2026) |
| `privacy.unencrypted.label` | Not encrypted | غير مشفّرة | NEW |  | |
| `privacy.unencrypted.text` | Local data is unencrypted and protected only by your device's user separation (the operating system keeps one user's app data apart from another's). Anyone who can sign in to your device as you may be able to read it. | البيانات المحلية غير مشفّرة ولا يحميها سوى فصل المستخدمين في جهازك (يفصل نظام التشغيل بيانات تطبيقات كل مستخدم عن الآخر). وقد يتمكّن أي شخص يستطيع تسجيل الدخول إلى جهازك بصفتك من قراءتها. | REWORDED 5 Dec (was: إلى حساب جهازك) |  | OK (approved by Arabic reviewer A, 6 Dec 2026) |
| `privacy.uninstall.label` | Removing your data | حذف بياناتك | NEW |  | |
| `privacy.uninstall.text` | Uninstalling the app removes all of its data. You can also delete everything from Settings at any time. | إزالة التطبيق تحذف جميع بياناته. ويمكنك أيضًا حذف كل شيء من الإعدادات في أي وقت. | NEW |  | |
| `privacy.medical.label` | Not a medical device | ليس جهازًا طبيًا | NEW |  | |
| `privacy.medical.text` | EchoVerse is an educational simulator, not a medical device or a diagnostic tool. | EchoVerse محاكٍ تعليمي، وليس جهازًا طبيًا ولا أداة تشخيص. | NEW |  | |
| `privacy.contact.label` | Support contact | جهة الدعم | NEW |  | |
| `privacy.contact.text` | Not yet available (to be announced). | غير متاحة بعد (ستُعلَن لاحقًا). | REPLACED 11 Dec 2026 (see section J) | Support contact was TBD by decision; this text no longer ships | |
| `privacy.title` | Privacy | الخصوصية | CHANGED | was: إشعار الخصوصية | |

## C. Settings (new and changed strings)

| Key | English | Arabic | Status | Note | Review (OK / correction) |
|---|---|---|---|---|---|
| `settings.display` | Display | العرض | NEW |  | |
| `settings.textSize` | Text size | حجم النص | NEW |  | |
| `settings.textSize.normal` | Normal | عادي | NEW |  | |
| `settings.textSize.large` | Large | كبير | NEW |  | |
| `settings.privacy` | Privacy | الخصوصية | NEW |  | |
| `settings.privacyOpen` | Open the Privacy screen | افتح شاشة الخصوصية | NEW |  | |
| `settings.about` | About | حول التطبيق | CHANGED | was: عنك | |
| `settings.delete` | Delete all data on this device… | حذف جميع البيانات على هذا الجهاز… | CHANGED | was: حذف تقدّمي على هذا الجهاز… | |
| `settings.deleteConfirm` | This permanently deletes all your attempts, recorded sessions and settings from this device. It cannot be undone, and the first-launch notice will be shown again. | سيؤدي هذا إلى حذف جميع محاولاتك وجلساتك المسجّلة وإعداداتك من هذا الجهاز نهائيًّا. لا يمكن التراجع عن ذلك، وسيظهر إشعار البدء مرة أخرى. | CHANGED | Confirmation dialog text (destructive action); was: سيؤدي هذا إلى حذف جميع محاولاتك وجلساتك المسجّلة على هذا الجهاز نهائيًّا. تسجيلك لا يتأثر. | |
| `settings.deleteYes` | Yes, delete everything | نعم، احذف كل شيء | CHANGED | Confirmation button; was: نعم، احذف تقدّمي | |
| `settings.deleted` | All data on this device has been deleted. | تم حذف جميع البيانات على هذا الجهاز. | CHANGED | Status message after deletion; was: تم حذف تقدّمك على هذا الجهاز. | |
| `settings.deleteFailed` | Could not delete the data. Please try again. | تعذّر حذف البيانات. يرجى المحاولة مرة أخرى. | CHANGED | ERROR STATE (shown if deletion fails); was: تعذّر حذف تقدّمك. يرجى المحاولة مرة أخرى. | |

## D. History screen (attempts list; opened from the header)

| Key | English | Arabic | Status | Note | Review (OK / correction) |
|---|---|---|---|---|---|
| `nav.history` | History | السجل | NEW |  | |
| `history.title` | Your attempts | محاولاتك | NEW |  | |
| `history.empty` | You have not made any attempts yet. Open a case and start scanning; your attempts will appear here. | لم تقم بأي محاولة بعد. افتح حالة وابدأ المسح؛ ستظهر محاولاتك هنا. | NEW |  | |
| `history.started` | Started {date} | بدأت في {date} | NEW | Contains {date}: date is formatted by the app with Western digits and Arabic month names | |
| `history.status.submitted` | Submitted | تم التسليم | NEW | Status label | |
| `history.status.in_progress` | Not finished | غير مكتملة | NEW | Status label | |
| `history.status.abandoned` | Abandoned | متروكة | NEW | Status label | |
| `history.score` | Score: {score} out of {possible} | الدرجة: {score} من {possible} | NEW | Contains {score} and {possible} | |
| `history.viewDebrief` | View debrief | عرض التقييم | NEW |  | |
| `history.backToHistory` | Back to your attempts | العودة إلى محاولاتك | NEW |  | |
| `history.versions` | Case version {caseVersion} · scoring rules {rules} | إصدار الحالة {caseVersion} · قواعد التقييم {rules} | NEW | Contains {caseVersion} and {rules}; technical line, numbers stay left-to-right | |

## E. Crash screen (shown instead of a blank screen if a screen fails; added 7 Dec 2026)

These four strings live in `apps/app/src/ErrorBoundary.tsx`, not in the translation tables, so the screen still works if the tables are what failed. The technical details under the last heading are English error text and stay left-to-right.

| Key | English | Arabic | Status | Note | Review (OK / correction) |
|---|---|---|---|---|---|
| `error.title` | Something went wrong | حدث خطأ ما | NEW | Heading | OK (approved by Arabic reviewer A, 7 Dec 2026) |
| `error.body` | This screen could not be displayed. Reload the app to continue. If it keeps happening, keep a screenshot of the technical details below. | تعذّر عرض هذه الشاشة. أعد تحميل التطبيق للمتابعة. وإذا تكرّر ذلك، فاحتفظ بلقطة شاشة للتفاصيل التقنية أدناه. | NEW | Explains what to do | OK (approved by Arabic reviewer A, 7 Dec 2026) |
| `error.reload` | Reload | إعادة التحميل | NEW | Button | OK (approved by Arabic reviewer A, 7 Dec 2026) |
| `error.details` | Technical details | التفاصيل التقنية | NEW | Label of the expandable details | OK (approved by Arabic reviewer A, 7 Dec 2026) |

## F. Credits and licences screen (Settings → Credits and licences; added 7 Dec 2026)

These 18 strings are in `apps/app/src/i18n/credits.ts`. The names, versions, copyright lines and licence texts of the open-source components are generated from the packages themselves and are shown in their original English; they are not translated. Entries for third-party images or models (none yet) will be written in both languages in `content/credits.json`, and their Arabic will be added to this list when they exist.

| Key | English | Arabic | Status | Note | Review (OK / correction) |
|---|---|---|---|---|---|
| `settings.credits` | Credits and licences | الإسناد والتراخيص | NEW | Settings heading. Terminology: "credits and licences" rendered as الإسناد والتراخيص (attribution and licences); please say if you prefer another term, e.g. شكر وتقدير وتراخيص | OK (approved by Arabic reviewer A, 7 Dec 2026) |
| `settings.creditsOpen` | Open credits and licences | افتح شاشة الإسناد والتراخيص | NEW | Button in Settings | OK (approved by Arabic reviewer A, 7 Dec 2026) |
| `credits.title` | Credits and licences | الإسناد والتراخيص | NEW | Screen heading (same wording as settings.credits) | OK (approved by Arabic reviewer A, 7 Dec 2026) |
| `credits.intro` | EchoVerse is free, open-source software made by EchoVerse contributors. | EchoVerse برنامج مجاني ومفتوح المصدر، من إعداد مساهمي EchoVerse. | NEW |  | OK (approved by Arabic reviewer A, 7 Dec 2026) |
| `credits.project.label` | Source code | الشيفرة المصدرية | NEW |  | OK (approved by Arabic reviewer A, 7 Dec 2026) |
| `credits.project.text` | The source code is licensed under the Apache License 2.0. | تُرخَّص الشيفرة المصدرية بموجب رخصة Apache 2.0. | NEW | "Apache License 2.0" is a proper name; kept as Apache 2.0 | OK (approved by Arabic reviewer A, 7 Dec 2026) |
| `credits.content.label` | Teaching content | المحتوى التعليمي | NEW |  | OK (approved by Arabic reviewer A, 7 Dec 2026) |
| `credits.content.text` | Teaching content written by the project is licensed under CC BY 4.0 unless its own notice says otherwise. | يُرخَّص المحتوى التعليمي الذي أعدّه المشروع بموجب CC BY 4.0، ما لم يذكر إشعاره الخاص غير ذلك. | NEW | "CC BY 4.0" is a licence name; kept in Latin letters | OK (approved by Arabic reviewer A, 7 Dec 2026) |
| `credits.assets.label` | Third-party images, models and data | صور ونماذج وبيانات من جهات خارجية | NEW |  | OK (approved by Arabic reviewer A, 7 Dec 2026) |
| `credits.assets.none` | This version includes no third-party images, 3D models, ultrasound clips or clinical content. The demo case and its images are synthetic and were made for this project. | لا يتضمّن هذا الإصدار أي صور أو نماذج ثلاثية الأبعاد أو مقاطع موجات فوق صوتية أو محتوى سريري من جهات خارجية. الحالة التجريبية وصورها اصطناعية، أُعدّت لهذا المشروع. | NEW | Shown while no third-party content ships. It is true only because content/credits.json is empty; a test keeps the two in step | OK (approved by Arabic reviewer A, 7 Dec 2026) |
| `credits.assets.creator` | Creator: {value} | المُنشئ: {value} | NEW | Contains {value}: the creator's name, shown as given by the source | OK (approved by Arabic reviewer A, 7 Dec 2026) |
| `credits.assets.source` | Source: {value} | المصدر: {value} | NEW | Contains {value}: where it came from, shown as written by the source | OK (approved by Arabic reviewer A, 7 Dec 2026) |
| `credits.assets.licence` | Licence: {value} | الترخيص: {value} | NEW | Contains {value}: licence id such as CC-BY-4.0 (Latin letters, left-to-right) | OK (approved by Arabic reviewer A, 7 Dec 2026) |
| `credits.assets.usedIn` | Used in: {value} | يُستخدم في: {value} | NEW | Contains {value}: written in Arabic by the project | OK (approved by Arabic reviewer A, 7 Dec 2026) |
| `credits.assets.changes` | Changes made: {value} | التعديلات: {value} | NEW | Contains {value}: what the project changed, written in Arabic by the project | OK (approved by Arabic reviewer A, 7 Dec 2026) |
| `credits.software.label` | Open-source software | البرمجيات مفتوحة المصدر | NEW |  | OK (approved by Arabic reviewer A, 7 Dec 2026) |
| `credits.software.text` | EchoVerse is built with these open-source components. Each is used under its own licence. | بُني EchoVerse باستخدام المكوّنات التالية مفتوحة المصدر، وكلٌّ منها مستخدم بموجب ترخيصه الخاص. | NEW |  | OK (approved by Arabic reviewer A, 7 Dec 2026) |
| `credits.software.showLicence` | Show licence text | عرض نص الترخيص | NEW | Expand/collapse label; the licence text itself is the original English legal text | OK (approved by Arabic reviewer A, 7 Dec 2026) |

## Removed strings

42 strings were removed with the registration screen and its privacy notice (keys starting `registration.`, `validation.`, the old `privacy.*`, and `settings.name/university/number`). They are no longer in the app and need no review.


## G. Older and unfinished attempts (`apps/app/src/i18n/progress.ts`, added 2026-12-08)

| Key | English | Arabic | Review |
|---|---|---|---|
| `debrief.detailUnavailable` | This version of the app cannot rebuild the detailed feedback for this older attempt. Your saved scores are shown unchanged. | لا يستطيع هذا الإصدار من التطبيق إعادة بناء الملاحظات التفصيلية لهذه المحاولة القديمة. تُعرض درجاتك المحفوظة دون تغيير. | OK (approved by Arabic reviewer A, 9 Dec 2026) |
| `history.resume` | Continue this attempt | متابعة هذه المحاولة | OK (approved by Arabic reviewer A, 9 Dec 2026) |
| `history.cannotResume` | This unfinished attempt was made with a different version of the app and cannot be continued. | أُنشئت هذه المحاولة غير المكتملة بإصدار مختلف من التطبيق، ولا يمكن متابعتها. | OK (approved by Arabic reviewer A, 9 Dec 2026) |

## H. Progress backup: save and load (`apps/app/src/i18n/progress.ts`, added 2026-12-10)

Shown in Settings. On Windows the person saves and loads a file; on Android the text is shown to copy and paste back (a file cannot be saved there without native code).

| Key | English | Arabic | Status | Notes | Review |
|---|---|---|---|---|---|
| `progress.title` | Progress backup | نسخة احتياطية للتقدّم | NEW | "التقدّم" = progress (the attempts and scores), as in "تقدّمك" | approved by Arabic reviewer A, 2026-12-10 ("All good") |
| `progress.intro` | Save your attempts to a file, or load them back from one, for example to keep a copy or to move them to another device. The file holds your attempts, answers and scores and nothing that identifies you; anyone you give it to can read it. Nothing is sent anywhere. | احفظ محاولاتك في ملف، أو استعدها من ملف، مثلًا للاحتفاظ بنسخة أو لنقلها إلى جهاز آخر. يحتوي الملف على محاولاتك وإجاباتك ودرجاتك، ولا يحتوي على أي شيء يدلّ على هويتك؛ ويستطيع أي شخص تعطيه الملف قراءته. لا يُرسَل شيء إلى أي مكان. | NEW |  | approved by Arabic reviewer A, 2026-12-10 ("All good") |
| `progress.save` | Save progress to a file | حفظ التقدّم في ملف | NEW |  | approved by Arabic reviewer A, 2026-12-10 ("All good") |
| `progress.showText` | Show progress as text | عرض التقدّم كنص | NEW |  | approved by Arabic reviewer A, 2026-12-10 ("All good") |
| `progress.textHint` | Copy this text and keep it somewhere safe, for example in a note. To restore it later, paste it into the box below. | انسخ هذا النص واحتفظ به في مكان آمن، مثلًا في ملاحظة. ولاستعادته لاحقًا الصقه في المربع أدناه. | NEW |  | approved by Arabic reviewer A, 2026-12-10 ("All good") |
| `progress.textLabel` | Progress text | نص التقدّم | NEW |  | approved by Arabic reviewer A, 2026-12-10 ("All good") |
| `progress.copy` | Copy text | نسخ النص | NEW |  | approved by Arabic reviewer A, 2026-12-10 ("All good") |
| `progress.copied` | The text was copied. | تم نسخ النص. | NEW |  | approved by Arabic reviewer A, 2026-12-10 ("All good") |
| `progress.copyFailed` | The text could not be copied automatically. Select it and copy it yourself. | تعذّر نسخ النص تلقائيًا. حدّده وانسخه بنفسك. | NEW |  | approved by Arabic reviewer A, 2026-12-10 ("All good") |
| `progress.savedFile` | Your device will now ask where to save the file. Attempts: {count}. | سيسألك جهازك الآن أين تريد حفظ الملف. عدد المحاولات: {count}. | NEW | Contains {count}: a number (Latin digits, left-to-right). The Windows save dialog opens next. | approved by Arabic reviewer A, 2026-12-10 ("All good") |
| `progress.shownText` | The progress text is shown below. Attempts: {count}. | يظهر نص التقدّم أدناه. عدد المحاولات: {count}. | NEW | Android only (no file saving there): the text is shown to copy | approved by Arabic reviewer A, 2026-12-10 ("All good") |
| `progress.exportEmpty` | There is no progress to save yet. | لا يوجد تقدّم لحفظه بعد. | NEW |  | approved by Arabic reviewer A, 2026-12-10 ("All good") |
| `progress.exportFailed` | The progress could not be prepared. | تعذّر تجهيز التقدّم. | NEW |  | approved by Arabic reviewer A, 2026-12-10 ("All good") |
| `progress.exportTooBig` | Your progress is too large to save in one file. | تقدّمك كبير جدًا بحيث لا يتسع له ملف واحد. | NEW |  | approved by Arabic reviewer A, 2026-12-10 ("All good") |
| `progress.load` | Load progress from a file | تحميل التقدّم من ملف | NEW |  | approved by Arabic reviewer A, 2026-12-10 ("All good") |
| `progress.pasteLabel` | Paste progress text here | الصق نص التقدّم هنا | NEW |  | approved by Arabic reviewer A, 2026-12-10 ("All good") |
| `progress.loadPasted` | Load pasted text | تحميل النص الملصوق | NEW |  | approved by Arabic reviewer A, 2026-12-10 ("All good") |
| `progress.imported` | Attempts added: {count}. | المحاولات المضافة: {count}. | NEW | Contains {count}: a number. Written as a label with a number, so no plural forms are needed | approved by Arabic reviewer A, 2026-12-10 ("All good") |
| `progress.importedSkipped` | Already on this device and left unchanged: {count}. | موجودة مسبقًا على هذا الجهاز وتُركت دون تغيير: {count}. | NEW | Contains {count}: a number. Attempts that were already on the device are never changed | approved by Arabic reviewer A, 2026-12-10 ("All good") |
| `progress.importedNone` | The file holds no attempts. | لا يحتوي الملف على أي محاولات. | NEW |  | approved by Arabic reviewer A, 2026-12-10 ("All good") |
| `progress.error.notProgress` | This is not an EchoVerse progress file. Nothing was loaded. | هذا ليس ملف تقدّم من EchoVerse. لم يُحمَّل شيء. | NEW | "EchoVerse" kept in Latin letters, like the other strings | approved by Arabic reviewer A, 2026-12-10 ("All good") |
| `progress.error.damaged` | This progress file is damaged or incomplete. Nothing was loaded. | ملف التقدّم هذا تالف أو غير مكتمل. لم يُحمَّل شيء. | NEW |  | approved by Arabic reviewer A, 2026-12-10 ("All good") |
| `progress.error.newer` | This file was saved by a newer version of EchoVerse. Update the app to load it. Nothing was loaded. | حُفظ هذا الملف بإصدار أحدث من EchoVerse. حدّث التطبيق لتحميله. لم يُحمَّل شيء. | NEW |  | approved by Arabic reviewer A, 2026-12-10 ("All good") |
| `progress.error.tooBig` | This file is too large to load. Nothing was loaded. | هذا الملف كبير جدًا فلا يمكن تحميله. لم يُحمَّل شيء. | NEW |  | approved by Arabic reviewer A, 2026-12-10 ("All good") |
| `progress.error.readFailed` | The file could not be read. Nothing was loaded. | تعذّرت قراءة الملف. لم يُحمَّل شيء. | NEW |  | approved by Arabic reviewer A, 2026-12-10 ("All good") |
| `progress.error.storeFailed` | The progress could not be stored on this device. Nothing was loaded. | تعذّر تخزين التقدّم على هذا الجهاز. لم يُحمَّل شيء. | NEW |  | approved by Arabic reviewer A, 2026-12-10 ("All good") |

## I. Accessibility: skip link and navigation name (`apps/app/src/i18n/access.ts`, added 2026-12-11)

The skip control is a button that is only visible when the keyboard reaches it; the navigation name is read out by screen readers (it is not shown on screen). Both appear on every screen. The window title now follows the heading of the current screen and uses existing strings, so it adds none.

| Key | English | Arabic | Review |
|---|---|---|---|
| `a11y.skip` | Skip to main content | تخطَّ إلى المحتوى الرئيسي | OK (approved by Arabic reviewer A, 13 Dec 2026) |
| `a11y.nav` | Main navigation | التنقل الرئيسي | OK (approved by Arabic reviewer A, 13 Dec 2026) |

## J. Support contact (`apps/app/src/i18n/en.ts` and `ar.ts`, key `privacy.contact.text`, changed 2026-12-11)

Shown in Settings, Privacy, as the last item ("Support contact"; the label `privacy.contact.label` is unchanged). It replaces the earlier "Not yet available (to be announced)". `{address}` is filled in by the app with `github.com/EchoVerse-Simulator/EchoVerse/issues` (Latin letters, kept left-to-right inside the Arabic sentence). The app has no links, so the address is text to be typed into a browser. The wording rule of 5 Dec still holds: the words "account" and "حساب" are not used on this screen (a test enforces it), so the GitHub sign-in is described as تسجيل الدخول إلى GitHub. "Issues" is kept in Latin letters in brackets after the Arabic word so the reader recognises the name of the GitHub page.

| Key | English | Arabic | Review |
|---|---|---|---|
| `privacy.contact.text` | For questions or problems, open an issue on the project's public Issues page at {address} (type this address into a web browser; the app has no links and does not connect to the internet). Issues are public, and posting one needs a free sign-in on GitHub, so do not post personal or patient information. | للأسئلة أو المشكلات، افتح بلاغًا في صفحة المشكلات (Issues) العامة للمشروع على العنوان {address} (اكتب هذا العنوان في متصفح الويب؛ لا يحتوي التطبيق على روابط ولا يتصل بالإنترنت). البلاغات علنية، ولنشر بلاغ يلزم تسجيل الدخول إلى GitHub مجانًا، فلا تنشر معلومات شخصية أو معلومات عن مرضى. | OK (approved by Arabic reviewer A, 13 Dec 2026) |

## Reviewer record

Reviewer: Arabic reviewer A  ·  Credentials: native Arabic speaker; medical doctor (MBBCh)  ·  Date reviewed: 2026-12-05  ·  Result: approved with two wording changes (applied)  ·  2026-12-06: approved the 4 re-worded strings (`notice.collects`, `privacy.noData.text`, `privacy.local.text`, `privacy.unencrypted.text`)  ·  2026-12-07: approved the 4 crash-screen strings (section E)  ·  2026-12-07: approved the 18 credits-screen strings (section F) and the term الإسناد والتراخيص  ·  2026-12-09: approved the 3 strings of section G (older and unfinished attempts)  ·  2026-12-10: approved the 26 strings of section H (progress backup)  ·  2026-12-13: approved the 2 strings of section I (accessibility) and the 1 string of section J (support contact)  ·  Pending: none  ·  Second reviewer: none yet
