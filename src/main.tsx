import { createRoot } from 'react-dom/client';
import '@fontsource-variable/anek-latin'; import '@fontsource-variable/anek-kannada'; import '@fontsource-variable/anek-devanagari';
import '@fontsource/kanit/latin-700.css'; import '@fontsource/kanit/latin-800-italic.css';
import './index.css';
import App from './App';
import { startAutopilot } from './autopilot';
startAutopilot();
createRoot(document.getElementById('root')!).render(<App />);
if (import.meta.env.PROD && 'serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
