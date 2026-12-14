// Copy (EN + AR) from prototype/index.html, object T. Keep both languages in sync.
export const T = {
en:{play:'Play demo',stop:'Stop',heroTitle:'Every drop, every palm.',heroAlt:'ري — كل قطرة، لكل نخلة',heroSub:'Smart irrigation and salinity care for the date palm farms of Al Dhafra.',cta:'Find my farm',
n1:'Landing',n2:'Detect',n3:'3D twin',n4:'Control',n5:'Insights',step2:'Step 2 · Detect my farm',q:'Liwa, Al Dhafra',scan:'Scan farm',useLoc:'Use my location',palmsDet:'Palms detected',area:'Area',linesL:'Irrigation lines',zonesL:'Zones',
ndvi:'Satellite health layer',healthy:'Healthy',stressed:'Stressed',salt:'Salt risk',flowing:'Flowing',build:'Build my 3D farm',scanning:'Scanning satellite image…',scanned:'Farm found: palms counted, then boundary and lines mapped.',locSim:'Location (simulated): 23.126°N, 53.771°E',
twinEy:'Liwa farm · digital twin',twinH:'{n} palms · 6 valves, live.',hint:'Drag to orbit · scroll to zoom · click a palm',openCtl:'Open control panel',day:'Day',night:'Night',
valves:'Valves',openL:'open',valveL:'Valve',valvesOpen:'Valves open',clickToggle:'Click to open or close',valvesC:'Valves',pumpsC:'Pumps',twinSub:'6 irrigation lines · 6 valves (V1–V6) · 4 zones',smart:'Smart mode',smartSub:'AI schedules water and flushes',zone:'Zone',line:'Line',lines:'Lines',open:'Open',closed:'Closed',today:'today',
recoEy:'Smart mode · recommendation',reco:'Zone 3: salt rising. Run a 20-minute leaching flush tonight at 02:00.',accept:'Accept',edit:'Edit',accepted:'Leaching flush scheduled: Zone 3, 02:00–02:20.',editMsg:'Moved to 02:30?',undo:'Undo',
schedule:'Schedule',h24:'24 h',flushL:'Flush',mainFlow:'Main flow · L/min',waterEC:'Water EC · dS/m',idle:'Idle',running:'Running',pumpL:'Pump',used:'Water used today',
palm:'Palm',litresToday:'Litres today',moisture:'Soil moisture',salinity:'Soil salinity',healthS:'Health score',zoneValve:'Zone valve',close:'Close',zoneInfo:'Zone overview',palmsN:'palms',avg:'Average',
insEy:'Insights · this week',insH:'The smart week used <em>31% less water</em> — and salt is back under control.',sample:'Demo data for a sample Liwa farm',
k1:'Water saved this week',k1d:'vs. manual schedule',k2:'Litres saved',k2d:'≈ 118 L per palm',k3:'Root-zone salinity',k3d:'Stable, week on week',k4:'Leaks caught',k4d:'Line 2, before dawn',
ch1:'Manual week vs. smart week',ch1s:'Litres per palm per day',manual:'Manual week',smartw:'Smart week',ch2:'Root-zone salinity by zone',ch2s:'Soil EC, dS/m, last 14 days',safe:'Safe band',
alerts:'Alerts',locate:'Locate in 3D',view:'View',
a_leak_t:'Possible leak on Line 2',a_leak_b:"Flow didn't stop after the valve closed · 01:42",a_salt_t:'Zone 3: salt rising',a_salt_b:'Root-zone EC 6.8 dS/m, up 0.5 in 48 h',a_dawn_t:'Zone 4: dry at dawn',a_dawn_b:'Soil moisture 21% at 05:00, below the 25% target',
impH:'If 100 Liwa farms used Raiy',impU:'million litres of groundwater saved every year',impS:'48,600 L a week per farm × 52 weeks × 100 farms',
c1:'Raiy starts from space: find the farm in Liwa.',c2:'Real satellite view of Liwa: palms detected one by one, then the boundary and lines.',c3:'Health layer: green is healthy, amber stressed, coral salty.',c4:'The farm becomes a live 3D digital twin.',c5:'6 valves, one per line. Open V1 and V2 (Zone 1): water flows into every basin.',c6:'Smart mode spots salt rising in Zone 3.',c7:'Accept: a 20-minute leaching flush is scheduled for 02:00.',c8:'Leak alert on Line 2 — located in 3D in one tap.',c9:'Result: 31% less water this week, salinity stable.',c10:'Every drop, every palm. Thank you.'},
ar:{play:'تشغيل العرض',stop:'إيقاف',heroTitle:'كل قطرة، لكل نخلة.',heroAlt:'Raiy — Every drop, every palm.',heroSub:'ري ذكي ومتابعة للملوحة لمزارع النخيل في منطقة الظفرة.',cta:'ابحث عن مزرعتي',
n1:'البداية',n2:'الرصد',n3:'المجسّم',n4:'التحكم',n5:'الرؤى',step2:'الخطوة 2 · رصد المزرعة',q:'ليوا، الظفرة',scan:'امسح المزرعة',useLoc:'استخدم موقعي',palmsDet:'النخيل المرصود',area:'المساحة',linesL:'خطوط الري',zonesL:'المناطق',
ndvi:'طبقة صحة الغطاء النباتي',healthy:'سليمة',stressed:'إجهاد',salt:'خطر الملوحة',flowing:'تدفق',build:'ابنِ مزرعتي ثلاثية الأبعاد',scanning:'جارٍ مسح صورة القمر الصناعي…',scanned:'تم العثور على المزرعة: عُدّ النخيل ثم رُسمت الحدود والخطوط.',locSim:'الموقع (محاكاة): 23.126° شمالاً، 53.771° شرقاً',
twinEy:'مزرعة ليوا · التوأم الرقمي',twinH:'{n} نخلة · 6 صمامات، مباشرة.',hint:'اسحب للتدوير · مرّر للتكبير · انقر على نخلة',openCtl:'افتح لوحة التحكم',day:'نهار',night:'ليل',
valves:'الصمامات',openL:'مفتوحة',valveL:'صمام',valvesOpen:'الصمامات المفتوحة',clickToggle:'انقر للفتح أو الإغلاق',valvesC:'الصمامات',pumpsC:'المضخات',twinSub:'6 خطوط ري · 6 صمامات (V1–V6) · 4 مناطق',smart:'الوضع الذكي',smartSub:'الذكاء الاصطناعي يجدول الري والغسيل',zone:'المنطقة',line:'الخط',lines:'الخطوط',open:'مفتوح',closed:'مغلق',today:'اليوم',
recoEy:'الوضع الذكي · توصية',reco:'المنطقة 3: الملوحة في ارتفاع. شغّل غسيلاً للتربة لمدة 20 دقيقة الليلة عند 02:00.',accept:'قبول',edit:'تعديل',accepted:'تمت جدولة غسيل التربة: المنطقة 3، من 02:00 إلى 02:20.',editMsg:'نقل إلى 02:30؟',undo:'تراجع',
schedule:'الجدول',h24:'24 ساعة',flushL:'غسيل',mainFlow:'التدفق الرئيسي · لتر/د',waterEC:'ملوحة الماء · dS/m',idle:'متوقفة',running:'تعمل',pumpL:'المضخة',used:'المياه المستخدمة اليوم',
palm:'نخلة',litresToday:'لترات اليوم',moisture:'رطوبة التربة',salinity:'ملوحة التربة',healthS:'مؤشر الصحة',zoneValve:'صمام المنطقة',close:'إغلاق',zoneInfo:'نظرة على المنطقة',palmsN:'نخلة',avg:'المتوسط',
insEy:'الرؤى · هذا الأسبوع',insH:'الأسبوع الذكي استهلك <em>مياهاً أقل بنسبة 31%</em> — والملوحة تحت السيطرة.',sample:'بيانات تجريبية لمزرعة نموذجية في ليوا',
k1:'المياه الموفّرة هذا الأسبوع',k1d:'مقارنة بالجدول اليدوي',k2:'اللترات الموفّرة',k2d:'≈ 118 لتراً لكل نخلة',k3:'ملوحة منطقة الجذور',k3d:'مستقرة أسبوعياً',k4:'تسربات مكتشفة',k4d:'الخط 2، قبل الفجر',
ch1:'الأسبوع اليدوي مقابل الأسبوع الذكي',ch1s:'لتر لكل نخلة يومياً',manual:'أسبوع يدوي',smartw:'أسبوع ذكي',ch2:'ملوحة منطقة الجذور حسب المنطقة',ch2s:'ملوحة التربة، dS/m، آخر 14 يوماً',safe:'النطاق الآمن',
alerts:'التنبيهات',locate:'حدّده في المجسّم',view:'عرض',
a_leak_t:'تسرب محتمل في الخط 2',a_leak_b:'لم يتوقف التدفق بعد إغلاق الصمام · 01:42',a_salt_t:'المنطقة 3: الملوحة ترتفع',a_salt_b:'ملوحة الجذور 6.8 dS/m، بزيادة 0.5 خلال 48 ساعة',a_dawn_t:'المنطقة 4: جفاف عند الفجر',a_dawn_b:'رطوبة التربة 21% عند 05:00، أقل من هدف 25%',
impH:'لو استخدمت 100 مزرعة في ليوا تطبيق ري',impU:'مليون لتر من المياه الجوفية تُوفَّر كل عام',impS:'48,600 لتر أسبوعياً لكل مزرعة × 52 أسبوعاً × 100 مزرعة',
c1:'يبدأ ري من الفضاء: نحدد المزرعة في ليوا.',c2:'صورة قمر صناعي حقيقية لليوا: رصد النخيل واحدة تلو الأخرى، ثم الحدود والخطوط.',c3:'طبقة الصحة: الأخضر سليم، والكهرماني مُجهد، والمرجاني مالح.',c4:'تتحول المزرعة إلى توأم رقمي حي ثلاثي الأبعاد.',c5:'6 صمامات، صمام لكل خط. فتح V1 وV2 (المنطقة 1): يتدفق الماء إلى كل حوض.',c6:'الوضع الذكي يرصد ارتفاع الملوحة في المنطقة 3.',c7:'قبول: جدولة غسيل للتربة لمدة 20 دقيقة عند 02:00.',c8:'تنبيه تسرب في الخط 2 — تحديد موقعه في المجسّم بلمسة.',c9:'النتيجة: مياه أقل بنسبة 31% هذا الأسبوع، والملوحة مستقرة.',c10:'كل قطرة، لكل نخلة. شكراً لكم.'}
};

export type Lang = keyof typeof T;
export type Key = keyof typeof T.en;
