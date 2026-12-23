// The request that people paste into any AI chat.
const ended = (text) => (/\p{P}$/u.test(text) ? text : `${text}.`);
export const requestText = ({ topic }) =>
  `Write the spoken script for a 30 second vertical video about: ${ended(topic.trim() || 'why cats purr')}
Rules: 8 short sentences, each on its own line, with 6 to 14 words. The first one is a surprising fact or a question. The next ones explain it step by step, from cause to result. The last one says what it means for the viewer. Every sentence says one true, specific thing that can be drawn: name real things, places, years or numbers, and only facts you are sure of. Everyday words. No filler, no poetry, no emojis, no headings, no camera directions. Reply with the script only.`;
