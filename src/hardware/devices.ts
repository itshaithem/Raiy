/* The field kit behind Raiy. Generic, off-the-shelf part types (no brands). */
export interface Device {
  id: string;
  name: { en: string; ar: string };
  role: { en: string; ar: string };
  spec: { en: string; ar: string };
  /** quantity on the demo farm; 'palms' = one per detected palm */
  qty: number | 'palms';
}

export const DEVICES: Device[] = [
  {
    id: 'controller',
    name: { en: 'Field controller', ar: 'وحدة التحكم الميدانية' },
    role: { en: 'The brain on the farm. Reads every sensor, runs the schedule and opens or closes valves when Raiy says so.', ar: 'عقل المزرعة. يقرأ كل الحساسات وينفّذ الجدول ويفتح الصمامات أو يغلقها بأمر من ري.' },
    spec: { en: 'ESP32 · Wi-Fi + LoRa · IP65 box · 20 W solar + LiFePO₄ battery · 6 relay outputs · RS-485 bus', ar: 'ESP32 · واي فاي + LoRa · صندوق IP65 · طاقة شمسية 20 واط + بطارية LiFePO₄ · 6 مخارج ريليه · ناقل RS-485' },
    qty: 1,
  },
  {
    id: 'lineValve',
    name: { en: 'Line valve (V1–V6)', ar: 'صمام الخط (V1–V6)' },
    role: { en: 'One per irrigation line. Lets water into the whole line.', ar: 'صمام لكل خط ري. يسمح بدخول الماء إلى الخط كاملاً.' },
    spec: { en: '1½" PVC solenoid valve · 24 V AC or 12 V DC latching · manual bleed · flow control', ar: 'صمام كهربائي PVC قياس 1½ بوصة · 24 فولت متردد أو 12 فولت مستمر مزدوج الثبات · تنفيس يدوي · تحكم بالتدفق' },
    qty: 6,
  },
  {
    id: 'palmValve',
    name: { en: 'Palm valve', ar: 'صمام النخلة' },
    role: { en: 'A small valve at every palm, so each tree can be watered, skipped or flushed on its own.', ar: 'صمام صغير عند كل نخلة، لريّ كل شجرة أو إيقافها أو غسل تربتها على حدة.' },
    spec: { en: '16 mm latching micro-solenoid · 12 V DC pulse (no power while holding) · bubbler ring in the basin', ar: 'صمام كهربائي صغير 16 مم مزدوج الثبات · نبضة 12 فولت (لا يستهلك طاقة أثناء الثبات) · فقاعة ري حلقية في الحوض' },
    qty: 'palms',
  },
  {
    id: 'lineNode',
    name: { en: 'Line node', ar: 'عقدة الخط' },
    role: { en: 'Sits on each line and drives all of its palm valves, so the controller needs one cable or radio link per line, not one per palm.', ar: 'توضع على كل خط وتشغّل كل صمامات نخيله، فيحتاج المتحكم وصلة واحدة لكل خط لا لكل نخلة.' },
    spec: { en: 'Sealed node · up to 128 latching outputs · RS-485 or LoRa to the controller · status LEDs', ar: 'عقدة محكمة · حتى 128 مخرجاً مزدوج الثبات · RS-485 أو LoRa إلى المتحكم · مؤشرات حالة' },
    qty: 6,
  },
  {
    id: 'pump',
    name: { en: 'Pump + speed drive', ar: 'المضخة + محرك السرعة' },
    role: { en: 'Pumps groundwater from the well. The drive matches pressure to how many valves are open.', ar: 'تضخ المياه الجوفية من البئر. ويضبط المحرك الضغط حسب عدد الصمامات المفتوحة.' },
    spec: { en: 'Borehole pump · variable-speed drive (VFD) · pressure sensor on the outlet', ar: 'مضخة بئر · محرك متغير السرعة (VFD) · حساس ضغط على المخرج' },
    qty: 1,
  },
  {
    id: 'flowMeter',
    name: { en: 'Flow meter', ar: 'عداد التدفق' },
    role: { en: 'Measures every litre on the main line. Flow after a valve closes means a leak.', ar: 'يقيس كل لتر في الخط الرئيسي. استمرار التدفق بعد إغلاق الصمام يعني وجود تسرب.' },
    spec: { en: 'Inline pulse-output meter · 0.5–60 L/min range for this farm · logs to the controller', ar: 'عداد على الخط بخرج نبضي · مدى 0.5–60 لتر/دقيقة لهذه المزرعة · يسجّل في المتحكم' },
    qty: 1,
  },
  {
    id: 'ecSensor',
    name: { en: 'Water salinity sensor', ar: 'حساس ملوحة الماء' },
    role: { en: 'Checks how salty the well water is before it reaches the palms.', ar: 'يقيس ملوحة ماء البئر قبل وصوله إلى النخيل.' },
    spec: { en: 'Inline conductivity (EC) probe · 0–10 dS/m · temperature compensated', ar: 'مجس توصيلية كهربائية على الخط · 0–10 dS/m · مع تعويض الحرارة' },
    qty: 1,
  },
  {
    id: 'soilProbe',
    name: { en: 'Soil probe', ar: 'مجس التربة' },
    role: { en: 'One per zone. Tells Raiy how wet and how salty the root zone is.', ar: 'مجس لكل منطقة. يخبر ري برطوبة منطقة الجذور وملوحتها.' },
    spec: { en: 'Moisture + soil EC at 30, 60 and 90 cm · solar-powered head · LoRa', ar: 'رطوبة + ملوحة التربة على أعماق 30 و60 و90 سم · رأس بطاقة شمسية · LoRa' },
    qty: 4,
  },
];
