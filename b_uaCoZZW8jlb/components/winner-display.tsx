"use client";

import Image from "next/image";
import type { CardArt } from "@/lib/bracket-types";

interface WinnerDisplayProps {
  winner: CardArt;
}

export function WinnerDisplay({ winner }: WinnerDisplayProps) {
  return (
    <div className="flex flex-col items-center gap-6 p-8">
      <div className="text-center">
        <h1 className="text-3xl sm:text-4xl font-bold text-foreground mb-2">
          Tournament Champion
        </h1>
        <p className="text-muted-foreground">
          The community has spoken. This is the best art from Alpha.
        </p>
      </div>

      <div className="relative w-full max-w-md aspect-[672/936] rounded-lg overflow-hidden shadow-2xl ring-4 ring-primary">
        <Image
          src={winner.imageUrl}
          alt={`${winner.name} - Art by ${winner.artist}`}
          fill
          className="object-contain"
          sizes="(max-width: 640px) 90vw, 448px"
          priority
        />
      </div>

      <div className="text-center">
        <p className="text-2xl font-bold text-foreground">{winner.name}</p>
        <p className="text-lg text-muted-foreground">Art by {winner.artist}</p>
      </div>
    </div>
  );
}
