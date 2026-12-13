import {uzbekLatin} from './uzbekLatin.js';
const groups=[
 ['taskin',/magzun|mahzun|maxzun|mazun|gam |xomush|yomon his|yuragim|toliq|kayfiyat|depress|gamgin|qaygu|tushkun|xaf[aа]|siqil|yigla|dard|yolgiz|alam|sogin|ajrali|ranji|xazin|hafaman|gamim|qiyin|musibat/,[
 [12,86,'Ya’qub alayhissalom g‘am va qayg‘usini Allohga arz qiladi. Dardini ifoda etish va duo qilish haqida o‘ylash mumkin.'],
 [93,3,'Bu oyatda Payg‘ambarga Robbi uni tark etmagani bildiriladi. Sura mazmunida bu so‘zlar tasalli va mehrni eslatadi.'],
 [2,156,'Musibatga uchragan insonlarning Allohga mansublik va Unga qaytishni eslashi tasvirlanadi. Bu so‘zlarda yo‘qotish va sabr haqida mulohaza bor.'],
 [12,87,'Ya’qub alayhissalom o‘g‘illarini izlanishga va umidni uzmaslikka chaqiradi. Bu voqeada umid bilan harakat yonma-yon keladi.'],
 [3,139,'Oyat mo‘minlarni zaiflashmaslikka va g‘amga berilmaslikka chaqiradi. Qiyin pallada ruhiy tayanchning ahamiyati haqida o‘ylash mumkin.']]],
 ['xotirjamlik',/tinch|xotir|havotir|xavotir|qorq|vahima|stress|bezovta|hayajon|tashvish/,[
 [20,46,'Muso va Horunga Alloh eshitib va ko‘rib turishi eslatiladi. Ularning vazifasi oldidagi qo‘rquv va ishonch haqida mulohaza qilish mumkin.'],
 [48,4,'Oyatda mo‘minlar qalbiga sokinlik tushirilishi zikr qilinadi. Iymon bilan ichki osoyishtalik o‘rtasidagi bog‘liqlik haqida o‘ylash mumkin.']]],
 ['sabr',/sabr|chidam|sinov|charcha|mushkul|mashaqqat/,[
 [2,153,'Oyat sabr va namoz orqali yordam so‘rashga chorlaydi. Sabrning ibodat bilan birga tilga olinishi diqqatga sazovor.'],
 [16,127,'Payg‘ambarga sabr qilish buyurilib, sabr Allohning yordami bilan bo‘lishi eslatiladi. Bosiqlik va tavakkul haqida o‘ylash mumkin.']]],
 ['umid',/umid|gunoh|tavba|kechir|pushaymon|xato/,[
 [4,110,'Yomonlikdan keyin mag‘firat so‘rash haqida so‘z boradi. Oyat Allohning kechirimliligi va mehrini eslatadi.'],
 [42,25,'Oyatda Alloh bandalarining tavbasini qabul qilishi aytiladi. Xatoni tan olish va undan qaytish haqida o‘ylash mumkin.']]],
 ['rizq',/rizq|pul|qarz|kredit|boylik|kambagal|daromad|ishsiz|ish top|kasb|mehnat/,[
 [65,3,'Oyatda kutilmagan tomondan rizq berilishi va tavakkul zikr etiladi. Bu ma’noni muayyan moliyaviy natija va’dasi sifatida tushunmaslik kerak.'],
 [67,15,'Yer yuzida yurish va Alloh bergan rizqdan bahramand bo‘lish eslatiladi. Mehnat va ne’matning qadri haqida mulohaza qilish mumkin.'],
 [2,280,'Qarzdor qiynalganda unga muhlat berish haqida so‘z boradi. Bu oyat muomalada rahmdillikni eslatadi.']]],
 ['oila',/oila|nikoh|turmush|munosabat|sevg|sevgi|sevaman|muhabbat|farzand|turmush|\bota|\bona|sevib|sevgan/,[
 [30,21,'Juftlar orasidagi mehr va rahm-shafqat Allohning belgilaridan deb tilga olinadi. Yaqin munosabatlarda osoyishtalikning o‘rni haqida o‘ylash mumkin.'],
 [25,74,'Oyatda juftlar va farzandlar ko‘z quvonchi bo‘lishini so‘rab qilingan duo keladi. Oiladagi ezgulik va o‘rnak bo‘lish mas’uliyati eslatiladi.'],
 [17,23,'Oyat ota-onaga yaxshilik qilish va hurmat bilan so‘zlashni ta’kidlaydi. Ayniqsa keksalikda muloyim muomala muhimligi eslatiladi.']]],
 ['ilm',/ilm|oqish|oqiy|talim|imtihon|dars|talaba|maktab|bilim/,[
 [20,114,'Oyatda ilmni ziyoda qilishni so‘rash o‘rgatiladi. O‘rganishda shoshmaslik va kamtarlik haqida mulohaza qilish mumkin.'],
 [96,1,'O‘qish yaratgan Robbining nomi bilan bog‘lanadi. Bu ilmga intilishning ma’naviy tomonini eslatadi.']]],
 ['shukr',/shuk|nemat|baxt|quvon|xursand/,[
 [14,7,'Oyat shukr va ne’matning ziyoda bo‘lishini bog‘laydi. Bor ne’matlarni qanday qadrlayotganimiz haqida o‘ylash mumkin.'],
 [31,12,'Luqmonga hikmat va shukr qilish amri berilgani eslatiladi. Shukrning foydasi insonning o‘ziga qaytadi.']]],
 ['bosiqlik',/qaror|tanlov|ikkilan|gazab|jahl|urush|janjal|asab|adash|maslahat/,[
 [3,159,'Oyatda yumshoqlik, maslahatlashish va qarordan keyin tavakkul qilish tilga olinadi. Qaror oldidan boshqalarni tinglashning qadri haqida o‘ylash mumkin.'],
 [41,34,'Yomonlikka yaxshiroq muomala bilan javob berish eslatiladi. Bu kelishmovchilikda bosiqlikning o‘rni haqida mulohazaga chorlaydi.']]],
 ['duo',/duo|shifo|kasal|bemor|ogri|sogliq|salomat|ibodat|namoz/,[
 [21,83,'Ayyub alayhissalom boshiga kulfat tushganini aytib, Allohning rahmatini eslaydi. Bu duoda dardni aytish va umid birga keladi.'],
 [2,186,'Oyatda Allohning yaqinligi va duo qiluvchiga javob berishi zikr etiladi. Duo va iymon orasidagi bog‘liqlik haqida o‘ylash mumkin.'],
 [26,80,'Ibrohim alayhissalom kasal bo‘lganda shifoni Alloh berishini eslaydi. Bu so‘zlar shifo tilash va tavakkul haqida mulohazaga chorlaydi.']]]
];
export const extra=groups.flatMap(([topic,,rows])=>rows.map(([sura,aya,text])=>({topic,sura,aya,text})));
export function findTopic(value){
 const s=uzbekLatin(value).toLowerCase().replace(/['‘’ʻʼ`]/g,'');
 return groups.find(([,pattern])=>pattern.test(s))?.[0];
}
