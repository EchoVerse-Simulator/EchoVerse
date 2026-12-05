import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { GradingManifest, PlayerManifest, findForbiddenKeys } from '@usim/case-schema';

/** Case validation suite (blueprint 11.5): schema, answer-key leakage, cross-references, licence, review state. */
export function validateCaseDir(dir: string): string[] {
  const errs: string[] = [];
  const read = (f: string) => JSON.parse(readFileSync(join(dir, f), 'utf8'));
  for (const f of ['player.json', 'grading.json', 'LICENSES.md']) if (!existsSync(join(dir, f))) errs.push(`missing ${f}`);
  if (errs.length) return errs;

  const pRaw = read('player.json'), gRaw = read('grading.json');
  const p = PlayerManifest.safeParse(pRaw), g = GradingManifest.safeParse(gRaw);
  if (!p.success) errs.push(...p.error.issues.map(i => `player.json: ${i.path.join('.')} ${i.message}`));
  if (!g.success) errs.push(...g.error.issues.map(i => `grading.json: ${i.path.join('.')} ${i.message}`));
  if (!p.success || !g.success) return errs;

  // Answer-key leakage: no grading-only keys anywhere in the player manifest.
  for (const path of findForbiddenKeys(pRaw)) errs.push(`player.json leaks grading key at ${path}`);

  if (p.data.caseId !== g.data.caseId || p.data.version !== g.data.version) errs.push('player/grading caseId or version mismatch');
  if (p.data.reviewStatus !== g.data.review.status) errs.push(`player reviewStatus (${p.data.reviewStatus}) does not match grading review status (${g.data.review.status})`);
  const taskIds = new Set(g.data.measurementTasks.map(t => t.id));
  for (const m of p.data.measurementPrompts) if (!taskIds.has(m.taskId)) errs.push(`prompt references unknown task ${m.taskId}`);
  const findingIds = new Set(p.data.findingOptions.map(f => f.id));
  for (const f of g.data.expectedFindings) if (!findingIds.has(f)) errs.push(`expected finding ${f} is not offered to the student`);
  const dxIds = new Set(p.data.diagnosisOptions.map(d => d.id));
  for (const d of [g.data.diagnosis.primary, ...g.data.diagnosis.differentials]) if (!dxIds.has(d.id)) errs.push(`diagnosis ${d.id} is not offered to the student`);
  for (const id of g.data.recommendedProbes) if (!p.data.availableProbes.includes(id)) errs.push(`recommended probe ${id} is not offered to the student`);
  for (const id of g.data.recommendedPresets) if (!p.data.availablePresets.includes(id)) errs.push(`recommended preset ${id} is not offered to the student`);
  const lm = new Set(g.data.landmarks.map(l => l.id));
  for (const h of g.data.hints.landmarks) if (!lm.has(h.landmarkId)) errs.push(`hint refers to unknown landmark ${h.landmarkId}`);
  if (JSON.stringify(p.data.scoring.weights) !== JSON.stringify(g.data.weights) || JSON.stringify(p.data.scoring.penalties) !== JSON.stringify(g.data.penalties))
    errs.push('the scoring disclosed to the learner (player.json "scoring") does not match the grading manifest weights/penalties');
  // A translation must carry exactly the same ids in the same order, and no empty text, or the learner could be shown a half-translated or mismatched case.
  const ar = p.data.i18n?.ar;
  if (ar) {
    const same = (what: string, a: string[], b: string[]) => { if (a.join('|') !== b.join('|')) errs.push(`Arabic translation: ${what} do not match the English ones`); };
    same('measurement prompt ids', p.data.measurementPrompts.map(x => x.taskId), ar.measurementPrompts.map(x => x.taskId));
    same('finding option ids', p.data.findingOptions.map(x => x.id), ar.findingOptions.map(x => x.id));
    same('diagnosis option ids', p.data.diagnosisOptions.map(x => x.id), ar.diagnosisOptions.map(x => x.id));
    if (ar.learningObjectives.length !== p.data.learningObjectives.length) errs.push('Arabic translation: the number of learning objectives differs');
    const empty: string[] = []; JSON.stringify(ar, (_k, v) => { if (typeof v === 'string' && v.trim() === '') empty.push(v); return v; });
    if (empty.length) errs.push('Arabic translation contains empty text');
  }
  const gar = g.data.i18n?.ar;
  if (gar) {
    if (g.data.hints.landmarks.map(h => h.landmarkId).join('|') !== gar.hints.landmarks.map(h => h.landmarkId).join('|')) errs.push('Arabic hints: landmark hints do not match the English ones');
    if (!gar.explanation.trim()) errs.push('Arabic translation: empty explanation');
  }
  for (const v of g.data.views) for (const l of v.requiredLandmarks) if (!lm.has(l)) errs.push(`view ${v.id} requires unknown landmark ${l}`);

  // Honesty rules: synthetic/unreviewed content must say so; "approved" requires reviewers and dates.
  const r = g.data.review;
  if (r.status === 'approved' && (r.reviewers.length === 0 || !r.approvedAt || !r.nextReviewAt)) errs.push('approved case lacks reviewer/approval/next-review metadata');
  if (r.status !== 'approved' && p.data.fidelity !== 'synthetic' && p.data.fidelity !== 'hybrid') errs.push('non-synthetic content must be approved before publication');
  return errs;
}

