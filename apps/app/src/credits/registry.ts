import raw from '../../../../content/credits.json';

export interface Bilingual { en: string; ar: string }
/** One third-party image, model, clip or dataset shipped in content/. Validated at build time by scripts/credits-gate.mjs. */
export interface AssetCredit {
  id: string; kind: 'image' | 'model' | 'dataset' | 'clip' | 'text' | 'other';
  title: Bilingual; creator: string; source: string; licence: string; changes: Bilingual; usedIn: Bilingual; files: string[];
}
export interface ThirdPartyPackage { name: string; version: string; license: string; copyright: string | null; text: string }

/** Credited content assets (content/credits.json). Empty while nothing from outside the project ships. */
export const ASSET_CREDITS = (raw as unknown as { assets: AssetCredit[] }).assets;
/** Open-source software the app is built with (generated at build time; the build stops on a licence problem). */
export const THIRD_PARTY: ThirdPartyPackage[] = __THIRD_PARTY__;
