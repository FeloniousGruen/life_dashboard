"use client";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Filter } from "lucide-react";

interface CategoryFilterProps {
  categories: string[];
  selected: string[];
  onChange: (selected: string[]) => void;
}

const categoryLabels: Record<string, string> = {
  utilities: "Utilities",
  subscription: "Subscriptions",
  insurance: "Insurance",
  rent: "Rent/Mortgage",
  loan: "Loans",
  other: "Other",
};

export function CategoryFilter({ categories, selected, onChange }: CategoryFilterProps) {
  const toggleCategory = (category: string) => {
    if (selected.includes(category)) {
      onChange(selected.filter((c) => c !== category));
    } else {
      onChange([...selected, category]);
    }
  };

  const selectAll = () => onChange(categories);
  const selectNone = () => onChange([]);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <Filter className="h-4 w-4" />
          Categories
          {selected.length < categories.length && (
            <Badge variant="secondary" className="ml-1">
              {selected.length}
            </Badge>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-48">
        <DropdownMenuLabel>Filter by Category</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <div className="flex gap-2 px-2 py-1">
          <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={selectAll}>
            All
          </Button>
          <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={selectNone}>
            None
          </Button>
        </div>
        <DropdownMenuSeparator />
        {categories.map((category) => (
          <DropdownMenuCheckboxItem
            key={category}
            checked={selected.includes(category)}
            onCheckedChange={() => toggleCategory(category)}
          >
            {categoryLabels[category] || category}
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
