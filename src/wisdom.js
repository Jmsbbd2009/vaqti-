// Short Uzbek paraphrases, not verbatim quotations.
const sayings=[
 [1,'Amalning qadri niyatga bog‘liq.'],
 [13,'O‘zingiz uchun istagan yaxshilikni birodaringizga ham ravo ko‘ring.'],
 [6018,'Yaxshi so‘z ayting yoki sukut saqlang.'],
 [6114,'Haqiqiy kuch g‘azab paytida o‘zini boshqara olishdadir.'],
 [52,'Halol va harom orasidagi shubhali ishlardan saqlanish din va obro‘ni asraydi.'],
 [69,'Osonlashtiring, qiyinlashtirmang. Xushxabar bering, bezdirmang.'],
 [5027,'Qur’onni o‘rganib, uni boshqalarga o‘rgatish eng yaxshi amallardandir.'],
 [6464,'Allohga eng sevimli amal oz bo‘lsa ham muntazam bajarilganidir.'],
 [2989,'Yaxshi so‘z ham sadaqadir.'],
 [10,'Musulmonning tili va qo‘lidan boshqa musulmonlar omonda bo‘ladi.'],
 [5997,'Boshqalarga rahm qilmagan kishiga rahm qilinmaydi.'],
 [2072,'O‘z qo‘li bilan mehnat qilib topgan taomdan yaxshiroq taom yo‘q.'],
 [6412,'Ko‘pchilik qadriga yetmaydigan ikki ne’mat bor — sog‘lik va bo‘sh vaqt.'],
 [2442,'Birodarining hojatini chiqarishga yordam bergan kishiga Alloh yordam beradi.']
];
export function wisdom(date){
 const [id,body]=sayings[Math.floor(date.getTime()/86400000)%sayings.length];
 return {body,source:'Sahih al-Buxoriy, '+id+'-hadis mazmuni',url:'https://sunnah.com/bukhari:'+id};
}
