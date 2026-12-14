import './mascot.css';
import { mountMascot } from './mascot.js';

const mascot = mountMascot(document.getElementById('mascot'), { base: './assets/' });
// Silent mode cannot be read by browsers. Call this from your own toggle:
// mascot.set({ silent: true });
// For your own music player: mascot.set({ headphones: true });
