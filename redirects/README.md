# إعدادات التحويل 301 من المواقع القديمة

## Netlify

ضع الملف `redirects/netlify/_redirects` في جذر مشروع Netlify القديم، أو انسخ السطر التالي إلى ملف `_redirects` الموجود في مجلد النشر:

```text
/*  https://ahmedharb.com/:splat  301!
```

هذا يحوّل الصفحة الرئيسية وكل المسارات القديمة إلى المسار المطابق على `ahmedharb.com`. تحتفظ Netlify بمعاملات الاستعلام مثل UTM تلقائيًا. يجب نشر التغيير على موقع Netlify القديم ثم اختبار كود HTTP قبل إيقافه.

إذا كان الموقع القديم يحتوي على مسارات لا تريد نقلها، ضع قواعدها المحددة قبل قاعدة wildcard. مثال:

```text
/old-booking  https://ahmedharb.com/#booking  301!
/*            https://ahmedharb.com/:splat  301!
```

## GitHub Pages

GitHub Pages لا يشغّل `.htaccess` ولا يوفّر قواعد خادم 301 داخل المستودع. للحصول على 301 حقيقي من نطاق GitHub Pages، استخدم أحد الخيارين التاليين:

1. إعداد URL forwarding دائم من مزود DNS أو Cloudflare للنطاق القديم إلى `https://ahmedharb.com/` مع تفعيل الحفاظ على المسار إن كان الخيار متاحًا.
2. وضع الموقع القديم خلف Netlify أو Cloudflare Worker، ثم استخدام قاعدة التحويل الدائم نفسها.

صفحة HTML أو `404.html` مع `meta refresh` ليست تحويل 301 حقيقيًا، ولا ينبغي استخدامها كبديل عند نقل السلطة في محركات البحث.

## الاختبار

بعد النشر، اختبر النطاقين القديمين بهذه الأوامر:

```bash
curl -I https://OLD_NETLIFY_DOMAIN/
curl -I https://OLD_NETLIFY_DOMAIN/old-path?utm_source=legacy
curl -I https://OLD_GITHUB_DOMAIN/
```

النتيجة المطلوبة هي `301` مع رأس `Location` يبدأ بـ `https://ahmedharb.com/`. اختبر أيضًا مسارًا قديمًا مهمًا، وتأكد من عدم وجود سلسلة تحويل أطول من خطوة واحدة.

## البيانات المطلوبة قبل التنفيذ

استبدل `OLD_NETLIFY_DOMAIN` و`OLD_GITHUB_DOMAIN` بالنطاقين الحقيقيين. لا يمكن تحديد تحويلات المسارات الخاصة أو اختبارها قبل معرفة العناوين القديمة ومزود DNS الذي يدير نطاق GitHub.
