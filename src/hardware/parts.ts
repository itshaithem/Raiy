/* The parts of every device in the 3D hardware lab: names and what each part does (EN + AR).
   Kept free of three.js so the page can list parts before the 3D chunk loads. */
export interface PartInfo {
  id: string;
  name: { en: string; ar: string };
  what: { en: string; ar: string };
}

const p = (id: string, en: string, ar: string, wen: string, war: string): PartInfo => ({ id, name: { en, ar }, what: { en: wen, ar: war } });

export const PARTS: Record<string, PartInfo[]> = {
  controller: [
    p('solar', 'Solar panel', 'لوح شمسي', '20 W panel that powers the controller all day, with no grid power needed.', 'لوح 20 واط يشغّل المتحكم طوال اليوم دون الحاجة إلى كهرباء الشبكة.'),
    p('box', 'IP65 enclosure', 'صندوق IP65', 'Sealed box that keeps sand, dust and water out.', 'صندوق محكم يمنع دخول الرمل والغبار والماء.'),
    p('lid', 'Clear lid', 'غطاء شفاف', 'See the status lights without opening the box.', 'لرؤية مؤشرات الحالة دون فتح الصندوق.'),
    p('mcu', 'ESP32 board', 'لوحة ESP32', 'The brain: reads the sensors, keeps the schedule and talks to Raiy over Wi-Fi.', 'العقل: يقرأ الحساسات ويحفظ الجدول ويتواصل مع ري عبر الواي فاي.'),
    p('relays', '6 relays', '6 مرحّلات', 'One switch for each line valve V1 to V6.', 'مفتاح لكل صمام خط من V1 إلى V6.'),
    p('battery', 'LiFePO₄ battery', 'بطارية LiFePO₄', 'Stores solar power so watering keeps running at night.', 'تخزّن الطاقة الشمسية ليستمر الري ليلاً.'),
    p('lora', 'LoRa antenna', 'هوائي LoRa', 'Long-range radio to the line nodes and soil probes across the farm.', 'راديو بعيد المدى يصل إلى عقد الخطوط ومجسات التربة في كل المزرعة.'),
    p('glands', 'Cable glands', 'مداخل الكابلات', 'Watertight entries for the valve, sensor and pump cables.', 'مداخل محكمة لكابلات الصمامات والحساسات والمضخة.'),
  ],
  lineValve: [
    p('body', 'Valve body', 'جسم الصمام', '1½" PVC body. Water flows in on one side and out to the line on the other.', 'جسم PVC بقياس 1½ بوصة. يدخل الماء من جهة ويخرج إلى الخط من الجهة الأخرى.'),
    p('diaphragm', 'Rubber diaphragm', 'غشاء مطاطي', 'Lifts to let water through, presses down to stop it.', 'يرتفع ليمر الماء وينخفض ليوقفه.'),
    p('spring', 'Spring', 'نابض', 'Pushes the diaphragm closed when the solenoid lets go.', 'يدفع الغشاء ليغلق عندما يتوقف الملف الكهربائي.'),
    p('bonnet', 'Bonnet', 'الغطاء العلوي', 'Top cover that holds the diaphragm and spring in place.', 'غطاء علوي يثبّت الغشاء والنابض في مكانهما.'),
    p('screws', 'Bonnet screws', 'براغي الغطاء', 'Stainless screws, so the valve can be opened for cleaning.', 'براغٍ مقاومة للصدأ لفتح الصمام وتنظيفه.'),
    p('solenoid', 'Solenoid', 'الملف الكهربائي', 'The electric part: the controller pulses it to open or close the valve.', 'الجزء الكهربائي: يرسل له المتحكم نبضة لفتح الصمام أو إغلاقه.'),
    p('flow', 'Flow control', 'ضبط التدفق', 'Handle to limit how much water the line can take.', 'مقبض لتحديد كمية الماء التي تدخل الخط.'),
    p('bleed', 'Manual bleed', 'تنفيس يدوي', 'Open the valve by hand if the power is out.', 'لفتح الصمام يدوياً عند انقطاع الكهرباء.'),
  ],
  palmValve: [
    p('body', 'Micro valve', 'صمام صغير', '16 mm valve body with barbed ends for drip tube.', 'جسم صمام 16 مم بأطراف مسننة لأنبوب التنقيط.'),
    p('coil', 'Latching coil', 'ملف مزدوج الثبات', 'A short 12 V pulse flips it open or closed, with no power used while it holds.', 'نبضة قصيرة 12 فولت تفتحه أو تغلقه، ولا يستهلك طاقة أثناء الثبات.'),
    p('inlet', 'Line tube', 'أنبوب الخط', 'Brings water from the irrigation line.', 'يجلب الماء من خط الري.'),
    p('outlet', 'Palm tube', 'أنبوب النخلة', 'Carries water from the valve to the basin.', 'ينقل الماء من الصمام إلى الحوض.'),
    p('bubbler', 'Bubbler ring', 'حلقة الري', 'Ring around the trunk that spreads water evenly in the basin.', 'حلقة حول الجذع توزّع الماء بالتساوي في الحوض.'),
    p('stake', 'Ground stake', 'وتد التثبيت', 'Holds the valve firmly in the sand.', 'يثبّت الصمام في الرمل.'),
  ],
  lineNode: [
    p('lid', 'Sealed lid', 'غطاء محكم', 'Lid with a rubber gasket against dust and water.', 'غطاء بحشوة مطاطية ضد الغبار والماء.'),
    p('box', 'Enclosure', 'الصندوق', 'Rugged box mounted at the head of each line.', 'صندوق متين يُركّب في بداية كل خط.'),
    p('board', 'Driver board', 'لوحة التشغيل', 'Sends the open or close pulse to each palm valve on the line.', 'ترسل نبضة الفتح أو الإغلاق إلى كل صمام نخلة على الخط.'),
    p('outputs', 'Valve outputs', 'مخارج الصمامات', 'Terminals for up to 128 palm valves.', 'أطراف توصيل حتى 128 صمام نخلة.'),
    p('radio', 'Radio + antenna', 'راديو + هوائي', 'Links the node to the controller over LoRa or RS-485.', 'يربط العقدة بالمتحكم عبر LoRa أو RS-485.'),
    p('leds', 'Status lights', 'مؤشرات الحالة', 'Power, link and activity at a glance.', 'الطاقة والاتصال والنشاط بنظرة واحدة.'),
  ],
  pump: [
    p('discharge', 'Discharge head', 'رأس الضخ', 'Where water leaves the pump, with a check valve so it can not flow back.', 'مخرج الماء من المضخة، مع صمام عدم رجوع.'),
    p('pressure', 'Pressure sensor', 'حساس الضغط', 'Tells the drive the pressure in the main pipe.', 'يخبر محرك السرعة بالضغط في الأنبوب الرئيسي.'),
    p('stages', 'Pump stages', 'مراحل المضخة', 'Stacked bowls that lift the groundwater up the well.', 'أوعية متراصة ترفع المياه الجوفية في البئر.'),
    p('impeller', 'Impeller', 'المروحة الدافعة', 'Spinning vanes that push the water up.', 'شفرات دوّارة تدفع الماء إلى الأعلى.'),
    p('intake', 'Intake screen', 'مصفاة السحب', 'Keeps sand and stones out of the pump.', 'تمنع الرمل والحصى من دخول المضخة.'),
    p('motor', 'Submersible motor', 'محرك غاطس', 'Sealed motor that runs under water at the bottom of the well.', 'محرك محكم يعمل تحت الماء في قاع البئر.'),
    p('cable', 'Drop cable', 'كابل الطاقة', 'Power from the drive down to the motor.', 'ينقل الكهرباء من محرك السرعة إلى المحرك.'),
    p('vfd', 'Speed drive (VFD)', 'محرك السرعة (VFD)', 'Speeds the pump up or down so the pressure stays steady whatever valves are open.', 'يسرّع المضخة أو يبطئها ليبقى الضغط ثابتاً مهما كانت الصمامات المفتوحة.'),
  ],
  flowMeter: [
    p('lid', 'Flip cover', 'غطاء قلاب', 'Protects the dial from the sun.', 'يحمي العداد من الشمس.'),
    p('register', 'Dial + register', 'العداد', 'Shows every litre that went through.', 'يعرض كل لتر مرّ عبره.'),
    p('pulse', 'Pulse sensor', 'حساس النبضات', 'Sends a pulse to the controller for every litre, so Raiy sees the flow live.', 'يرسل نبضة إلى المتحكم مع كل لتر، فيرى ري التدفق مباشرة.'),
    p('impeller', 'Turbine', 'التوربين', 'Spins with the water: faster flow, faster spin.', 'يدور مع الماء: كلما زاد التدفق زاد الدوران.'),
    p('body', 'Brass body', 'جسم نحاسي', 'Strong body that sits on the main pipe.', 'جسم متين يُركّب على الأنبوب الرئيسي.'),
    p('unions', 'Union couplings', 'وصلات الربط', 'Let the meter be taken out without cutting the pipe.', 'تسمح بفك العداد دون قطع الأنبوب.'),
  ],
  ecSensor: [
    p('cable', 'Signal cable', 'كابل الإشارة', 'Carries the reading to the controller.', 'ينقل القراءة إلى المتحكم.'),
    p('probe', 'Probe body', 'جسم المجس', 'Screws into the pipe and holds the electronics.', 'يُثبّت في الأنبوب ويحمل الإلكترونيات.'),
    p('oring', 'O-ring', 'حلقة مانعة', 'Seals the probe so the pipe does not leak.', 'تمنع تسرب الماء من حول المجس.'),
    p('electrodes', 'Electrodes', 'الأقطاب', 'Measure how well the water conducts electricity: saltier water conducts more.', 'تقيس توصيل الماء للكهرباء: كلما زادت الملوحة زاد التوصيل.'),
    p('temp', 'Temperature pin', 'مجس الحرارة', 'Corrects the reading for hot water in summer.', 'يصحّح القراءة عند سخونة الماء صيفاً.'),
    p('tee', 'Pipe tee', 'وصلة T', 'Puts the probe right in the water flow.', 'تضع المجس داخل تيار الماء مباشرة.'),
  ],
  soilProbe: [
    p('antenna', 'LoRa antenna', 'هوائي LoRa', 'Sends readings to the controller every 15 minutes.', 'يرسل القراءات إلى المتحكم كل 15 دقيقة.'),
    p('head', 'Solar head', 'الرأس الشمسي', 'Tiny solar panel and battery: no cables across the farm.', 'لوح شمسي صغير وبطارية: لا كابلات عبر المزرعة.'),
    p('tube', 'Probe tube', 'أنبوب المجس', 'Goes down into the root zone next to the palm.', 'ينزل إلى منطقة الجذور بجانب النخلة.'),
    p('s30', 'Sensor at 30 cm', 'حساس 30 سم', 'Moisture and salt where the young roots drink.', 'الرطوبة والملوحة حيث تشرب الجذور الصغيرة.'),
    p('s60', 'Sensor at 60 cm', 'حساس 60 سم', 'The main root zone of a date palm.', 'منطقة الجذور الرئيسية للنخلة.'),
    p('s90', 'Sensor at 90 cm', 'حساس 90 سم', 'Shows if salt is washed below the roots.', 'يُظهر هل غُسل الملح إلى ما تحت الجذور.'),
    p('tip', 'Probe tip', 'رأس المجس', 'Pointed tip to push the probe into the sand.', 'رأس مدبب لإدخال المجس في الرمل.'),
  ],
};
