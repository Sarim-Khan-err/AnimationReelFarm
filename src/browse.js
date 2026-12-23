// Starts the lists: all categories, all creators, what the person saved, and the results of a search. Like main.js, it
// only knows the files in src/ui/.
import { startBrowse } from './ui/browse.js';

await startBrowse(Object.fromEntries(new URLSearchParams(location.search)));
window.ready = true;
