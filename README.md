# Vaqti — React Native

O‘zbek tilidagi Android va iOS namoz vaqtlari ilovasi. Barcha ekranlar React Native komponentlari bilan yozilgan; WebView ishlatilmaydi. Expo SDK 58 orqali mahalliy bildirishnoma, GPS, kompas va qurilma xotirasidan foydalanadi.

## Imkoniyatlar

- O‘zbekiston shaharlari yoki GPS koordinatalari bo‘yicha AlAdhan API namoz vaqtlari, keyingi namoz taymeri
- Hanafiy/standart Asr, har bir vaqtga ±30 daqiqa tuzatish
- Burilish ko‘rsatmasi va sensor aniqligi bilan qibla kompassi; aylana progressli tasbeh va teginishda javob
- Alohida Qur’on bo‘limi: 114 sura, kirill/lotin yozuvidagi o‘zbekcha ma’no, har oyat yoki butun surani ketma-ket tinglash va faol oyatni ajratib ko‘rsatish; duolar va azkorlar
- Har namoz uchun alohida signal, yumshoq signal yoki ovozsiz bildirishnoma; 15/30 daqiqa oldin va Juma eslatmasi
- Bo‘limlar orasida yon tomonga surib o‘tish; tanlovlar va avval yuklangan jadval hamda oyatlar qurilmada saqlanadi

## Ishga tushirish

Node.js 22.13+ talab qilinadi. `npm install`, keyin `npm start`. Android qurilmada mahalliy loyiha: `npm run android`. iOS: macOS/Xcode bilan `npm run ios`. Testlar: `npm test`.

Android APK uchun `npx eas-cli build --platform android --profile preview` (EAS akkaunt kerak) yoki `npx expo prebuild --platform android`, so‘ng `cd android && ./gradlew assembleRelease` (imzolashni sozlang). Mustaqil o‘rnatiladigan APK: prebuilddan keyin `cd android && ./gradlew assembleRelease`. Hozirgi shablon release variantini debug kaliti bilan imzolaydi; Play Market uchun alohida keystore kerak.

Bosh ekrandagi “Ruxsatlarni bir marta sozlash” tugmasi bildirishnoma va aniq alarm ruxsatlarini so‘raydi; so‘rovdan keyin taklif takrorlanmaydi. Sinov xabari qurilmada faqat bir marta yuboriladi; bu mahalliy xabar bo‘lib, masofaviy push serverini sinamaydi. Android 12+ da aniq vaqt ruxsatini sozlamalarda bering. Eslatmalar AlAdhan API jadvali asosida Androidda 30, iOSda 5 kunga rejalashtiriladi va ilova ochilganda yangilanadi. Internet bo‘lmasa avval saqlangan jadval ko‘rsatiladi; jadval hali olinmagan bo‘lsa taxminiy vaqt ko‘rsatilmaydi. Tasbeh sahifasida Android uchun qulf ekranidagi “+1 Tasbeh” bildirishnomasini yoqish mumkin. Amal Android ruxsati va qulf ekrani bildirishnoma sozlamalariga bog‘liq; u alohida fon joylashuvi ruxsatini talab qilmaydi. Safar rejimi faqat ilova ochiq turganida joylashuvni kuzatadi. Batareya/fon cheklovlari uchun telefon sozlamalariga havola bor, bu ruxsatni ilova avtomatik bera olmaydi.

Hisoblar mahalliy jadvaldan farq qilishi mumkin. Arabcha matn va transkripsiyani muhim o‘qish uchun ishonchli manbadan tekshiring.

## Qur’on API va suralar

**Qur’on** ekranida QuranEnc manbasidan olingan 114 sura nomi internet bo‘lmasa ham ko‘rsatiladi. Tanlangan suraning oyatlari arabcha matn va QuranEnc «Ruvvodut tarjama» markazining o‘zbekcha ma’no tarjimasi bilan chiqadi. Asl kirill matni saqlanadi; lotin ko‘rinishi avtomatik yozuvga ko‘chirishdir. Oldin ochilgan suralar saqlanadi; yangi oyatlar va qori audiosi uchun internet kerak. Tasodifiy mulohaza oyati tekshirilgan uch oyatdan olinadi; u fol yoki shaxsiy muammo uchun qat’iy yechim emas. Batafsil so‘rovlar va javob formati [API.md](API.md)da.

## Ilova belgisi va ochilish

Qora va oltin VAQTI logotipi ilova belgisi va boshlang‘ich ekranida ishlatiladi. Ilova ma’lumotlarni o‘qiyotganda logotip yumshoq animatsiya bilan ko‘rinadi. GitHub Actions mustaqil ishlaydigan release APK yig‘adi va JavaScript bundli APK ichida borligini tekshiradi.

3.3.0 Android nashri `Vaqti Yangi` nomi va `uz.booleanteam.vaqti3` paket IDsi bilan chiqadi. Build Android emulatorda Metro serverisiz ochilishi tekshiriladi.
