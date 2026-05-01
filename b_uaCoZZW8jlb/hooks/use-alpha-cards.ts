"use client";

import useSWR from "swr";
import type { CardArt } from "@/lib/bracket-types";

interface ScryfallCard {
  id: string;
  name: string;
  illustration_id: string;
  artist: string;
  image_uris?: {
    large: string;
    normal: string;
  };
  card_faces?: Array<{
    image_uris?: {
      large: string;
      normal: string;
    };
  }>;
}

interface ScryfallResponse {
  data: ScryfallCard[];
  has_more: boolean;
  next_page?: string;
}

async function fetchAllAlphaCards(): Promise<CardArt[]> {
  const allCards: CardArt[] = [];
  let url = "https://api.scryfall.com/cards/search?q=set:lea+unique:art&order=name";

  while (url) {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error("Failed to fetch cards from Scryfall");
    }

    const data: ScryfallResponse = await response.json();

    for (const card of data.data) {
      // Get image URL - handle double-faced cards
      let imageUrl = card.image_uris?.large;
      if (!imageUrl && card.card_faces?.[0]?.image_uris?.large) {
        imageUrl = card.card_faces[0].image_uris.large;
      }

      if (imageUrl && card.illustration_id) {
        allCards.push({
          id: card.id,
          name: card.name,
          imageUrl,
          illustrationId: card.illustration_id,
          artist: card.artist,
        });
      }
    }

    // Respect Scryfall rate limit (100ms between requests)
    if (data.has_more && data.next_page) {
      await new Promise((resolve) => setTimeout(resolve, 100));
      url = data.next_page;
    } else {
      url = "";
    }
  }

  return allCards;
}

export function useAlphaCards() {
  const { data, error, isLoading } = useSWR<CardArt[]>(
    "alpha-cards",
    fetchAllAlphaCards,
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      dedupingInterval: 3600000, // 1 hour
    }
  );

  return {
    cards: data,
    isLoading,
    error,
  };
}
