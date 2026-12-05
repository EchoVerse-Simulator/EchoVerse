import { z } from 'zod';

/** Every case must declare how its image was produced (blueprint 11.4). */
export const Fidelity = z.enum(['real', 'derived', 'synthetic', 'hybrid']);
export const ReviewStatus = z.enum(['draft', 'in_review', 'approved', 'retired']);
export const Vec3 = z.tuple([z.number(), z.number(), z.number()]);

export const ViewPlane = z.object({
  centreMm: Vec3,
  normal: Vec3,      // SIGNED plane normal (need not be unit length). Sign encodes marker orientation: a mirrored image has the opposite sign.
  inPlaneUp: Vec3,   // direction of image "up"/probe-marker side, lies in the plane
});
export type ViewPlane = z.infer<typeof ViewPlane>;

export const AcceptableView = z.object({
  id: z.string(),
  plane: ViewPlane,
  maxCentreDistMm: z.number().positive(),
  maxNormalAngleDeg: z.number().positive(),
  maxInPlaneRotationDeg: z.number().positive(),
  /** If false (default), an image mirrored left-right (probe marker on the wrong side) is penalised. */
  allowMirrored: z.boolean().default(false),
  requiredLandmarks: z.array(z.string()),
});
export type AcceptableView = z.infer<typeof AcceptableView>;

/** Piecewise-linear tolerance: full credit inside fullBand, zero outside zeroBand. Units = task unit. */
export const ToleranceCurve = z.object({
  fullBand: z.number().nonnegative(),
  zeroBand: z.number().positive(),
}).refine(t => t.zeroBand > t.fullBand, 'zeroBand must exceed fullBand');
export type ToleranceCurve = z.infer<typeof ToleranceCurve>;

export const MeasurementTask = z.object({
  id: z.string(),
  structure: z.string(),
  method: z.enum(['distance', 'ellipse', 'angle', 'trace', 'ratio']),
  unit: z.enum(['mm', 'cm', 'm', 'mm2', 'cm2', 'ml', 'deg', 'ratio']),
  // Either a single target value or an accepted interval.
  reference: z.union([
    z.object({ value: z.number() }),
    z.object({ low: z.number(), high: z.number() }),
  ]),
  tolerance: ToleranceCurve,
  requiresCaliperPlacement: z.boolean().default(true),
  sourceRef: z.string(),
  /** Caliper points are in IMAGE millimetres: [u, d] = [lateral offset from the probe centre-line, depth below the probe face]. */
  expectedPointsMm: z.array(z.tuple([z.number(), z.number()])).optional(),
  pointToleranceMm: z.number().positive().optional(),
});
export type MeasurementTask = z.infer<typeof MeasurementTask>;

export const DiagnosisKey = z.object({
  id: z.string(),
  label: z.string(),
  acceptedSynonyms: z.array(z.string()).default([]),
});
export type DiagnosisKey = z.infer<typeof DiagnosisKey>;

export const Weights = z.object({
  acquisition: z.number().nonnegative(),
  interpretation: z.number().nonnegative(),
  measurements: z.number().nonnegative(),
  diagnosis: z.number().nonnegative(),
  reasoning: z.number().nonnegative(),
}).refine(w => Math.abs(Object.values(w).reduce((a, b) => a + b, 0) - 100) < 1e-9, 'weights must sum to 100');
export type Weights = z.infer<typeof Weights>;
export const DEFAULT_WEIGHTS: Weights = { acquisition: 15, interpretation: 20, measurements: 30, diagnosis: 25, reasoning: 10 };

export const Penalties = z.object({
  hintLevel1: z.number().nonnegative(),   // fraction of acquisition domain lost per hint level
  hintLevel2: z.number().nonnegative(),
  revealLandmark: z.number().nonnegative(),
  revealTargetView: z.number().min(0).max(1), // fraction of acquisition domain lost (1 = all)
  revealAnswerForDiagnosis: z.boolean(),      // disables diagnostic credit if true
});
export type Penalties = z.infer<typeof Penalties>;
export const DEFAULT_PENALTIES: Penalties = {
  hintLevel1: 0.05, hintLevel2: 0.10, revealLandmark: 0.15, revealTargetView: 1, revealAnswerForDiagnosis: true,
};

export const Review = z.object({
  author: z.string(),
  reviewers: z.array(z.object({ name: z.string(), role: z.string(), decision: z.string() })),
  status: ReviewStatus,
  approvedAt: z.string().nullable(),
  nextReviewAt: z.string().nullable(),
  sources: z.array(z.string()),
  licence: z.string(),
  deidentified: z.boolean(),
});

export const Lang = z.enum(['en', 'ar']);
export type Lang = z.infer<typeof Lang>;

const Briefing = z.object({ patient: z.string(), presentation: z.string(), history: z.string(), vitals: z.string(), clinicalQuestion: z.string(), protocol: z.string() });
const Option = z.object({ id: z.string(), label: z.string() });
/** Everything a learner reads that is not a number or an id. Translations repeat exactly the same ids in the same order (the validator checks). */
export const PlayerText = z.object({
  title: z.string(), specialty: z.string(), fidelityNotes: z.string(), learningObjectives: z.array(z.string()), briefing: Briefing,
  // Deliberately no method or unit: choosing the tool is part of the exercise.
  measurementPrompts: z.array(z.object({ taskId: z.string(), instruction: z.string() })),
  findingOptions: z.array(Option), diagnosisOptions: z.array(Option),
});
export type PlayerText = z.infer<typeof PlayerText>;

/** What the learner interface reads. Contains NO answer-key fields (the validator and a test enforce this). */
export const PlayerManifest = PlayerText.extend({
  caseId: z.string(), version: z.number().int().positive(),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']),
  fidelity: Fidelity,
  /** Mirrors the grading manifest's review status; the app uses it to label unreviewed content. Checked by the validator. */
  reviewStatus: ReviewStatus,
  learningObjectives: z.array(z.string()),
  // Options OFFERED to the learner. Which are recommended lives only in the grading manifest.
  availableProbes: z.array(z.string()).min(1), availablePresets: z.array(z.string()).min(1),
  /** Disclosed to the learner before they choose to use a hint or reveal: how scoring works. Must equal the grading manifest (validator). */
  scoring: z.object({ weights: Weights, penalties: Penalties }),
  i18n: z.object({ ar: PlayerText.optional() }).optional(),
});
export type PlayerManifest = z.infer<typeof PlayerManifest>;

/** The manifest as shown in a language. Texts come from the translation when there is one; ids, numbers and everything else never change. */
export function localizeManifest(m: PlayerManifest, lang: Lang): PlayerManifest {
  const t = lang === 'en' ? undefined : m.i18n?.[lang]; if (!t) return m;
  const byId = <T extends { id?: string; taskId?: string }>(base: T[], over: T[]) => base.map(b => over.find(o => (o.id ?? o.taskId) === (b.id ?? b.taskId)) ?? b);
  return { ...m, title: t.title, specialty: t.specialty, fidelityNotes: t.fidelityNotes, learningObjectives: t.learningObjectives, briefing: t.briefing,
    measurementPrompts: byId(m.measurementPrompts, t.measurementPrompts), findingOptions: byId(m.findingOptions, t.findingOptions), diagnosisOptions: byId(m.diagnosisOptions, t.diagnosisOptions) };
}

/** The answer key and scoring rules. Bundled with the app but loaded only at submission and never rendered before it. NOT a security boundary: an installed app can always be inspected. */
export const Hints = z.object({
  level1: z.string(),                                                    // a general nudge
  level2: z.string(),                                                    // an anatomical pointer
  landmarks: z.array(z.object({ landmarkId: z.string(), text: z.string() })),   // revealed one at a time, in this order
});
export type Hints = z.infer<typeof Hints>;

export const GradingManifest = z.object({
  caseId: z.string(), version: z.number().int().positive(),
  views: z.array(AcceptableView).min(1),
  recommendedProbes: z.array(z.string()).min(1),
  recommendedPresets: z.array(z.string()).min(1),
  landmarks: z.array(z.object({ id: z.string(), label: z.string() })),
  measurementTasks: z.array(MeasurementTask),
  expectedFindings: z.array(z.string()),
  diagnosis: z.object({ primary: DiagnosisKey, differentials: z.array(DiagnosisKey) }),
  explanation: z.string(),
  hints: Hints,
  i18n: z.object({ ar: z.object({ explanation: z.string(), hints: Hints }).optional() }).optional(),
  weights: Weights.default(DEFAULT_WEIGHTS),
  penalties: Penalties.default(DEFAULT_PENALTIES),
  review: Review,
});
export type GradingManifest = z.infer<typeof GradingManifest>;

export const PLAYER_FORBIDDEN_KEYS = ['recommendedProbes', 'recommendedPresets', 'hints', 'views', 'expectedFindings', 'diagnosis', 'explanation', 'reference', 'tolerance', 'review'];

/** Returns the JSON paths of any grading-only keys present anywhere in a value (a content-build gate: keeps answer data out of what the interface displays). */
/** The one place a grading-looking word is legitimate in learner-facing data: the disclosed weight of the "diagnosis" score domain. */
export const PLAYER_ALLOWED_PATHS = ['$.scoring.weights.diagnosis'];
export function findForbiddenKeys(o: unknown, path = '$', allowed: string[] = PLAYER_ALLOWED_PATHS): string[] {
  const out: string[] = [];
  if (Array.isArray(o)) o.forEach((x, i) => out.push(...findForbiddenKeys(x, `${path}[${i}]`, allowed)));
  else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) {
    const here = `${path}.${k}`;
    if (PLAYER_FORBIDDEN_KEYS.includes(k) && !allowed.includes(here)) out.push(here);
    out.push(...findForbiddenKeys(v, here, allowed));
  }
  return out;
}
