# متجري — قالب متجر رقمي عربي جاهز

قالب متجر إلكتروني عربي كامل، RTL من أول سطر، HTML + CSS + JavaScript بدون أي مكتبات خارجية وبدون خطوة build. تفتح الملفات وتشتغل.

A complete Arabic-first (RTL) e-commerce starter in plain HTML, CSS and JavaScript. No frameworks, no build step, no dependencies. Open the files and the store works.

![صفحة الكتالوج](screenshot-catalog.png)

![لوحة الإدارة](screenshot-admin.png)

---

## المميزات | Features

| | |
|---|---|
| كتالوج منتجات بكروت، بحث فوري، فلترة بالأقسام، وترتيب بالسعر والتقييم | Product grid with live search, category filters and sorting |
| صفحة تفاصيل منتج مع مواصفات، كمية، ومنتجات مشابهة | Product detail page with specs, quantity stepper and related items |
| سلة شراء بتعديل الكميات، حذف، كود خصم، وحساب شحن تلقائي | Cart with quantity editing, coupons and automatic shipping rules |
| حفظ السلة والمنتجات والطلبات في localStorage | Cart, catalogue and orders persist in localStorage |
| إتمام طلب بفورم متحقَّق منه (اسم، موبايل مصري، إيميل، محافظة، عنوان) | Validated checkout form (Egyptian mobile format, governorate list) |
| لوحة إدارة: إضافة/تعديل/حذف منتج، تصدير JSON، عرض الطلبات | Admin dashboard: create, edit, delete products, export JSON, see orders |
| دعم منتجات رقمية: بدون شحن، وتسليم فوري على الإيميل | Digital products: no shipping, instant email delivery note |
| متجاوب من 390px، ويشتغل بالكيبورد مع تسميات ARIA | Responsive from 390px, keyboard friendly, ARIA labels |
| شحن مجاني فوق 1500 ج.م وقواعد شحن قابلة للتعديل من مكان واحد | Free shipping over EGP 1,500, all rules in one place |

---

## التشغيل | Run it

الطريقة الأسرع:

```bash
git clone https://github.com/waleedivr/ecommerce-starter-ar.git
cd ecommerce-starter-ar
python3 -m http.server 8000
# افتح http://localhost:8000
```

> لازم تشغّله من سيرفر (حتى `http.server`) مش بـ `file://`، لأن الـ localStorage وبعض خصائص الـ fetch بتختلف بين البروتوكولين. أي سيرفر ستاتيك بيشتغل: `npx serve`، Netlify، GitHub Pages، Cloudflare Pages.

**تجربة سريعة:** افتح الكتالوج، اضغط "أضف للسلة" على منتجين، روح للسلة، اكتب `SAVE10` في كود الخصم، بعدين "إتمام الطلب" واملا الفورم. الطلب هيظهر في لوحة الإدارة.

---

## هيكل الملفات | Project structure

```
ecommerce-starter-ar/
├── index.html        صفحة الكتالوج: بحث + فلترة + ترتيب
├── product.html      تفاصيل المنتج (?id=p-101)
├── cart.html         السلة وملخص الطلب وأكواد الخصم
├── checkout.html     فورم الشحن والدفع وتأكيد الطلب
├── admin.html        لوحة الإدارة: منتجات + طلبات
├── app.js            منطق المتجر المشترك: التخزين، السلة، الحسابات
├── products.js       بيانات المنتجات النموذجية (12 منتج)
├── styles.css        كل التنسيقات (متغيرات CSS في الأعلى)
└── LICENSE           MIT
```

`app.js` بيبني كائن `STORE` واحد فيه كل العمليات: `getProducts`، `addToCart`، `setQty`، `cartDetails`، `saveOrder`، `money`. أي صفحة بتستخدمه، فمفيش منطق مكرر.

---

## التخصيص | Customise

**الألوان والخط:** أول بلوك في `styles.css`:

```css
:root {
  --brand: #0f766e;      /* اللون الأساسي */
  --ink: #0f172a;        /* لون النص */
  --radius: 14px;        /* انحناء الكروت */
}
```

**قواعد الشحن والخصم:** أول `app.js`:

```js
var FREE_SHIPPING_FROM = 1500;   // شحن مجاني فوق المبلغ ده
var SHIPPING_FLAT = 60;          // قيمة الشحن الثابتة
var COUPONS = {
  SAVE10: { type: 'percent', value: 10, label: 'خصم 10%' },
  WELCOME50: { type: 'amount', value: 50, label: 'خصم 50 ج.م' }
};
```

**المنتجات:** عدّل `products.js` أو استخدم لوحة الإدارة. كل منتج بالشكل ده:

```js
{
  id: 'p-101',
  name: 'سماعات لاسلكية',
  category: 'إلكترونيات',
  type: 'physical',        // أو 'digital'
  price: 2450,
  oldPrice: 2990,          // 0 لو مفيش خصم
  stock: 18,
  rating: 4.7,
  reviews: 126,
  emoji: '🎧',
  gradient: 'linear-gradient(135deg,#3b82f6,#1e3a8a)',
  short: 'وصف قصير يظهر في الكارت',
  description: 'الوصف الكامل',
  specs: [{ k: 'البطارية', v: '30 ساعة' }]
}
```

---

## توصيله بمتجر حقيقي | Connecting to a real store

القالب بيخزّن في localStorage عشان يشتغل من غير سيرفر. للانتقال لمتجر حقيقي، الاستبدال في أربع نقط بس:

1. **المنتجات** — استبدل `getProducts()` في `app.js` بـ `fetch('/api/products')`. نفس شكل الكائن، فمفيش أي تعديل في الصفحات.
2. **السلة** — سيبها في localStorage لو العميل بيشتري كزائر، أو انقلها لـ `/api/cart` لما يكون فيه تسجيل دخول. الأسماء نفسها: `{ id, qty }`.
3. **الطلب** — استبدل `saveOrder()` بـ `POST /api/orders`، وخُد رقم الطلب من السيرفر بدل `newOrderNumber()`. **مهم:** الأسعار والإجماليات لازم تتحسب على السيرفر كمان، لأن أي حساب في المتصفح يمكن تعديله.
4. **الدفع** — الفورم فيه ثلاث طرق: عند الاستلام، تحويل، وبطاقة (واجهة توضيحية). لتشغيل البطاقة اربط بوابة:
   - **Paymob** (مصر): أنسب خيار للسوق المصري، بيدعم كروت ومحافظ وميزة.
   - **Fawry**: للمدفوعات النقدية من نقاط البيع.
   - **Stripe**: لو هتبيع خارج مصر.
   الخطوات عامة: تعمل order على السيرفر، تطلب من البوابة `payment_key`، تحوّل العميل لصفحة الدفع، وتستقبل webhook لتأكيد الطلب. متحطش مفاتيح البوابة في أي ملف JS في الواجهة.

**الأمان قبل النشر:** أي مفتاح أو منطق تسعير في الواجهة مكشوف للمستخدم. الحسابات الحساسة (الإجمالي، الخصم، المخزون) تتحسب على السيرفر، والـ localStorage للتجربة فقط.

---

## ما تم اختباره | What was tested

- فتح الصفحات الخمس في Chrome بدون أخطاء في الـ console.
- إضافة منتج للسلة من الكتالوج وصفحة المنتج، تعديل الكمية، الحذف، والتفريغ.
- حساب الإجماليات: شحن مجاني فوق 1500، شحن 60 تحت الحد، منتجات رقمية بدون شحن، كود SAVE10 و WELCOME50، وكود غير صحيح.
- فورم الإتمام: رفض رقم موبايل غير مصري، رفض إيميل غلط، طلب إيميل لو فيه منتج رقمي، وقبول الطلب الصحيح.
- حفظ الطلب وظهوره في لوحة الإدارة، وإضافة/تعديل/حذف منتج من اللوحة.
- العرض على عرض 390px و1280px.

---

## الترخيص | License

MIT — استخدمه وعدّل عليه وبيعه، مع الحفاظ على نص الترخيص.
