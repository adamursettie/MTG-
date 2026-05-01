"use client";

import { useState, useEffect, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import type { BracketState, CardArt, Matchup } from "@/lib/bracket-types";
import { createBracket, advanceRound } from "@/lib/bracket-utils";

interface Vote {
  id: string;
  voter_id: string;
  tournament_id: string;
  round: number;
  matchup_index: number;
  card1_id: string;
  card2_id: string;
  winner_id: string;
}

interface TournamentState {
  id: string;
  bracket_data: BracketState;
  current_round: number;
  is_voting_open: boolean;
}

interface Voter {
  id: string;
  username: string;
}

export function useTournament(cards: CardArt[] | undefined) {
  const [tournament, setTournament] = useState<TournamentState | null>(null);
  const [voter, setVoter] = useState<Voter | null>(null);
  const [userVotes, setUserVotes] = useState<Vote[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const supabase = createClient();

  // Load voter from localStorage
  useEffect(() => {
    if (typeof window === "undefined") return;
    const savedVoterId = localStorage.getItem("mtg-voter-id");
    const savedUsername = localStorage.getItem("mtg-voter-username");
    if (savedVoterId && savedUsername) {
      setVoter({ id: savedVoterId, username: savedUsername });
    }
  }, []);

  // Fetch tournament and user votes
  useEffect(() => {
    async function fetchData() {
      setIsLoading(true);
      try {
        // Fetch active tournament
        const { data: tournamentData, error: tournamentError } = await supabase
          .from("tournament_state")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(1)
          .single();

        if (tournamentError && tournamentError.code !== "PGRST116") {
          throw tournamentError;
        }

        if (tournamentData) {
          setTournament(tournamentData as TournamentState);

          // Fetch user votes if logged in
          if (voter?.id) {
            const { data: votesData } = await supabase
              .from("votes")
              .select("*")
              .eq("voter_id", voter.id)
              .eq("tournament_id", tournamentData.id);

            setUserVotes((votesData as Vote[]) || []);
          }
        }
      } catch (err) {
        console.error("Error fetching tournament:", err);
        setError("Failed to load tournament");
      } finally {
        setIsLoading(false);
      }
    }

    fetchData();
  }, [voter?.id, supabase]);

  // Register a new voter
  const registerVoter = useCallback(async (username: string) => {
    try {
      // Check if username exists
      const { data: existingVoter } = await supabase
        .from("voters")
        .select("*")
        .eq("username", username.toLowerCase().trim())
        .single();

      if (existingVoter) {
        // Login existing voter
        const voterData = existingVoter as Voter;
        setVoter(voterData);
        localStorage.setItem("mtg-voter-id", voterData.id);
        localStorage.setItem("mtg-voter-username", voterData.username);
        
        // Fetch their votes
        if (tournament?.id) {
          const { data: votesData } = await supabase
            .from("votes")
            .select("*")
            .eq("voter_id", voterData.id)
            .eq("tournament_id", tournament.id);
          setUserVotes((votesData as Vote[]) || []);
        }
        return { success: true };
      }

      // Create new voter
      const { data: newVoter, error } = await supabase
        .from("voters")
        .insert({ username: username.toLowerCase().trim() })
        .select()
        .single();

      if (error) throw error;

      const voterData = newVoter as Voter;
      setVoter(voterData);
      localStorage.setItem("mtg-voter-id", voterData.id);
      localStorage.setItem("mtg-voter-username", voterData.username);
      return { success: true };
    } catch (err) {
      console.error("Error registering voter:", err);
      return { success: false, error: "Failed to register" };
    }
  }, [tournament?.id, supabase]);

  // Logout voter
  const logoutVoter = useCallback(() => {
    setVoter(null);
    setUserVotes([]);
    localStorage.removeItem("mtg-voter-id");
    localStorage.removeItem("mtg-voter-username");
  }, []);

  // Initialize a new tournament (admin only)
  const initializeTournament = useCallback(async () => {
    if (!cards || cards.length === 0) return { success: false };

    try {
      const bracket = createBracket(cards);
      
      const { data, error } = await supabase
        .from("tournament_state")
        .insert({
          bracket_data: bracket,
          current_round: 1,
          is_voting_open: true,
        })
        .select()
        .single();

      if (error) throw error;

      setTournament(data as TournamentState);
      setUserVotes([]);
      return { success: true };
    } catch (err) {
      console.error("Error initializing tournament:", err);
      return { success: false };
    }
  }, [cards, supabase]);

  // Cast a vote
  const vote = useCallback(async (matchupIndex: number, matchup: Matchup, winnerId: string) => {
    if (!voter || !tournament || !tournament.is_voting_open) return { success: false };

    try {
      const { error } = await supabase.from("votes").insert({
        voter_id: voter.id,
        tournament_id: tournament.id,
        round: tournament.current_round,
        matchup_index: matchupIndex,
        card1_id: matchup.card1.id,
        card2_id: matchup.card2?.id || "",
        winner_id: winnerId,
      });

      if (error) {
        // Check if it's a duplicate vote
        if (error.code === "23505") {
          return { success: false, error: "Already voted on this matchup" };
        }
        throw error;
      }

      // Add to local state
      setUserVotes((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          voter_id: voter.id,
          tournament_id: tournament.id,
          round: tournament.current_round,
          matchup_index: matchupIndex,
          card1_id: matchup.card1.id,
          card2_id: matchup.card2?.id || "",
          winner_id: winnerId,
        },
      ]);

      return { success: true };
    } catch (err) {
      console.error("Error voting:", err);
      return { success: false };
    }
  }, [voter, tournament, supabase]);

  // Check if user has voted on a matchup
  const hasVotedOnMatchup = useCallback((round: number, matchupIndex: number) => {
    return userVotes.some(
      (v) => v.round === round && v.matchup_index === matchupIndex
    );
  }, [userVotes]);

  // Get user's vote for a matchup
  const getVoteForMatchup = useCallback((round: number, matchupIndex: number) => {
    return userVotes.find(
      (v) => v.round === round && v.matchup_index === matchupIndex
    );
  }, [userVotes]);

  // Close voting and tally results (admin only)
  const closeVotingAndAdvance = useCallback(async () => {
    if (!tournament) return { success: false };

    try {
      // Fetch all votes for current round
      const { data: allVotes, error: votesError } = await supabase
        .from("votes")
        .select("*")
        .eq("tournament_id", tournament.id)
        .eq("round", tournament.current_round);

      if (votesError) throw votesError;

      // Tally votes for each matchup
      const bracket = tournament.bracket_data;
      const currentRound = bracket.rounds[bracket.currentRound - 1];
      
      const voteCounts: Record<string, { card1: number; card2: number }> = {};
      
      (allVotes as Vote[]).forEach((v) => {
        const key = `${v.matchup_index}`;
        if (!voteCounts[key]) {
          voteCounts[key] = { card1: 0, card2: 0 };
        }
        const matchup = currentRound.matchups[v.matchup_index];
        if (matchup) {
          if (v.winner_id === matchup.card1.id) {
            voteCounts[key].card1++;
          } else {
            voteCounts[key].card2++;
          }
        }
      });

      // Update matchup vote counts in bracket
      const updatedMatchups = currentRound.matchups.map((matchup, index) => ({
        ...matchup,
        card1Votes: voteCounts[`${index}`]?.card1 || 0,
        card2Votes: voteCounts[`${index}`]?.card2 || 0,
      }));

      const updatedRound = { ...currentRound, matchups: updatedMatchups };
      const updatedRounds = [...bracket.rounds];
      updatedRounds[bracket.currentRound - 1] = updatedRound;

      const updatedBracket = { ...bracket, rounds: updatedRounds };

      // Build results for public display
      const results = updatedMatchups
        .filter((m) => m.card2 !== null)
        .map((m, idx) => ({
          matchupIndex: idx,
          card1: { id: m.card1.id, name: m.card1.name, imageUrl: m.card1.imageUrl, votes: m.card1Votes },
          card2: { id: m.card2!.id, name: m.card2!.name, imageUrl: m.card2!.imageUrl, votes: m.card2Votes },
          winnerId: m.card1Votes >= m.card2Votes ? m.card1.id : m.card2!.id,
        }));

      // Save round results
      await supabase.from("round_results").insert({
        tournament_id: tournament.id,
        round: tournament.current_round,
        results: results,
      });

      // Advance bracket to next round
      const advancedBracket = advanceRound(updatedBracket);

      // Update tournament state
      const { data: updatedTournament, error: updateError } = await supabase
        .from("tournament_state")
        .update({
          bracket_data: advancedBracket,
          current_round: advancedBracket.currentRound,
          is_voting_open: !advancedBracket.isComplete,
          updated_at: new Date().toISOString(),
        })
        .eq("id", tournament.id)
        .select()
        .single();

      if (updateError) throw updateError;

      setTournament(updatedTournament as TournamentState);
      return { success: true };
    } catch (err) {
      console.error("Error closing voting:", err);
      return { success: false };
    }
  }, [tournament, supabase]);

  // Reset tournament (admin only)
  const resetTournament = useCallback(async () => {
    if (!cards) return { success: false };

    try {
      const bracket = createBracket(cards);
      
      const { data, error } = await supabase
        .from("tournament_state")
        .insert({
          bracket_data: bracket,
          current_round: 1,
          is_voting_open: true,
        })
        .select()
        .single();

      if (error) throw error;

      setTournament(data as TournamentState);
      setUserVotes([]);
      return { success: true };
    } catch (err) {
      console.error("Error resetting tournament:", err);
      return { success: false };
    }
  }, [cards, supabase]);

  // Fetch all votes for admin view
  const fetchAllVotes = useCallback(async () => {
    if (!tournament) return [];

    try {
      const { data, error } = await supabase
        .from("votes")
        .select("*, voters(username)")
        .eq("tournament_id", tournament.id)
        .eq("round", tournament.current_round);

      if (error) throw error;
      return data || [];
    } catch (err) {
      console.error("Error fetching all votes:", err);
      return [];
    }
  }, [tournament, supabase]);

  return {
    tournament,
    voter,
    userVotes,
    isLoading,
    error,
    registerVoter,
    logoutVoter,
    initializeTournament,
    vote,
    hasVotedOnMatchup,
    getVoteForMatchup,
    closeVotingAndAdvance,
    resetTournament,
    fetchAllVotes,
  };
}
