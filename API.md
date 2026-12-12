# Qur’on API integratsiyasi

Ilovadagi **Duolar → Suralar** ekrani [QuranEnc API](https://quranenc.com/uz/home/api/) orqali 114 sura nomini raqam bo‘yicha saralaydi, tanlangan suraning oyatlarini va tasodifiy mulohaza oyatini oladi. Tarjima kaliti `uzbek_rwwad`; manba — QuranEnc, «Ruvvodut tarjama» markazining o‘zbekcha ma’no tarjimasi. Arabcha matn va tarjima API qaytargan holda ko‘rsatiladi. API autentifikatsiya talab qilmaydi.

| Amal | GET yo‘li | Javob |
| --- | --- | --- |
| Sura nomlari | `https://quranenc.com/api/v1/translations/sowar_names?iso_code=uz` | `{"1":"...", ..., "114":"..."}` |
| Sura oyatlari | `https://quranenc.com/api/v1/translation/sura/uzbek_rwwad/{sura}` | `{"result":[{"sura":"1","aya":"1","arabic_text":"...","translation":"...","footnotes":"..."}]}` |
| Bitta oyat | `https://quranenc.com/api/v1/translation/aya/uzbek_rwwad/{sura}/{aya}` | `{"result":{"sura":"94","aya":"5","arabic_text":"...","translation":"...","footnotes":"..."}}` |

`{sura}` — 1–114 oralig‘idagi butun son, `{aya}` — suradagi musbat oyat raqami. API javobi mos raqamlar va matn mavjudligi bo‘yicha tekshiriladi. Xato yoki internet uzilganda matn o‘ylab topilmaydi. Avval ochilgan suralar va sura nomlari qurilmada saqlanadi; ilk ochishda internet kerak.

## Mulohaza moduli

Tasodifiy tanlov faqat `src/quran.js`dagi qo‘lda tekshiriladigan 13:28, 39:53 va 94:5 oyatlar to‘plamidan olinadi. Oyat arabchasi va tarjimasi har safar manba API’sidan olinadi. Holat matni ixtiyoriy: serverga yuborilmaydi va qurilmada saqlanmaydi. Mulohaza 2–3 gapdan iborat, foydalanuvchiga hukm yoki qat’iy yechim bermaydi. Javobda manba (sura va oyat), arabcha matn, manbasi yozilgan o‘zbekcha tarjima, qisqa mulohaza va tasodifiy tanlov haqidagi eslatma ko‘rsatiladi. Matnni avtomatik “fol” yoki bashorat sifatida talqin qilish yo‘q.

Manba dokumentatsiyasi: [QuranEnc API](https://quranenc.com/uz/home/api/). Tarjima muallifligi: [QuranEnc o‘zbekcha tarjima katalogi](https://quranenc.com/uz/home). API javobidagi tarjima va izohlar manbaning o‘z matni, ilova ularni tahrir qilmaydi.
