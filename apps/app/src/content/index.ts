import { GradingManifest, PlayerManifest, localizeManifest, type Lang } from '@usim/case-schema';

export interface CaseSummary {
  caseId: string; version: number; title: string; specialty: string; difficulty: string; fidelity: string;
  reviewStatus: string; isUnreviewedDemo: boolean; fidelityNotes: string; learningObjectives: string[];
}

// Case bundles are compiled INTO the app at build time. Learner-facing manifests load eagerly; answer keys load only on request.
const playerFiles = import.meta.glob('../../../../content/*/player.json', { eager: true, import: 'default' }) as Record<string, unknown>;
const gradingFiles = import.meta.glob('../../../../content/*/grading.json', { import: 'default' }) as Record<string, () => Promise<unknown>>;

/** Release builds hide unreviewed demo content unless explicitly allowed; development and tests show it (labelled). */
export const allowDemoContent = (env: { MODE?: string; VITE_ALLOW_DEMO_CONTENT?: string } = import.meta.env) =>
  env.VITE_ALLOW_DEMO_CONTENT ? env.VITE_ALLOW_DEMO_CONTENT === 'true' : env.MODE !== 'production';

export const bundledManifests = (): PlayerManifest[] => Object.values(playerFiles).map(p => PlayerManifest.parse(p));

/** Approved content always; unreviewed content only when it is clearly synthetic demo content and demo content is allowed. Retired never. */
export function visibleManifests(all: PlayerManifest[], allowDemo: boolean): PlayerManifest[] {
  const latest = new Map<string, PlayerManifest>();
  for (const m of all) {
    const ok = m.reviewStatus === 'approved' || (allowDemo && m.fidelity === 'synthetic' && (m.reviewStatus === 'draft' || m.reviewStatus === 'in_review'));
    const cur = latest.get(m.caseId); if (ok && (!cur || m.version > cur.version)) latest.set(m.caseId, m);
  }
  return [...latest.values()].sort((a, b) => a.title.localeCompare(b.title));
}
export const summarize = (m: PlayerManifest): CaseSummary => ({ caseId: m.caseId, version: m.version, title: m.title, specialty: m.specialty, difficulty: m.difficulty, fidelity: m.fidelity,
  reviewStatus: m.reviewStatus, isUnreviewedDemo: m.reviewStatus !== 'approved', fidelityNotes: m.fidelityNotes, learningObjectives: m.learningObjectives });

export const listCases = (allowDemo = allowDemoContent(), lang: Lang = 'en') => visibleManifests(bundledManifests(), allowDemo).map(m => summarize(localizeManifest(m, lang)));
export const getManifest = (caseId: string, allowDemo = allowDemoContent()) => visibleManifests(bundledManifests(), allowDemo).find(m => m.caseId === caseId) ?? null;

/** Loaded only when a learner submits a case (and for the debrief). Not a security boundary: it ships inside the app. */
export async function loadGrading(caseId: string, version: number): Promise<GradingManifest> {
  for (const [path, load] of Object.entries(gradingFiles)) {
    const g = GradingManifest.parse(await load());
    if (g.caseId === caseId && g.version === version) return g; void path;
  }
  throw new Error(`no grading data for ${caseId} v${version}`);
}
