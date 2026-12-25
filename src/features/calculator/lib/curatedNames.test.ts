import { describe, expect, it } from 'vitest';
import { getBrowsableNameList, searchNameTransliterations } from './nameTransliterations';

/** The 52 names the Phase 1 brief adds, exactly as spelled there, with their Latin aliases. */
const CURATED: [string, string[]][] = [
  ["إدريس", ["idris", "idrisu"]],
  ["هود", ["hud", "hudu"]],
  ["لوط", ["lut", "lutu"]],
  ["إسحاق", ["ishaq", "ishaku"]],
  ["يعقوب", ["yakub", "yakubu", "ya'qub"]],
  ["شعيب", ["shuaib", "shuaibu"]],
  ["هارون", ["harun", "haruna"]],
  ["أبو بكر", ["abubakar", "abu bakr"]],
  ["سعد", ["saad", "sa'ad", "sadu"]],
  ["الزبير", ["zubair", "zubairu"]],
  ["سلمان", ["salman", "salmanu"]],
  ["معاذ", ["muaz", "muazu", "moaz"]],
  ["العباس", ["abbas", "abbasi"]],
  ["الحسن", ["hassan", "hasan"]],
  ["الحسين", ["hussaini", "hussein", "husain"]],
  ["زيد", ["zaid", "zaidu", "zayd"]],
  ["طلحة", ["talha", "talhah"]],
  ["عبد القادر", ["abdulkadir", "abdulkadiri", "abdul qadir"]],
  ["عبد الوهاب", ["abdulwahab", "abdul wahab"]],
  ["عبد السلام", ["abdulsalam", "abdusalami", "abdul salam"]],
  ["عبد الحكيم", ["abdulhakeem", "abdulhakim"]],
  ["عبد الحميد", ["abdulhamid", "abdulhameed"]],
  ["عبد النور", ["abdulnoor", "abdunnur"]],
  ["عبد الباسط", ["abdulbasit", "abdulbasiru"]],
  ["محمود", ["mahmud", "mahmudu", "mahmood"]],
  ["بشير", ["bashir", "bashiru"]],
  ["ناصر", ["nasir", "nasiru"]],
  ["صديق", ["sadiq", "sadiku"]],
  ["حبيب", ["habib", "habibu"]],
  ["جميل", ["jamil", "jamilu"]],
  ["منير", ["munir", "muniru"]],
  ["حليم", ["halim", "halimu"]],
  ["فريد", ["farid", "faridu"]],
  ["مبارك", ["mubarak", "mubaraku"]],
  ["نجيب", ["najib", "najibu"]],
  ["توفيق", ["tawfiq", "taufiku"]],
  ["لطيف", ["latif", "latifu"]],
  ["أم كلثوم", ["umm kulthum", "ummi kulsum"]],
  ["آسية", ["asiya", "asiyatu"]],
  ["بلقيس", ["bilkisu", "bilqis"]],
  ["هاجر", ["hajar", "hajara", "hajaratu"]],
  ["زليخة", ["zulaikha", "zulaikhatu", "zuleha"]],
  ["حليمة", ["halima", "halimatu"]],
  ["رحمة", ["rahma", "rahmatu"]],
  ["سكينة", ["sakina", "sakinatu"]],
  ["جميلة", ["jamila", "jamilatu"]],
  ["سعيدة", ["saida", "saidatu"]],
  ["عزيزة", ["aziza", "azizatu"]],
  ["لطيفة", ["latifa", "latifatu"]],
  ["منيرة", ["munira", "munirat"]],
  ["طاهرة", ["tahira", "tahiratu"]],
  ["صالحة", ["saliha", "salihatu"]],
];

describe('curated 100-name picker', () => {
  const browsable = new Set(getBrowsableNameList().map((n) => n.arabic));
  it('lists all 52 added names, spelled exactly as given and without tashkīl', () => {
    expect(CURATED).toHaveLength(52);
    for (const [arabic] of CURATED) {
      expect(browsable.has(arabic), arabic).toBe(true);
      expect(arabic).not.toMatch(/[\u064B-\u0652]/);
    }
  });
  it('finds every added name by each of its Latin aliases', () => {
    for (const [arabic, aliases] of CURATED)
      for (const a of aliases) expect(searchNameTransliterations(a).map((m) => m.arabic), a).toContain(arabic);
  });
  it('keeps the existing entries (ابو بكر, حسن, حسين) and offers at least 100 distinct names', () => {
    for (const kept of ['ابو بكر', 'حسن', 'حسين']) expect([...browsable].some((a) => a.replace(/[\u064B-\u0652]/g, '') === kept), kept).toBe(true);
    expect(browsable.size).toBeGreaterThanOrEqual(100);
  });
});
