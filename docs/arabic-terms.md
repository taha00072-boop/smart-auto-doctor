# Arabic terms — reference for the code library

This file is the single source of the Arabic wording used in the fault-code library. Every term below is the one
and only Arabic for that English term: the same word is never rendered two different ways in two codes.

## How it is used

- `js/data/dtc2.js` is generated with these terms: the part name is built from them, and the fault half of every line
  comes from the fixed fault-phrase table below, so every «Circuit Low» in the library reads the same.
- The 108 hand-written codes in `js/data/dtc.js` are not touched by this table; they keep their own full Arabic.
- Severity, systems, causes and weights do not come from here. This file is wording only.

## How to add a term

1. Find the English word exactly as the published code description spells it (singular, lower case).
2. Add one line to the table: English, then the single Arabic term you will use everywhere.
3. Use the construct form for nouns (حساس، بلف، طلمبة), the adjective form for modifiers (أمامي، عالي، متقطع).
4. Do not add a second Arabic for a word that is already in the table. If the existing one is wrong, change it here
   and regenerate, so every code changes together.
5. If a word has no honest Arabic term, do not invent one: leave it out of the table and the whole part name stays in
   its published English form.

## Fault phrases (the Arabic half of every line)

| English fault | Arabic |
|---|---|
| above threshold | أعلى من الحد |
| below threshold | أقل من الحد |
| circuit | دايرة |
| circuit high | إشارة عالية في الدايرة |
| circuit intermittent | الدايرة بتفصل وتشتغل |
| circuit intermittent/erratic | الدايرة بتفصل وتشتغل |
| circuit low | إشارة واطية في الدايرة |
| circuit malfunction | عطل في الدايرة |
| circuit open | الدايرة مفتوحة |
| circuit range/performance | قراية الدايرة برّه المدى |
| circuit short to battery | قصر في الدايرة مع البطارية |
| circuit short to ground | قصر في الدايرة مع الأرضي |
| circuit short to power | قصر في الدايرة مع التغذية |
| circuit/open | الدايرة مفتوحة |
| closed | مقفول |
| correlation | عدم تطابق |
| deployment control | دايرة التفجير |
| efficiency below threshold | كفاءة أقل من الحد |
| exceeded learning limit | تعدّى حد التعلّم |
| malfunction | عطل |
| not learned | لسه ما اتعلمش |
| open | مفتوح |
| performance | أداء غير طبيعي |
| range/performance | برّه المدى |
| sensor circuit | دايرة حساس |
| stuck closed | عالق مقفول |
| stuck off | عالق على وضع الإيقاف |
| stuck on | عالق على وضع التشغيل |
| stuck open | عالق مفتوح |
| too high | أعلى من اللازم |
| too low | أقل من اللازم |

## Terms (parts, systems and modifiers)

| English | Arabic |
|---|---|
| 4wd | دفع رباعي |
| 4wd/awd | دفع رباعي |
| a/c | تكييف |
| abs | ABS |
| absolute | مطلق |
| ac | تكييف |
| accelerate | تسريع |
| acceleration | تسارع |
| accelerator | بنزين |
| accelerator pedal | بدال بنزين |
| access | وصول |
| accessory | إضافي |
| accumulator | مركم |
| activated | مفعّل |
| activation | تفعيل |
| active | شغّال |
| activity | نشاط |
| actuation | تشغيل |
| actuator | مشغّل |
| actuator motor | موتور مشغّل |
| adaptive | تكيّفي |
| additive | إضافة |
| advanced | متقدم |
| aerodynamic | إيروديناميك |
| aftertreatment | معالجة لاحقة |
| air | هوا |
| air flow | تدفق هوا |
| airbag | وسادة هوائية |
| alert | إنذار |
| alive | حياة |
| all | كل |
| alternative | بديل |
| alternator | دينامو |
| ambient | محيط |
| amplifier | أمبليفاير |
| and | و |
| angle | زاوية |
| antenna | إريال |
| anti-lock | مانع قفل |
| anticipate | توقّع |
| applied | مطبّق |
| arm | ذراع |
| assist | مساعد |
| assisted | بمساعدة |
| at | في |
| audible | صوتي |
| audio | صوت |
| auto | أوتوماتيك |
| automated | أوتوماتيك |
| automatic | أوتوماتيك |
| auxiliary | مساعد |
| axle | محور |
| backup | احتياطي |
| balance | توازن |
| balancing | موازنة |
| bank | بنك |
| barometric | ضغط جوي |
| battery | بطارية |
| bearing | رولمان |
| below | أقل من |
| belt | حزام |
| biased/stuck | متحيّز/عالق |
| blending | خلط |
| blower | بلور |
| board | بورد |
| body | هيكل |
| bolster | وسادة |
| boost | بوست |
| boost pressure | ضغط البوست |
| booster | بوستر |
| brake | فرامل |
| brake pedal | بدال فرامل |
| bscm | BSCM |
| btsi | BTSI |
| buckle | كلبس حزام |
| bus | باص |
| bypass | بايباس |
| calculation | حساب |
| calibration | معايرة |
| cam/rotor/injector | كامة/روتور/بخاخ |
| camera | كاميرا |
| camshaft | عمود كامات |
| can | CAN |
| cancel | إلغاء |
| canister | كانستر |
| case | علبة |
| catalyst | كاتاليزر |
| cell | خلية |
| center | وسط |
| chamber | غرفة |
| channel | قناة |
| charge | شحن |
| charger | شاحن |
| charging | شحن |
| chassis | شاسيه |
| check | فحص |
| checksum | تشيك سام |
| classification | تصنيف |
| cleaning | تنظيف |
| cluster | تابلوه |
| clutch | كلتش |
| clutch pedal | بدال كلتش |
| coast | سير حر |
| coil | كويل |
| cold | بارد |
| collapsible | قابل للانطواء |
| column | عمود |
| combustion | احتراق |
| comfort | رفاهية |
| communication | اتصال |
| compass | بوصلة |
| complete | كامل |
| component | مكوّن |
| composition | تركيب |
| compressor | كمبروسر |
| computer | كمبيوتر |
| condenser | مكثّف |
| condition | حالة |
| conditioning | تهيئة |
| configuration | إعدادات |
| connection | توصيل |
| connector | فيشة |
| contactor | كونتاكتور |
| contribution | مساهمة |
| control | تحكم |
| control module | وحدة تحكم |
| controller | كنترولر |
| controller area network | شبكة CAN |
| controls | تحكم |
| convenience | رفاهية |
| conversion | تحويل |
| converter | محوّل |
| coolant | سائل تبريد |
| cooler | مبرد |
| cooling | تبريد |
| coupler | كابلر |
| crank | دوارة |
| crankcase | كرنك كيس |
| cranking | دوارة |
| crankshaft | عمود مرفق |
| critical | حرج |
| cruise | كروز |
| current | تيار |
| curtain | ستارة |
| cut | قطع |
| cutoff | قطع |
| cycling | تكرار |
| cylinder | أسطوانة |
| cylinder misfire | ميسفاير أسطوانة |
| dam | سدّ |
| damper | مساعد |
| data | بيانات |
| data bus | باص بيانات |
| date/time | تاريخ/وقت |
| dc | DC |
| dc/dc | DC/DC |
| de-energized | مفصول |
| decrease | نقص |
| delayed | متأخر |
| delivered | واصل |
| delivery | تسليم |
| deployed | مفرّغ |
| deployment | تفجير |
| detected | مرصود |
| detection | كشف |
| deteriorated | متدهور |
| deterioration | تدهور |
| device | جهاز |
| diagnostic | تشخيص |
| diameter | قطر |
| diesel | ديزل |
| differential | ترس تفاضلي |
| digital | ديجيتال |
| direct | مباشر |
| direction | اتجاه |
| disable | تعطيل |
| disabled | مقفول |
| disc | قرص |
| discharge | تفريغ |
| discharging | تفريغ |
| disconnect | فصل |
| disconnected | مفصول |
| disengaged | مفصول |
| display | شاشة |
| distance | مسافة |
| distribution | توزيع |
| door | باب |
| down | أقل |
| downshift | نقل لأسفل |
| drive | دفع |
| driveline | خط حركة |
| driver | سواق |
| driving | سواقة |
| dynamics | ديناميكا |
| early | مبكر |
| ebbc | EBBC |
| ecm | ECM |
| economy | اقتصادية |
| eeprom | EEPROM |
| efficiency | كفاءة |
| effort | مجهود |
| egr | EGR |
| electric | كهربائي |
| electrical | كهربائي |
| electronic | إلكتروني |
| electronics | إلكترونيات |
| element | عنصر |
| emission | انبعاثات |
| emissions | انبعاثات |
| enable | تمكين |
| enabled | مفعّل |
| energy | طاقة |
| engage | تعشيق |
| engaged | معشّق |
| engagement | تعشيق |
| engine | محرك |
| engine coolant | سائل تبريد المحرك |
| engine speed | سرعة محرك |
| enter | دخول |
| entertainment | ترفيه |
| entrapment | انحشار |
| erratic | غير منتظم |
| error | خطأ |
| ev | كهربا |
| evap | تبخير |
| evaporative emission | أبخرة الوقود |
| evaporator | مبخّر |
| exceeded | تعدّى |
| excessive | زائد |
| exchanger | مبادل |
| exhaust | عادم |
| expansion | تمدد |
| expected | المتوقع |
| external | خارجي |
| failed | فشل |
| failure | فشل |
| fan | مروحة |
| fast | سريع |
| fault | عطل |
| feature | خاصية |
| feedback | تغذية راجعة |
| few | قليل |
| fill | تموين |
| filter | فلتر |
| first | أول |
| flow | تدفق |
| fluid | سائل |
| folding | قابل للطي |
| for | لـ |
| forced | مجبور |
| forward | أمامي |
| four | أربعة |
| four-wheel | رباعي الدفع |
| fourth | رابع |
| frequency | تردد |
| frequent | متكرر |
| fresh | جديد |
| friction | احتكاك |
| from | من |
| front | أمامي |
| frontal | أمامي |
| fuel | وقود |
| fuel cap | غطا تانك |
| fuel level | مستوى الوقود |
| fuel rail pressure | ضغط مسطرة الوقود |
| fuel tank | تانك الوقود |
| fueling | تموين |
| function | وظيفة |
| fuse | فيوز |
| gas | غاز |
| gate | بوابة |
| gateway | جيت واي |
| gear | غيار |
| generator | مولّد |
| generic | عام |
| global | عالمي |
| glow | توهج |
| glow plug | بوجيه توهج |
| grille | شبكة |
| gross | إجمالي |
| ground | أرضي |
| half | نصف |
| haptic | اهتزاز |
| hardware | هاردوير |
| harness | ضفيرة |
| head | رأس |
| headlamp | كشاف |
| heat | حرارة |
| heated | بسخان |
| heated oxygen sensor | حساس أكسجين بسخان |
| heater | سخان |
| high | عالي |
| high speed | عالي السرعة |
| higher | أعلى |
| ho2s | أكسجين بسخان |
| horn | كلاكس |
| hose | خرطوم |
| hot | سخن |
| hub | صرة |
| humidity | رطوبة |
| hvac | تكييف |
| hybrid | هجين |
| hybrid/ev | هجين/كهربا |
| hydraulic | هيدروليكي |
| idle | سلانسيه |
| idle air control | تحكم هوا السلانسيه |
| idle control | تحكم سلانسيه |
| ignition | إشعال |
| ignition/distributor | إشعال/موزّع |
| illumination | إضاءة |
| image | صورة |
| immobilizer | إيموبليزر |
| impact | اصطدام |
| in | في |
| inactive | مقفول |
| incompatibility | عدم توافق |
| incompatible | غير متوافق |
| incorrect | غير صحيح |
| increase | زيادة |
| indicator | مؤشر |
| inductive | حثّي |
| inflatable | قابل للانتفاخ |
| information | معلومات |
| inhibit | منع |
| injection | حقن |
| injector | بخاخ |
| injector driver | درايفر بخاخ |
| inlet | مدخل |
| inner | داخلي |
| input | دخل |
| input shaft | عمود دخل |
| installed | مركّب |
| instrument | تابلوه |
| insufficient | غير كافي |
| intake | سحب |
| intake air | هوا السحب |
| intake manifold | مانيفولد السحب |
| integration | تكامل |
| interface | واجهة |
| interior | داخلي |
| interlock | قفل أماني |
| intermediate | وسيط |
| intermediate shaft | عمود وسيط |
| intermittent | متقطع |
| internal | داخلي |
| internal temperature | حرارة داخلية |
| invalid | غير صالحة |
| inverter | إنفرتر |
| ion | أيون |
| ipc | IPC |
| isolation | عزل |
| kam | KAM |
| keep | حفظ |
| key | مفتاح |
| knee | ركبة |
| knock | طرق |
| lamp | لمبة |
| large | كبير |
| late | متأخر |
| lateral | جانبي |
| leak | تسريب |
| leakage | تسريب |
| leaking | بيسرّب |
| lean | فقير |
| learn | تعلّم |
| learned | اتعلم |
| learning | تعلّم |
| left | شمال |
| level | مستوى |
| leveling | تسوية |
| lever | ذراع |
| lidar | ليدار |
| light | لمبة |
| lighting | إضاءة |
| limit | حد |
| limited | محدود |
| limiter | محدّد |
| line | خط |
| line pressure | ضغط الخط |
| lining | تيل |
| link | رابط |
| load | حمل |
| localization | تحديد موقع |
| lock | قفل |
| lock-up | لوك أب |
| lock/safety | قفل/أمان |
| long | طويل |
| longitudinal | طولي |
| loop | لوب |
| loss | فقد |
| lost | فقد |
| low | واطي |
| low speed | واطي السرعة |
| lower | سفلي |
| main | رئيسي |
| maintenance | صيانة |
| management | إدارة |
| manifold | مانيفولد |
| manual | مانيوال |
| many | كثير |
| map | خريطة |
| map/maf | MAP/MAF |
| mapping | خرائط |
| mass | كتلة |
| mass air flow | تدفق هوا |
| master | ماستر |
| matter | مادة |
| max | أقصى |
| measurement | قياس |
| mechanical | ميكانيكي |
| medium | متوسط |
| medium speed | متوسط السرعة |
| memory | ذاكرة |
| metering | قياس |
| mil | لمبة أعطال |
| min | أدنى |
| minimum/maximum | أدنى/أقصى |
| mirror | مرايا |
| misfire | ميسفاير |
| misfire detected | ميسفاير مرصود |
| missing | ناقص |
| mode | وضع |
| module | وحدة |
| monitor | مراقبة |
| monitoring | مراقبة |
| motion | حركة |
| motor | موتور |
| mount | قاعدة |
| moveable | متحرك |
| multi-axis | متعدد المحاور |
| multi-function | متعدد الوظائف |
| multiple | متعدد |
| navigation | ملاحة |
| negative | سالب |
| neutral | حياد |
| nh3 | NH3 |
| night | ليل |
| no | لا |
| non-volatile | غير متطاير |
| not | مش |
| nox | NOx |
| nvram | NVRAM |
| o2 | أكسجين |
| o2 sensor | حساس أكسجين |
| object | جسم |
| obstacle | عائق |
| occupant | راكب |
| odometer | عداد |
| of |  |
| off | إيقاف |
| offset | إزاحة |
| oil | زيت |
| oil level | مستوى الزيت |
| oil pressure | ضغط الزيت |
| on | تشغيل |
| only | فقط |
| operation | تشغيل |
| options | اختيارات |
| or | أو |
| orifice | فتحة |
| out | خارج |
| outer | خارجي |
| outlet | مخرج |
| output | خرج |
| output shaft | عمود خرج |
| over | فوق |
| over-advanced | متقدم زيادة |
| over-retarded | متأخر زيادة |
| overboost | بوست زائد |
| overspeed | تجاوز سرعة |
| overtemperature | حرارة زايدة |
| oxygen sensor | حساس أكسجين |
| ozone | أوزون |
| pack | باك |
| panel | لوحة |
| park | بارك |
| parking | ركن |
| particulate | جزيئات |
| particulate filter | فلتر جزيئات |
| passenger | راكب |
| passive | ساكن |
| pawl | لسان |
| pcm | PCM |
| pcv | PCV |
| pedal | بدال |
| pedestrian | مشاة |
| period | فترة |
| personal | شخصي |
| phase | فاز |
| pilot | بايلوت |
| piston | بستم |
| planetary | كوكبي |
| player/changer | مشغّل/تغيير |
| plug | بوجيه |
| port | منفذ |
| position | وضع |
| position sensor | حساس وضع |
| positioning | تحديد موقع |
| positive | موجب |
| power | قدرة |
| powertrain | منظومة دفع |
| pre-tensioner | شدّاد حزام |
| precharge | شحن مسبق |
| present | موجود |
| pressure | ضغط |
| pretensioner | شدّاد حزام |
| primary | أساسي |
| prndl | PRNDL |
| problem | مشكلة |
| processing | معالجة |
| processor | معالج |
| producing | إنتاج |
| profile | بروفايل |
| programmed | مبرمج |
| propulsion | دفع |
| protocol | بروتوكول |
| proximity | قرب |
| pto | PTO |
| pulses | نبضات |
| pump | طلمبة |
| pump motor | موتور طلمبة |
| purge | تبخير |
| purge control | تحكم التبخير |
| purge valve | بلف تبخير |
| purpose | غرض |
| push-pull | دفع-سحب |
| pwm | PWM |
| quality | جودة |
| quantity | كمية |
| radar | رادار |
| radiator | رادياتير |
| radio | راديو |
| rail | مسطرة |
| rain | مطر |
| ram | RAM |
| random | عشوائي |
| random/multiple cylinder misfire | ميسفاير عشوائي في أكتر من أسطوانة |
| range | مدى |
| rate | معدل |
| ratio | نسبة |
| rationality | منطقية |
| read | قراية |
| rear | خلفي |
| recall | استدعاء |
| received | وصلت |
| receiver | مستقبل |
| recirculation | تدوير |
| recline | إرجاع |
| recognition | تعرّف |
| reductant | مادة مختزلة |
| reduction | تقليل |
| reference | مرجعي |
| refrigerant | فريون |
| refueling | تموين |
| regeneration | تجديد |
| regulating | تنظيم |
| regulator | منظّم |
| relay | كتاوت |
| release | تحرير |
| relief | تنفيس |
| remote | ريموت |
| replace | تغيير |
| replacement | تغيير |
| request | طلب |
| requested | مطلوب |
| reservoir | خزان |
| resistance | مقاومة |
| resolution | دقة |
| response | استجابة |
| restart | إعادة تشغيل |
| restraint | حزام أمان |
| restraints | أحزمة أمان |
| restricted | مخنوق |
| restriction | خنق |
| resume | استئناف |
| retarded | متأخر |
| reverse | رجوع |
| revolutions | لفات |
| rich | غني |
| right | يمين |
| road | طريق |
| rocker | روكر |
| roll | انقلاب |
| rom | ROM |
| roof | سقف |
| rotation | دوران |
| rough | خشن |
| row | صف |
| rpm | RPM |
| runner | مجري |
| running | شغّال |
| safety | أمان |
| scr | SCR |
| seat | كرسي |
| second | ثاني |
| secondary | ثانوي |
| security | أمان |
| select | اختيار |
| sense | استشعار |
| sensing | استشعار |
| sensor | حساس |
| sensor reference voltage | جهد مرجعي للحساسات |
| sensor/switch | حساس/مفتاح |
| separation | فصل |
| serial | سيريال |
| service | خدمة |
| service/park | خدمة/بارك |
| servo | سيرفو |
| set | مجموعة |
| shaft | عمود |
| shift | نقل |
| shift fork | شوكة نقل |
| short | قصير |
| short term | قصير المدى |
| shorted | مقصور |
| shutdown | إطفاء |
| shutoff | قطع |
| shutter | شيش |
| side | جانبي |
| signal | إشارة |
| signals | إشارة |
| single | واحد |
| slip | انزلاق |
| slippage | انزلاق |
| slipping | انزلاق |
| slow | بطيء |
| small | صغير |
| software | سوفتوير |
| solenoid | سولينويد |
| solenoid valve | بلف سولينويد |
| sound | صوت |
| speaker | سماعة |
| special | خاص |
| specified | محدّد |
| speech | كلام |
| speed | سرعة |
| speed control | تحكم سرعة |
| spring | سوستة |
| squib | شعلة |
| stability | ثبات |
| stabilization | ثبات |
| stable | مستقر |
| stage | مرحلة |
| stalled | متوقف |
| start | تشغيل |
| starter | مارش |
| starter motor | مارش |
| startup | بدء تشغيل |
| state | حالة |
| status | حالة |
| steering | دركسيون |
| steering angle | زاوية دركسيون |
| step | خطوة |
| stop | إيقاف |
| stop-start | ستوب-ستارت |
| strut | مساعد |
| stuck | عالق |
| stuck/stalled | عالق/متوقف |
| subscription | اشتراك |
| sum | مجموع |
| sunroof | فتحة سقف |
| supercharger | سوبرشارجر |
| supply | تغذية |
| suspension | تعليق |
| swapped | متبدّل |
| switch | مفتاح |
| switching | تبديل |
| synchronization | تزامن |
| system | منظومة |
| tachograph | تاكوجراف |
| tamper | عبث |
| tank | تانك |
| tcm | TCM |
| tcs | TCS |
| telematic | تليماتكس |
| telephone | تليفون |
| television | تليفزيون |
| temperature | حرارة |
| tension | شد |
| tensioner | شدّاد |
| terminal | طرف |
| terrain | تضاريس |
| than | من |
| the |  |
| thermal | حرارة |
| thermostat | ترموستات |
| third | ثالث |
| threshold | حد |
| throttle | خنق |
| throttle body | جسم خنق |
| throttle position | وضع الخنق |
| time | وقت |
| timer | مؤقت |
| timing | توقيت |
| tire | كاوتش |
| to | لـ |
| tone | نغمة |
| too | أكثر |
| top | أعلى |
| torque | عزم |
| torque converter | محوّل عزم |
| track | مسار |
| traction | جر |
| trailer | مقطورة |
| transceiver | ترانسييفر |
| transfer | نقل |
| transmission | فتيس |
| transmission fluid | زيت الفتيس |
| travel | مشوار |
| trim | تريم |
| tuning | ضبط |
| turbine | توربين |
| turbocharger | تيربو |
| turbocharger/supercharger | تيربو/سوبرشارجر |
| unable | مش قادر |
| unauthorized | غير مصرّح |
| under | تحت |
| underboost | بوست ناقص |
| underspeed | سرعة أقل |
| unit | وحدة |
| unlock | فك |
| unstable | غير مستقر |
| up | أعلى |
| upper | علوي |
| upshift | نقل لأعلى |
| upshift/skip | نقل لأعلى/تخطي |
| v2x | V2X |
| vacuum | فاكيوم |
| valve | بلف |
| valve body | جسم بلف |
| valves | بلف |
| vapor | بخار |
| variable | متغيّر |
| variation | تغيّر |
| vehicle | عربية |
| vehicle speed | سرعة عربية |
| vent | تنفيس |
| vent valve | بلف تنفيس |
| ventilation | تهوية |
| vertical | رأسي |
| very | جداً |
| vibration | اهتزاز |
| vin | VIN |
| vision | رؤية |
| volt | فولت |
| voltage | جهد |
| volume | حجم |
| vss | VSS |
| wake-up | إيقاظ |
| washer | غسيل |
| waste gate | ويستجيت |
| wastegate | ويستجيت |
| wear | تآكل |
| wheel | عجلة |
| wheel speed | سرعة عجلة |
| window | شباك |
| windshield | زجاج أمامي |
| wiper | مساحة |
| wire | سلك |
| wireless | لاسلكي |
| wiring | توصيلات |
| with | مع |
| yaw | انحراف |
| yaw rate | معدل انحراف |
