/// <reference types="vite/client" />
declare const __APP_VERSION__: string;
/** Open-source packages the app is built with, with licence texts; generated at build time by scripts/credits-gate.mjs. */
declare const __THIRD_PARTY__: { name: string; version: string; license: string; copyright: string | null; text: string }[];
interface ImportMetaEnv { readonly VITE_ALLOW_DEMO_CONTENT?: string }
