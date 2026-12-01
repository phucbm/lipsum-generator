/**
 * GA4 with Google Consent Mode v2 (advanced): cookieless pings until the visitor accepts.
 * Without VITE_GA_ID at build time this module does nothing and no banner is shown.
 * Never send generated text: event params are types, numbers and labels only.
 */
const GA_ID = import.meta.env.VITE_GA_ID || '';
const CONSENT_KEY = 'lipsum-consent';

export const analyticsEnabled = Boolean(GA_ID);

function gtag(){
    window.dataLayer.push(arguments);
}

const banner = () => document.querySelector('[data-consent-banner]');

function showBanner(){
    const el = banner();
    if(el) el.hidden = false;
}

function hideBanner(){
    const el = banner();
    if(el) el.hidden = true;
}

function clearGaCookies(){
    const domain = location.hostname.split('.').slice(-2).join('.');
    for(const cookie of document.cookie.split(';')){
        const name = cookie.split('=')[0].trim();
        if(name === '_ga' || name.startsWith('_ga_')){
            for(const d of ['', `; domain=.${domain}`, `; domain=${location.hostname}`]){
                document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${d}`;
            }
        }
    }
}

export function setConsent(granted){
    localStorage.setItem(CONSENT_KEY, granted ? 'granted' : 'denied');
    if(GA_ID) gtag('consent', 'update', {analytics_storage: granted ? 'granted' : 'denied'});
    if(!granted) clearGaCookies();
    hideBanner();
}

export function initAnalytics(){
    if(!GA_ID) return;
    window.dataLayer = window.dataLayer || [];
    window.gtag = gtag;

    const saved = localStorage.getItem(CONSENT_KEY);
    gtag('consent', 'default', {
        analytics_storage: saved === 'granted' ? 'granted' : 'denied',
        ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
    });
    gtag('js', new Date());
    gtag('config', GA_ID);

    // load gtag.js after the page has rendered
    const load = () => {
        const script = document.createElement('script');
        script.async = true;
        script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`;
        document.head.append(script);
    };
    if(document.readyState === 'complete') setTimeout(load, 0);
    else window.addEventListener('load', () => setTimeout(load, 0), {once: true});

    document.querySelector('[data-consent-accept]')?.addEventListener('click', () => setConsent(true));
    document.querySelector('[data-consent-decline]')?.addEventListener('click', () => setConsent(false));
    for(const link of document.querySelectorAll('[data-cookie-settings]')){
        link.hidden = false;
        link.addEventListener('click', event => {
            event.preventDefault();
            showBanner();
        });
    }
    if(!saved) showBanner();
}

export function track(name, params = {}){
    if(GA_ID && window.gtag) window.gtag('event', name, params);
}
