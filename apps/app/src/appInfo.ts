/** Where to ask for help: the repository's Issues page, shown as plain text WITHOUT a scheme or a link (the app has no links and no network; the person types it into a browser). */
export const SUPPORT_ISSUES_ADDRESS = 'github.com/EchoVerse-Simulator/EchoVerse/issues';
export type Platform = 'windows' | 'android';
export const APP_VERSION: string = __APP_VERSION__;
/** The packaged apps are Windows (Electron) and Android (Capacitor). Anything that is not Android is reported as Windows. */
export const detectPlatform = (ua: string = typeof navigator === 'undefined' ? '' : navigator.userAgent): Platform => (/Android/i.test(ua) ? 'android' : 'windows');
