# Vaqti — React Native

O‘zbek tilidagi Android va iOS namoz vaqtlari ilovasi. Barcha ekranlar React Native komponentlari bilan yozilgan; WebView ishlatilmaydi. Expo SDK 58 orqali mahalliy bildirishnoma, GPS, kompas va qurilma xotirasidan foydalanadi.

## Imkoniyatlar

- O‘zbekiston shaharlari yoki GPS koordinatalaridan quyosh hisobiga asoslangan namoz vaqtlari, keyingi namoz taymeri
- Hanafiy/standart Asr, har bir vaqtga ±30 daqiqa tuzatish
- Qibla kompassi, tasbeh sanog‘i va 33 martada vibratsiya
- Duolar, azkorlar va suralar; qorong‘u mavzu
- Har namoz uchun alohida signal, yumshoq signal yoki ovozsiz bildirishnoma; 15/30 daqiqa oldin va Juma eslatmasi
- Tanlovlar AsyncStorage orqali qurilmada saqlanadi; hisob va matnlar oflayn ishlaydi

## Ishga tushirish

Node.js 22.13+ talab qilinadi. `npm install`, keyin `npm start`. Android qurilmada mahalliy loyiha: `npm run android`. iOS: macOS/Xcode bilan `npm run ios`. Testlar: `npm test`.

Android APK uchun `npx eas-cli build --platform android --profile preview` (EAS akkaunt kerak) yoki `npx expo prebuild --platform android`, so‘ng `cd android && ./gradlew assembleRelease` (imzolashni sozlang). Mustaqil o‘rnatiladigan APK: prebuilddan keyin `cd android && ./gradlew assembleRelease`. Hozirgi shablon release variantini debug kaliti bilan imzolaydi; Play Market uchun alohida keystore kerak.

Bildirishnomalar uchun ilovadagi ruxsat tugmasini bosing. Android 12+ da aniq vaqt ruxsatini sozlamalarda bering. Eslatmalar Androidda 30, iOSda 5 kunga rejalashtiriladi va ilova ochilganda yangilanadi; muddat tugashidan oldin ilovani oching. Safar rejimi faqat ilova ochiq turganida joylashuvni kuzatadi.

Hisoblar mahalliy jadvaldan farq qilishi mumkin. Arabcha matn va transkripsiyani muhim o‘qish uchun ishonchli manbadan tekshiring.

## Qur’on API va suralar

**Duolar → Suralar** ekranida QuranEnc API orqali 114 sura Qur’on tartibida (1–114) ko‘rsatiladi. Tanlangan suraning oyatlari arabcha matn va QuranEnc «Ruvvodut tarjama» markazining o‘zbekcha ma’no tarjimasi bilan chiqadi. Oldin ochilgan suralar qurilmada saqlanadi, birinchi yuklash uchun internet kerak. Tasodifiy mulohaza oyati tekshirilgan uch oyatdan olinadi; u fol yoki shaxsiy muammo uchun qat’iy yechim emas. Batafsil so‘rovlar va javob formati [API.md](API.md)da.

## Ilova belgisi va ochilish

Qora va oltin VAQTI logotipi ilova belgisi va boshlang‘ich ekranida ishlatiladi. Ilova ma’lumotlarni o‘qiyotganda logotip yumshoq animatsiya bilan ko‘rinadi. GitHub Actions mustaqil ishlaydigan release APK yig‘adi va JavaScript bundli APK ichida borligini tekshiradi.

3.0.0 Android nashri `Vaqti Yangi` nomi va `uz.booleanteam.vaqti3` paket IDsi bilan chiqadi, shuning uchun eski debug ilovadan alohida o‘rnatiladi. Build Android emulatorda Metro serverisiz ochilib, ishlashda qolishi ham tekshiriladi. Eski Vaqti ilovasini telefoningizdan olib tashlashingiz mumkin.
