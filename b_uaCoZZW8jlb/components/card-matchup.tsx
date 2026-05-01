"use client";

import type { Matchup } from "@/lib/bracket-types";
import { CardDisplay } from "./card-display";

interface CardMatchupProps {
  matchup: Matchup;
  onVote: (matchupId: string, cardId: string) => void;
  hasVoted: boolean;
  votedCardId?: string;
}

export function CardMatchup({
  matchup,
  onVote,
  hasVoted,
  votedCardId,
}: CardMatchupProps) {
  // Handle bye matchups
  if (!matchup.card2) {
    return (
      <div className="flex flex-col items-center gap-4 p-4">
        <p className="text-muted-foreground text-sm uppercase tracking-wide">
          Bye - Advances Automatically
        </p>
        <CardDisplay card={matchup.card1} disabled showVoteButton={false} />
      </div>
    );
  }

  const handleVote = (cardId: string) => {
    if (!hasVoted) {
      onVote(matchup.id, cardId);
    }
  };

  return (
    <div className="flex flex-col items-center gap-6 p-4">
      <div className="flex flex-col lg:flex-row items-center justify-center gap-8 lg:gap-12 w-full">
        <div className="flex-1 flex justify-center w-full max-w-sm">
          <CardDisplay
            card={matchup.card1}
            onClick={() => handleVote(matchup.card1.id)}
            isSelected={votedCardId === matchup.card1.id}
            disabled={hasVoted}
            showVoteButton={!hasVoted}
          />
        </div>

        <div className="flex items-center justify-center">
          <span className="text-2xl font-bold text-muted-foreground">VS</span>
        </div>

        <div className="flex-1 flex justify-center w-full max-w-sm">
          <CardDisplay
            card={matchup.card2}
            onClick={() => handleVote(matchup.card2!.id)}
            isSelected={votedCardId === matchup.card2.id}
            disabled={hasVoted}
            showVoteButton={!hasVoted}
          />
        </div>
      </div>

      {hasVoted && (
        <p className="text-sm text-muted-foreground">
          Thanks for voting! Scroll down for more matchups.
        </p>
      )}
    </div>
  );
}
