# Vaqti — React Native

O‘zbek tilidagi Android va iOS namoz vaqtlari ilovasi. YouTube videolari rasmiy iframe pleyerida ochiladi. Boshqa ekranlar React Native komponentlarida ishlaydi. Expo SDK 58 orqali mahalliy bildirishnoma, GPS, kompas va qurilma xotirasidan foydalanadi.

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

## Lenta

Pastki menyuda **Lenta**ni oching. Toifani tanlang va videolar orasida yuqoriga yoki pastga suring. **Davomini shu yerda ko‘rish** video ijrosini davom ettiradi. **Loopga qaytish** tanlangan parchani boshidan takrorlaydi. **YouTube’da ochish** o‘sha vaqt belgisiga havola beradi.

Mahalliy sozlama uchun `.env` ichida `EXPO_PUBLIC_YOUTUBE_API_KEY` ishlatiladi. Bu qiymat mobil paketga kiradi. Kalitni repozitoriyga yubormang. Kalit bo‘lmasa yoki kvota tugasa toifalar bo‘yicha to‘qqizta zaxira video mavjud. Videolar qurilmaga yuklab olinmaydi, tomosha uchun internet kerak.

## Qur’on va Duolar

**Qur’on** menyusidagi ikkita yorliq orqali suralar va duolar orasida o‘ting. Sura nomi, raqami yoki `2:255` kabi manzil bilan izlang. Qur’on matni va o‘zbekcha tarjima QuranEnc manbasidan olinadi. Suralar o‘ntadan oyat qilib ko‘rsatiladi. Duolar matni ilovaga kiritilgan va belgilangan duolar qurilmada saqlanadi. Tafsilotlar [API.md](API.md)da.

## Ilova belgisi va ochilish

Qora va oltin VAQTI logotipi ilova belgisi va boshlang‘ich ekranida ishlatiladi. Ilova ma’lumotlarni o‘qiyotganda logotip yumshoq animatsiya bilan ko‘rinadi. GitHub Actions mustaqil ishlaydigan release APK yig‘adi va JavaScript bundli APK ichida borligini tekshiradi.

Android paketi `vaqti.app`, versiya kodi `13`. Nashrdan avval ushbu kod Play Console’da band emasligini va imzolash kaliti mosligini tekshiring.
