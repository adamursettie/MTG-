export interface CardArt {
  id: string;
  name: string;
  imageUrl: string;
  illustrationId: string;
  artist: string;
}

export interface Matchup {
  id: string;
  card1: CardArt;
  card2: CardArt | null; // null means bye
  card1Votes: number;
  card2Votes: number;
  winner: CardArt | null;
}

export interface BracketRound {
  roundNumber: number;
  matchups: Matchup[];
}

export interface BracketState {
  cards: CardArt[];
  rounds: BracketRound[];
  currentRound: number;
  isComplete: boolean;
  winner: CardArt | null;
}

export const STORAGE_KEYS = {
  BRACKET: "mtg-alpha-bracket",
  VOTES: "mtg-alpha-votes",
  ADMIN_AUTH: "mtg-alpha-admin",
} as const;

export const ADMIN_PASSWORD = "alpha2024";
