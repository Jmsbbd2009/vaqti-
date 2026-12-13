import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { uzbekLatin } from '../src/uzbekLatin.js';

test('Uzbek Cyrillic translation can be read in Latin without changing Arabic', () => {
  assert.equal(uzbekLatin('Бас, албатта, бир қийинчилик билан бир осонлик бордир.'), 'Bas, albatta, bir qiyinchilik bilan bir osonlik bordir.');
  assert.equal(uzbekLatin('Ғафур, маъно, ўзбекча, шукр, ҳаёт.'), 'G‘afur, maʼno, o‘zbekcha, shukr, hayot.');
  assert.equal(uzbekLatin('فَإِنَّ مَعَ ٱلْعُسْرِ يُسْرًا'), 'فَإِنَّ مَعَ ٱلْعُسْرِ يُسْرًا');
});
