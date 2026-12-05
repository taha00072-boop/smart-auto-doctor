/* Shared strings (keys) + inline bilingual helper SAD.T(en, ar) used by the views. */
(function () {
  const SAD = (window.SAD = window.SAD || {});
  SAD.T = (en, ar) => (SAD.lang === 'ar' ? ar : en);
  SAD.addStrings('en', {
    'app.name': 'Smart Auto Doctor', 'app.tagline': 'Understand your car before you fix it',
    'toast.storageFull': 'The app space on the phone is full. Save a backup and delete old recordings.',
    'common.ok': 'OK', 'common.cancel': 'Cancel', 'common.confirm': 'Confirm',
    'safety.locked.title': 'Write actions are locked', 'safety.locked.body': 'The app only reads by default. To clear codes or run tests, open Settings and turn the permission on. Every action is recorded.',
    'safety.moving.title': 'Vehicle is moving', 'safety.moving.body': 'Speed is {v} km/h. Write actions are blocked unless the vehicle is stationary. Stop the vehicle and try again.',
    'safety.chk.stationary': 'The vehicle is stationary and parked safely.', 'safety.chk.understand': 'I understand this changes data in the vehicle and will be logged.',
    'car.viewTop': 'Top', 'car.view3d': '3D tilt', 'car.viewSide': 'Side', 'car.autoRotate': 'Auto-rotate'
  });
  SAD.addStrings('ar', {
    'app.name': 'Smart Auto Doctor', 'app.tagline': 'افهم سيارتك قبل أن تصلحها',
    'toast.storageFull': 'مساحة التطبيق على الموبايل امتلت. اعمل نسخة احتياطية واحذف التسجيلات القديمة.',
    'common.ok': 'موافق', 'common.cancel': 'إلغاء', 'common.confirm': 'تأكيد',
    'safety.locked.title': 'أوامر الكتابة مقفلة', 'safety.locked.body': 'التطبيق بيقرأ بس في الأصل. عشان تمسح أكواد أو تشغّل اختبارات، افتح الإعدادات وفعّل السماح. كل عملية بتتسجل.',
    'safety.moving.title': 'السيارة متحركة', 'safety.moving.body': 'السرعة {v} كم/س. أوامر الكتابة ممنوعة إلا والسيارة واقفة. أوقف السيارة وحاول مرة أخرى.',
    'safety.chk.stationary': 'السيارة واقفة ومركونة بأمان.', 'safety.chk.understand': 'أفهم أن هذا يغيّر بيانات في السيارة وسيتم تسجيله.',
    'car.viewTop': 'علوي', 'car.view3d': 'منظور 3D', 'car.viewSide': 'جانبي', 'car.autoRotate': 'دوران تلقائي'
  });
})();
