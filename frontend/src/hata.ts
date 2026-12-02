export class OturumYok extends Error {}
export class SistemYogun extends Error {}
export class Durduruldu extends Error {}
export const hataMetni = (e: unknown) =>
  e instanceof Error ? e.message : 'Beklenmeyen bir hata oldu. Yeniden deneyin.'
