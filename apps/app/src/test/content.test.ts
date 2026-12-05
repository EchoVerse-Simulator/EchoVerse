import { describe, it, expect } from 'vitest';
import { findForbiddenKeys, type PlayerManifest } from '@usim/case-schema';
import { allowDemoContent, bundledManifests, getManifest, listCases, loadGrading, visibleManifests } from '../content';

const base = bundledManifests()[0]!;
const m = (o: Partial<PlayerManifest>): PlayerManifest => ({ ...base, ...o });

describe('bundled content', () => {
  it('ships the demo case, labelled as unreviewed synthetic content', () => {
    const c = listCases(true); expect(c).toHaveLength(1); expect(c[0]).toMatchObject({ caseId: 'demo-001-phantom-renal-long-axis', fidelity: 'synthetic', reviewStatus: 'draft', isUnreviewedDemo: true });
  });
  it('release builds hide unreviewed demo content', () => { expect(listCases(false)).toEqual([]); expect(getManifest('demo-001-phantom-renal-long-axis', false)).toBeNull(); });
  it('the policy: approved always; unreviewed only if synthetic AND demo allowed; retired never; newest version wins', () => {
    const approved = m({ caseId: 'a', reviewStatus: 'approved', fidelity: 'real' }), draftReal = m({ caseId: 'b', reviewStatus: 'draft', fidelity: 'real' });
    const draftSynth = m({ caseId: 'c', reviewStatus: 'in_review', fidelity: 'synthetic' }), retired = m({ caseId: 'd', reviewStatus: 'retired', fidelity: 'synthetic' });
    const v1 = m({ caseId: 'e', version: 1, reviewStatus: 'approved' }), v2 = m({ caseId: 'e', version: 2, reviewStatus: 'approved' }), v3draft = m({ caseId: 'e', version: 3, reviewStatus: 'draft', fidelity: 'real' });
    const all = [approved, draftReal, draftSynth, retired, v1, v2, v3draft];
    expect(visibleManifests(all, false).map(x => x.caseId).sort()).toEqual(['a', 'e']);
    expect(visibleManifests(all, true).map(x => x.caseId).sort()).toEqual(['a', 'c', 'e']);
    expect(visibleManifests(all, true).find(x => x.caseId === 'e')!.version).toBe(2);       // an unapproved newer version never replaces an approved one
  });
  it('demo content defaults: shown in development/test, hidden in production, overridable', () => {
    expect(allowDemoContent({ MODE: 'development' })).toBe(true); expect(allowDemoContent({ MODE: 'production' })).toBe(false);
    expect(allowDemoContent({ MODE: 'production', VITE_ALLOW_DEMO_CONTENT: 'true' })).toBe(true); expect(allowDemoContent({ MODE: 'development', VITE_ALLOW_DEMO_CONTENT: 'false' })).toBe(false);
  });
  it('learner-facing manifests contain no grading data', () => { for (const x of bundledManifests()) expect(findForbiddenKeys(x), x.caseId).toEqual([]); });
  it('answer keys load on request, by exact case and version, and unknown ones fail', async () => {
    const g = await loadGrading(base.caseId, base.version); expect(g.caseId).toBe(base.caseId); expect(g.review.status).toBe(base.reviewStatus);
    await expect(loadGrading(base.caseId, 999)).rejects.toThrow(/no grading data/); await expect(loadGrading('ghost', 1)).rejects.toThrow();
  });
  it('every case offers a probe/preset choice and never says which is expected', () => {
    for (const x of bundledManifests()) { expect(x.availableProbes.length).toBeGreaterThan(1); expect(JSON.stringify(x)).not.toMatch(/recommended/i); }
  });
});
