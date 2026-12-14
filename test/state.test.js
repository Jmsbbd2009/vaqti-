import test from 'node:test';
import assert from 'node:assert/strict';
import { defaults, hydrate, liveTimesFor, nearestCity, reminderEvents, timetableKey, timesFor } from '../src/state.js';
import { cities } from '../src/prayer.js';

test('saqlangan tanlovlar standart sozlamalar bilan birlashadi', () => {
  const state = hydrate({ city: 'Buxoro', sounds: { Asr: 'off' }, counts: { Subhanalloh: 33 } });
  assert.equal(state.city, 'Buxoro');
  assert.equal(state.sounds.Asr, 'off');
  assert.equal(state.sounds.Bomdod, 'azon');
  assert.equal(state.counts.Subhanalloh, 33);
  assert.equal(nearestCity(...cities.Toshkent), 'Toshkent');
});

test('eslatmalar O‘zbekiston vaqti, tuzatish va Juma bo‘yicha hisoblanadi', () => {
  const state = hydrate({ offsets: { Bomdod: 7 }, pre: 15, fridayTime: '08:30' });
  state.timetable = { key: timetableKey(state), days: { '2026-12-11': { Bomdod: 360, Quyosh: 459, Peshin: 737, Asr: 913, Shom: 1014, Xufton: 1108 } } };
  const now = Date.UTC(2026, 11, 10, 19, 0); // Juma 00:00, UTC+5
  const events = reminderEvents(state, now, 1);
  assert.equal(events.length, 11);
  assert.ok(events.every((event, i) => event.at > now && (i === 0 || event.at >= events[i - 1].at)));
  assert.equal(events.find(x => x.tag === '2026-12-11-friday').at, Date.UTC(2026, 11, 11, 3, 30));
  const t = liveTimesFor(state, new Date(Date.UTC(2026, 11, 11)));
  assert.equal(events.find(x => x.tag === '2026-12-11-Bomdod').at, Date.UTC(2026, 11, 11) + (t.Bomdod - 300) * 60000);
  assert.equal(events.find(x => x.tag === '2026-12-11-Bomdod-pre').at, Date.UTC(2026, 11, 11) + (t.Bomdod - 315) * 60000);
});

test('o‘chirilgan namoz va oldindan signal rejalashtirilmaydi', () => {
  const state = hydrate({ ...defaults, pre: 0, enabled: { ...defaults.enabled, Asr: false }, friday: false });
  state.timetable = { key: timetableKey(state), days: { '2026-12-11': { Bomdod: 360, Quyosh: 459, Peshin: 737, Asr: 913, Shom: 1014, Xufton: 1108 } } };
  const events = reminderEvents(state, Date.UTC(2026, 11, 10, 19, 0), 1);
  assert.equal(events.length, 4);
  assert.ok(events.every(x => !x.tag.includes('Asr') && !x.tag.endsWith('-pre')));
});

test('API jadvali bo‘lmasa taxminiy vaqtni haqiqiy jadval deb ko‘rsatmaydi', () => {
  const state = hydrate();
  assert.equal(liveTimesFor(state), null);
  assert.deepEqual(reminderEvents(state, Date.UTC(2026, 11, 10, 19, 0), 1), []);
});

test('eski foydalanuvchi bir marta tungi mavzuga o‘tadi va keyingi tanlovini saqlaydi',()=>{
 const first=hydrate({dark:false,counts:{Subhanalloh:71},permissionSetupAsked:true});
 assert.equal(first.dark,true);
 assert.equal(first.counts.Subhanalloh,71);
 assert.equal(first.permissionSetupAsked,true);
 assert.equal(hydrate({...first,dark:false}).dark,false);
});
