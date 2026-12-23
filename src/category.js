// Starts the page of one category. Like main.js, it only knows the files in src/ui/.
import { startCategory } from './ui/category.js';

await startCategory(new URLSearchParams(location.search).get('id') ?? undefined);
window.ready = true;
