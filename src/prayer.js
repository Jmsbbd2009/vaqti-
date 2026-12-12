// Solar calculation based on the NOAA equation of time and declination approximation.
// Local civil time is fixed at UTC+5 for the listed Uzbekistan cities.
export const cities = {
  Toshkent: [41.2995, 69.2401], Andijon: [40.7821, 72.3442], Samarqand: [39.6542, 66.9597],
  "Qo‘qon": [40.5286, 70.9425], Buxoro: [39.7670, 64.4550], Namangan: [40.9983, 71.6726],
  Fargona: [40.3894, 71.7843], Qarshi: [38.8610, 65.7891], Termiz: [37.2242, 67.2783],
  Navoiy: [40.0844, 65.3792], Urganch: [41.5500, 60.6333], Nukus: [42.4600, 59.6166],
  Jizzax: [40.1158, 67.8422], Guliston: [40.4897, 68.7842]
};
const rad = Math.PI / 180;
const deg = 180 / Math.PI;
const pad = n => String(n).padStart(2, '0');
export const minuteLabel = m => `${pad(Math.floor(((m % 1440) + 1440) % 1440 / 60))}:${pad(Math.floor(((m % 60) + 60) % 60))}`;
export function uzDate(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tashkent', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date);
  const p = Object.fromEntries(parts.map(x => [x.type, Number(x.value)]));
  return new Date(Date.UTC(p.year, p.month - 1, p.day));
}
export function timeInUzbekistan(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Tashkent', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).formatToParts(date);
  const p = Object.fromEntries(parts.map(x => [x.type, Number(x.value)]));
  return p.hour * 60 + p.minute + p.second / 60;
}
export function prayerTimes(date, lat, lon, asrFactor = 2) {
  const year = date.getUTCFullYear();
  const start = Date.UTC(year, 0, 0);
  const day = Math.floor((date.getTime() - start) / 86400000);
  // Fractional year uses 365/366 days.
  const days = (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / 86400000;
  const g = 2 * Math.PI / days * (day - 1);
  const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2*g) - 0.040849 * Math.sin(2*g));
  const decl = (0.006918 - 0.399912*Math.cos(g) + 0.070257*Math.sin(g) - 0.006758*Math.cos(2*g) + 0.000907*Math.sin(2*g) - 0.002697*Math.cos(3*g) + 0.00148*Math.sin(3*g));
  const noon = 720 - 4 * lon - eq + 300;
  const angle = altitude => {
    const x = (Math.sin(altitude*rad) - Math.sin(lat*rad)*Math.sin(decl)) / (Math.cos(lat*rad)*Math.cos(decl));
    return Math.acos(Math.max(-1, Math.min(1, x))) * deg * 4;
  };
  const asrAlt = Math.atan(1 / (asrFactor + Math.tan(Math.abs(lat*rad - decl)))) * deg;
  return {
    Bomdod: Math.round(noon - angle(-18)), Quyosh: Math.round(noon - angle(-0.833)),
    Peshin: Math.round(noon + 1), Asr: Math.round(noon + angle(asrAlt)),
    Shom: Math.round(noon + angle(-0.833)), Xufton: Math.round(noon + angle(-17))
  };
}
export function qiblaBearing(lat, lon) {
  const kaabaLat = 21.422487 * rad, delta = (39.826206 - lon) * rad, latitude = lat * rad;
  return (Math.atan2(Math.sin(delta), Math.cos(latitude)*Math.tan(kaabaLat) - Math.sin(latitude)*Math.cos(delta))*deg + 360) % 360;
}
export function nextPrayer(today, tomorrow, minute) {
  const names = ['Bomdod', 'Peshin', 'Asr', 'Shom', 'Xufton'];
  for (const name of names) if (today[name] > minute) return { name, time: today[name], remaining: today[name] - minute };
  return { name: 'Bomdod', time: tomorrow.Bomdod, remaining: 1440 - minute + tomorrow.Bomdod };
}
