// A writing-system option for QuranEnc's Uzbek Cyrillic text. The source text
// remains unchanged; this only changes how the user sees the translation.
const letters = {
  а: 'a',
  б: 'b',
  в: 'v',
  г: 'g',
  д: 'd',
  е: 'e',
  ё: 'yo',
  ж: 'j',
  з: 'z',
  и: 'i',
  й: 'y',
  к: 'k',
  л: 'l',
  м: 'm',
  н: 'n',
  о: 'o',
  п: 'p',
  р: 'r',
  с: 's',
  т: 't',
  у: 'u',
  ф: 'f',
  х: 'x',
  ц: 'ts',
  ч: 'ch',
  ш: 'sh',
  ъ: 'ʼ',
  ь: '',
  э: 'e',
  ю: 'yu',
  я: 'ya',
  ў: 'o‘',
  қ: 'q',
  ғ: 'g‘',
  ҳ: 'h',
  ы: 'i',
  щ: 'shch',
};

export function uzbekLatin(value) {
  return String(value || '').replace(/[А-Яа-яЁёЎўҚқҒғҲҳ]/g, (letter, index, text) => {
    const lower = letter.toLowerCase();
    const previous = text[index - 1] || '';
    const mapped =
      lower === 'е' &&
      (!previous || !/[А-Яа-яЁёЎўҚқҒғҲҳ]/.test(previous) || /[аъьоэеиёуюяөү]/i.test(previous))
        ? 'ye'
        : letters[lower];
    if (mapped === undefined) return letter;
    return letter === lower ? mapped : mapped.charAt(0).toUpperCase() + mapped.slice(1);
  });
}
