/**
 * "AK" for "Ayesha Khan"; the last two digits for a number without a name; "?" when there is nothing.
 * Its own module (feature 012), so avatars can use it without pulling in a whole screen's code.
 */
export function initials(name: string): string {
  const words = name.replace(/[^\p{L}\p{N} ]/gu, ' ').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  if (/^\d+$/.test(words.join(''))) return words.join('').slice(-2);
  return (words[0]![0]! + (words.length > 1 ? words[words.length - 1]![0]! : '')).toUpperCase();
}
