import { describe, it, expect } from 'vitest';
import { mkdtempSync, cpSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { validateCaseDir } from './validate';

const SRC = new URL('../../../content/demo-case-001', import.meta.url).pathname;
const copy = () => { const d = mkdtempSync(join(tmpdir(), 'case-')); cpSync(SRC, d, { recursive: true }); return d; };

describe('case validator', () => {
  it('accepts the demo case', () => expect(validateCaseDir(SRC)).toEqual([]));
  it('detects answer-key leakage into the player manifest', () => {
    const d = copy(); const p = JSON.parse(readFileSync(join(d, 'player.json'), 'utf8')); p.explanation = 'leak';
    writeFileSync(join(d, 'player.json'), JSON.stringify(p));
    expect(validateCaseDir(d).join()).toMatch(/leaks grading key at \$\.explanation/);
  });
  it('rejects "approved" status without reviewers', () => {
    const d = copy(); const g = JSON.parse(readFileSync(join(d, 'grading.json'), 'utf8')); g.review.status = 'approved';
    writeFileSync(join(d, 'grading.json'), JSON.stringify(g));
    expect(validateCaseDir(d).join()).toMatch(/approved case lacks/);
  });
  it('still catches a grading key anywhere else, including a "diagnosis" key outside the disclosed weights', () => {
    const d = copy(); const p = JSON.parse(readFileSync(join(d, 'player.json'), 'utf8')); p.i18n.ar.diagnosis = 'leak';
    writeFileSync(join(d, 'player.json'), JSON.stringify(p)); expect(validateCaseDir(d).join()).toMatch(/leaks grading key at \$\.i18n\.ar\.diagnosis/);
  });
  it('rejects a review status that disagrees between the two manifests', () => {
    const d = copy(); const p = JSON.parse(readFileSync(join(d, 'player.json'), 'utf8')); p.reviewStatus = 'approved';
    writeFileSync(join(d, 'player.json'), JSON.stringify(p));
    expect(validateCaseDir(d).join()).toMatch(/does not match grading review status/);
  });
  it('rejects a translation whose ids do not match the English case', () => {
    const d = copy(); const p = JSON.parse(readFileSync(join(d, 'player.json'), 'utf8')); p.i18n.ar.findingOptions.reverse();
    writeFileSync(join(d, 'player.json'), JSON.stringify(p)); expect(validateCaseDir(d).join()).toMatch(/finding option ids do not match/);
  });
  it('rejects a translation with empty text or a different number of objectives', () => {
    const d = copy(); const p = JSON.parse(readFileSync(join(d, 'player.json'), 'utf8')); p.i18n.ar.title = '  '; p.i18n.ar.learningObjectives.pop();
    writeFileSync(join(d, 'player.json'), JSON.stringify(p)); const e = validateCaseDir(d).join(); expect(e).toMatch(/empty text/); expect(e).toMatch(/number of learning objectives/);
  });
  it('rejects hints that point at a landmark that does not exist, and mismatched Arabic hints', () => {
    const d = copy(); const g = JSON.parse(readFileSync(join(d, 'grading.json'), 'utf8')); g.hints.landmarks[0].landmarkId = 'nowhere'; g.i18n.ar.hints.landmarks.pop();
    writeFileSync(join(d, 'grading.json'), JSON.stringify(g)); const e = validateCaseDir(d).join(); expect(e).toMatch(/unknown landmark nowhere/); expect(e).toMatch(/Arabic hints/);
  });
  it('rejects scoring shown to the learner that differs from the real scoring', () => {
    const d = copy(); const p = JSON.parse(readFileSync(join(d, 'player.json'), 'utf8')); p.scoring.penalties.hintLevel1 = 0.0;
    writeFileSync(join(d, 'player.json'), JSON.stringify(p)); expect(validateCaseDir(d).join()).toMatch(/does not match the grading manifest/);
  });
  it('rejects a recommended probe that students are never offered', () => {
    const d = copy(); const g = JSON.parse(readFileSync(join(d, 'grading.json'), 'utf8')); g.recommendedProbes = ['phased'];
    writeFileSync(join(d, 'grading.json'), JSON.stringify(g));
    expect(validateCaseDir(d).join()).toMatch(/recommended probe phased/);
  });
  it('rejects weights that do not sum to 100', () => {
    const d = copy(); const g = JSON.parse(readFileSync(join(d, 'grading.json'), 'utf8')); g.weights.acquisition = 50;
    writeFileSync(join(d, 'grading.json'), JSON.stringify(g));
    expect(validateCaseDir(d).join()).toMatch(/weights must sum to 100/);
  });
});
