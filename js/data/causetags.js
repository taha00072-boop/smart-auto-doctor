/* What tells one cause from another, as data.
   Every cause in the library is tagged once against a small set of axes a driver can answer
   without instruments. The engine does not use these to decide an answer: it uses them to pick
   the one question that removes the most causes from the list, and to stop asking when a
   question would not remove anything.

   'na' means the axis does not separate this cause: it is treated as present in every branch,
   so a question never eliminates it by accident. Nothing here names a cause; it only says what
   each cause looks like from the driver's seat. */
(function () {
  const SAD = window.SAD;
  if (!SAD) return;

  /* the questions, in workshop language, each with the answers as chips */
  const AXES = [
    { id: 'motion', q: { en: 'When exactly does it happen?', ar: 'بيحصل امتى بالظبط؟' },
      opts: [['idle', 'وانا واقف'], ['drive', 'وانا ماشي'], ['speed', 'على سرعة ثابتة'], ['both', 'في الحالتين']] },
    { id: 'temp', q: { en: 'Cold or hot?', ar: 'بارد ولا سخن؟' },
      opts: [['cold', 'وهو بارد'], ['hot', 'بعد ما يسخن'], ['both', 'في الحالتين']] },
    { id: 'load', q: { en: 'Does it get worse when you press the accelerator?', ar: 'بيزيد لما تدوس بنزين؟' },
      opts: [['yes', 'أيوه بيزيد'], ['no', 'لأ، مش بيزيد']] },
    { id: 'rhythm', q: { en: 'Steady, or comes and goes?', ar: 'ثابت ولا بييجي ويروح؟' },
      opts: [['steady', 'ثابت'], ['intermittent', 'بييجي ويروح']] },
    { id: 'noise', q: { en: 'Is there a sound with it?', ar: 'فيه صوت معاه؟' },
      opts: [['yes', 'فيه صوت'], ['no', 'مفيش صوت']] },
    { id: 'smoke', q: { en: 'Any smoke or a smell?', ar: 'فيه دخان أو ريحة؟' },
      opts: [['yes', 'فيه دخان أو ريحة'], ['no', 'مفيش']] },
    { id: 'loss', q: { en: 'Is anything going down: water, oil, fuel?', ar: 'فيه حاجة بتنقص: مياه، زيت، بنزين؟' },
      opts: [['coolant', 'المياه بتنقص'], ['oil', 'الزيت بينقص'], ['fuel', 'البنزين بيقل بسرعة'], ['none', 'مفيش حاجة بتنقص']] },
    { id: 'prior', q: { en: 'Did anything happen before it started?', ar: 'حصل حاجة قبل ما يبدأ؟' },
      opts: [['service', 'كان لسه في صيانة'], ['refuel', 'كان لسه بيفوّل'], ['wash', 'كان لسه بيتغسل'], ['none', 'مفيش حاجة']] },
    { id: 'starts', q: { en: 'Does the car start normally?', ar: 'العربية بتدور عادي؟' },
      opts: [['no', 'لأ، بتتعب في الدوارة'], ['yes', 'أيوه بتدور عادي']] },
    { id: 'electrical', q: { en: 'Any electrical sign: weak lights, slow crank, a lamp?', ar: 'فيه حاجة كهربا: أنوار بتضعف، مارش بيلف ببطء، لمبة منورة؟' },
      opts: [['yes', 'أيوه فيه'], ['no', 'لأ مفيش']] },
    { id: 'stalls', q: { en: 'Does it cut out on its own?', ar: 'بتبطل لوحدها؟' },
      opts: [['yes', 'أيوه بتقطع'], ['no', 'لأ، مش بتقطع']] }
  ];

  /* cause id -> tags, in AXES order: motion, temp, load, rhythm, noise, smoke, loss, prior, starts, electrical */
  const T = {
    vacuum: ['idle', 'both', 'no', 'steady', 'na', 'no', 'none', 'service', 'yes', 'no', 'no'],
    maf_dirty: ['both', 'both', 'yes', 'steady', 'no', 'no', 'none', 'service', 'yes', 'no', 'no'],
    fuel_press: ['drive', 'hot', 'yes', 'steady', 'no', 'na', 'na', 'na', 'yes', 'no', 'yes'],
    inj_dirty: ['idle', 'both', 'yes', 'intermittent', 'na', 'yes', 'na', 'na', 'yes', 'no', 'yes'],
    o2_up: ['both', 'both', 'na', 'steady', 'no', 'na', 'none', 'na', 'yes', 'no', 'no'],
    o2_down: ['both', 'both', 'na', 'steady', 'no', 'na', 'none', 'na', 'yes', 'na', 'no'],
    exh_leak: ['both', 'cold', 'na', 'steady', 'yes', 'na', 'none', 'service', 'yes', 'no', 'no'],
    cat: ['drive', 'hot', 'yes', 'steady', 'no', 'na', 'none', 'na', 'yes', 'no', 'no'],
    plug: ['both', 'cold', 'yes', 'intermittent', 'no', 'na', 'none', 'service', 'yes', 'no', 'yes'],
    coil: ['both', 'hot', 'yes', 'intermittent', 'no', 'na', 'none', 'na', 'yes', 'no', 'yes'],
    compression: ['both', 'both', 'yes', 'steady', 'na', 'yes', 'oil', 'na', 'yes', 'no', 'yes'],
    egr: ['idle', 'both', 'no', 'intermittent', 'na', 'na', 'none', 'na', 'yes', 'no', 'yes'],
    thermo: ['drive', 'cold', 'no', 'steady', 'na', 'no', 'coolant', 'na', 'yes', 'no', 'no'],
    ect: ['both', 'na', 'na', 'intermittent', 'na', 'na', 'coolant', 'na', 'yes', 'yes', 'no'],
    coolant: ['idle', 'hot', 'no', 'steady', 'na', 'yes', 'coolant', 'na', 'yes', 'no', 'no'],
    fan: ['idle', 'hot', 'no', 'intermittent', 'yes', 'na', 'coolant', 'na', 'yes', 'na', 'no'],
    wiring: ['both', 'na', 'na', 'intermittent', 'na', 'na', 'none', 'service', 'na', 'yes', 'yes'],
    iat: ['both', 'cold', 'na', 'steady', 'na', 'na', 'none', 'na', 'yes', 'na', 'no'],
    map: ['idle', 'both', 'yes', 'steady', 'na', 'na', 'none', 'na', 'yes', 'no', 'yes'],
    tps: ['idle', 'both', 'yes', 'steady', 'na', 'na', 'none', 'service', 'yes', 'no', 'yes'],
    crank: ['both', 'both', 'na', 'intermittent', 'na', 'na', 'none', 'na', 'no', 'na', 'yes'],
    cam: ['both', 'both', 'na', 'intermittent', 'na', 'na', 'none', 'na', 'no', 'na', 'yes'],
    knock: ['drive', 'hot', 'yes', 'intermittent', 'yes', 'na', 'none', 'na', 'yes', 'no', 'no'],
    alt: ['both', 'both', 'na', 'steady', 'na', 'na', 'none', 'na', 'yes', 'yes', 'no'],
    batt: ['both', 'cold', 'na', 'steady', 'na', 'na', 'none', 'na', 'no', 'yes', 'no'],
    terminal: ['both', 'na', 'na', 'intermittent', 'na', 'na', 'none', 'na', 'no', 'yes', 'yes'],
    cap: ['both', 'both', 'na', 'intermittent', 'na', 'yes', 'na', 'refuel', 'yes', 'no', 'no'],
    evap: ['both', 'both', 'na', 'intermittent', 'na', 'yes', 'na', 'refuel', 'yes', 'no', 'no'],
    tcc: ['drive', 'hot', 'yes', 'intermittent', 'na', 'na', 'none', 'na', 'yes', 'no', 'no'],
    atf: ['drive', 'hot', 'yes', 'steady', 'na', 'na', 'na', 'service', 'yes', 'no', 'no'],
    shift_sol: ['drive', 'hot', 'yes', 'intermittent', 'na', 'na', 'none', 'na', 'yes', 'no', 'yes'],
    vss: ['drive', 'both', 'na', 'intermittent', 'na', 'na', 'none', 'na', 'yes', 'yes', 'yes'],
    wheel_sens: ['drive', 'both', 'na', 'intermittent', 'na', 'na', 'none', 'na', 'yes', 'yes', 'no'],
    tone_ring: ['drive', 'both', 'na', 'intermittent', 'yes', 'na', 'none', 'na', 'yes', 'na', 'no'],
    abs_pump: ['both', 'both', 'na', 'intermittent', 'yes', 'na', 'none', 'na', 'yes', 'yes', 'no'],
    airbag_conn: ['both', 'both', 'na', 'intermittent', 'na', 'na', 'none', 'service', 'yes', 'yes', 'no'],
    airbag_unit: ['both', 'both', 'na', 'steady', 'na', 'na', 'none', 'na', 'yes', 'yes', 'no'],
    steer_sens: ['drive', 'both', 'na', 'intermittent', 'na', 'na', 'none', 'na', 'yes', 'yes', 'no'],
    eps_motor: ['drive', 'both', 'na', 'intermittent', 'na', 'na', 'none', 'na', 'yes', 'yes', 'yes'],
    hvac_act: ['both', 'both', 'na', 'intermittent', 'yes', 'na', 'none', 'na', 'yes', 'na', 'no'],
    tpms_batt: ['drive', 'both', 'na', 'steady', 'na', 'na', 'none', 'na', 'yes', 'yes', 'no'],
    tyre_low: ['drive', 'both', 'na', 'steady', 'no', 'na', 'na', 'na', 'yes', 'na', 'no'],
    hv_insul: ['both', 'both', 'na', 'steady', 'na', 'na', 'none', 'na', 'yes', 'yes', 'no'],
    hv_cells: ['both', 'hot', 'yes', 'steady', 'na', 'na', 'none', 'na', 'yes', 'yes', 'yes'],
    hv_cool: ['both', 'hot', 'yes', 'steady', 'na', 'na', 'coolant', 'na', 'yes', 'na', 'no'],
    dcdc: ['both', 'both', 'na', 'steady', 'na', 'na', 'none', 'na', 'yes', 'yes', 'yes'],
    can: ['both', 'both', 'na', 'intermittent', 'na', 'na', 'none', 'service', 'na', 'yes', 'yes'],
    mod_pwr: ['both', 'both', 'na', 'steady', 'na', 'na', 'none', 'na', 'no', 'yes', 'yes'],
    ecu: ['na', 'na', 'na', 'na', 'na', 'na', 'none', 'na', 'na', 'na', 'yes'],
    brake_sw: ['drive', 'both', 'na', 'intermittent', 'na', 'na', 'none', 'na', 'yes', 'yes', 'no'],
    idle:        ['idle', 'both', 'no', 'steady', 'na', 'na', 'na', 'service', 'yes', 'no', 'yes']
  };

  SAD.causeTags = { AXES: AXES, T: T };
})();
