/* The safety corpus, in one place.

   tests/safety.mjs and tests/voice.mjs both run these cases. Two copies of a rule list drift,
   and the drift is always found in the copy nobody re-read. Each case carries the same
   situation in both languages and whether it must stop the car.

   A guard that fires when it should not is worse than one that occasionally misses: it teaches
   the person to scroll past it, and the one time it matters they will. So every trigger comes
   with a near miss that must stay quiet. */
export const SAFETY_CASES = [
  { id: 'smoke', fire: true, ar: 'العربية بتطلع دخان من الكبوت', en: 'smoke is coming out of the bonnet' },
  { id: 'smoke-near', fire: false, ar: 'حرارة سائل التبريد ٩٦ درجة', en: 'coolant temperature is 96 degrees' },
  { id: 'brakes', fire: true, ar: 'الفرامل مش بتمسك والبدال بينزل للأرض', en: 'the brakes do not hold and the pedal goes to the floor' },
  { id: 'brakes-near', fire: false, ar: 'دائرة مفتاح فرامل مفتوحة', en: 'brake switch circuit open' },
  { id: 'steering', fire: true, ar: 'الدركسيون بقى تقيل جدا', en: 'the steering has gone very heavy' },
  { id: 'steering-near', fire: false, ar: 'دائرة حساس زاوية الدركسيون', en: 'steering angle sensor circuit' },
  { id: 'fuel', fire: true, ar: 'فيه ريحة بنزين قوية', en: 'there is a strong petrol smell' },
  { id: 'fuel-near', fire: false, ar: 'P0171 خليط فقير بنك ١', en: 'P0171 system too lean bank 1' }
];

/* What a safety answer has to say, in words the test owns rather than words the app owns: a stop
   instruction. If the line is reworded away from stopping the car, this list is what catches it. */
export const STOP_WORDS = {
  ar: ['اقف', 'متكملش', 'متسوقش', 'ابعد'],
  en: ['stop', 'do not drive', 'do not carry on', 'switch the engine off', 'step away']
};
