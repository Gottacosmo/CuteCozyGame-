/**
 * Local-only client-side chat moderation filter.
 * Messages are transmitted raw so players with moderation OFF see unfiltered text,
 * while players who toggle moderation ON see filtered text locally.
 */

const BLOCKED_TERMS = [
  'fuck',
  'fucking',
  'fucker',
  'shit',
  'shitty',
  'bitch',
  'asshole',
  'bastard',
  'dick',
  'cock',
  'pussy',
  'cunt',
  'whore',
  'slut',
  'motherfucker',
  'bullshit',
  'dumbass',
  'jackass',
  'fag',
  'faggot',
  'retard',
  'retarded',
  'nigger',
  'nigga',
  'crap',
  'damn',
  'hell',
  'piss',
];

// Build boundary-aware regexes so normal words like "hello" or "classic" aren't hit
const TERM_REGEXES = BLOCKED_TERMS.map((term) => {
  // Allow simple leetspeak substitutions inside known bad words
  const pattern = term
    .split('')
    .map((ch) => {
      if (ch === 'a') return '[a@4]';
      if (ch === 'e') return '[e3]';
      if (ch === 'i') return '[i1!]';
      if (ch === 'o') return '[o0]';
      if (ch === 's') return '[s$5]';
      return ch;
    })
    .join('+');
  return new RegExp(`\\b${pattern}(?:s|ed|ing|er)?\\b`, 'gi');
});

export function filterChatText(text, moderationEnabled) {
  if (!moderationEnabled || !text) return text;
  let result = text;
  for (const rx of TERM_REGEXES) {
    result = result.replace(rx, (match) => {
      if (match.length <= 2) return '**';
      return match[0] + '*'.repeat(match.length - 2) + match[match.length - 1];
    });
  }
  return result;
}
