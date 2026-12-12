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

Android APK uchun `npx eas-cli build --platform android --profile preview` (EAS akkaunt kerak) yoki `npx expo prebuild --platform android`, so‘ng `cd android && ./gradlew assembleRelease` (imzolashni sozlang). Mahalliy debug APK: `npm run android` yoki prebuilddan keyin `cd android && ./gradlew assembleDebug`.

Bildirishnomalar uchun ilovadagi ruxsat tugmasini bosing. Android 12+ da aniq vaqt ruxsatini sozlamalarda bering. Eslatmalar Androidda 30, iOSda 5 kunga rejalashtiriladi va ilova ochilganda yangilanadi; muddat tugashidan oldin ilovani oching. Safar rejimi faqat ilova ochiq turganida joylashuvni kuzatadi.

Hisoblar mahalliy jadvaldan farq qilishi mumkin. Arabcha matn va transkripsiyani muhim o‘qish uchun ishonchli manbadan tekshiring.

## Qur’on API va suralar

**Duolar → Suralar** ekranida QuranEnc API orqali 114 sura Qur’on tartibida (1–114) ko‘rsatiladi. Tanlangan suraning oyatlari arabcha matn va QuranEnc «Ruvvodut tarjama» markazining o‘zbekcha ma’no tarjimasi bilan chiqadi. Oldin ochilgan suralar qurilmada saqlanadi, birinchi yuklash uchun internet kerak. Tasodifiy mulohaza oyati tekshirilgan uch oyatdan olinadi; u fol yoki shaxsiy muammo uchun qat’iy yechim emas. «AI mulohazasi» yoqilgan bo‘lsa, qisqa mulohaza Supabase edge funksiyasi (`supabase/functions/reflect`) orqali AI yordamida yoziladi; arabcha matn va tarjima baribir QuranEnc'dan aynan olinadi. AI ishlamasa, tayyor mulohaza ko‘rsatiladi. Batafsil so‘rovlar va javob formati [API.md](API.md)da.

## APK — GitHub Actions

`main` tarmog‘iga push qilinganda yoki **Actions → Android APK → Run workflow** bosilganda `.github/workflows/android-apk.yml` testlarni o‘tkazadi, `expo prebuild` qiladi va `assembleRelease` bilan APK yig‘adi. Tayyor APK **Releases** bo‘limida va Actions artifaktida (`vaqti-apk`) chiqadi. Imzo hozircha Expo shablonidagi debug kalit bilan: qurilmaga o‘rnatish uchun yetarli, Play Market uchun o‘z keystore'ingizni sozlang.

## Supabase

- Loyiha: `aiqheoplmmkkfdetindc` (URL va ochiq anon kalit `src/config.js`da).
- Edge funksiya: `reflect` — faqat 94:5, 13:28, 39:53 oyatlarini qabul qiladi, holat matnini 500 belgigacha qisqartiradi va hech qayerda saqlamaydi.
- Sir: Supabase Dashboard → Edge Functions → Secrets'da `ANTHROPIC_API_KEY` qo‘shing (ixtiyoriy: `ANTHROPIC_MODEL`). Kalit qo‘shilmaguncha ilova tayyor mulohazani ko‘rsatadi.
- Qayta joylash: `npx supabase functions deploy reflect --project-ref aiqheoplmmkkfdetindc`.
