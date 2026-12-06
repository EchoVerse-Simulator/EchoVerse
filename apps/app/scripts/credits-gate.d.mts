export const ALLOWED_SOFTWARE_LICENSES: string[];
export const ALLOWED_CONTENT_LICENSES: string[];
export interface ThirdPartyPackage { name: string; version: string; license: string; copyright: string | null; text: string }
export function collectThirdParty(appDir: string, allowed?: string[]): ThirdPartyPackage[];
export function findUncreditedAssets(contentDir: string, creditedFiles: string[]): string[];
export function assertContentCredited(contentDir: string, creditsFile: string): void;
export function validateCredits(data: unknown): string[];
