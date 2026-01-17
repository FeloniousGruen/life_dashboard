"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Calendar, ChevronDown } from "lucide-react";
import { seedTaxDeadlines } from "./actions";

interface SeedTaxDeadlinesProps {
  hasDeadlines: boolean;
}

type Country = "UK" | "US" | "AU";

const countryLabels: Record<Country, string> = {
  UK: "UK Tax Deadlines",
  US: "US Tax Deadlines",
  AU: "Australian Tax Deadlines",
};

export function SeedTaxDeadlines({ hasDeadlines }: SeedTaxDeadlinesProps) {
  const [isPending, startTransition] = useTransition();

  const handleSeed = (country: Country) => {
    startTransition(() => {
      seedTaxDeadlines(country);
    });
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" disabled={isPending}>
          <Calendar className="h-4 w-4 mr-2" />
          {isPending ? "Adding..." : "Add Tax Deadlines"}
          <ChevronDown className="h-4 w-4 ml-2" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => handleSeed("UK")}>
          {countryLabels.UK}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => handleSeed("US")}>
          {countryLabels.US}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => handleSeed("AU")}>
          {countryLabels.AU}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
