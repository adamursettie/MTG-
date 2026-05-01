import type { CardArt, Matchup, BracketRound, BracketState } from "./bracket-types";

// Fisher-Yates shuffle
export function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

// Generate a unique ID
export function generateId(): string {
  return Math.random().toString(36).substring(2, 15);
}

// Find the next power of 2 >= n
export function nextPowerOf2(n: number): number {
  let power = 1;
  while (power < n) {
    power *= 2;
  }
  return power;
}

// Create the initial bracket from cards
export function createBracket(cards: CardArt[]): BracketState {
  const shuffledCards = shuffleArray(cards);
  const bracketSize = nextPowerOf2(shuffledCards.length);
  const byeCount = bracketSize - shuffledCards.length;

  // Randomly select which cards get byes
  const byeIndices = new Set<number>();
  while (byeIndices.size < byeCount) {
    byeIndices.add(Math.floor(Math.random() * shuffledCards.length));
  }

  // Create first round matchups
  const matchups: Matchup[] = [];
  const advancingFromByes: CardArt[] = [];

  // Cards with byes advance immediately
  shuffledCards.forEach((card, index) => {
    if (byeIndices.has(index)) {
      advancingFromByes.push(card);
    }
  });

  // Cards without byes are paired up
  const cardsWithoutByes = shuffledCards.filter((_, index) => !byeIndices.has(index));

  for (let i = 0; i < cardsWithoutByes.length; i += 2) {
    matchups.push({
      id: generateId(),
      card1: cardsWithoutByes[i],
      card2: cardsWithoutByes[i + 1] || null,
      card1Votes: 0,
      card2Votes: 0,
      winner: cardsWithoutByes[i + 1] ? null : cardsWithoutByes[i], // Auto-win if no opponent
    });
  }

  // Create bye matchups (they auto-advance)
  advancingFromByes.forEach((card) => {
    matchups.push({
      id: generateId(),
      card1: card,
      card2: null,
      card1Votes: 0,
      card2Votes: 0,
      winner: card,
    });
  });

  const firstRound: BracketRound = {
    roundNumber: 1,
    matchups: shuffleArray(matchups), // Shuffle matchup order
  };

  return {
    cards: shuffledCards,
    rounds: [firstRound],
    currentRound: 1,
    isComplete: false,
    winner: null,
  };
}

// Get active matchups (those without winners and without byes)
export function getActiveMatchups(bracket: BracketState): Matchup[] {
  const currentRound = bracket.rounds[bracket.currentRound - 1];
  if (!currentRound) return [];
  return currentRound.matchups.filter((m) => m.winner === null && m.card2 !== null);
}

// Get all matchups for current round
export function getCurrentRoundMatchups(bracket: BracketState): Matchup[] {
  const currentRound = bracket.rounds[bracket.currentRound - 1];
  if (!currentRound) return [];
  return currentRound.matchups;
}

// Advance to the next round
export function advanceRound(bracket: BracketState): BracketState {
  const currentRound = bracket.rounds[bracket.currentRound - 1];
  if (!currentRound) return bracket;

  // Determine winners for matchups that haven't been decided
  const updatedMatchups = currentRound.matchups.map((matchup) => {
    if (matchup.winner) return matchup;
    if (!matchup.card2) return { ...matchup, winner: matchup.card1 };

    // Determine winner by votes
    const winner =
      matchup.card1Votes >= matchup.card2Votes ? matchup.card1 : matchup.card2;
    return { ...matchup, winner };
  });

  const updatedRound = { ...currentRound, matchups: updatedMatchups };
  const newRounds = [...bracket.rounds];
  newRounds[bracket.currentRound - 1] = updatedRound;

  // Get all winners
  const winners = updatedMatchups.map((m) => m.winner!).filter(Boolean);

  // Check if tournament is complete
  if (winners.length === 1) {
    return {
      ...bracket,
      rounds: newRounds,
      isComplete: true,
      winner: winners[0],
    };
  }

  // Create next round matchups
  const nextMatchups: Matchup[] = [];
  for (let i = 0; i < winners.length; i += 2) {
    nextMatchups.push({
      id: generateId(),
      card1: winners[i],
      card2: winners[i + 1] || null,
      card1Votes: 0,
      card2Votes: 0,
      winner: winners[i + 1] ? null : winners[i],
    });
  }

  const nextRound: BracketRound = {
    roundNumber: bracket.currentRound + 1,
    matchups: nextMatchups,
  };

  return {
    ...bracket,
    rounds: [...newRounds, nextRound],
    currentRound: bracket.currentRound + 1,
  };
}

// Cast a vote
export function castVote(
  bracket: BracketState,
  matchupId: string,
  cardId: string
): BracketState {
  const currentRound = bracket.rounds[bracket.currentRound - 1];
  if (!currentRound) return bracket;

  const updatedMatchups = currentRound.matchups.map((matchup) => {
    if (matchup.id !== matchupId) return matchup;

    if (matchup.card1.id === cardId) {
      return { ...matchup, card1Votes: matchup.card1Votes + 1 };
    } else if (matchup.card2?.id === cardId) {
      return { ...matchup, card2Votes: matchup.card2Votes + 1 };
    }
    return matchup;
  });

  const updatedRound = { ...currentRound, matchups: updatedMatchups };
  const newRounds = [...bracket.rounds];
  newRounds[bracket.currentRound - 1] = updatedRound;

  return { ...bracket, rounds: newRounds };
}

// Get round name
export function getRoundName(roundNumber: number, totalRounds: number): string {
  const remaining = totalRounds - roundNumber;
  if (remaining === 0) return "Finals";
  if (remaining === 1) return "Semi-Finals";
  if (remaining === 2) return "Quarter-Finals";
  return `Round ${roundNumber}`;
}

// Calculate total rounds needed
export function calculateTotalRounds(cardCount: number): number {
  return Math.ceil(Math.log2(nextPowerOf2(cardCount)));
}
