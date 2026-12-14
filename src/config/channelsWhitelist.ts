export type Category = 'official' | 'stories' | 'growth';
export type Channel = {handle:string; category:Category};
export type Clip = Channel & {videoId:string; title:string; start:number; end:number};
export const CHANNELS: readonly Channel[] = [
  {"handle":"@Muslimuzz","category":"official"},
  {"handle":"@MuslimUzLive","category":"official"},
  {"handle":"@Fatvouzb","category":"official"},
  {"handle":"@islomuz","category":"official"},
  {"handle":"@HilolTV","category":"official"},
  {"handle":"@AlQuranuz","category":"official"},
  {"handle":"@Shariatuz","category":"official"},
  {"handle":"@IslomSaboqlariuzb","category":"official"},
  {"handle":"@ziyomediamarkazi9852","category":"official"},
  {"handle":"@ICCU_Official","category":"official"},
  {"handle":"@XizrAbdulkarim","category":"stories"},
  {"handle":"@AbdukarimMirzayev2002","category":"stories"},
  {"handle":"@YOLDAGIODAM","category":"stories"},
  {"handle":"@IkromSharif","category":"stories"},
  {"handle":"@Alohidamavzu","category":"stories"},
  {"handle":"@Osmondagibolalar","category":"stories"},
  {"handle":"@MSVRPODCAST","category":"stories"},
  {"handle":"@MuhammadaliEshonqulov","category":"growth"},
  {"handle":"@Alimoff","category":"growth"},
  {"handle":"@Texnoplov","category":"growth"},
  {"handle":"@Sigmapodcastuz","category":"growth"},
  {"handle":"@najottalim","category":"growth"},
  {"handle":"@AsoschilarPodcast","category":"growth"},
  {"handle":"@UmidjonEshmukhamedov","category":"growth"},
  {"handle":"@pdpuz","category":"growth"}
];
export const FALLBACK_VIDEOS: Clip[] = [
  {"handle":"@islomuz","category":"official","videoId":"i7gnwxPMZug","title":"Qur’onni Qur’on bilan tafsir qilish","start":30,"end":80},
  {"handle":"@islomuz","category":"official","videoId":"VP21QFiivZs","title":"Islom – ma’rifat dini","start":30,"end":80},
  {"handle":"@islomuz","category":"official","videoId":"xP9CztMY8m4","title":"Ish vaqtida namoz o‘qish","start":30,"end":80},
  {"handle":"@Osmondagibolalar","category":"stories","videoId":"q1at4hm-6ok","title":"Abdukarim Mirzayev bilan suhbat","start":266,"end":316},
  {"handle":"@Osmondagibolalar","category":"stories","videoId":"4cjDmGkXCLU","title":"Otasining ismi bilan faxrlangan yigit","start":30,"end":80},
  {"handle":"@Osmondagibolalar","category":"stories","videoId":"kG0MA_NY_sc","title":"Ota-onaning orzusi","start":30,"end":80},
  {"handle":"@najottalim","category":"growth","videoId":"flDmNixkAV8","title":"Ta’lim uslublari","start":30,"end":80},
  {"handle":"@najottalim","category":"growth","videoId":"4DloCR1BKBQ","title":"Bizning talabalar","start":30,"end":80},
  {"handle":"@najottalim","category":"growth","videoId":"sPFVKweEW58","title":"O‘z kompaniyamga asos solmoqchiman","start":30,"end":80}
];
