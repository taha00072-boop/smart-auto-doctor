/* Shared strings (keys) + inline bilingual helper SAD.T(en, ar) used by the views. */
(function () {
  const SAD = (window.SAD = window.SAD || {});
  SAD.T = (en, ar) => (SAD.lang === 'ar' ? ar : en);
  SAD.addStrings('en', {
    'app.name': 'Smart Auto Doctor', 'app.tagline': 'Understand your car before you fix it',
    'toast.storageFull': 'Browser storage is full. Export a backup and delete old recordings.',
    'common.ok': 'OK', 'common.cancel': 'Cancel', 'common.confirm': 'Confirm',
    'safety.locked.title': 'Write actions are locked', 'safety.locked.body': 'The app is read-only by default. To clear codes or run tests, open Settings and enable write actions. Every write is recorded in the audit log.',
    'safety.moving.title': 'Vehicle is moving', 'safety.moving.body': 'Speed is {v} km/h. Write actions are blocked unless the vehicle is stationary. Stop the vehicle and try again.',
    'safety.chk.stationary': 'The vehicle is stationary and parked safely.', 'safety.chk.understand': 'I understand this changes data in the vehicle and will be logged.',
    'car.viewTop': 'Top', 'car.view3d': '3D tilt', 'car.viewSide': 'Side', 'car.autoRotate': 'Auto-rotate'
  });
  SAD.addStrings('ar', {
    'app.name': 'Smart Auto Doctor', 'app.tagline': 'افهم سيارتك قبل أن تصلحها',
    'toast.storageFull': 'مساحة تخزين المتصفح امتلأت. صدّر نسخة احتياطية واحذف التسجيلات القديمة.',
    'common.ok': 'موافق', 'common.cancel': 'إلغاء', 'common.confirm': 'تأكيد',
    'safety.locked.title': 'أوامر الكتابة مقفلة', 'safety.locked.body': 'التطبيق للقراءة فقط افتراضياً. لمسح الأكواد أو تشغيل الاختبارات افتح الإعدادات وفعّل أوامر الكتابة. كل أمر كتابة يُسجَّل في سجل العمليات.',
    'safety.moving.title': 'السيارة متحركة', 'safety.moving.body': 'السرعة {v} كم/س. أوامر الكتابة ممنوعة إلا والسيارة واقفة. أوقف السيارة وحاول مرة أخرى.',
    'safety.chk.stationary': 'السيارة واقفة ومركونة بأمان.', 'safety.chk.understand': 'أفهم أن هذا يغيّر بيانات في السيارة وسيتم تسجيله.',
    'car.viewTop': 'علوي', 'car.view3d': 'منظور 3D', 'car.viewSide': 'جانبي', 'car.autoRotate': 'دوران تلقائي'
  });
})();
