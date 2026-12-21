/* Noor Hakim — Ramadan Family Quran Routine (v3)
 Family code + cross-device lantern sync + games corner + day/night + AR/EN. */
const $ = id => document.getElementById(id);
const arDigits = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const num = n => state.lang === 'ar' ? arDigits(n) : String(n);
const load = (k, f) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? f : v } catch (e) { return f } };
const save = (k, v) => localStorage.setItem(k, JSON.stringify(v));

/* ---------------- i18n ---------------- */
const DICT = {
 ar: {
 brandKicker: 'رمضان يجمعنا', appTitle: 'روتين القرآن العائلي', navAria: 'الشاشات',
 navChild: 'الطفل', navMother: 'الأم', navLanterns: 'الفوانيس', navBox: 'الصندوق', navGames: 'الألعاب', navCert: 'شهادتك',
 nightMode: 'ليلى', dayMode: 'نهارى', themeAriaNight: 'حوّلى للوضع الليلى', themeAriaDay: 'حوّلى للوضع النهارى',
 langToggle: 'EN', greetKicker: 'كل يوم، صفحة جديدة معاً',
 hello: 'أهلًا يا {name} ', helloFamily: 'أهلًا يا عيلة {name} ', helloPlain: 'أهلًا يا عيلة ',
 childHello: 'خلّينا نسمع سوا وننوّر الفوانيس.', childHelloNamed: 'خلّينا نسمع سوا وننوّر الفوانيس.',
 joinKicker: 'العيلة سوا', joinTitle: 'ادخل كود العيلة',
 joinHint: 'خد الكود من ماما واكتبه هنا، واكتب اسمك، وبكده فانوسك ينوّر عندها.',
 joinCodeLabel: 'كود العيلة', joinNameLabel: 'اسمك', joinButton: 'انضم للعيلة',
 joinOpen: 'ادخل كود العيلة واسمك', joinModalTitle: 'كود العيلة واسمك',
 joinNeedBoth: 'اكتب الكود واسمك الأول.', joinWrong: 'الكود مش مظبوط. راجعيه مع ماما.',
 joinOk: 'تم! انت مع العيلة دلوقتي.', joining: 'بندخّل الكود…',
 joinedKicker: 'أنت معانا', joinedFamily: 'عيلة {name}', joinedCode: 'كودك',
 joinedNote: 'فانوسك بينوّر عند ماما كل مرة تخلّص فيها قرآن أو صلاة أو تسمع رسالتها.',
 leaveButton: 'اخرج من العيلة', leaveConfirm: 'تخرج من العيلة؟ الفوانيس هتختفى من جهازك.',
 todayKicker: 'جلسة النهارده', todayTitle: 'نسمع القرآن سوا',
 versePlaceholder: 'اختاروا سورة لبدء الاستماع.', playButton: 'اسمع الآية',
 playerIdle: 'التلاوة: مشاري العفاسي · Quran.com', completeButton: 'خلصنا، نوّر فانوسي',
 readButton: 'اقرأ بنفسك', readClose: 'تم',
 readStarting: 'جارٍ تجهيز الميكروفون… اقرأ السورة بصوت واضح، وستُلوَّن الكلمات معك.',
 readDone: 'أحسنت. سُجّلت السورة وأضاء فانوس اليوم.',
 readLow: 'أتممت السورة، والنتيجة {p}٪. اقرأها مرة أخرى بصوت أوضح.',
 readMic: 'الميكروفون مغلق. اسمح للموقع باستخدام الميكروفون ثم أعد المحاولة.',
 loadingSurahs: 'جاري تحميل السور', surahFallback: 'القرآن الكريم', ayah: 'الآية {n}',
 counter: '{i} / {t} آية', listening: 'بنستمع للآية سوا…', tapPlay: 'اضغطوا تاني لتشغيل الصوت.',
 noAudio: 'الصوت مش متاح للآية دي حاليًا.', surahDone: 'خلصتوا السورة، ما شاء الله!',
 nextAyah: 'خلصت الآية. جاهزين للي بعدها؟', noSurah: 'مش قادرين نحمّل السورة دلوقتي. جرّبوا تاني.',
 noSource: 'تعذّر الاتصال بالمصدر', checkNet: 'تأكدوا من الإنترنت وحاولوا تحديث الصفحة.',
 actsKicker: 'خطوات صغيرة', actsTitle: 'أنشطة تضيء فانوسك',
 bigPrayTitle: 'الصلاة', bigPraySub: 'لم تُسجَّل صلاة اليوم بعد',
 bigTilawaTitle: 'التلاوة', bigTilawaSub: 'اختر سورة واقرأها',
 praySubOne: 'سُجّلت صلاة واحدة اليوم', praySubMany: 'سُجّلت {n} صلوات اليوم', praySubAll: 'سُجّلت الصلوات الخمس اليوم',
 celFirst: 'مبرووووك يا بطل، نوّرت أول فانوس', celMore: 'أحسنت، نوّرت فانوسك', celStars: '{n} نجمة لك', prayButton: 'صلّيت النهارده',
 msgHeardButton: 'سمعت رسالة ماما', mamaMessageKicker: 'رسالة من ماما',
 actNeedFamily: 'انضم لكود العيلة الأول علشان فانوسك ينوّر عند ماما.',
 actLocalOnly: 'اتسجّل على جهازك والفانوس نوّر — وهيتزامن مع ماما أول ما المزامنة تشتغل.',
 actLocalOnlyJoin: 'اتسجّل على جهازك والفانوس نوّر — انضم بكود العيلة علشان ماما تشوفه كمان.',
 actPrayOk: 'سُجّلت صلاتك، وأضاء فانوسك عند أمك', actMsgOk: 'وصلت ماما إنك سمعت الرسالة ',
 actQuranOk: 'اتنوّر فانوس جديد! ربنا يتقبل', actBusy: 'بنسجّل…', actFail: 'مش قادرين نسجّل دلوقتي. جرّب تاني.',
 miniLanterns: 'فوانيسي',
 dayKicker: 'فانوس النهارده', dayTitle: 'فانوسك النهارده', dayOf: '{n} من ٣',
 taskQuran: 'أتمّ سورة كاملة', taskPray: 'صلّى الصلوات الخمس', taskMsg: 'سمع رسالة ماما',
 prayTitle: 'صلوات اليوم', prayCount: '{n} من ٥', prayPick: 'اختر الصلاة التي صليتها', starsOne: 'نجمة', starsMany: '{n} نجمة', starsTotal: '{n} نجمة', fardStars: '{n} نجمة',
 prayFajr: 'الفجر', prayDhuhr: 'الظهر', prayAsr: 'العصر', prayMaghrib: 'المغرب', prayIsha: 'العشاء',
 actPrayOk2: 'سُجّلت صلاة {p}، تقبّل الله',
 dayFull: 'فانوسك نوّر كامل ', dayTwo: 'ناقصك حاجة واحدة والفانوس يكمل', dayOne: 'ناقصك حاجتين والفانوس يكمل', dayOff: 'ابدأ واحدة من التلاتة وفانوسك ينوّر',
 motherPray: 'صلّى {n} من ٥', motherSum: '{n} من {m}',
 certKicker: 'شهادتك', certTitle: 'شهادة رحلة رمضان', certPillPreview: 'معاينة', certPillToday: 'النهاردة',
 certHint: 'اعرض شهادتك من دلوقتي. آخر يوم رمضان هتظهر باسمك ومعاها تكبيرات العيد.',
 certButton: 'اعرض شهادتي', certHead: 'شهادة إتمام', certSub: 'روتين القرآن العائلي · رمضان',
 certHakimSlot: 'صورة حكيم بلبس العيد تتحط هنا', certTakbeer: 'شغّل تكبيرات العيد',
 certModePreview: 'معاينة', certModeFinal: 'شهادة العيد', certLamps: '{n} فانوس في رحلتك',
 certClosed: 'الشهادة هتفضل محفوظة هنا.',
 certEidToday: 'النهاردة آخر يوم رمضان — شهادتك جاهزة ',
 certTakbeerStop: 'أوقف التكبيرات', certDecor: 'زينة رمضان', certBunting: 'زينة رمضان للقص', certDecorHint: 'زينة تتطبع على ورقة A4 فيها اسمك و«رمضان كريم».',
 certPhotoAdd: 'ارفع صورة الطفل', certPhotoClear: 'شيل الصورة',
 certPrint: 'اطبع الشهادة / احفظ PDF', certPrintLocked: 'الطباعة مقفولة لحد آخر يوم رمضان',
 certLockNote: 'الطباعة والحفظ PDF هيتفتحوا آخر يوم رمضان ',
 certPhotoOk: 'الصورة اتحفظت على الجهاز', certPhotoFail: 'مش قادرين نقرا الصورة، جرّب صورة تانية.',
 motherKicker: 'للأم', codeTitle: 'كود العيلة',
 codeHint: 'اعملي كود للعيلة مرة واحدة، واكتبيه لكل طفل على جهازه. بعد كده كل فانوس ينوّر عند طفلك يبان عندك هنا.',
 createCode: 'اعملي كود العيلة', copyCode: 'انسخي الكود', copied: 'اتنسخ', newCode: 'كود جديد',
 newCodeConfirm: 'كود جديد؟ الأطفال اللى معاهم الكود القديم مش هيقدروا يبعتوا تانى.',
 codeShare: 'اكتبي الكود ده على جهاز كل طفل: صفحة الطفل ← «ادخل كود العيلة».',
 codeCreating: 'بنعمل الكود…', codeFail: 'مش قادرين نعمل الكود دلوقتي. جرّبي تاني.',
 codeNewOk: 'اتعمل كود جديد. اكتبيه للأطفال.',
 kidsKicker: 'متابعة مباشرة', kidsTitle: 'أطفالك والفوانيس',
 kidsEmpty: 'لسه مفيش أطفال. ابعتي الكود لطفلك يدخل بيه.', lanternsWord: '{n} فانوس',
 litAgo: 'نوّر {when}', notLit: 'لسه ما نوّرش', activityQuran: 'سمع قرآن', activityPray: 'صلّى',
 activityMessage: 'سمع رسالتك', lastActivity: 'آخر نشاط: {what} · {when}',
 justNow: 'دلوقتى', minsAgo: 'قبل {n} دقيقة', hoursAgo: 'قبل {n} ساعة', daysAgo: 'قبل {n} يوم',
 msgKicker: 'كلمة حلوة', msgTitle: 'رسالة لطفلك', msgPlaceholder: 'ربنا يبارك فيك يا حبيبي ',
 sendMessage: 'ابعتيله الرسالة', msgEmpty: 'اكتبي الرسالة الأول.', msgSent: 'اتبعتت لطفلك ',
 msgFail: 'مش قادرين نبعتها دلوقتي. جرّبي تاني.', msgNeedCode: 'اعملي كود العيلة الأول.',
 msgCurrent: 'رسالتك الحالية: {text}',
 settingsKicker: 'إعدادات', settingsTitle: 'اسم العيلة والمغرب', familyNameLabel: 'اسم العيلة',
 surahLabel: 'السورة اللي هنسمعها', cityLabel: 'المدينة لموعد المغرب', saveSettings: 'حفظ الإعدادات',
 saveNote: 'الكود والفوانيس محفوظين على السيرفر، فيتقدروا تشوفوهم من أى جهاز بنفس الكود.',
 saved: 'اتحفظت الإعدادات على الجهاز ده.',
 iftarKicker: 'موعد الإفطار', iftarCalc: 'نحسب ميعاد المغرب…', iftarCountdown: 'باقي {t} على المغرب · القاهرة',
 iftarNow: 'حان وقت الإفطار ', iftarManual: 'راجعوا موعد المغرب المحلي',
 iftarOffline: 'موعد الإفطار يحتاج اتصالًا بالإنترنت.', maghrib: 'المغرب {t}',
 lanternTitle: 'كل استماع بينوّر فانوس', lanternCountOne: 'فانوس منوّر', lanternCountMany: '{n} فوانيس منوّرة',
 lanternNone: 'لسه ما نورناش فوانيس', lanternSubOn: 'كل نشاط بيضيف فانوس جديد. كمّلوا!',
 lanternSubOff: 'خلّصوا جلسة استماع أو صلّوا من صفحة الطفل علشان أول فانوس يتنوّر.',
 boxKicker: 'صندوق المفاجآت', boxTitle: 'افتح هديتك بعد الاستماع',
 boxStatusIdle: 'خلّصوا جلسة استماع الأول.', boxGifts: 'عندك {n} {word} مستنية. اضغط على الصندوق!',
 boxGiftOne: 'هدية', boxGiftMany: 'هدايا', boxGiftReady: 'في هدية ليك ', boxOpenNow: 'افتح هديتك بعد الاستماع',
 boxOpening: 'بنفتح الهدية…', boxOpened: 'هدية جميلة! افتح الجاية بعد استماع تاني.',
 tafsirKicker: 'تفسير مبسّط لآخر آيات سمعتوها',
 tafsirSource: 'المصدر: التفسير الميسر عبر Quran.com API (api.quran.com). التفسير للتبسيط ولا يغني عن سؤال أهل العلم.',
 tafsirFail: 'مش قادرين نحمّل التفسير دلوقتي. جرّبوا تاني.', tafsirNone: 'لا يوجد تفسير لهذه الآية.', tafsirLoading: 'بنحمّل التفسير…',
 gamesKicker: 'جزيرة الألعاب', gamesTitle: 'العب مع حكيم',
 gamesHint: 'ألعاب حكيم التعليمية من جزيرة الألعاب، كل لعبة بتفتح فى تاب جديد على موقعها.',
 gamesAll: 'كل الألعاب على جزيرة الألعاب ↗', gamesOpen: 'افتح اللعبة ↗', gamesExternal: 'لعبة خارجية',
 footerNote: 'صُمّم للعيلة، يومًا بعد يوم ', privacy: 'الخصوصية', terms: 'الشروط', credits: 'المصادر',
 syncOff: 'المزامنة مش متاحة على السيرفر دلوقتي، جرّب بعد شوية.',
 syncError: 'مش قادرين نتواصل مع السيرفر.', syncLive: 'متصل بالعيلة',
 },
 en: {
 brandKicker: 'Ramadan brings us together', appTitle: 'Ramadan Family Quran Routine', navAria: 'Screens',
 navChild: 'Child', navMother: 'Mother', navLanterns: 'Lanterns', navBox: 'Box', navGames: 'Games', navCert: 'Your certificate',
 nightMode: 'Night', dayMode: 'Day', themeAriaNight: 'Switch to night mode', themeAriaDay: 'Switch to day mode',
 langToggle: 'ع', greetKicker: 'A new page together, every day',
 hello: 'Hello {name} ', helloFamily: 'Hello {name} family ', helloPlain: 'Hello family ',
 childHello: "Let's listen together and light the lanterns.", childHelloNamed: "Let's listen together and light the lanterns.",
 joinKicker: 'Together', joinTitle: 'Enter the family code',
 joinHint: "Take the code from mum, type it here with your name, and your lantern lights up on her screen.",
 joinCodeLabel: 'Family code', joinNameLabel: 'Your name', joinButton: 'Join the family',
 joinOpen: 'Enter the family code and your name', joinModalTitle: 'Family code and your name',
 joinNeedBoth: 'Type the code and your name first.', joinWrong: 'That code is not right. Check it with mum.',
 joinOk: "Done! You are in the family.", joining: 'Joining…',
 joinedKicker: 'You are in', joinedFamily: '{name} family', joinedCode: 'Your code',
 joinedNote: 'Your lantern lights up on mum\'s screen each time you finish Quran, pray, or hear her message.',
 leaveButton: 'Leave the family', leaveConfirm: 'Leave the family? The lanterns will disappear from this device.',
 todayKicker: "Today's session", todayTitle: "Let's listen together",
 versePlaceholder: 'Pick a surah to start listening.', playButton: 'Play the ayah',
 readButton: 'Read it yourself', readClose: 'Done',
 readStarting: 'Getting the microphone ready... Read the surah clearly and the words will colour as you go.',
 readDone: 'Well done. The surah is recorded and today\'s lantern is lit.',
 readLow: 'You finished, and the score was {p}%. Try again a little clearer.',
 readMic: 'The microphone is blocked. Allow the site to use it, then try again.',
 playerIdle: 'Recitation: Mishary Alafasy · Quran.com', completeButton: 'We finished, light my lantern',
 loadingSurahs: 'Loading surahs', surahFallback: 'The Quran', ayah: 'Ayah {n}',
 counter: '{i} / {t} ayahs', listening: 'Listening together…', tapPlay: 'Tap play again to start the audio.',
 noAudio: 'Audio is not available for this ayah right now.', surahDone: 'Surah finished, mashaAllah!',
 nextAyah: 'Ayah done. Ready for the next one?', noSurah: "We can't load the surah right now. Try again.",
 noSource: 'Could not reach the source', checkNet: 'Check the internet and refresh the page.',
 actsKicker: 'Small steps', actsTitle: 'Activities that light your lantern',
 bigPrayTitle: 'Prayer', bigPraySub: 'No prayer recorded yet today',
 bigTilawaTitle: 'Recitation', bigTilawaSub: 'Pick a surah and read it',
 praySubOne: 'One prayer recorded today', praySubMany: '{n} prayers recorded today', praySubAll: 'All five prayers recorded today',
 celFirst: 'Well done, hero. You lit your first lantern', celMore: 'Well done, your lantern is brighter', celStars: '{n} stars for you', prayButton: 'I prayed today',
 msgHeardButton: "I heard mum's message", mamaMessageKicker: "A message from mum",
 actNeedFamily: "Join with the family code first so your lantern lights up for mum.",
 actLocalOnly: 'Saved on this device and the lantern is lit — it will sync to mum once sync is on.',
 actLocalOnlyJoin: 'Saved on this device and the lantern is lit — join with the family code so mum sees it too.',
 actPrayOk: 'Your prayer is logged and your lantern is lit for your mother', actMsgOk: 'Mum knows you heard her message ',
 actQuranOk: 'A new lantern is lit! May Allah accept it', actBusy: 'Saving…', actFail: "We couldn't save that. Try again.",
 miniLanterns: 'My lanterns',
 dayKicker: "Today's lantern", dayTitle: 'Your lantern today', dayOf: '{n} of 3',
 taskQuran: 'Completed a full surah', taskPray: 'Prayed all five prayers', taskMsg: "Heard mum's message",
 prayTitle: "Today's prayers", prayCount: '{n} of 5', prayPick: 'Choose the prayer you prayed', starsOne: 'star', starsMany: '{n} stars', starsTotal: '{n} stars', fardStars: '{n} stars',
 prayFajr: 'Fajr', prayDhuhr: 'Dhuhr', prayAsr: 'Asr', prayMaghrib: 'Maghrib', prayIsha: 'Isha',
 actPrayOk2: '{p} logged, may Allah accept',
 dayFull: 'Your lantern is fully lit', dayTwo: 'One more thing for the full lantern', dayOne: 'Two more things for the full lantern', dayOff: 'Do one of the three and your lantern lights up',
 motherPray: 'Prayed {n} of 5', motherSum: '{n} of {m}',
 certKicker: 'Your certificate', certTitle: 'The Ramadan journey certificate', certPillPreview: 'Preview', certPillToday: 'Today',
 certHint: 'Preview your certificate now. On the last day of Ramadan it appears with your name and the Eid takbeer.',
 certButton: 'Show my certificate', certHead: 'Certificate of completion', certSub: 'Ramadan family Quran routine',
 certHakimSlot: 'Hakim in his Eid clothes goes here', certTakbeer: 'Play the Eid takbeer',
 certModePreview: 'Preview', certModeFinal: 'Eid certificate', certLamps: '{n} lanterns on your journey',
 certClosed: 'Your certificate stays saved here.',
 certEidToday: 'Today is the last day of Ramadan - your certificate is ready ',
 certTakbeerStop: 'Stop the takbeer', certDecor: 'Ramadan decoration', certBunting: 'Ramadan cut-out decorations', certDecorHint: 'An A4 printout with your name and Ramadan Kareem.',
 certPhotoAdd: "Upload the child's photo", certPhotoClear: 'Remove the photo',
 certPrint: 'Print the certificate / save PDF', certPrintLocked: 'Printing is locked until the last day of Ramadan',
 certLockNote: 'Printing and PDF unlock on the last day of Ramadan ',
 certPhotoOk: 'Photo saved on this device', certPhotoFail: "We couldn't read that photo. Try another one.",
 motherKicker: 'For mum', codeTitle: 'Family code',
 codeHint: 'Create one family code, then type it on each child\'s device. Every lantern your child lights shows up here.',
 createCode: 'Create the family code', copyCode: 'Copy the code', copied: 'Copied', newCode: 'New code',
 newCodeConfirm: 'Create a new code? Children with the old code will stop syncing.',
 codeShare: "Type this code on each child's device: Child page → “Enter the family code”.",
 codeCreating: 'Creating the code…', codeFail: "We couldn't create the code. Try again.",
 codeNewOk: 'New code created. Share it with the children.',
 kidsKicker: 'Live', kidsTitle: 'Your children and lanterns',
 kidsEmpty: 'No children yet. Send the code so your child can join.', lanternsWord: '{n} lanterns',
 litAgo: 'Lit {when}', notLit: 'Not lit yet', activityQuran: 'Listened to Quran', activityPray: 'Prayed',
 activityMessage: 'Heard your message', lastActivity: 'Last: {what} · {when}',
 justNow: 'just now', minsAgo: '{n} min ago', hoursAgo: '{n} h ago', daysAgo: '{n} d ago',
 msgKicker: 'A kind word', msgTitle: 'A message for your child', msgPlaceholder: 'May Allah bless you, habibi ',
 sendMessage: 'Send the message', msgEmpty: 'Write the message first.', msgSent: 'Sent to your child ',
 msgFail: "We couldn't send it. Try again.", msgNeedCode: 'Create the family code first.',
 msgCurrent: 'Your current message: {text}',
 settingsKicker: 'Settings', settingsTitle: 'Family name and Maghrib', familyNameLabel: 'Family name',
 surahLabel: "Today's surah", cityLabel: 'City for Maghrib time', saveSettings: 'Save settings',
 saveNote: 'The code and lanterns live on the server, so you can see them from any device with the same code.',
 saved: 'Settings saved on this device.',
 iftarKicker: 'Iftar time', iftarCalc: 'Working out Maghrib…', iftarCountdown: '{t} until Maghrib · Cairo',
 iftarNow: 'Iftar time ', iftarManual: 'Check your local Maghrib time',
 iftarOffline: 'Iftar time needs an internet connection.', maghrib: 'Maghrib {t}',
 lanternTitle: 'Every session lights a lantern', lanternCountOne: 'lantern lit', lanternCountMany: '{n} lanterns lit',
 lanternNone: 'No lanterns lit yet', lanternSubOn: 'Every activity adds a lantern. Keep going!',
 lanternSubOff: 'Finish a listening session or pray from the child page to light the first lantern.',
 boxKicker: 'Surprise box', boxTitle: 'Open your gift after listening',
 boxStatusIdle: 'Finish a listening session first.', boxGifts: 'You have {n} {word} waiting. Tap the box!',
 boxGiftOne: 'gift', boxGiftMany: 'gifts', boxGiftReady: 'A gift for you ', boxOpenNow: 'Open your gift after listening',
 boxOpening: 'Opening the gift…', boxOpened: 'A lovely gift! Open the next one after another session.',
 tafsirKicker: 'A simple tafsir of the last ayahs you heard',
 tafsirSource: 'Source: Tazkirul Quran (Maulana Wahiduddin Khan) via the Quran.com API (api.quran.com). Simplified; it does not replace asking scholars.',
 tafsirFail: "We couldn't load the tafsir. Try again.", tafsirNone: 'No tafsir for this ayah.', tafsirLoading: 'Loading the tafsir…',
 gamesKicker: 'Games island', gamesTitle: 'Play with Hakim',
 gamesHint: "Hakim's learning games from the games island. Each game opens in a new tab on its own site.",
 gamesAll: 'All games on the games island ↗', gamesOpen: 'Open game ↗', gamesExternal: 'External game',
 footerNote: 'Made for families, day after day ', privacy: 'Privacy', terms: 'Terms', credits: 'Credits',
 syncOff: 'Sync is not available on the server right now. Try again shortly.',
 syncError: "We can't reach the server.", syncLive: 'Connected to the family',
 }
};
const GAMES = [
 { icon: '🎨', ar: 'مغامرة تلوين الكلمات', en: 'Word colouring adventure', dar: 'لوّن حروف الكلمات باللون اللى يناسب حكمها', den: 'Colour the letters by their tajweed rule', url: 'https://arabic.hakimkids.com/games/coloring/' },
 { icon: '🚂', ar: 'قطار التجويد', en: 'Tajweed train', dar: 'اختار باب من أبواب تحفة الأطفال وحمّل عربات القطار', den: 'Pick a chapter of Tuhfat Al-Atfal and load the train', url: 'https://arabic.hakimkids.com/games/train/' },
 { icon: '🚃', ar: 'قطار الحروف', en: 'Letters train', dar: 'حمّل عربيات القطار بالحروف الصح', den: 'Load the carriages with the right letters', url: 'https://arabic.hakimkids.com/letters/train/', enUrl: 'https://english.hakimkids.com/letters/train/' },
 { icon: '🚀', ar: 'سباق الفضاء', en: 'Space race', dar: 'مع متن تحفة الأطفال: جاوب صح وانطلق', den: 'With Tuhfat Al-Atfal: answer right and launch', url: 'https://arabic.hakimkids.com/games/space/', enUrl: 'https://english.hakimkids.com/games/space/' },
 { icon: '⛵', ar: 'سباق البحر', en: 'Sea race', dar: 'مع مقرر القراءة: اجمع الإجابات الصح', den: 'With the reading curriculum: collect the right answers', url: 'https://arabic.hakimkids.com/games/sea/', enUrl: 'https://english.hakimkids.com/games/sea/' },
 { icon: '🏁', ar: 'سباق البيقونية', en: 'Bayquniyya race', dar: 'أسئلة الحديث ومصطلحاته', den: 'Hadith terminology questions', url: 'https://arabic.hakimkids.com/games/baiquniyya/', enUrl: 'https://english.hakimkids.com/games/baiquniyya/' },
 { icon: '🏎', ar: 'سباق القراءة', en: 'Reading race', dar: 'كل جزيرة بأسئلتها وكلماتها', den: 'Every island with its own questions', url: 'https://arabic.hakimkids.com/games/cars/', enUrl: 'https://english.hakimkids.com/games/cars/' },
 { icon: '🖌', ar: 'مرسم حكيم', en: 'Hakim studio', dar: 'ارسم ولوّن مع حكيم على itch.io', den: 'Draw and colour with Hakim on itch.io', url: 'https://hakim-learning.itch.io/hakim-marsam', ext: true },
 { icon: '🎮', ar: 'سباق الأسئلة', en: 'Quiz race', dar: 'لعبة سباق الأسئلة مع حكيم على itch.io', den: 'Quiz race with Hakim on itch.io', url: 'https://hakim-learning.itch.io/hakim-race', ext: true },
];

const state = {
 lang: localStorage.getItem('nh-lang') || 'ar',
 theme: localStorage.getItem('nh-theme') || 'day',
 surahs: [], selected: null, verses: [], verseIndex: 0, timer: null, lastKey: '',
 timings: null,
 day: load('nh-day', null),
 familyName: localStorage.getItem('quran-routine-family') || '',
 city: localStorage.getItem('quran-routine-city') || 'Cairo',
 log: load('quran-routine-log', []),
 pending: load('nh-pending', []),
 mother: load('nh-mother', null), // {code}
 child: load('nh-child', null), // {code, childId, name}
 remoteM: null, remoteC: null, // family state from server (mother code / child code)
 syncTimer: null, syncing: false,
};
const t = (k, vars) => {
 let s = (DICT[state.lang] && DICT[state.lang][k]) || DICT.ar[k] || k;
 if (vars) for (const key in vars) s = s.replace(new RegExp('\\{' + key + '\\}', 'g'), vars[key]);
 return s;
};
const player = $('audioPlayer');
const LANTERNS = 30;
const NS = 'http://www.w3.org/2000/svg';
const PRAYER_KEYS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
const STARS_PER_FARD = 20; // كل فرض عليه نجوم كتير
const starSVG = () => '<span aria-hidden="true" style="font-size:13px;line-height:1">\u2605</span>';
const PRAYER_LABEL = k => t('pray' + k.charAt(0).toUpperCase() + k.slice(1));
const cleanTime = v => String(v || '').replace(/\s*\(.*\)$/, '');
function dayKey(iso) { try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(new Date(iso)); } catch (e) { return ''; } }
function scoreFrom(events, childId) {
 const today = getToday();
 const evs = (events || []).filter(e => e && e.at && e.childId === childId && dayKey(e.at) === today);
 const quran = evs.some(e => e.type === 'quran');
 const prays = evs.filter(e => e.type === 'pray');
 const keys = new Set(prays.map(e => String(e.detail || '').toLowerCase()).filter(Boolean));
 const prayCount = Math.min(5, keys.size ? keys.size : prays.length);
 const message = evs.some(e => e.type === 'message');
 const level = (quran ? 1 : 0) + (prayCount >= 5 ? 1 : 0) + (message ? 1 : 0);
 return { quran, prayCount, prayKeys: keys, message, level };
}
function localDay() {
 const today = getToday();
 if (!state.day || state.day.date!== today) state.day = { date: today, quran: false, prays: [], message: false };
 return state.day;
}
function markLocal(type, detail) {
 const d = localDay();
 if (type === 'quran') d.quran = true;
 else if (type === 'message') d.message = true;
 else if (type === 'pray') { const k = String(detail || '').toLowerCase(); if (k && d.prays.indexOf(k) < 0) d.prays.push(k); }
 save('nh-day', d);
}
function childScore() {
 const base = scoreFrom(cAllEvents(), deviceId());
 const d = localDay();
 const keys = new Set(base.prayKeys);
 (d.prays || []).forEach(k => keys.add(k));
 const prayCount = Math.min(5, Math.max(base.prayCount, keys.size));
 const quran = base.quran || d.quran;
 const message = base.message || d.message;
 const level = (quran ? 1 : 0) + (prayCount >= 5 ? 1 : 0) + (message ? 1 : 0);
 return { quran, prayCount, prayKeys: keys, message, level };
}
function taskRow(done, label) {
 const li = el('li', 'day-task' + (done ? ' done' : ''));
 li.append(el('span', 'tick', done ? '\u2713' : '\u25cb'), el('span', null, label));
 return li;
}

/* ---------------- theme + language ---------------- */
function applyTheme() {
 document.documentElement.dataset.theme = state.theme;
 const night = state.theme === 'night';
 if ($('themeIcon')) $('themeIcon').textContent = '';
 $('themeLabel').textContent = night ? t('dayMode') : t('nightMode');
 $('themeToggle').setAttribute('aria-label', night ? t('themeAriaDay') : t('themeAriaNight'));
 $('themeToggle').title = night ? t('themeAriaDay') : t('themeAriaNight');
 const meta = document.querySelector('meta[name="theme-color"]');
 if (meta) meta.setAttribute('content', night ? '#0b1220' : '#f7f0df');
 localStorage.setItem('nh-theme', state.theme);
}
function applyLang() {
 const ar = state.lang === 'ar';
 document.documentElement.lang = ar ? 'ar' : 'en';
 document.documentElement.dir = ar ? 'rtl' : 'ltr';
 document.body.dataset.lang = state.lang;
 $('langLabel').textContent = ar ? 'EN' : 'ع';
 $('langToggle').setAttribute('aria-label', ar ? 'English' : 'العربية');
 document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
 document.querySelectorAll('[data-i18n-aria]').forEach(el => { el.setAttribute('aria-label', t(el.dataset.i18nAria)); });
 document.querySelectorAll('[data-i18n-ph]').forEach(el => { el.setAttribute('placeholder', t(el.dataset.i18nPh)); });
 $('messageInput').placeholder = t('msgPlaceholder');
 localStorage.setItem('nh-lang', state.lang);
 renderGames();
 applyTheme();
 renderAll();
 if (state.surahs.length) refreshSurahNames();
 loadIftar();
}
$('themeToggle').addEventListener('click', () => { state.theme = state.theme === 'night' ? 'day' : 'night'; applyTheme(); });
$('langToggle').addEventListener('click', () => { state.lang = state.lang === 'ar' ? 'en' : 'ar'; applyLang(); });

/* ---------------- views ---------------- */
const VIEWS = ['child', 'mother', 'lanterns', 'box', 'games', 'tilawa', 'cert'];
function showView() {
 const v = VIEWS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'child';
 document.querySelectorAll('.view').forEach(s => { s.hidden = s.dataset.view!== v; });
 document.querySelectorAll('.tabs a').forEach(a => a.classList.toggle('active', a.dataset.view === v));
 document.body.dataset.view = v;
 window.scrollTo(0, 0);
 const activeTab = document.querySelector('.tabs a.active');
 if (activeTab && activeTab.scrollIntoView) {
   try { activeTab.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); } catch (e) { /* تجاهل */ }
 }
 if (v === 'mother' || v === 'child' || v === 'lanterns') refreshAll();
 if (v === 'cert') { renderCertBody(); $('certStatus').textContent = ''; }
}
window.addEventListener('hashchange', showView);

/* ---------------- helpers ---------------- */
function getToday() { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(new Date()); }
function dayLabel() { return new Intl.DateTimeFormat(state.lang === 'ar' ? 'ar-EG' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Africa/Cairo' }).format(new Date()); }
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text!= null) e.textContent = text; return e; }
function lampSVG(cls) {
 const s = document.createElementNS(NS, 'svg');
 s.setAttribute('viewBox', '0 0 40 62'); s.setAttribute('class', cls); s.setAttribute('aria-hidden', 'true');
 s.innerHTML = '<path d="M20 2v6M13 8h14" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M11 12h18l4 8H7z" fill="currentColor"/><path d="M7 20h26c3 10 1 20-4 26H11C6 40 4 30 7 20z" class="body"/><path d="M20 20v26M13 20c-3 8-2 18 1 26M27 20c3 8 2 18-1 26" stroke="#fff" stroke-opacity=".35" stroke-width="1.6" fill="none"/><path d="M10 46h20l-2 5H12z" fill="currentColor"/><path d="M20 51v9" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>';
 return s;
}
function surahName(id) {
 const s = state.surahs.find(x => Number(x.id || x.chapter_number) === Number(id));
 return s ? (state.lang === 'ar' ? (s.name_arabic || s.name_simple) : (s.name_simple || s.name_arabic)) : t('surahFallback');
}
function ago(iso) {
 const ms = Date.now() - new Date(iso).getTime();
 const m = Math.round(ms / 60000);
 if (m < 2) return t('justNow');
 if (m < 60) return t('minsAgo', { n: num(m) });
 const h = Math.round(m / 60);
 if (h < 24) return t('hoursAgo', { n: num(h) });
 return t('daysAgo', { n: num(Math.round(h / 24)) });
}
const activityLabel = type => type === 'pray' ? t('activityPray') : type === 'message' ? t('activityMessage') : t('activityQuran');

/* ---------------- server API ---------------- */
async function api(path, opts) {
 const res = await fetch('/api/' + path, Object.assign({ headers: { 'Content-Type': 'application/json' } }, opts || {}));
 if (!res.ok) {
 let msg = 'http_' + res.status;
 try { const j = await res.json(); msg = j.error || msg; } catch (e) { }
 throw new Error(msg);
 }
 return res.json();
}
const apiError = err => {
 const m = String(err && err.message || '');
 if (m === 'storage_unavailable') return t('syncOff');
 if (m === 'not_found') return t('joinWrong');
 return t('syncError');
};

async function createFamily() {
 $('codeStatus').textContent = t('codeCreating');
 try {
 const out = await api('family', { method: 'POST', body: JSON.stringify({ name: state.familyName }) });
 state.mother = { code: out.code };
 save('nh-mother', state.mother);
 $('codeStatus').textContent = '';
 renderMother();
 refreshAll();
 } catch (err) { $('codeStatus').textContent = apiError(err); }
}
async function joinFamily(code, name) {
 $('joinStatus').textContent = t('joining');
 try {
 const out = await api('family/' + code + '/join', { method: 'POST', body: JSON.stringify({ name }) });
 state.child = { code: out.code, childId: out.childId, name: out.name || name };
 save('nh-child', state.child);
 $('joinStatus').textContent = t('joinOk');
 renderChildFamily();
 refreshAll();
 if (window.closeJoinDialog) window.closeJoinDialog();
 } catch (err) { $('joinStatus').textContent = apiError(err); }
}
let eventChain = Promise.resolve(); // one POST at a time: KV is read-modify-write, so parallel posts lose events
async function postEvent(type, detail) {
 const scBefore = childScore(); const doneBefore = (scBefore.quran ? 1 : 0) + scBefore.prayCount + (scBefore.message ? 1 : 0);
 addPending(type, detail);
 markLocal(type, detail);
 renderAll();
 const scAfter = childScore(); const doneAfter = (scAfter.quran ? 1 : 0) + scAfter.prayCount + (scAfter.message ? 1 : 0);
 if (doneAfter > doneBefore && window.hakimCelebrate) { try { window.hakimCelebrate(doneBefore === 0); } catch (e) {} }
 if (window.hakimSubs) { try { window.hakimSubs(); } catch (e) {} }
 if (!state.child) { setAct(t('actLocalOnlyJoin')); return false; }
 setAct(t('actBusy'));
 const path = 'family/' + state.child.code + '/event';
 const payload = JSON.stringify({ childId: state.child.childId, type, detail: detail || '' });
 const run = eventChain.then(async () => {
 try { await api(path, { method: 'POST', body: payload }); return true; }
 catch (e) { return false; }
 });
 eventChain = run.then(() => {}, () => {});
 const ok = await run;
 if (ok) {
 clearPendingFor(type);
 await refreshAll();
 setAct(type === 'pray' ? (detail ? t('actPrayOk2', { p: PRAYER_LABEL(detail) }) : t('actPrayOk')) : type === 'message' ? t('actMsgOk') : t('actQuranOk'));
 return true;
 }
 setAct(t('actLocalOnly'));
 return false;
}
async function sendMessage() {
 const text = $('messageInput').value.trim();
 if (!state.mother) { $('messageStatus').textContent = t('msgNeedCode'); return; }
 if (!text) { $('messageStatus').textContent = t('msgEmpty'); return; }
 try {
 await api('family/' + state.mother.code + '/message', { method: 'POST', body: JSON.stringify({ text }) });
 $('messageStatus').textContent = t('msgSent');
 $('messageInput').value = '';
 refreshAll();
 } catch (err) { $('messageStatus').textContent = apiError(err); }
}
function setAct(msg) {
 $('actStatus').textContent = msg || '';
 const mc = $('msgCard');
 if (mc) mc.classList.toggle('show', !!($('actStatus').textContent.trim() || (($('mamaMessage') && !$('mamaMessage').hidden))));
}

async function refreshAll() {
 if (state.syncing) return;
 const codes = new Set();
 if (state.mother && state.mother.code) codes.add(state.mother.code);
 if (state.child && state.child.code) codes.add(state.child.code);
 if (!codes.size) { renderAll(); return; }
 state.syncing = true;
 const out = {};
 for (const c of codes) {
 try { out[c] = await api('family/' + c); } catch (err) { out[c] = null; }
 }
 state.syncing = false;
 if (state.mother) state.remoteM = out[state.mother.code] || state.remoteM;
 if (state.child) state.remoteC = out[state.child.code] || state.remoteC;
 renderAll();
}
function startSync() {
 if (state.syncTimer) clearInterval(state.syncTimer);
 state.syncTimer = setInterval(() => { if (document.visibilityState === 'visible') refreshAll(); }, 5000);
 document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') refreshAll(); });
}

/* ---------------- family state helpers ---------------- */
const mChildren = () => (state.remoteM && state.remoteM.children) || [];
const mEvents = () => (state.remoteM && state.remoteM.events) || [];
const mCount = id => mEvents().filter(e => e.childId === id).length;
const mLast = id => mEvents().filter(e => e.childId === id).sort((a, b) => new Date(b.at) - new Date(a.at))[0] || null;
const cEvents = () => (state.remoteC && state.remoteC.events) || [];
const deviceId = () => state.child ? state.child.childId : 'local';
const savePending = () => save('nh-pending', state.pending);
function addPending(type, detail) {
 state.pending.push({ key: deviceId() + '|' + type + '|' + Date.now() + Math.random().toString(36).slice(2, 6), childId: deviceId(), type, detail: detail || '', at: new Date().toISOString() });
 savePending();
}
function clearPendingFor(type) {
 const i = state.pending.findIndex(p => p.childId === deviceId() && p.type === type);
 if (i >= 0) { state.pending.splice(i, 1); savePending(); }
}
const pendingFor = id => state.pending.filter(p => p.childId === id);
const cAllEvents = () => {
 const id = deviceId();
 return cEvents().filter(e => e.childId === id).concat(pendingFor(id));
};
const cCount = () => cAllEvents().length;
const cLast = () => cAllEvents().sort((a, b) => new Date(b.at) - new Date(a.at))[0] || null;
const childOfDevice = () => {
 if (!state.child) return null;
 return ((state.remoteC && state.remoteC.children) || []).find(c => c.id === state.child.childId) || { id: state.child.childId, name: state.child.name };
};

/* ---------------- rendering ---------------- */
function renderChildFamily() {
 const joined =!!state.child;
 $('joinCard').hidden = joined;
 $('joinedCard').hidden =!joined;
 if (!joined && !window.__joinAsked && window.openJoinDialog) { window.__joinAsked = true; setTimeout(function () { window.openJoinDialog(); }, 250); }
 if (joined) {
 const fam = (state.remoteC && state.remoteC.familyName) || '';
 $('joinedTitle').textContent = fam ? t('joinedFamily', { name: fam }) : t('joinedKicker');
 $('joinedCode').textContent = state.child.code;
 $('joinedNote').textContent = t('joinedNote');
 }
 renderActivities();
}
function renderActivities() {
 const msg = state.remoteC && state.remoteC.message;
 const showMsg =!!(msg && msg.text);
 $('mamaMessage').hidden =!showMsg;
 const mc = $('msgCard');
 if (mc) mc.classList.toggle('show', !!($('mamaMessage') && !$('mamaMessage').hidden));
 if (showMsg) $('mamaMessageText').textContent = msg.text;
 const sc = childScore();
 const mineMsg = cAllEvents().filter(e => e.type === 'message' && e.at && dayKey(e.at) === getToday()).sort((a, b) => new Date(b.at) - new Date(a.at))[0];
 const heard =!!(mineMsg && msg && new Date(mineMsg.at) >= new Date(msg.at));
 $('msgHeardButton').hidden =!showMsg || heard;
 if ($('lanternCountPill')) $('lanternCountPill').textContent = t('dayOf', { n: num(sc.level) });
 renderPrayRow();
 renderDay();
}
function renderPrayRow() {
 const row = $('prayRow'); if (!row) return;
 const sc = childScore();
 row.replaceChildren();
 for (const k of PRAYER_KEYS) {
 const done = sc.prayKeys.has(k);
 const b = el('button', 'pray-badge' + (done ? ' on' : ''));
 b.type = 'button'; b.dataset.prayer = k; b.disabled = done;
 const art = el('span', 'pb-art');
 art.innerHTML = window.HakimArt ? HakimArt.badgeSVG(k) : '';
 b.append(art);
 b.append(el('span', 'pb-name', PRAYER_LABEL(k)));
 const tm = state.timings && state.timings[k];
 if (tm) b.append(el('span', 'pb-time', tm));
 if (done) {
 const stars = el('span', 'pb-stars');
 stars.innerHTML = starSVG();
 stars.append(el('span', null, '+' + num(STARS_PER_FARD)));
 b.append(stars);
 }
 row.append(b);
 }
 const total = sc.prayCount * STARS_PER_FARD;
 if ($('prayTitleLabel')) {
 $('prayTitleLabel').textContent = t('prayTitle') + ' \u00b7 ' + t('prayCount', { n: num(sc.prayCount) }) + (total ? ' \u00b7 ' + t('starsTotal', { n: num(total) }) : '');
 }
 const hint = $('prayPickHint');
 if (hint) hint.textContent = t('prayPick');
}
function renderDay() {
 const sc = childScore();
 const lamp = $('dayLamp');
 if (lamp) { lamp.className = 'day-lamp lvl-' + sc.level; lamp.replaceChildren(); lamp.append(lampSVG('lamp-svg')); }
 const tasks = $('dayTasks');
 if (tasks) tasks.replaceChildren(taskRow(sc.quran, t('taskQuran')), taskRow(sc.prayCount >= 5, t('taskPray') + ' \u00b7 ' + t('prayCount', { n: num(sc.prayCount) })), taskRow(sc.message, t('taskMsg')));
 if ($('dayScorePill')) $('dayScorePill').textContent = t('dayOf', { n: num(sc.level) });
 if ($('dayHint')) $('dayHint').textContent = sc.level === 3 ? t('dayFull') : sc.level === 2 ? t('dayTwo') : sc.level === 1 ? t('dayOne') : t('dayOff');
}
function renderMini() {
 const sc = childScore();
 const row = $('miniLanterns'); row.replaceChildren();
 const m = el('span', 'mini lvl-' + sc.level); m.append(lampSVG('lamp-svg')); row.append(m);
 row.append(el('span', 'mini-score', t('dayOf', { n: num(sc.level) })));
}
function renderLanterns() {
 const sc = childScore();
 const g = $('lanternGrid'); if (!g) return;
 g.replaceChildren();
 const left = el('div', 'big-left');
 const lampBox = el('div', 'big-lamp lvl-' + sc.level);
 lampBox.append(lampSVG('lamp-svg'));
 left.append(lampBox, el('span', 'big-score', t('dayOf', { n: num(sc.level) })));
 const list = el('ul', 'day-tasks');
 list.append(taskRow(sc.quran, t('taskQuran')), taskRow(sc.prayCount >= 5, t('taskPray') + ' \u00b7 ' + t('prayCount', { n: num(sc.prayCount) })), taskRow(sc.message, t('taskMsg')));
 g.append(left, list);
 const who = childOfDevice();
 $('lanternOwner').textContent = who ? who.name : '';
 $('lanternTitle').textContent = sc.level === 3 ? t('dayFull') : sc.level === 2 ? t('dayTwo') : sc.level === 1 ? t('dayOne') : t('lanternNone');
 $('lanternSub').textContent = sc.level === 3 ? t('lanternSubOn') : t('dayOff');
}
function renderMother() {
 const code = state.mother && state.mother.code;
 $('codeEmpty').hidden =!!code;
 $('codeReady').hidden =!code;
 if (code) $('codeDisplay').textContent = code;
 const kids = mChildren();
 const box = $('childProgress'); box.replaceChildren();
 let sum = 0;
 for (const c of kids) {
 const sc = scoreFrom(mEvents(), c.id);
 sum += sc.level;
 const last = mLast(c.id);
 const row = el('div', 'child-row' + (sc.level ? ' lit' : ''));
 const top = el('div', 'child-top');
 const lampWrap = el('span', 'status-lamp lvl-' + sc.level);
 lampWrap.append(lampSVG('lamp-svg'));
 const nameWrap = el('div', 'child-name');
 nameWrap.append(el('strong', null, c.name), el('span', 'muted small', sc.level && last ? t('litAgo', { when: ago(last.at) }) : t('notLit')));
 const pill = el('span', 'pill', t('dayOf', { n: num(sc.level) }));
 top.append(lampWrap, nameWrap, pill);
 row.append(top);
 const chips = el('div', 'child-chips');
 chips.append(el('span', 'mini-chip' + (sc.quran ? ' on' : ''), t('taskQuran')));
 chips.append(el('span', 'mini-chip' + (sc.prayCount >= 5 ? ' on' : ''), t('motherPray', { n: num(sc.prayCount) })));
 chips.append(el('span', 'mini-chip' + (sc.message ? ' on' : ''), t('taskMsg')));
 row.append(chips);
 if (last) {
 const what = last.type === 'quran' && last.detail ? activityLabel(last.type) + ' · ' + last.detail : activityLabel(last.type);
 row.append(el('p', 'child-last', t('lastActivity', { what, when: ago(last.at) })));
 }
 box.append(row);
 }
 $('streakCount').textContent = t('motherSum', { n: num(sum), m: num(kids.length * 3) });
 $('progressSummary').textContent = kids.length ? t('syncLive') : t('kidsEmpty');
 const cur = state.remoteM && state.remoteM.message;
 $('currentMessage').textContent = cur && cur.text ? t('msgCurrent', { text: cur.text }) : '';
}
function renderGames() {
 const grid = $('gamesGrid'); if (!grid) return;
 grid.replaceChildren();
 const all = $('gamesAllLink');
 if (all) all.href = state.lang === 'ar' ? 'https://arabic.hakimkids.com/games/' : 'https://english.hakimkids.com/games/';
 for (const g of GAMES) {
 // the English UI must never open an Arabic-only game
 if (state.lang!== 'ar' &&!g.enUrl) continue;
 const a = el('a', 'game-card');
 a.href = state.lang === 'ar' ? g.url : g.enUrl; a.target = '_blank'; a.rel = 'noopener';
 a.append(el('span', 'game-icon', g.icon));
 a.append(el('h3', null, state.lang === 'ar' ? g.ar : g.en));
 a.append(el('p', null, state.lang === 'ar' ? g.dar : g.den));
 a.append(el('span', 'go', t('gamesOpen')));
 grid.append(a);
 }
}
function unopened() { const id = state.child ? state.child.childId : 'local'; return state.log.filter(e => e.child === id &&!e.opened); }
function renderBox() {
 const n = unopened().length;
 const b = $('giftBadge'); b.hidden =!n; b.textContent = num(n);
 $('giftBox').classList.toggle('ready', n > 0);
 $('boxStatus').textContent = n ? t('boxGifts', { n: num(n), word: n === 1 ? t('boxGiftOne') : t('boxGiftMany') }) : t('boxStatusIdle');
 $('boxTitle').textContent = n ? t('boxGiftReady') : t('boxOpenNow');
}
function renderAll() {
 const who = childOfDevice();
 const fam = state.familyName || (state.remoteC && state.remoteC.familyName) || (state.remoteM && state.remoteM.familyName) || '';
 $('greeting').textContent = fam ? t('helloFamily', { name: fam }) : (who ? t('hello', { name: who.name }) : t('helloPlain'));
 $('childHello').textContent = who ? t('childHelloNamed', { name: who.name }) : t('childHello');
 if ($('datePill')) $('datePill').textContent = dayLabel();
 renderHakimCompanion();
 renderChildFamily(); renderMini(); renderLanterns(); renderMother(); renderBox(); renderPrayRow(); renderDay();
 if ($('certView') &&!$('certView').hidden) renderCertBody();
 const bb = $('buntingButton');
 if (bb) { const w3 = childOfDevice(); bb.href = '/decor-bunting?name=' + encodeURIComponent(w3 && w3.name ? w3.name : ''); }
 if ($('certPrint')) certLockState();
 const tc = $('tafsirCard');
 if (tc &&!tc.hidden && lastGift) renderTafsir(lastGift);
}

/* ---------------- quran player (v2 logic) ---------------- */
/* Quran content comes from the Quran Foundation Content API through /api/qf (server-side OAuth).
 If that fails (no credentials, prelive surah limit, network), fall back to the public Quran.com API. */
let quranSource = '';
async function quranApi(path) {
 try {
 const r = await fetch('/api/qf/' + path);
 if (r.ok) {
 const d = await r.json();
 if (d &&!d.error) { quranSource = 'foundation'; return d; }
 }
 } catch (e) {}
 const r2 = await fetch('https://api.quran.com/api/v4/' + path);
 if (!r2.ok) throw Error('quran');
 quranSource = quranSource || 'public';
 return r2.json();
}
async function refreshSurahNames() {
 try {
 const data = await quranApi('chapters?language=' + (state.lang === 'ar' ? 'ar' : 'en'));
 if (!data ||!data.chapters) return;
 state.surahs = data.chapters || [];
 const sel = $('surahSelect'); const cur = sel.value || (state.selected ? String(state.selected) : '');
 sel.replaceChildren();
 for (const s of state.surahs) {
 const o = document.createElement('option');
 o.value = s.id || s.chapter_number;
 o.textContent = `${num(s.id || s.chapter_number)}. ${state.lang === 'ar' ? (s.name_arabic || s.name_simple || '') : (s.name_simple || s.name_arabic || '')}`;
 sel.append(o);
 }
 if (cur) sel.value = cur;
 if (state.verses.length) renderVerse();
 } catch (e) { /* keep current names */ }
}
async function loadSurahs() {
 const data = await quranApi('chapters?language=' + (state.lang === 'ar' ? 'ar' : 'en'));
 if (!data ||!data.chapters) throw Error('surahs');
 state.surahs = data.chapters || [];
 const sel = $('surahSelect'); sel.replaceChildren();
 for (const s of state.surahs) {
 const o = document.createElement('option');
 o.value = s.id || s.chapter_number;
 o.textContent = `${num(s.id || s.chapter_number)}. ${state.lang === 'ar' ? (s.name_arabic || s.name_simple || '') : (s.name_simple || s.name_arabic || '')}`;
 sel.append(o);
 }
 if (state.surahs.length) { sel.value = '1'; await chooseSurah(1); }
 renderAll();
}
async function chooseSurah(id) {
 state.selected = Number(id);
 $('playerStatus').textContent = t('playerIdle');
 $('playButton').disabled = true; $('completeButton').disabled = true; state.lastKey = '';
 try {
 const payload = await quranApi(`verses/by_chapter/${encodeURIComponent(id)}?language=ar&fields=text_uthmani&per_page=300&audio=7`);
 if (!payload ||!payload.verses) throw Error('surah');
 state.verses = payload.verses || []; state.verseIndex = 0;
 renderVerse();
 $('playButton').disabled =!state.verses.length;
 $('playerStatus').textContent = t('playerIdle');
 } catch (e) { $('playerStatus').textContent = t('noSurah'); }
}
function renderVerse() {
 const v = state.verses[state.verseIndex]; if (!v) return;
 const surah = state.surahs.find(s => Number(s.id || s.chapter_number) === state.selected);
 $('surahName').textContent = surah ? (state.lang === 'ar' ? (surah.name_arabic || surah.name_simple) : (surah.name_simple || surah.name_arabic)) : t('surahFallback');
 $('ayahRange').textContent = t('ayah', { n: num(v.verse_number || (v.verse_key || '').split(':')[1] || state.verseIndex + 1) });
 $('verseText').textContent = v.text_uthmani || v.text || '';
 $('verseTranslation').textContent = '';
 $('ayahCounter').textContent = t('counter', { i: num(state.verseIndex + 1), t: num(state.verses.length) });
 $('completeButton').disabled = false;
}
async function completeSession() {
 if (!state.verses.length) return;
 const childId = state.child ? state.child.childId : 'local';
 const key = `${childId}:${state.selected}:${state.verseIndex}`;
 if (state.lastKey === key) { $('playerStatus').textContent = t('actQuranOk'); return; }
 state.lastKey = key;
 state.log.push({ id: Date.now().toString(36), child: childId, date: getToday(), surah: state.selected, to: state.verseIndex + 1, opened: false });
 save('quran-routine-log', state.log);
 $('playerStatus').textContent = t('actQuranOk');
 renderBox(); renderLanterns(true);
 if (state.child) { const ok = await postEvent('quran', surahName(state.selected)); if (ok) location.hash = '#lanterns'; }
 else { renderAll(); location.hash = '#lanterns'; }
}
$('surahSelect').addEventListener('change', e => chooseSurah(e.target.value));
$('playButton').addEventListener('click', async () => {
 const v = state.verses[state.verseIndex]; if (!v) return;
 const raw = v.audio?.url || v.audio_url || v.audio;
 const url = raw ? (raw.startsWith('http') ? raw : `https://verses.quran.com/${raw}`) : '';
 if (!url) { $('playerStatus').textContent = t('noAudio'); return; }
 player.src = url;
 try { await player.play(); $('playerStatus').textContent = t('listening'); }
 catch (e) { $('playerStatus').textContent = t('tapPlay'); }
});
player.addEventListener('ended', () => {
 if (state.verseIndex < state.verses.length - 1) { state.verseIndex++; renderVerse(); $('playerStatus').textContent = t('nextAyah'); }
 else { $('playerStatus').textContent = t('surahDone'); completeSession(); }
});
$('completeButton').addEventListener('click', completeSession);

/* ---------------- tilawa: read it yourself (same engine as the tilawa page) ---------------- */
function openReader() {
  const n = Number(state.selected || $('surahSelect').value) || 1;
  $('readFrame').src = `/tilawa/?embed=1&surah=${n}`;
  $('readWrap').hidden = false;
  $('readButton').setAttribute('aria-pressed', 'true');
  $('playerStatus').textContent = t('readStarting');
  try { $('readWrap').scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) { /* تجاهل */ }
}
function closeReader() {
  $('readWrap').hidden = true;
  $('readFrame').src = 'about:blank';
  $('readButton').setAttribute('aria-pressed', 'false');
}
$('readButton').addEventListener('click', openReader);
$('readClose').addEventListener('click', closeReader);

// صفحة التلاوة المدمجة بتبعت النتيجة هنا بعد ما الطفل يخلص
window.noorTilawaDone = async (name, pct) => {
  const score = Number(pct) || 0;
  const surahNo = Number(state.selected) || 1;
  const total = state.verses.length || 1;
  const childId = state.child ? state.child.childId : 'local';
  state.log.push({ id: Date.now().toString(36), child: childId, date: getToday(), surah: surahNo, to: total, opened: false });
  save('quran-routine-log', state.log);
  // فانوس النهارده بينوّر على طول، مش مستني مزامنة السيرفر
  const day = localDay();
  if (score >= 50) day.quran = true;
  renderBox(); renderLanterns(); renderAll();
  if (score >= 50) {
    $('playerStatus').textContent = t('readDone');
    if (state.child) {
      try { await postEvent('quran', name || surahName(surahNo)); } catch (e) { /* تجاهل */ }
    }
  } else {
    $('playerStatus').textContent = t('readLow', { p: num(score) });
  }
};
window.noorTilawaClose = closeReader;

/* ---------------- family UI wiring ---------------- */
$('createCodeButton').addEventListener('click', createFamily);
$('newCodeButton').addEventListener('click', () => { if (confirm(t('newCodeConfirm'))) createFamily(); });
$('copyCodeButton').addEventListener('click', async () => {
 if (!state.mother) return;
 try { await navigator.clipboard.writeText(state.mother.code); $('codeStatus2').textContent = t('copied'); }
 catch (e) { $('codeStatus2').textContent = state.mother.code; }
});
$('joinButton').addEventListener('click', () => {
 const code = $('joinCode').value.trim().toUpperCase();
 const name = $('joinName').value.trim();
 if (!code ||!name) { $('joinStatus').textContent = t('joinNeedBoth'); return; }
 joinFamily(code, name);
});
$('joinCode').addEventListener('input', e => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); });

function joinDialogEl() { return $('joinDialog'); }
function openJoinDialog() {
 const d = joinDialogEl();
 if (!d) return;
 try { if (!d.open) d.showModal(); } catch (e) { d.setAttribute('open', ''); }
 const code = $('joinCode');
 if (code && !code.value) setTimeout(() => code.focus(), 60);
}
function closeJoinDialog() {
 const d = joinDialogEl();
 if (!d) return;
 try { d.close(); } catch (e) { d.removeAttribute('open'); }
}
if ($('openJoinButton')) $('openJoinButton').addEventListener('click', openJoinDialog);
if ($('joinClose')) $('joinClose').addEventListener('click', closeJoinDialog);
if (joinDialogEl()) joinDialogEl().addEventListener('cancel', () => {});
window.openJoinDialog = openJoinDialog;
window.closeJoinDialog = closeJoinDialog;
$('leaveButton').addEventListener('click', () => {
 if (!confirm(t('leaveConfirm'))) return;
 state.child = null; localStorage.removeItem('nh-child'); state.remoteC = null;
 $('joinStatus').textContent = ''; renderAll();
});
$('prayRow').addEventListener('click', e => {
 const b = e.target.closest('.pray-badge');
 if (!b || b.disabled) return;
 if (window.HakimArt) HakimArt.confetti(b);
 postEvent('pray', b.dataset.prayer);
});
$('msgHeardButton').addEventListener('click', e => { if (window.HakimArt) HakimArt.confetti(e.currentTarget); postEvent('message', ''); });
$('sendMessageButton').addEventListener('click', sendMessage);
$('saveSettings').addEventListener('click', () => {
 state.familyName = $('familyName').value.trim();
 state.city = $('cityInput').value.trim() || 'Cairo';
 localStorage.setItem('quran-routine-family', state.familyName);
 localStorage.setItem('quran-routine-city', state.city);
 $('saveNote').textContent = t('saved');
 renderAll(); loadIftar();
});

/* ---------------- gift box + tafsir ---------------- */
const TAFSIR_ID = { ar: 16, en: 817 }; // 16 = التفسير الميسر · 817 = Tazkirul Quran (English)
let lastGift = null;
function tafsirUrl(key) {
 const id = state.lang === 'ar' ? TAFSIR_ID.ar : TAFSIR_ID.en;
 return `tafsirs/${id}/by_ayah/${key}`;
}
function cleanTafsir(txt) {
 let out = String(txt || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
 if (state.lang!== 'ar') {
 // the English view must never show Arabic script
 out = out.replace(/[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]+/g, ' ').replace(/\s+/g, ' ').trim();
 if (out.replace(/[^A-Za-z]/g, '').length < 40) return '';
 }
 return out;
}
async function renderTafsir(g) {
 const card = $('tafsirCard'), list = $('tafsirList');
 if (!card ||!list ||!g) return false;
 card.hidden = false;
 list.replaceChildren(el('p', 'muted', t('tafsirLoading')));
 const langAtStart = state.lang;
 const from = Math.max(1, g.to - 2), keys = [];
 for (let a = from; a <= g.to; a++) keys.push(`${g.surah}:${a}`);
 try {
 const res = await Promise.all(keys.map(async k => {
 const d = await quranApi(tafsirUrl(k));
 return [k, cleanTafsir(d && d.tafsir ? d.tafsir.text || '' : '')];
 }));
 if (langAtStart!== state.lang) return true;
 list.replaceChildren();
 list.append(el('p', 'tafsir-surah', surahName(g.surah)));
 let prev = null;
 for (const [k, txt] of res) {
 const clean = txt || t('tafsirNone');
 const n = num((k.split(':')[1]));
 if (prev && prev.txt === clean) { prev.nums.push(n); prev.pill.textContent = t('ayah', { n: prev.nums.join(', ') }); continue; }
 const item = el('div', 'tafsir-item'), pill = el('span', 'pill', t('ayah', { n }));
 item.append(pill, el('p', 'tafsir-text', clean)); list.append(item);
 prev = { txt: clean, nums: [n], pill };
 }
 return true;
 } catch (e) {
 if (langAtStart!== state.lang) return true;
 list.replaceChildren(el('p', 'muted', t('tafsirFail')));
 return false;
 }
}
async function openGift() {
 const g = unopened()[0];
 if (!g) return;
 $('giftBox').classList.add('opening'); $('boxStatus').textContent = t('boxOpening');
 lastGift = g;
 const ok = await renderTafsir(g);
 $('boxStatus').textContent = ok ? t('boxOpened') : t('tafsirFail');
 if (ok) { g.opened = true; save('quran-routine-log', state.log); renderBox(); }
 setTimeout(() => $('giftBox').classList.remove('opening'), 900);
}
$('giftBox').addEventListener('click', openGift);

/* ---------------- iftar ---------------- */
function cairoOffset() {
 const part = new Intl.DateTimeFormat('en-US', { timeZone: 'Africa/Cairo', timeZoneName: 'longOffset' }).formatToParts(new Date()).find(p => p.type === 'timeZoneName')?.value || 'GMT+02:00';
 return part.replace('GMT', '') || '+00:00';
}
async function loadIftar() {
 try {
 const now = new Date();
 const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', day: '2-digit', month: '2-digit', year: 'numeric' }).formatToParts(now);
 const date = `${parts.find(p => p.type === 'day').value}-${parts.find(p => p.type === 'month').value}-${parts.find(p => p.type === 'year').value}`;
 const r = await fetch(`https://api.aladhan.com/v1/timingsByCity/${date}?city=${encodeURIComponent(state.city)}&country=Egypt&method=5`);
 if (!r.ok) throw Error('iftar');
 const d = await r.json();
 if (d.code!== 200) throw Error('iftar');
 const T = d.data.timings;
 state.timings = { fajr: cleanTime(T.Fajr), dhuhr: cleanTime(T.Dhuhr), asr: cleanTime(T.Asr), maghrib: cleanTime(T.Maghrib), isha: cleanTime(T.Isha) };
 renderPrayRow();
 const maghrib = d.data.timings.Maghrib;
 $('iftarTime').textContent = t('maghrib', { t: state.lang === 'ar' ? arDigits(maghrib) : maghrib });
 const today = getToday();
 const targetAt = new Date(`${today}T${maghrib}:00${cairoOffset()}`);
 if (state.timer) clearInterval(state.timer);
 const update = () => {
 const remain = targetAt.getTime() - Date.now();
 if (remain <= 0) { $('countdown').textContent = t('iftarNow'); $('countdown').classList.add('iftar-celebration'); clearInterval(state.timer); return; }
 const h = Math.floor(remain / 3600000), m = Math.floor(remain % 3600000 / 60000), s = Math.floor(remain % 60000 / 1000);
 const clock = `${num(h)}:${num(String(m).padStart(2, '0'))}:${num(String(s).padStart(2, '0'))}`;
 $('countdown').textContent = t('iftarCountdown', { t: clock });
 };
 update(); state.timer = setInterval(update, 1000);
 } catch (e) {
 $('iftarTime').textContent = t('iftarManual');
 $('countdown').textContent = t('iftarOffline');
 }
}


/* ---------------- certificate (preview + last day of Ramadan) ---------------- */
const EID_IMAGE = '/assets/hakim-eid.jpg';
const TAKBEER_AUDIO = '/assets/takbeerat.mp3';
function hijriParts(d) {
 try {
 const p = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'Africa/Cairo' }).formatToParts(d);
 const get = k => Number((p.find(x => x.type === k) || {}).value || 0);
 return { day: get('day'), month: get('month'), year: get('year') };
 } catch (e) { return { day: 0, month: 0, year: 0 }; }
}
function certTestUnlock() {
 try { return new URLSearchParams(location.search).get('eid') === '1'; } catch (e) { return false; }
}
function isLastDayOfRamadan() {
 if (certTestUnlock()) return true;
 const today = hijriParts(new Date());
 const tomorrow = hijriParts(new Date(Date.now() + 86400000));
 return today.month === 9 && tomorrow.month!== 9;
}
function certPhotoKey() {
 const who = childOfDevice();
 return 'nh-decor-photo:' + (who && who.name ? who.name : '-');
}
function certSavedPhoto() {
 try { return localStorage.getItem(certPhotoKey()); } catch (e) { return null; }
}
function certShrink(file) {
 return new Promise((resolve, reject) => {
 const fr = new FileReader();
 fr.onerror = () => reject(new Error('read failed'));
 fr.onload = () => {
 const im = new Image();
 im.onerror = () => reject(new Error('image failed'));
 im.onload = () => {
 const max = 1000;
 const sc = Math.min(1, max / Math.max(im.width, im.height));
 const cv = document.createElement('canvas');
 cv.width = Math.round(im.width * sc);
 cv.height = Math.round(im.height * sc);
 cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
 resolve(cv.toDataURL('image/jpeg', 0.9));
 };
 im.src = fr.result;
 };
 fr.readAsDataURL(file);
 });
}
function certApplyPhoto() {
 const img = $('hakimImg'), ph = $('hakimPlaceholder'), clr = $('certClearPhoto');
 if (!img) return;
 const saved = certSavedPhoto();
 const src = saved || EID_IMAGE;
 img.classList.toggle('is-kid',!!saved);
 if (clr) clr.hidden =!saved;
 if (img.dataset.src === src) { img.hidden = false; if (ph) ph.hidden = true; return; }
 img.dataset.src = src;
 img.onload = () => { img.hidden = false; if (ph) ph.hidden = true; };
 img.onerror = () => { img.hidden = true; if (ph) ph.hidden = false; };
 img.src = src;
}
function certLockState() {
 const b = $('certPrint'), note = $('certLock');
 if (!b) return;
 const ok = isLastDayOfRamadan();
 b.disabled =!ok;
 b.setAttribute('aria-disabled', ok ? 'false' : 'true');
 b.classList.toggle('is-locked',!ok);
 b.textContent = (ok ? '' : '🔒 ') + t(ok ? 'certPrint' : 'certPrintLocked');
 if (note) note.hidden = ok;
}
function renderCertLamps(n) {
 const box = $('certLamps'); if (!box) return;
 box.replaceChildren();
 for (let i = 0; i < 7; i++) {
 const w = el('span', i < Math.min(7, Math.max(1, n)) ? 'lvl-3' : 'lvl-0');
 w.append(lampSVG('lamp-svg'));
 box.append(w);
 }
}
function renderCertBody() {
 const who = childOfDevice();
 const final = isLastDayOfRamadan();
 const h = hijriParts(new Date());
 const total = cCount();
 $('certMode').textContent = final ? t('certModeFinal') : t('certModePreview');
 $('certName').textContent = who && who.name ? who.name : '—';
 $('certLine').textContent = t('certLamps', { n: num(total) });
 $('certDate').textContent = dayLabel() + (h.year ? ' · ' + (state.lang === 'ar' ? arDigits(h.year) + ' هـ' : h.year + ' AH') : '');
 renderCertLamps(total);
 certApplyPhoto();
 certLockState();
}
function openCert() {
 renderCertBody();
 $('certStatus').textContent = '';
 $('certView').hidden = false;
 document.body.classList.add('cert-open');
 if (isLastDayOfRamadan()) playTakbeer();
}
function closeCert() {
 $('certView').hidden = true;
 document.body.classList.remove('cert-open');
 const a = $('takbeerAudio'); if (a) { a.pause(); }
}
function takbeerLabel() {
 const a = $('takbeerAudio'), b = $('takbeerButton');
 if (!a ||!b) return;
 b.textContent = a.paused ? t('certTakbeer') : t('certTakbeerStop');
}
function playTakbeer() {
 const a = $('takbeerAudio');
 if (!a) return;
 if (!a.getAttribute('src')) a.setAttribute('src', TAKBEER_AUDIO);
 if (!a.paused) { a.pause(); return; }
 a.play().then(() => { $('certStatus').textContent = ''; takbeerLabel(); }).catch(() => {
 $('certStatus').textContent = state.lang === 'ar' ? 'التكبيرات هتشتغل لما تلمس الزرار تانى.' : 'Tap the button again to play the takbeer.';
 });
}
function certInit() {
 const btn = $('certButton');
 if (btn) btn.addEventListener('click', openCert);
 const cl = $('certClose');
 if (cl) cl.addEventListener('click', closeCert);
 const tb = $('takbeerButton');
 if (tb) tb.addEventListener('click', playTakbeer);
 const au = $('takbeerAudio');
 if (au) { au.addEventListener('play', takbeerLabel); au.addEventListener('pause', takbeerLabel); au.addEventListener('ended', takbeerLabel); }
 // الشهادة بقت صفحة في شريط التنقّل، فمفيش قفل بالضغط على الخلفية
 const pick = $('certPickPhoto'), inp = $('certPhotoInput'), clr = $('certClearPhoto');
 if (pick && inp) {
 pick.addEventListener('click', () => inp.click());
 inp.addEventListener('change', async e => {
 const f = e.target.files && e.target.files[0];
 if (!f) return;
 try {
 const data = await certShrink(f);
 try { localStorage.setItem(certPhotoKey(), data); } catch (err) {}
 $('certStatus').textContent = t('certPhotoOk');
 } catch (err) {
 $('certStatus').textContent = t('certPhotoFail');
 }
 certApplyPhoto();
 e.target.value = '';
 });
 }
 if (clr) clr.addEventListener('click', () => {
 try { localStorage.removeItem(certPhotoKey()); } catch (e) {}
 $('certStatus').textContent = '';
 certApplyPhoto();
 });
 const pb = $('certPrint');
 if (pb) pb.addEventListener('click', () => { if (!isLastDayOfRamadan()) return; window.print(); });
 certLockState();
 if (isLastDayOfRamadan()) {
 const pill = $('certPill'), hint = $('certHint');
 if (pill) pill.textContent = t('certPillToday');
 if (hint) hint.textContent = t('certEidToday');
 }
}

/* ---------------- boot ---------------- */
$('companionStart').addEventListener('click', () => {
 const card = $('hakimCompanion');
 try { localStorage.setItem(card.dataset.startKey, card.dataset.startDate); } catch {}
 card.open = false;
 $('dayCard').focus({ preventScroll: true });
 $('dayCard').scrollIntoView({ block: 'start' });
});
$('familyName').value = state.familyName;
$('cityInput').value = state.city;
applyLang();
showView();
loadIftar();
loadSurahs().catch(() => { $('surahName').textContent = t('noSource'); $('playerStatus').textContent = t('checkNet'); });
refreshAll().then(startSync);
certInit();
if (isLastDayOfRamadan()) { openCert(); }
