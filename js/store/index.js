// The app only imports this file; it never knows which backend is active.
import { BACKEND } from '../config.js';

const store = BACKEND === 'firebase' ? await import('./firebase.js') : await import('./local.js');
export default store;
