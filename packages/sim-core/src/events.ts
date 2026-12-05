import { z } from 'zod';
import { LIMITS } from './probe';

const num = (lo: number, hi: number) => z.number().finite().min(lo).max(hi);
/** Delta-compressed pose: only the fields that changed, as absolute values, bounded by the physical limits. */
export const PoseDelta = z.object({
  xMm: num(...LIMITS.xMm).optional(), zMm: num(...LIMITS.zMm).optional(), rotateDeg: num(-180, 180).optional(),
  tiltDeg: num(...LIMITS.tiltDeg).optional(), rockDeg: num(...LIMITS.rockDeg).optional(), pressure: num(...LIMITS.pressure).optional(),
}).strict().refine(o => Object.keys(o).length > 0, 'pose delta must change at least one field');

const FullPose = z.object({ xMm: num(...LIMITS.xMm), zMm: num(...LIMITS.zMm), rotateDeg: num(-180, 180), tiltDeg: num(...LIMITS.tiltDeg), rockDeg: num(...LIMITS.rockDeg), pressure: num(...LIMITS.pressure) }).strict();
const MachineSnapshot = z.object({ probeId: z.string().min(1).max(40).regex(/^[a-z0-9_-]+$/i), presetId: z.string().min(1).max(40).regex(/^[a-z0-9_-]+$/i), depthMm: num(0, 1000), gain: num(0, 100), frequencyMHz: num(0, 100) }).strict();
const ImgPt = z.tuple([num(-500, 500), num(-500, 500)]);

const ev = <T extends string, P extends z.ZodTypeAny>(type: T, payload: P) =>
  z.object({ seq: z.number().int().min(1), tMs: z.number().int().min(0).max(86_400_000), type: z.literal(type), payload }).strict();
const id = z.string().min(1).max(40).regex(/^[a-z0-9_-]+$/i);

export const SessionEvent = z.discriminatedUnion('type', [
  ev('workspace_opened', z.object({}).strict()),
  ev('probe_selected', z.object({ probeId: id }).strict()),
  ev('preset_selected', z.object({ presetId: id }).strict()),
  ev('setting_changed', z.object({ control: z.enum(['depthMm', 'gain', 'frequencyMHz']), value: z.number().finite().min(0).max(1000) }).strict()),
  ev('probe_pose_changed', z.object({ changed: PoseDelta }).strict()),
  ev('image_frozen', z.object({}).strict()),
  ev('image_unfrozen', z.object({}).strict()),
  // A saved image is fully described by pose + machine (+ simulator version): it can be re-rendered, so no pixels are stored.
  ev('image_captured', z.object({ captureId: id, pose: FullPose, machine: MachineSnapshot }).strict()),
  ev('hint_used', z.object({ level: z.union([z.literal(1), z.literal(2)]) }).strict()),
  ev('landmark_revealed', z.object({ landmarkId: id }).strict()),
  ev('target_view_revealed', z.object({}).strict()),
  ev('answer_revealed', z.object({}).strict()),
  ev('case_submitted', z.object({ captureId: id.nullable() }).strict()),     // the saved image the learner chose to be judged on (null: none)
  ev('measurement_recorded', z.object({ captureId: id, taskId: id, tool: z.enum(['distance', 'ellipse']), points: z.array(ImgPt).min(2).max(3),
    value: num(0, 10_000_000), unit: z.enum(['mm', 'cm', 'mm2', 'cm2']) }).strict()),
]);
export type SessionEvent = z.infer<typeof SessionEvent>;
export type SessionEventInput = { [K in SessionEvent['type']]: { type: K; payload: Extract<SessionEvent, { type: K }>['payload'] } }[SessionEvent['type']];

/** A whole recorded session, as stored locally and as written to / read from an exported progress file. */
export const SessionEventList = z.array(SessionEvent);
