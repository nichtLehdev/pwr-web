"use client";

import { useCallback, useRef, useState } from "react";
import {
  RANKED_MUTATION,
  UNRANKED_SERVER,
  unrankedReason,
  type RankedOutcome,
} from "../../../_components/ranked";
import { activeProfileId } from "../../../_lib/profiles/scope";
import { api } from "@/trpc/react";
import type { SongPlay } from "../_lib/replay";

const MAX_PER_REPORT = 10;

type Run = {
  runId: string;
  profileId: string;
  plays: SongPlay[];
  sent: number;
  sending: Promise<void>;
  outcome: RankedOutcome | null;
};

/** Meldet jedes Lied an den Server; was nicht ankommt, geht mit dem nächsten mit. */
export function useRankedRun() {
  const startRun = api.gameEndless.startChorales.useMutation(RANKED_MUTATION);
  const report = api.gameEndless.reportChorales.useMutation(RANKED_MUTATION);
  const runRef = useRef<Run | null>(null);
  const [outcome, setOutcome] = useState<RankedOutcome | null>(null);
  const [unranked, setUnranked] = useState<string | null>(null);

  /** Startwert vom Server, ohne Profil oder Netz ein eigener. */
  const begin = async (variant: string): Promise<number> => {
    const profileId = activeProfileId();
    runRef.current = null;
    setOutcome(null);
    try {
      if (!profileId) throw new Error("ohne Profil");
      const { runId, seed } = await startRun.mutateAsync({
        profileId,
        variant,
      });
      runRef.current = {
        runId,
        profileId,
        plays: [],
        sent: 0,
        sending: Promise.resolve(),
        outcome: null,
      };
      setUnranked(null);
      return seed;
    } catch {
      setUnranked(unrankedReason(Boolean(profileId)));
      return Math.floor(Math.random() * 2 ** 31);
    }
  };

  const flush = (run: Run) => {
    run.sending = run.sending
      .then(async () => {
        while (run.sent < run.plays.length && !run.outcome) {
          const plays = run.plays.slice(run.sent, run.sent + MAX_PER_REPORT);
          const result = await report.mutateAsync({
            profileId: run.profileId,
            runId: run.runId,
            from: run.sent,
            plays,
          });
          run.sent += plays.length;
          if (result.status !== "running") run.outcome = result;
        }
      })
      .catch(() => undefined);
    return run.sending;
  };

  const add = (play: SongPlay) => {
    const run = runRef.current;
    if (!run) return;
    run.plays.push(play);
    void flush(run);
  };

  const finish = async (score: number) => {
    const run = runRef.current;
    if (!run) {
      setOutcome({
        status: "unranked",
        score,
        reason: unranked ?? UNRANKED_SERVER,
      });
      return;
    }
    setOutcome({ status: "checking" });
    await flush(run);
    // Inzwischen kann schon die nächste Runde laufen.
    if (runRef.current !== run) return;
    setOutcome(
      run.outcome ?? { status: "unranked", score, reason: UNRANKED_SERVER },
    );
  };

  const cancel = useCallback(() => {
    runRef.current = null;
  }, []);

  return {
    begin,
    add,
    finish,
    cancel,
    outcome,
    unranked,
    starting: startRun.isPending,
  };
}
