// Starts the homepage. Like main.js, it only knows the files in src/ui/.
import { forward } from './ui/forward.js';
import { startHome } from './ui/home.js';

if (!forward()) await startHome();
window.ready = true;
