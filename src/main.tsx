import React from 'react';import ReactDOM from 'react-dom/client';import { registerSW } from 'virtual:pwa-register';import App from './App';import './styles/global.css';
// Register the service worker; with registerType 'autoUpdate' the page reloads itself
// as soon as a newly deployed version is installed, so users never stay on an old build.
// Also check for a new version every hour for tabs/apps left open.
registerSW({ immediate: true, onRegisteredSW(_url, reg) { if (reg) setInterval(() => { reg.update(); }, 60 * 60 * 1000); } });
ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><App/></React.StrictMode>);
