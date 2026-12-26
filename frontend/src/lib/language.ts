/** Hindi words people type or say in Latin letters. None of them is an English word. */
const HINGLISH =
  /\b(kya|kyu|kyun|kyon|hai|hain|nahi|nahin|mujhe|mera|meri|mere|tum|tumhara|aap|aapka|kaise|kaisa|kaun|kahan|kab|karo|karna|kar|raha|rahi|rahe|batao|bata|chahiye|accha|acha|theek|thik|haan|abhi|yaar|bhai|kitna|kitne|aur|mein|hoon|gaya|dikhao|chalao|kholo|bolo|suno|aaj|kal|mausam)\b/gi;

/** Cyrillic: the script Russian is written in. */
const CYRILLIC = /[\u0400-\u04ff]/;

/** Is this sentence Hindi? One Hindi name in an English sentence doesn't make it Hindi. */
export function isHindi(text: string): boolean {
  const words = text.match(/[\p{L}\p{M}]+/gu) ?? [];
  const deva = words.filter((w) => /[\u0900-\u097f]/.test(w)).length;
  return deva > 0 && deva >= words.length / 3;
}

/** Is this sentence Russian? A Cyrillic name in an English sentence doesn't make it Russian. */
export function isRussian(text: string): boolean {
  const words = text.match(/[\p{L}\p{M}]+/gu) ?? [];
  const cyr = words.filter((w) => CYRILLIC.test(w)).length;
  return cyr > 0 && cyr >= words.length / 3;
}

/** The language Ultron answers in: Russian, whatever the user writes in. */
const REPLY_RULE = 'The user just spoke Russian: answer this in Russian, as always.';

/**
 * Added to the rules for one answer: the language of what was just said, so
 * earlier talk in another one doesn't decide. Russian is the answer language,
 * so only a Hindi message changes it.
 */
export function replyIn(said: string, lang: string): string {
  if (!/^en/.test(lang)) return ''; // Hindi, Portuguese and Russian are chosen in Settings
  const words = said.match(/[\p{L}\p{M}]+/gu) ?? [];
  if (!words.length) return '';
  const hinglish = said.match(HINGLISH)?.length ?? 0;
  if (isHindi(said) || (hinglish >= 2 && hinglish >= words.length / 4) || (hinglish === 1 && words.length <= 3))
    return ' The user just spoke Hindi: answer this in simple Hindi, in Devanagari script.';
  return REPLY_RULE;
}
