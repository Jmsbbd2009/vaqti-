export function signedTurn(target, heading) {
  if (!Number.isFinite(target) || !Number.isFinite(heading)) return null;
  return ((target - heading + 540) % 360) - 180;
}

export function qiblaInstruction(target, heading, accuracy = 0) {
  const turn = signedTurn(target, heading);
  if (turn === null) return 'Kompas sensori kutilmoqda';
  if (accuracy < 2) return 'Telefonni 8 shaklida harakatlantirib kompasni sozlang';
  if (Math.abs(turn) <= 8) return 'Qiblaga qarab turibsiz';
  return `${Math.round(Math.abs(turn))}° ${turn > 0 ? 'o‘ngga' : 'chapga'} buriling`;
}
