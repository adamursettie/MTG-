"use client";

import type { BracketState } from "@/lib/bracket-types";
import { getRoundName, calculateTotalRounds, getActiveMatchups } from "@/lib/bracket-utils";
import { Progress } from "@/components/ui/progress";

interface BracketProgressProps {
  bracket: BracketState;
  votedCount: number;
}

export function BracketProgress({ bracket, votedCount }: BracketProgressProps) {
  const totalRounds = calculateTotalRounds(bracket.cards.length);
  const roundName = getRoundName(bracket.currentRound, totalRounds);
  const activeMatchups = getActiveMatchups(bracket);
  const totalActiveMatchups = activeMatchups.length;
  const progressPercent = totalActiveMatchups > 0
    ? Math.round((votedCount / totalActiveMatchups) * 100)
    : 100;

  return (
    <div className="flex flex-col gap-4 p-4 bg-card rounded-lg border">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h2 className="text-xl font-bold text-foreground">{roundName}</h2>
          <p className="text-sm text-muted-foreground">
            Round {bracket.currentRound} of {totalRounds}
          </p>
        </div>
        <div className="text-right">
          <p className="text-sm text-muted-foreground">
            {totalActiveMatchups} matchups remaining
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Your voting progress</span>
          <span className="font-medium text-foreground">
            {votedCount} / {totalActiveMatchups} voted
          </span>
        </div>
        <Progress value={progressPercent} className="h-2" />
      </div>
    </div>
  );
}
