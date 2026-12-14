# Vaqti va Vaqti Admin

## O‘rnatish

```sh
npm ci
npm --prefix admin-app ci
npm run typecheck
npm test
```

Telefon sinovi uchun ildiz papkada `npx expo run:android`, admin uchun `cd admin-app && npx expo run:android`. iOS uchun macOS va Xcode bilan `npx expo run:ios`.

## Backend

1. Vaqti uchun alohida Supabase loyihasida `supabase/migrations/202612150001_vaqti.sql` faylini SQL Editor orqali qo‘llang. Authentication’da Anonymous Sign-Ins funksiyasini yoqing. Ochiq ro‘yxatdan o‘tish uchun Supabase tavsiya qilgan botdan himoya va kvotalarni sozlang. Buni yoqishdan oldin maxfiylik xabarnomasida qurilma faoliyati statistikasi haqida yozing.
2. Auth’da tasdiqlangan email va kuchli parol bilan admin foydalanuvchi yarating. SQL Editor orqali o‘sha foydalanuvchini kiriting. Oddiy hisoblar va anonim sessiyalarga admin jadvalini o‘zgartirish huquqi berilmagan.
   
   ```sql
   insert into public.vaqti_admin(user_id)
   select id from auth.users
   where email = current_setting('vaqti.admin_email', true) and not is_anonymous;
   ```
   
   Shu SQL Editor sessiyasida `set vaqti.admin_email = 'admin emailingiz';` buyrug‘ini yuqoridagi INSERT oldida ishga tushiring va qator qo‘shilganini tekshiring.
3. Ikkita `.env.example` faylidan tegishli papkalarda `.env` nusxasini yarating. Loyiha URL’i va Supabase **legacy anon** kalitini ikkalasiga kiriting. YouTube Data API v3 kalitini asosiy ilovaga kiriting va Google Cloud’da ushbu API bilan cheklang. Expo public qiymatlari ilova ichida ko‘rinadi. Service-role kaliti va admin paroli mobil paketga kiritilmaydi.
4. Vaqti Admin’da MP4 uchun nashr huquqiga ega faylning HTTPS CDN/R2 manzilini kiriting. R2 fayli brauzerdan ochilishi, `video/mp4` turida tarqatilishi va Range so‘rovlariga javob berishi kerak. Lavha va to‘liq video uchun alohida URL ishlatish mumkin. YouTube uchun video ID yoki havola kiriting. R2 faylini yuklash R2 boshqaruv panelida bajariladi.
5. Statistika ro‘yxatga olingan anonim qurilmalarni sanaydi. Oxirgi 3 daqiqada faoliyat yuborgan qurilmalar faol deb hisoblanadi. Homiy kartasi admin sozlamasiga muvofiq video ostida chiqadi. AdMob banner, interstitial yoki rewarded inventari ushbu versiyaga ulanmagan.
6. Til sozlamasi birinchi kirish va pastki navigatsiyada ishlaydi. Qur’on tarjimasi va qolgan mavjud kontent o‘zbek tilida. Lenta YouTube videolarini ko‘chirmaydi. Keyingi pleyerlarni tayyorlaydi, buferlangan vaqt oqim va tarmoqqa bog‘liq.

## EAS va Android reliz

```sh
npx eas-cli login
npx eas-cli build:configure
npx eas-cli build --platform android --profile production
cd admin-app
npx eas-cli build:configure
npx eas-cli build --platform android --profile production
```

Har bir EAS loyihasiga kerakli `EXPO_PUBLIC_` o‘zgaruvchilarini production muhitida kiriting. Mavjud Play ilovasi uchun aynan shu Play yozuvidagi paket nomi va ro‘yxatdan o‘tgan upload kalitidan foydalaning. `versionCode` Play Console’dagi eng yuqori koddan katta bo‘lishi kerak. Admin boshqaruv ilovasini ichki tarqatish uchun `preview` profilidan foydalanish mumkin.

```sh
java -jar bundletool.jar validate --bundle=Vaqti.aab
java -jar bundletool.jar dump manifest --bundle=Vaqti.aab
jarsigner -verify Vaqti.aab
zip -j Vaqti-release.zip Vaqti.aab
unzip -t Vaqti-release.zip
```

Play Console’ga AAB faylini yuboring. Android va iOS sinov qurilmalarida ruxsatlar, bildirishnoma ovozi, fon rejimi, offline vaqtlar hamda uzilgan tarmoqni tekshiring. iOS’da tizim navbati cheklangan, shu sabab ilova jadvalni qayta ochilganda yangilaydi. Android’da tizim ruxsatlari va quvvat sozlamalari eslatma yetkazilishiga ta’sir qiladi.

## Manbalar

- [Google Play reklama siyosati](https://support.google.com/googleplay/android-developer/answer/9857753)
- [Expo EAS profillari](https://docs.expo.dev/eas/json/)
- [Namoz o‘qish tartibi, Islom.uz](https://islom.uz/generate/pdf/36)
