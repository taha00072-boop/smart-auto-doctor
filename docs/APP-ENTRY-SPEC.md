# شاشة البداية في التطبيق — اللي التطبيق بيطلبه من لوحة التراخيص

الشاشة جاهزة في التطبيق (`js/entry.js`، راوت `#/start`). اللي ناقص من ناحية السيرفر حاجتين بس،
والتطبيق بيعمل نفسه لما يلاقيهم. من غيرهم الشاشة بتقول الحقيقة وبتوجّه على واتساب، ومش بتخترع سعر ولا تجربة.

## ١) `public_config()` — قراءة عامة بدون تسجيل دخول

`POST /rest/v1/rpc/public_config` بجسم `{}` (نفس الهيدرز: `apikey`).

```json
{
  "ok": true,
  "welcome_ar": "أهلاً بيك في Smart Auto Doctor",
  "welcome_en": "Welcome",
  "trial_days": 7,
  "whatsapp": "2010xxxxxxxx",
  "support": { "whatsapp": "2010xxxxxxxx", "email": "support@example.com" },
  "plans": [
    { "id": "monthly", "ar": "شهري", "en": "Monthly", "price": 150, "currency": "EGP", "note": "" },
    { "id": "yearly", "ar": "سنوي", "en": "Yearly", "price": 1200, "currency": "EGP", "note": "شهرين مجانًا" },
    { "id": "lifetime", "ar": "مدى الحياة", "en": "Lifetime", "price": 3000, "currency": "EGP", "note": "" }
  ],
  "offers": [ { "ar": "خصم 20% لحد آخر الشهر", "en": "20% off" } ],
  "payments": [ { "id": "instapay", "ar": "إنستاباي" }, { "id": "vodafone", "ar": "فودافون كاش" }, { "id": "cash", "ar": "كاش في الورشة" } ]
}
```

- التطبيق بيخزّن الرد ٦ ساعات ويعرضه أوفلاين، وبيقول آخر تحديث إمتى.
- لو الرد مش موجود، الشاشة بتقول «الأسعار بتتحدد من لوحة التراخيص» وبتفتح واتساب، ومش بتخترع سعر.

## ٢) `public_start_trial(p_name text, p_phone text, p_device text, p_timezone text)`

`POST /rest/v1/rpc/public_start_trial` بجسم `{ "p_name": "...", "p_phone": "...", "p_device": "dev-...", "p_timezone": "Africa/Cairo" }`.

```json
{ "ok": true, "key": "SAD-XXXX-XXXX-XXXX", "expires": "2026-12-13T00:00:00Z", "trial_days": 7 }
```

- التطبيق بياخد الكود وبيحفظه زي أي تفعيل (بيتأكد منه بـ `check_license` بعد كده).
- التجربة لازم تكون `plan = 'trial'` أو `is_trial = true`، ومستوى الترخيص اللي بيرجع `trial`.
  التطبيق بيرفض أوامر الكتابة كلها في التجربة (قراءة واطلاع بس) وبيقول للعميل السبب.
- الاسم والرقم لازم يتسجلوا في جدول التراخيص عشان يظهروا في قسم «التجارب» في اللوحة.
- لو الدالة مش موجودة أو رجّعت خطأ، الشاشة بتقول «التجربة ما اشتغلتش دلوقتي» وبتوجّه للواتساب.

## ٣) ملاحظة على الإشعارات

الإشعار اللي بيتعرض في التطبيق بييجي مع `check_license` (شوف `docs/APP-NOTICE-PATCH.md`)، و«اتشاف»
بيتبعت في نفس الطلب كـ `p_seen_notice: 1`. مفيش طلب جديد ومفيش Push.
