"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

interface RoundResult {
  round: number;
  results: {
    matchupIndex: number;
    card1: { id: string; name: string; imageUrl: string; votes: number };
    card2: { id: string; name: string; imageUrl: string; votes: number };
    winnerId: string;
  }[];
}

export function ResultsPage() {
  const [results, setResults] = useState<RoundResult[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [tournamentId, setTournamentId] = useState<string | null>(null);

  const supabase = createClient();

  useEffect(() => {
    async function fetchResults() {
      try {
        // Get latest tournament
        const { data: tournament } = await supabase
          .from("tournament_state")
          .select("id")
          .order("created_at", { ascending: false })
          .limit(1)
          .single();

        if (!tournament) {
          setIsLoading(false);
          return;
        }

        setTournamentId(tournament.id);

        // Get all round results
        const { data: roundResults } = await supabase
          .from("round_results")
          .select("*")
          .eq("tournament_id", tournament.id)
          .order("round", { ascending: true });

        if (roundResults) {
          setResults(roundResults as RoundResult[]);
        }
      } catch (err) {
        console.error("Error fetching results:", err);
      } finally {
        setIsLoading(false);
      }
    }

    fetchResults();
  }, [supabase]);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-4 p-4">
        <Spinner className="size-8" />
        <p className="text-muted-foreground">Loading results...</p>
      </div>
    );
  }

  if (results.length === 0) {
    return (
      <div className="min-h-screen bg-background">
        <header className="sticky top-0 z-10 bg-background/95 backdrop-blur border-b">
          <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
            <h1 className="text-lg font-bold text-foreground">Tournament Results</h1>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/">Back to Voting</Link>
            </Button>
          </div>
        </header>
        <main className="max-w-4xl mx-auto px-4 py-12 text-center">
          <p className="text-muted-foreground">
            No results available yet. Results will appear after the admin closes a voting round.
          </p>
        </main>
      </div>
    );
  }

  // Calculate card rankings across all rounds
  const cardStats: Record<string, { wins: number; losses: number; totalVotes: number; name: string; imageUrl: string }> = {};

  results.forEach((round) => {
    round.results.forEach((matchup) => {
      // Card 1
      if (!cardStats[matchup.card1.id]) {
        cardStats[matchup.card1.id] = { wins: 0, losses: 0, totalVotes: 0, name: matchup.card1.name, imageUrl: matchup.card1.imageUrl };
      }
      cardStats[matchup.card1.id].totalVotes += matchup.card1.votes;
      if (matchup.winnerId === matchup.card1.id) {
        cardStats[matchup.card1.id].wins++;
      } else {
        cardStats[matchup.card1.id].losses++;
      }

      // Card 2
      if (!cardStats[matchup.card2.id]) {
        cardStats[matchup.card2.id] = { wins: 0, losses: 0, totalVotes: 0, name: matchup.card2.name, imageUrl: matchup.card2.imageUrl };
      }
      cardStats[matchup.card2.id].totalVotes += matchup.card2.votes;
      if (matchup.winnerId === matchup.card2.id) {
        cardStats[matchup.card2.id].wins++;
      } else {
        cardStats[matchup.card2.id].losses++;
      }
    });
  });

  // Sort by wins, then by total votes
  const rankings = Object.entries(cardStats)
    .sort(([, a], [, b]) => {
      if (b.wins !== a.wins) return b.wins - a.wins;
      return b.totalVotes - a.totalVotes;
    })
    .map(([id, stats], index) => ({ id, ...stats, rank: index + 1 }));

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-10 bg-background/95 backdrop-blur border-b">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
          <h1 className="text-lg font-bold text-foreground">Tournament Results</h1>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/">Back to Voting</Link>
          </Button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6">
        <div className="flex flex-col gap-8">
          {/* Overall Rankings */}
          <Card>
            <CardHeader>
              <CardTitle>Card Rankings</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col gap-3">
                {rankings.slice(0, 20).map((card) => (
                  <div
                    key={card.id}
                    className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg"
                  >
                    <span className="text-2xl font-bold text-muted-foreground w-8">
                      #{card.rank}
                    </span>
                    <div className="relative w-12 h-16 rounded overflow-hidden shrink-0">
                      <Image
                        src={card.imageUrl}
                        alt={card.name}
                        fill
                        className="object-cover"
                        sizes="48px"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{card.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {card.wins}W - {card.losses}L | {card.totalVotes} total votes
                      </p>
                    </div>
                  </div>
                ))}
              </div>
              {rankings.length > 20 && (
                <p className="text-sm text-muted-foreground text-center mt-4">
                  Showing top 20 of {rankings.length} cards
                </p>
              )}
            </CardContent>
          </Card>

          {/* Round-by-Round Results */}
          {results.map((round) => (
            <Card key={round.round}>
              <CardHeader>
                <CardTitle>Round {round.round} Results</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col gap-4">
                  {round.results.map((matchup, idx) => {
                    const card1Won = matchup.winnerId === matchup.card1.id;
                    return (
                      <div
                        key={idx}
                        className="flex flex-col sm:flex-row items-center gap-4 p-4 bg-muted/50 rounded-lg"
                      >
                        <div className={`flex items-center gap-2 flex-1 w-full sm:w-auto ${card1Won ? "ring-2 ring-primary rounded-lg p-2" : ""}`}>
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
                              {matchup.card1.votes} votes
                            </p>
                          </div>
                        </div>

                        <span className="text-muted-foreground font-medium">vs</span>

                        <div className={`flex items-center gap-2 flex-1 w-full sm:w-auto ${!card1Won ? "ring-2 ring-primary rounded-lg p-2" : ""}`}>
                          <div className="relative w-12 h-16 rounded overflow-hidden shrink-0">
                            <Image
                              src={matchup.card2.imageUrl}
                              alt={matchup.card2.name}
                              fill
                              className="object-cover"
                              sizes="48px"
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium truncate">{matchup.card2.name}</p>
                            <p className="text-lg font-bold text-primary">
                              {matchup.card2.votes} votes
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </main>
    </div>
  );
}
