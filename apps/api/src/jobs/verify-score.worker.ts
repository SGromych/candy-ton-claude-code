// Worker: verify-score
// Runs asynchronous anti-cheat checks on a submitted game result.
// Currently performs basic sanity checks; designed as an extension point
// for a full anti-cheat engine later.

import { Worker } from 'bullmq';
import type { Job, ConnectionOptions } from 'bullmq';
import type { PrismaClient } from '@prisma/client';
import type { Logger } from 'pino';
import { QUEUE_NAMES, type VerifyScoreJobData } from './queue.js';
import type { ScoreSubmissionPayload } from '../domain/entities/score-submission.entity.js';
import { CLASSIC_RULES } from '../domain/entities/game-session.entity.js';

// ---------------------------------------------------------------------------
// Anti-cheat checks (extension point)
// ---------------------------------------------------------------------------

interface VerificationResult {
  passed: boolean;
  reason?: string;
}

/**
 * Run all verification checks on a score submission.
 * Add new checks here as the anti-cheat engine evolves.
 */
function verifySubmission(
  payload: ScoreSubmissionPayload,
  seed: string,
  rules: typeof CLASSIC_RULES,
): VerificationResult {
  // Check 1: score cannot exceed theoretical maximum
  // Rough upper bound: each move can score at most ~500 points (cascades included)
  const theoreticalMax = rules.movesLimit * 500;
  if (payload.finalScore > theoreticalMax) {
    return { passed: false, reason: `Score ${payload.finalScore} exceeds theoretical max ${theoreticalMax}` };
  }

  // Check 2: game duration must be reasonable (at least 2s, at most 15 min)
  if (payload.durationMs < 2000 || payload.durationMs > 15 * 60 * 1000) {
    return { passed: false, reason: `Duration ${payload.durationMs}ms out of bounds` };
  }

  // Check 3: move trace length must match movesUsed
  if (payload.moveTrace.length !== payload.movesUsed) {
    return { passed: false, reason: `moveTrace length ${payload.moveTrace.length} != movesUsed ${payload.movesUsed}` };
  }

  // Check 4: move timestamps must be monotonically increasing
  for (let i = 1; i < payload.moveTrace.length; i++) {
    const curr = payload.moveTrace[i];
    const prev = payload.moveTrace[i - 1];
    if (curr && prev && curr.t < prev.t) {
      return { passed: false, reason: 'Move timestamps are not monotonically increasing' };
    }
  }

  // ── Future checks (extension point) ──
  // - Replay simulation: replay moveTrace against seed to recompute score
  // - Statistical anomaly detection (score/time ratio, move patterns)
  // - Device fingerprint verification
  // Placeholder: _seed is available for replay verification
  void seed;

  return { passed: true };
}

// ---------------------------------------------------------------------------
// Worker
// ---------------------------------------------------------------------------

export function createVerifyScoreWorker(
  connection: ConnectionOptions,
  prisma: PrismaClient,
  logger: Logger,
): Worker<VerifyScoreJobData> {
  const worker = new Worker<VerifyScoreJobData>(
    QUEUE_NAMES.VERIFY_SCORE,
    async (job: Job<VerifyScoreJobData>) => {
      const { gameSessionId, userId } = job.data;
      const log = logger.child({ job: job.name, jobId: job.id, gameSessionId });

      log.info('Starting score verification');

      // Fetch session + submission
      const session = await prisma.gameSession.findUnique({
        where: { id: gameSessionId },
        include: { scoreSubmissions: true },
      });

      if (!session) {
        log.warn('Game session not found, skipping');
        return;
      }

      if (session.userId !== userId) {
        log.warn('User mismatch, skipping');
        return;
      }

      const submission = session.scoreSubmissions[0];
      if (!submission) {
        log.warn('No score submission found, skipping');
        return;
      }

      // Already verified (idempotency)
      if (session.verificationStatus !== 'pending') {
        log.info({ status: session.verificationStatus }, 'Already verified, skipping');
        return;
      }

      const payload = submission.payloadJson as unknown as ScoreSubmissionPayload;
      const result = verifySubmission(payload, session.seed, CLASSIC_RULES);

      if (result.passed) {
        await prisma.gameSession.update({
          where: { id: gameSessionId },
          data: { verificationStatus: 'accepted' },
        });
        log.info('Verification passed');
      } else {
        await prisma.$transaction([
          prisma.gameSession.update({
            where: { id: gameSessionId },
            data: {
              verificationStatus: 'rejected',
              submitStatus: 'rejected',
            },
          }),
          prisma.scoreSubmission.update({
            where: { id: submission.id },
            data: {
              rejectedAt: new Date(),
              rejectReason: result.reason ?? 'verification_failed',
            },
          }),
        ]);
        log.warn({ reason: result.reason }, 'Verification failed');
      }
    },
    {
      connection,
      concurrency: 5,
      limiter: { max: 50, duration: 1000 },
    },
  );

  worker.on('failed', (job, err) => {
    logger.error({ jobId: job?.id, err }, 'verify-score job failed');
  });

  return worker;
}
