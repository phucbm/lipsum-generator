import {track} from './analytics.js';

/** Service worker (production only) + an unobtrusive "Install app" button. */
export function initPwa(){
    if(import.meta.env.PROD && 'serviceWorker' in navigator){
        window.addEventListener('load', () => {
            navigator.serviceWorker.register('/sw.js').catch(() => {
            });
        });
    }

    const button = document.querySelector('[data-install]');
    let deferred = null;
    window.addEventListener('beforeinstallprompt', event => {
        event.preventDefault();
        deferred = event;
        if(button) button.hidden = false;
    });
    button?.addEventListener('click', async() => {
        if(!deferred) return;
        deferred.prompt();
        await deferred.userChoice;
        deferred = null;
        button.hidden = true;
    });
    window.addEventListener('appinstalled', () => {
        if(button) button.hidden = true;
        track('pwa_install');
    });
}
