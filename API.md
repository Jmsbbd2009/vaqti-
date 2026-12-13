# Qur’on API integratsiyasi

Ilovadagi **Qur’on** ekrani [QuranEnc API](https://quranenc.com/uz/home/api/) orqali 114 sura nomini raqam bo‘yicha saralaydi, tanlangan suraning oyatlarini va tasodifiy mulohaza oyatini oladi. Tarjima kaliti `uzbek_rwwad`; manba — QuranEnc, «Ruvvodut tarjama» markazining o‘zbekcha ma’no tarjimasi. Arabcha matn va tarjima API qaytargan holda ko‘rsatiladi. API autentifikatsiya talab qilmaydi.

| Amal | GET yo‘li | Javob |
| --- | --- | --- |
| Sura nomlari | `https://quranenc.com/api/v1/translations/sowar_names?iso_code=uz` | `{"1":"...", ..., "114":"..."}` |
| Sura oyatlari | `https://quranenc.com/api/v1/translation/sura/uzbek_rwwad/{sura}` | `{"result":[{"sura":"1","aya":"1","arabic_text":"...","translation":"...","footnotes":"..."}]}` |
| Bitta oyat | `https://quranenc.com/api/v1/translation/aya/uzbek_rwwad/{sura}/{aya}` | `{"result":{"sura":"94","aya":"5","arabic_text":"...","translation":"...","footnotes":"..."}}` |

`{sura}` — 1–114 oralig‘idagi butun son, `{aya}` — suradagi musbat oyat raqami. API javobi mos raqamlar va matn mavjudligi bo‘yicha tekshiriladi. Xato yoki internet uzilganda matn o‘ylab topilmaydi. Sura nomlari QuranEnc’dan olingan holda ilovaga qo‘shilgan, avval ochilgan oyatlar qurilmada saqlanadi; yangi oyatlar uchun internet kerak.

## Qori tilovati

Erkak qori Mishari Rashid Alafasyning oyatma-oyat yozuvi [Al Quran Cloud](https://alquran.cloud/cdn) API’sidagi `GET https://api.alquran.cloud/v1/surah/{sura}/ar.alafasy` javobidan olinadi. Har oyat alohida ijro qilinadi; “Butun surani tinglash” oyatlarni tartib bilan davom ettiradi va faol oyatni ko‘rsatadi. Ilova faqat qaytgan HTTPS audio manzilini ijro qiladi; arabcha matn va o‘zbekcha tarjima QuranEnc’dan alohida olinadi. Gemini TTS Qur’on matnini talaffuz qilish uchun ishlatilmaydi. Hech qanday maxfiy API kaliti APKga yoki ochiq repoga qo‘shilmaydi.

## Namoz vaqti

[AlAdhan Prayer Times API](https://aladhan.com/prayer-times-api) joriy va keyingi oy uchun `GET https://api.aladhan.com/v1/calendar/{year}/{month}?latitude={lat}&longitude={lon}&method=3&school={0|1}&timezonestring=Asia%2FTashkent` orqali chaqiriladi. `method=3` Muslim World League, `school=1` Hanafiy Asr. API jadvali sana, vaqt zonasi va soat shakli bo‘yicha tekshiriladi; mahalliy taxmin API natijasi sifatida ko‘rsatilmaydi. GPS ruxsati berilmasa tanlangan shahar markazi koordinatalari ishlatiladi. Eslatmalar faqat olingan yoki saqlangan API jadvalidan rejalashtiriladi.

## Mulohaza moduli

Tasodifiy tanlov faqat `src/quran.js`dagi qo‘lda tekshiriladigan 13:28, 39:53 va 94:5 oyatlar to‘plamidan olinadi. Oyat arabchasi va tarjimasi har safar manba API’sidan olinadi. Holat matni ixtiyoriy: serverga yuborilmaydi va qurilmada saqlanmaydi. Mulohaza 2–3 gapdan iborat, foydalanuvchiga hukm yoki qat’iy yechim bermaydi. Javobda manba (sura va oyat), arabcha matn, manbasi yozilgan o‘zbekcha tarjima, qisqa mulohaza va tasodifiy tanlov haqidagi eslatma ko‘rsatiladi. Matnni avtomatik “fol” yoki bashorat sifatida talqin qilish yo‘q.

Manba dokumentatsiyasi: [QuranEnc API](https://quranenc.com/uz/home/api/). Tarjima muallifligi: [QuranEnc o‘zbekcha tarjima katalogi](https://quranenc.com/uz/home). API javobidagi kirill tarjima va izohlar o‘zgarmasdan saqlanadi. “O‘zbekcha lotin” avtomatik transliteratsiya bo‘lib, manbaning alohida lotin tarjimasi sifatida taqdim etilmaydi.
