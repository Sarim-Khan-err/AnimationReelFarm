// DeepSeek, with the person's own key. It takes well under one cent for a script from their balance.
import { chat } from './chat.js';

const ADDRESS = 'https://api.deepseek.com/chat/completions';
const BODY = { model: 'deepseek-flash', thinking: { type: 'disabled' } }; // thinking is slower and costs more

export const ask = ({ text, key, signal }) => chat({ address: ADDRESS, key, body: BODY, text, signal });
