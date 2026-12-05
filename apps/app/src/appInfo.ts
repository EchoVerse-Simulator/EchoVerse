import type { Platform } from '@usim/registration-schema';
export const APP_VERSION: string = __APP_VERSION__;
/** The packaged apps are Windows (Electron) and Android (Capacitor). Anything that is not Android is reported as Windows. */
export const detectPlatform = (ua: string = typeof navigator === 'undefined' ? '' : navigator.userAgent): Platform => (/Android/i.test(ua) ? 'android' : 'windows');
