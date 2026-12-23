// Starts the page of one creator. Like main.js, it only knows the files in src/ui/.
import { startCreator } from './ui/creator.js';

await startCreator(new URLSearchParams(location.search).get('id'));
window.ready = true;
