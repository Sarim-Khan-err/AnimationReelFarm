// The request that people paste into any AI chat.
const ended = (text) => (/\p{P}$/u.test(text) ? text : `${text}.`);
export const requestText = ({ topic }) =>
  `Write a script for a 30 second vertical video about: ${ended(topic.trim() || 'why cats purr')}
Rules: 8 short sentences. The first one is a question or a surprising fact. Everyday words. One clear thing to picture in every sentence. No emojis, no headings, no camera directions. Reply with the script only.`;
