import type { MachineState } from './machine';
import type { Pt, Tool, MeasureUnit } from './measure';
import type { ProbeState } from './probe';
import type { SessionEvent } from './events';

export interface CaptureFact { captureId: string; pose: ProbeState; machine: MachineState }
export interface MeasurementFact { captureId: string; taskId: string; tool: Tool; points: Pt[]; value: number; unit: MeasureUnit }
/** Everything scoring needs to know about what the learner DID, rebuilt from the recorded session (one source of truth, replayable). */
export interface SessionFacts {
  captures: CaptureFact[];
  measurements: Record<string, MeasurementFact>;   // the latest recorded measurement for each task is the one that counts
  hintLevelsUsed: (1 | 2)[];
  landmarksRevealed: string[];
  targetViewRevealed: boolean;
  answerRevealed: boolean;
  submitted: boolean;
  submittedCaptureId: string | null;
}

export function deriveSessionFacts(events: SessionEvent[]): SessionFacts {
  const f: SessionFacts = { captures: [], measurements: {}, hintLevelsUsed: [], landmarksRevealed: [], targetViewRevealed: false, answerRevealed: false, submitted: false, submittedCaptureId: null };
  for (const e of [...events].sort((a, b) => a.seq - b.seq)) {
    if (f.submitted) break;                                           // nothing after submission counts
    switch (e.type) {
      case 'image_captured':
        if (!f.captures.some(c => c.captureId === e.payload.captureId)) f.captures.push({ captureId: e.payload.captureId, pose: e.payload.pose as ProbeState, machine: e.payload.machine as MachineState });
        break;
      case 'measurement_recorded':
        if (f.captures.some(c => c.captureId === e.payload.captureId)) f.measurements[e.payload.taskId] = { ...e.payload, points: e.payload.points as Pt[] };
        break;
      case 'hint_used': if (!f.hintLevelsUsed.includes(e.payload.level)) f.hintLevelsUsed.push(e.payload.level); break;
      case 'landmark_revealed': if (!f.landmarksRevealed.includes(e.payload.landmarkId)) f.landmarksRevealed.push(e.payload.landmarkId); break;
      case 'target_view_revealed': f.targetViewRevealed = true; break;
      case 'answer_revealed': f.answerRevealed = true; break;
      case 'case_submitted': f.submitted = true; f.submittedCaptureId = e.payload.captureId; break;
      default: break;
    }
  }
  return f;
}
