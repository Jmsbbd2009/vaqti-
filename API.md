# Vaqti ma’lumot manbalari

## Lenta

YouTube Data API v3 so‘rovlarida kalit `X-Goog-Api-Key` sarlavhasida yuboriladi. Kalit qiymati `.env` ichidagi `EXPO_PUBLIC_YOUTUBE_API_KEY` dan olinadi. Mijoz dasturidagi ommaviy kalitni faqat YouTube Data API uchun cheklash tavsiya etiladi.

| So‘rov | Vazifasi |
| --- | --- |
| `GET https://www.googleapis.com/youtube/v3/channels?part=contentDetails&forHandle={handle}` | Kanal ID sini tekshiradi va uploads pleylistini qurilmaga saqlaydi. |
| `GET https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&maxResults=5&playlistId={playlistId}` | Kanalning so‘nggi beshta videosi haqidagi ma’lumotni oladi. |

`src/config/channelsWhitelist.ts` ichida 25 kanalning o‘zgarmas ID si bor. `@MSVRPODCAST` va `@AsoschilarPodcast` topilmasa, tegishli `@msvr_uz` va `@asoschilar` nomlari orqali xuddi shu ID tekshiriladi. Bir kanalning xatosi qolgan natijalarni bekor qilmaydi. Lenta 24 soatga keshlanadi. O‘qish, mehnat, sabr va o‘sishga oid sarlavhalar turli kanallardan birinchi bo‘lib ko‘rsatiladi.

Kanal tanlovi kelajakdagi videolarni oldindan tasdiqlamaydi. Ro‘yxatni yangilaganda kanal identifikatorlari va amaldagi rasmiy e’lonlarni qayta tekshiring.

## Qur’on va Duolar

| GET manzili | Vazifasi |
| --- | --- |
| `https://api.alquran.cloud/v1/surah` | 114 ta sura raqami, nomi va oyatlar soni |
| `https://quranenc.com/api/v1/translation/sura/uzbek_rwwad/{sura}` | To‘liq sura uchun arabcha matn va o‘zbekcha ma’no tarjimasi |
| `https://quranenc.com/api/v1/translation/aya/uzbek_rwwad/{sura}/{oyat}` | Aniq manzil orqali ochiladigan oyat |

Sura tartibi, oyatlar soni va raqamlar mosligi tekshiriladi. Asl tarjima kirill yozuvida. Lotin ko‘rinishi qurilmada hosil qilinadi. O‘qilgan sura va oyatlar AsyncStorage’da saqlanadi. Qur’oniy duolar manbasi [QuranEnc](https://quranenc.com/uz/home/api/), kundalik duolarda esa manba alohida ko‘rsatiladi. Tanlangan duolarning identifikatorlari `vaqti.duas.saved.1` kaliti bilan saqlanadi. Mulohazada yozilgan holat API so‘roviga qo‘shilmaydi.
