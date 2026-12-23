// Starts the lists: all categories, all creators, and what the person saved. Like main.js, it only knows the files in src/ui/.
import { startBrowse } from './ui/browse.js';

await startBrowse(new URLSearchParams(location.search).get('show'));
window.ready = true;
