"use client";

import Image from "next/image";
import type { CardArt } from "@/lib/bracket-types";
import { cn } from "@/lib/utils";

interface CardDisplayProps {
  card: CardArt;
  onClick?: () => void;
  isSelected?: boolean;
  disabled?: boolean;
  showVoteButton?: boolean;
}

export function CardDisplay({
  card,
  onClick,
  isSelected,
  disabled,
  showVoteButton = true,
}: CardDisplayProps) {
  return (
    <div className="flex flex-col items-center gap-3 w-full">
      <button
        onClick={onClick}
        disabled={disabled}
        className={cn(
          "relative w-full max-w-[336px] aspect-[672/936] rounded-lg overflow-hidden transition-all",
          "focus:outline-none focus-visible:ring-4 focus-visible:ring-ring",
          onClick && !disabled && "cursor-pointer hover:scale-[1.02] active:scale-[0.98]",
          isSelected && "ring-4 ring-primary shadow-lg",
          disabled && !isSelected && "opacity-60 cursor-not-allowed"
        )}
        aria-label={`Vote for ${card.name} by ${card.artist}`}
      >
        <Image
          src={card.imageUrl}
          alt={`${card.name} - Art by ${card.artist}`}
          fill
          className="object-contain"
          sizes="(max-width: 640px) 90vw, 336px"
          priority
        />
      </button>
      <div className="text-center">
        <p className="font-semibold text-foreground text-balance">{card.name}</p>
        <p className="text-sm text-muted-foreground">Art by {card.artist}</p>
      </div>
      {showVoteButton && onClick && !disabled && (
        <button
          onClick={onClick}
          className={cn(
            "px-6 py-2 rounded-md font-medium transition-colors",
            "bg-primary text-primary-foreground hover:bg-primary/90",
            "focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          )}
        >
          Vote
        </button>
      )}
      {isSelected && (
        <p className="text-sm font-medium text-primary">Your vote</p>
      )}
    </div>
  );
}
