"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import type { BracketState } from "@/lib/bracket-types";
import { STORAGE_KEYS, ADMIN_PASSWORD } from "@/lib/bracket-types";
import { getActiveMatchups, getRoundName, calculateTotalRounds } from "@/lib/bracket-utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";

interface VoteWithVoter {
  id: string;
  voter_id: string;
  round: number;
  matchup_index: number;
  winner_id: string;
  voters: { username: string };
}

interface AdminControlsProps {
  bracket: BracketState | null;
  isVotingOpen: boolean;
  onCloseVotingAndAdvance: () => Promise<{ success: boolean }>;
  onReset: () => Promise<{ success: boolean }>;
  fetchAllVotes: () => Promise<VoteWithVoter[]>;
}

export function AdminControls({
  bracket,
  isVotingOpen,
  onCloseVotingAndAdvance,
  onReset,
  fetchAllVotes,
}: AdminControlsProps) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [showConfirmReset, setShowConfirmReset] = useState(false);
  const [showConfirmClose, setShowConfirmClose] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [allVotes, setAllVotes] = useState<VoteWithVoter[]>([]);
  const [isLoadingVotes, setIsLoadingVotes] = useState(false);

  // Check if already authenticated
  useEffect(() => {
    if (typeof window === "undefined") return;
    const auth = localStorage.getItem(STORAGE_KEYS.ADMIN_AUTH);
    if (auth === "true") {
      setIsAuthenticated(true);
    }
  }, []);

  // Load votes when authenticated
  useEffect(() => {
    if (!isAuthenticated || !bracket) return;
    
    async function loadVotes() {
      setIsLoadingVotes(true);
      const votes = await fetchAllVotes();
      setAllVotes(votes);
      setIsLoadingVotes(false);
    }
    
    loadVotes();
  }, [isAuthenticated, bracket, fetchAllVotes]);

  const handleLogin = () => {
    if (password === ADMIN_PASSWORD) {
      setIsAuthenticated(true);
      localStorage.setItem(STORAGE_KEYS.ADMIN_AUTH, "true");
      setError("");
    } else {
      setError("Incorrect password");
    }
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    localStorage.removeItem(STORAGE_KEYS.ADMIN_AUTH);
  };

  const handleCloseVoting = async () => {
    setIsProcessing(true);
    await onCloseVotingAndAdvance();
    setShowConfirmClose(false);
    setIsProcessing(false);
  };

  const handleReset = async () => {
    setIsProcessing(true);
    await onReset();
    setShowConfirmReset(false);
    setIsProcessing(false);
  };

  if (!isAuthenticated) {
    return (
      <Card className="max-w-md mx-auto">
        <CardHeader>
          <CardTitle>Admin Login</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleLogin();
            }}
            className="flex flex-col gap-4"
          >
            <Input
              type="password"
              placeholder="Enter admin password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button type="submit">Login</Button>
          </form>
        </CardContent>
      </Card>
    );
  }

  if (!bracket) {
    return (
      <Card className="max-w-md mx-auto">
        <CardContent className="pt-6">
          <p className="text-muted-foreground">No bracket data available.</p>
          <Button variant="outline" className="mt-4" onClick={handleLogout}>
            Logout
          </Button>
        </CardContent>
      </Card>
    );
  }

  const activeMatchups = getActiveMatchups(bracket);
  const currentRound = bracket.rounds[bracket.currentRound - 1];
  const totalRounds = calculateTotalRounds(bracket.cards.length);
  const roundName = getRoundName(bracket.currentRound, totalRounds);

  // Tally votes per matchup
  const voteCounts: Record<number, { card1: number; card2: number; voters: string[] }> = {};
  allVotes.forEach((vote) => {
    if (!voteCounts[vote.matchup_index]) {
      voteCounts[vote.matchup_index] = { card1: 0, card2: 0, voters: [] };
    }
    const matchup = currentRound?.matchups[vote.matchup_index];
    if (matchup) {
      if (vote.winner_id === matchup.card1.id) {
        voteCounts[vote.matchup_index].card1++;
      } else {
        voteCounts[vote.matchup_index].card2++;
      }
      voteCounts[vote.matchup_index].voters.push(vote.voters?.username || "Unknown");
    }
  });

  const uniqueVoters = new Set(allVotes.map((v) => v.voter_id)).size;

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Admin Controls</span>
            <Button variant="outline" size="sm" onClick={handleLogout}>
              Logout
            </Button>
          </CardTitle>
          <CardDescription>
            Manage the tournament and view voting data.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="p-4 bg-muted/50 rounded-lg">
            <p className="text-sm font-medium">Tournament Status</p>
            <p className="text-sm text-muted-foreground">
              {roundName} (Round {bracket.currentRound} of {totalRounds})
            </p>
            <p className="text-sm text-muted-foreground">
              Voting: {isVotingOpen ? "Open" : "Closed"}
            </p>
            <p className="text-sm text-muted-foreground">
              Active matchups: {activeMatchups.length}
            </p>
            <p className="text-sm text-muted-foreground">
              Total votes this round: {allVotes.length} from {uniqueVoters} voters
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-4">
            {isVotingOpen ? (
              !showConfirmClose ? (
                <Button
                  onClick={() => setShowConfirmClose(true)}
                  disabled={bracket.isComplete || isProcessing}
                  className="flex-1"
                >
                  Close Voting & Advance Round
                </Button>
              ) : (
                <div className="flex gap-2 flex-1">
                  <Button
                    onClick={handleCloseVoting}
                    disabled={isProcessing}
                    className="flex-1"
                  >
                    {isProcessing ? <Spinner className="size-4 mr-2" /> : null}
                    Confirm Close & Advance
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => setShowConfirmClose(false)}
                    disabled={isProcessing}
                  >
                    Cancel
                  </Button>
                </div>
              )
            ) : (
              <p className="text-sm text-muted-foreground flex-1 text-center py-2">
                Voting is closed. View results below or reset tournament.
              </p>
            )}

            {!showConfirmReset ? (
              <Button
                variant="destructive"
                onClick={() => setShowConfirmReset(true)}
                className="flex-1"
                disabled={isProcessing}
              >
                Reset Tournament
              </Button>
            ) : (
              <div className="flex gap-2 flex-1">
                <Button
                  variant="destructive"
                  onClick={handleReset}
                  className="flex-1"
                  disabled={isProcessing}
                >
                  {isProcessing ? <Spinner className="size-4 mr-2" /> : null}
                  Confirm Reset
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setShowConfirmReset(false)}
                  disabled={isProcessing}
                >
                  Cancel
                </Button>
              </div>
            )}
          </div>

          <Button variant="outline" asChild>
            <Link href="/results">View Public Results Page</Link>
          </Button>
        </CardContent>
      </Card>

      {bracket.isComplete && bracket.winner && (
        <Card>
          <CardHeader>
            <CardTitle>Tournament Complete!</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-center gap-4">
            <p className="text-lg font-semibold">
              Winner: {bracket.winner.name}
            </p>
            <p className="text-muted-foreground">
              Art by {bracket.winner.artist}
            </p>
            <div className="relative w-48 h-64 rounded-lg overflow-hidden">
              <Image
                src={bracket.winner.imageUrl}
                alt={bracket.winner.name}
                fill
                className="object-cover"
                sizes="192px"
              />
            </div>
          </CardContent>
        </Card>
      )}

      {currentRound && (
        <Card>
          <CardHeader>
            <CardTitle>Current Round Vote Details</CardTitle>
            <CardDescription>
              {isLoadingVotes ? "Loading votes..." : `${allVotes.length} votes from ${uniqueVoters} voters`}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoadingVotes ? (
              <div className="flex items-center justify-center py-8">
                <Spinner className="size-6" />
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                {currentRound.matchups
                  .filter((m) => m.card2 !== null)
                  .map((matchup, idx) => {
                    const counts = voteCounts[idx] || { card1: 0, card2: 0, voters: [] };
                    return (
                      <div
                        key={matchup.id}
                        className="flex flex-col gap-3 p-4 bg-muted/50 rounded-lg"
                      >
                        <div className="flex flex-col sm:flex-row items-center gap-4">
                          <div className="flex items-center gap-2 flex-1 w-full sm:w-auto">
                            <div className="relative w-12 h-16 rounded overflow-hidden shrink-0">
                              <Image
                                src={matchup.card1.imageUrl}
                                alt={matchup.card1.name}
                                fill
                                className="object-cover"
                                sizes="48px"
                              />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-medium truncate">{matchup.card1.name}</p>
                              <p className="text-lg font-bold text-primary">
                                {counts.card1} votes
                              </p>
                            </div>
                          </div>

                          <span className="text-muted-foreground font-medium">vs</span>

                          <div className="flex items-center gap-2 flex-1 w-full sm:w-auto">
                            <div className="relative w-12 h-16 rounded overflow-hidden shrink-0">
                              <Image
                                src={matchup.card2!.imageUrl}
                                alt={matchup.card2!.name}
                                fill
                                className="object-cover"
                                sizes="48px"
                              />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-medium truncate">{matchup.card2!.name}</p>
                              <p className="text-lg font-bold text-primary">
                                {counts.card2} votes
                              </p>
                            </div>
                          </div>
                        </div>

                        {counts.voters.length > 0 && (
                          <p className="text-xs text-muted-foreground">
                            Voters: {counts.voters.join(", ")}
                          </p>
                        )}
                      </div>
                    );
                  })}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
