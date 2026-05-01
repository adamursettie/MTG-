"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useAlphaCards } from "@/hooks/use-alpha-cards";
import { useTournament } from "@/hooks/use-tournament";
import { getActiveMatchups } from "@/lib/bracket-utils";
import { CardMatchup } from "@/components/card-matchup";
import { BracketProgress } from "@/components/bracket-progress";
import { AdminControls } from "@/components/admin-controls";
import { WinnerDisplay } from "@/components/winner-display";
import { UsernameForm } from "@/components/username-form";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

export function BracketPage() {
  const { cards, isLoading: cardsLoading, error: cardsError } = useAlphaCards();
  const {
    tournament,
    voter,
    isLoading: tournamentLoading,
    registerVoter,
    logoutVoter,
    initializeTournament,
    vote,
    hasVotedOnMatchup,
    getVoteForMatchup,
    closeVotingAndAdvance,
    resetTournament,
    fetchAllVotes,
  } = useTournament(cards);

  const [showAdmin, setShowAdmin] = useState(false);
  const [isInitializing, setIsInitializing] = useState(false);

  const bracket = tournament?.bracket_data || null;
  const isVotingOpen = tournament?.is_voting_open ?? false;
  const currentRound = tournament?.current_round ?? 1;

  // Get active matchups
  const activeMatchups = useMemo(() => {
    if (!bracket) return [];
    return getActiveMatchups(bracket);
  }, [bracket]);

  // Get matchups this user hasn't voted on yet
  const unvotedMatchups = useMemo(() => {
    if (!bracket) return [];
    const allActive = getActiveMatchups(bracket);
    return allActive.filter((_, idx) => !hasVotedOnMatchup(currentRound, idx));
  }, [bracket, currentRound, hasVotedOnMatchup]);

  // Count voted matchups in current round
  const votedCount = useMemo(() => {
    return activeMatchups.length - unvotedMatchups.length;
  }, [activeMatchups, unvotedMatchups]);

  // Handle vote
  const handleVote = async (matchupIndex: number, cardId: string) => {
    const matchup = activeMatchups[matchupIndex];
    if (!matchup) return;
    await vote(matchupIndex, matchup, cardId);
  };

  // Handle tournament initialization
  const handleInitialize = async () => {
    setIsInitializing(true);
    await initializeTournament();
    setIsInitializing(false);
  };

  // Loading state
  if (cardsLoading || tournamentLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-4 p-4">
        <Spinner className="size-8" />
        <p className="text-muted-foreground">Loading Alpha set cards from Scryfall...</p>
        <p className="text-sm text-muted-foreground">This may take a moment on first load.</p>
      </div>
    );
  }

  // Error state
  if (cardsError) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-4 p-4">
        <p className="text-destructive">Failed to load cards from Scryfall.</p>
        <p className="text-sm text-muted-foreground">Please refresh the page to try again.</p>
      </div>
    );
  }

  // No tournament yet - show start button (admin only)
  if (!tournament && cards) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-6 p-4">
        <div className="text-center">
          <h1 className="text-3xl sm:text-4xl font-bold text-foreground mb-2 text-balance">
            MTG Alpha Art Bracket
          </h1>
          <p className="text-muted-foreground max-w-md text-balance">
            Vote on the best card art from Magic: The Gathering Alpha set.
            March Madness style tournament with {cards.length} unique artworks.
          </p>
        </div>
        <Button size="lg" onClick={handleInitialize} disabled={isInitializing}>
          {isInitializing ? <><Spinner className="size-4 mr-2" /> Starting...</> : "Start Tournament"}
        </Button>
        <p className="text-sm text-muted-foreground">
          This will create a 512-slot bracket with random byes.
        </p>
      </div>
    );
  }

  // User not logged in - show username form
  if (!voter && tournament) {
    return (
      <div className="min-h-screen bg-background">
        <header className="sticky top-0 z-10 bg-background/95 backdrop-blur border-b">
          <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
            <h1 className="text-lg font-bold text-foreground">MTG Alpha Art Bracket</h1>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" asChild>
                <Link href="/results">Results</Link>
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setShowAdmin(!showAdmin)}>
                {showAdmin ? "Hide Admin" : "Admin"}
              </Button>
            </div>
          </div>
        </header>

        <main className="max-w-4xl mx-auto px-4 py-12">
          {showAdmin ? (
            <AdminControls
              bracket={bracket}
              isVotingOpen={isVotingOpen}
              onCloseVotingAndAdvance={closeVotingAndAdvance}
              onReset={resetTournament}
              fetchAllVotes={fetchAllVotes}
            />
          ) : (
            <UsernameForm onSubmit={registerVoter} />
          )}
        </main>
      </div>
    );
  }

  // Tournament complete - show winner
  if (bracket?.isComplete && bracket.winner) {
    return (
      <div className="min-h-screen bg-background">
        <header className="sticky top-0 z-10 bg-background/95 backdrop-blur border-b">
          <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
            <h1 className="text-lg font-bold text-foreground">MTG Alpha Art Bracket</h1>
            <div className="flex items-center gap-2">
              {voter && (
                <span className="text-sm text-muted-foreground mr-2">
                  {voter.username}
                </span>
              )}
              <Button variant="ghost" size="sm" asChild>
                <Link href="/results">Results</Link>
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setShowAdmin(!showAdmin)}>
                {showAdmin ? "Hide Admin" : "Admin"}
              </Button>
            </div>
          </div>
        </header>

        <main className="max-w-4xl mx-auto px-4 py-6">
          {showAdmin ? (
            <AdminControls
              bracket={bracket}
              isVotingOpen={isVotingOpen}
              onCloseVotingAndAdvance={closeVotingAndAdvance}
              onReset={resetTournament}
              fetchAllVotes={fetchAllVotes}
            />
          ) : (
            <WinnerDisplay winner={bracket.winner} />
          )}
        </main>
      </div>
    );
  }

  // Voting closed - waiting for next round
  if (!isVotingOpen && bracket) {
    return (
      <div className="min-h-screen bg-background">
        <header className="sticky top-0 z-10 bg-background/95 backdrop-blur border-b">
          <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
            <h1 className="text-lg font-bold text-foreground">MTG Alpha Art Bracket</h1>
            <div className="flex items-center gap-2">
              {voter && (
                <span className="text-sm text-muted-foreground mr-2">
                  {voter.username}
                </span>
              )}
              <Button variant="ghost" size="sm" asChild>
                <Link href="/results">Results</Link>
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setShowAdmin(!showAdmin)}>
                {showAdmin ? "Hide Admin" : "Admin"}
              </Button>
            </div>
          </div>
        </header>

        <main className="max-w-4xl mx-auto px-4 py-6">
          {showAdmin ? (
            <AdminControls
              bracket={bracket}
              isVotingOpen={isVotingOpen}
              onCloseVotingAndAdvance={closeVotingAndAdvance}
              onReset={resetTournament}
              fetchAllVotes={fetchAllVotes}
            />
          ) : (
            <div className="text-center py-12">
              <h2 className="text-2xl font-bold mb-4">Voting is Closed</h2>
              <p className="text-muted-foreground mb-6">
                The admin is reviewing results and will open the next round soon.
              </p>
              <Button asChild>
                <Link href="/results">View Results</Link>
              </Button>
            </div>
          )}
        </main>
      </div>
    );
  }

  // Active tournament - show voting
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-10 bg-background/95 backdrop-blur border-b">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
          <h1 className="text-lg font-bold text-foreground">MTG Alpha Art Bracket</h1>
          <div className="flex items-center gap-2">
            {voter && (
              <>
                <span className="text-sm text-muted-foreground mr-2">
                  {voter.username}
                </span>
                <Button variant="ghost" size="sm" onClick={logoutVoter}>
                  Switch User
                </Button>
              </>
            )}
            <Button variant="ghost" size="sm" asChild>
              <Link href="/results">Results</Link>
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setShowAdmin(!showAdmin)}>
              {showAdmin ? "Hide Admin" : "Admin"}
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6">
        {showAdmin ? (
          <AdminControls
            bracket={bracket}
            isVotingOpen={isVotingOpen}
            onCloseVotingAndAdvance={closeVotingAndAdvance}
            onReset={resetTournament}
            fetchAllVotes={fetchAllVotes}
          />
        ) : (
          <div className="flex flex-col gap-6">
            {bracket && (
              <BracketProgress bracket={bracket} votedCount={votedCount} />
            )}

            {unvotedMatchups.length === 0 ? (
              <div className="text-center py-12">
                <h2 className="text-xl font-bold mb-2">All Done!</h2>
                <p className="text-muted-foreground">
                  You&apos;ve voted on all matchups in this round. Check back later for the next round!
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-8">
                {unvotedMatchups.map((matchup, displayIndex) => {
                  // Find the actual index in activeMatchups
                  const actualIndex = activeMatchups.findIndex((m) => m.id === matchup.id);
                  const userVote = getVoteForMatchup(currentRound, actualIndex);
                  
                  return (
                    <div key={matchup.id}>
                      <div className="text-center mb-4">
                        <span className="text-sm text-muted-foreground">
                          Matchup {displayIndex + 1} of {unvotedMatchups.length} remaining
                        </span>
                      </div>
                      <CardMatchup
                        matchup={matchup}
                        onVote={(_, cardId) => handleVote(actualIndex, cardId)}
                        hasVoted={!!userVote}
                        votedCardId={userVote?.winner_id}
                      />
                      {displayIndex < unvotedMatchups.length - 1 && (
                        <hr className="border-border my-8" />
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
