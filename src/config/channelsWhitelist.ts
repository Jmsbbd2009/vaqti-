export type Category = 'official' | 'stories' | 'growth';
export type Channel = { handle: string; category: Category; channelId?: string; alias?: string };
export type Clip = Pick<Channel, 'handle' | 'category'> & {
  videoId: string;
  title: string;
  start: number;
  end: number;
};
// Pin each account so a reassigned handle cannot add an unrelated uploader.
export const CHANNELS: readonly Channel[] = [
  {
    handle: '@Muslimuzz',
    category: 'official',
    channelId: 'UCLbdL0ibb4zqlqe7LRNOSNQ',
  },
  {
    handle: '@MuslimUzLive',
    category: 'official',
    channelId: 'UCQGFSBrqwBCKY5SYk_6wm7A',
  },
  {
    handle: '@Fatvouzb',
    category: 'official',
    channelId: 'UCyUXSz54q2sHaxm8o4ky8YQ',
  },
  {
    handle: '@islomuz',
    category: 'official',
    channelId: 'UCcSZr1or1h5dx4bYEMqfEvA',
  },
  {
    handle: '@HilolTV',
    category: 'official',
    channelId: 'UCQMTQd9PJ16aWV7dJb37JOw',
  },
  {
    handle: '@AlQuranuz',
    category: 'official',
    channelId: 'UCfLQuhJsVgpgpkIz-BnVa_w',
  },
  {
    handle: '@Shariatuz',
    category: 'official',
    channelId: 'UCWZs6ddT_qHnjW_pyt44lsw',
  },
  {
    handle: '@IslomSaboqlariuzb',
    category: 'official',
    channelId: 'UCDe1Aw86Ypy9m2bkMvaFI6g',
  },
  {
    handle: '@ziyomediamarkazi9852',
    category: 'official',
    channelId: 'UCtlOlgjpkYvxKhEOcgkE-jA',
  },
  {
    handle: '@ICCU_Official',
    category: 'official',
    channelId: 'UCghyr-cYQSU_vMKSQ4WnK4w',
  },
  {
    handle: '@XizrAbdulkarim',
    category: 'stories',
    channelId: 'UCbVzDhrXIf2npiyb9V7GpbQ',
  },
  {
    handle: '@AbdukarimMirzayev2002',
    category: 'stories',
    channelId: 'UCQJ6VyqVtkRMjgMK3WmNZNw',
  },
  {
    handle: '@YOLDAGIODAM',
    category: 'stories',
    channelId: 'UCBqoaFQo00m51gzGrGuLOgw',
  },
  {
    handle: '@IkromSharif',
    category: 'stories',
    channelId: 'UC6q44iRQZDOi1FjyFU2EJow',
  },
  {
    handle: '@Alohidamavzu',
    category: 'stories',
    channelId: 'UCoWnSup-1J9r26_E0S5nLBQ',
  },
  {
    handle: '@Osmondagibolalar',
    category: 'growth',
    channelId: 'UCoE766Za9zRVPbivBAU1obA',
  },
  {
    handle: '@MSVRPODCAST',
    category: 'stories',
    channelId: 'UC1LnuFz7cu5oVSHdhiATlPg',
    alias: '@msvr_uz',
  },
  {
    handle: '@MuhammadaliEshonqulov',
    category: 'growth',
    channelId: 'UCEb8YhscR9ztDbAhBYw3nNw',
  },
  {
    handle: '@Alimoff',
    category: 'growth',
    channelId: 'UCQbFspjkx_uy3lJvCcDM9Yw',
  },
  {
    handle: '@Texnoplov',
    category: 'growth',
    channelId: 'UCz3k3iCV4zH4kpcJRDR1RdQ',
  },
  {
    handle: '@Sigmapodcastuz',
    category: 'growth',
    channelId: 'UC6ori1JrTlZsFtrMqa9DFMg',
  },
  {
    handle: '@najottalim',
    category: 'growth',
    channelId: 'UCytCYl147IJuJrqEsT4kg5Q',
  },
  {
    handle: '@AsoschilarPodcast',
    category: 'growth',
    channelId: 'UC7zzAjof5CuVqJmfz0qzXeQ',
    alias: '@asoschilar',
  },
  {
    handle: '@UmidjonEshmukhamedov',
    category: 'growth',
    channelId: 'UC_3rxn1sgErbLOD-lQDOKUQ',
  },
  {
    handle: '@pdpuz',
    category: 'growth',
    channelId: 'UCLRXXDGv3L_gGxUHFY8D45g',
  },
  { handle: "@OtabekMahkamov", category: "stories" },
  { handle: "@Subyektiv", category: "stories" },
  { handle: "@LolazorPodcast", category: "stories" },
  { handle: "@FikrYetakchilari", category: "stories" },
  { handle: "@Ustozlar", category: "stories" },
  { handle: "@XurshidDaliyev", category: "stories" },
  { handle: "@MFactoruz", category: "growth" },
  { handle: "@HasanMamasaidov", category: "growth" },
  { handle: "@HusanMamasaidov", category: "growth" },
  { handle: "@TemurbekAdhamov", category: "growth" },
  { handle: "@AlisherSadullaev", category: "growth" },
  { handle: "@Kunduziy", category: "growth" },
  { handle: "@IbratFarzandlari", category: "growth" },
  { handle: "@Muhsinjon", category: "growth" },
  { handle: "@NimaGapPodcast", category: "growth" },
];
export const FALLBACK_VIDEOS: Clip[] = [
  {
    handle: '@Muslimuzz',
    category: 'official',
    title: 'Eng go‘zal xislatlar',
    videoId: 'IIvosPXc3AQ',
    start: 30,
    end: 80,
  },
  {
    handle: '@islomuz',
    category: 'official',
    title: 'Niyatning turlari',
    videoId: 'cssBqAK3cGY',
    start: 30,
    end: 80,
  },
  {
    handle: '@Shariatuz',
    category: 'official',
    title: 'Allohdan umid qilish haqida',
    videoId: '0MSBHxpdsy4',
    start: 30,
    end: 80,
  },
  {
    handle: '@AbdukarimMirzayev2002',
    category: 'stories',
    title: 'Xotirjamlik siri',
    videoId: 'xypR-YL83hY',
    start: 0,
    end: 50,
  },
  {
    handle: '@YOLDAGIODAM',
    category: 'stories',
    title: 'Qiyinchilikdan so‘ng kelgan najot hikoyasi',
    videoId: '_7b1jGfqNqk',
    start: 30,
    end: 80,
  },
  {
    handle: '@Osmondagibolalar',
    category: 'growth',
    title: 'Ta’lim va katta maqsadlar',
    videoId: 'm3gGAWqQ-kk',
    start: 30,
    end: 80,
  },
  {
    handle: '@pdpuz',
    category: 'growth',
    title: 'O‘zgarish qilish hech qachon kech emas',
    videoId: 'VrZ8JUIbqh8',
    start: 30,
    end: 80,
  },
  {
    handle: '@MuhammadaliEshonqulov',
    category: 'growth',
    title: 'Tiklanish va ishtiyoq bilan yashash',
    videoId: '66UhJECgii4',
    start: 30,
    end: 80,
  },
  {
    handle: '@AsoschilarPodcast',
    category: 'growth',
    title: 'Sun’iy intellekt haqida suhbat',
    videoId: 'XUnEvzI8VQY',
    start: 0,
    end: 50,
  },
];
