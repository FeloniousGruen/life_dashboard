"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Cake, Trash2, Gift } from "lucide-react";
import { deleteBirthday } from "./actions";
import { useTransition } from "react";
import { format, parseISO, differenceInDays, setYear } from "date-fns";

interface Birthday {
  id: string;
  name: string;
  date: string;
  notes: string | null;
}

interface BirthdaysListProps {
  birthdays: Birthday[];
}

function getDaysUntilBirthday(dateStr: string): number {
  const date = parseISO(dateStr);
  const now = new Date();
  const thisYear = now.getFullYear();

  // Set the birthday to this year
  let nextBirthday = setYear(date, thisYear);

  // If the birthday has already passed this year, use next year
  if (nextBirthday < now) {
    nextBirthday = setYear(date, thisYear + 1);
  }

  return differenceInDays(nextBirthday, now);
}

function BirthdayCard({ birthday }: { birthday: Birthday }) {
  const [isPending, startTransition] = useTransition();
  const daysUntil = getDaysUntilBirthday(birthday.date);
  const date = parseISO(birthday.date);
  const isToday = daysUntil === 0;
  const isSoon = daysUntil <= 7;

  const handleDelete = () => {
    if (confirm("Are you sure you want to delete this birthday?")) {
      startTransition(() => {
        deleteBirthday(birthday.id);
      });
    }
  };

  return (
    <Card className={isPending ? "opacity-50" : ""}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-3">
            <div
              className={`p-2 rounded-full ${
                isToday
                  ? "bg-green-500 text-white"
                  : isSoon
                  ? "bg-yellow-500 text-white"
                  : "bg-muted"
              }`}
            >
              {isToday ? (
                <Gift className="h-5 w-5" />
              ) : (
                <Cake className="h-5 w-5" />
              )}
            </div>
            <div>
              <h3 className="font-medium">{birthday.name}</h3>
              <p className="text-sm text-muted-foreground">
                {format(date, "MMMM d")}
              </p>
              {birthday.notes && (
                <p className="text-sm text-muted-foreground mt-1">
                  {birthday.notes}
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge
              variant={isToday ? "default" : isSoon ? "warning" : "secondary"}
            >
              {isToday
                ? "Today!"
                : daysUntil === 1
                ? "Tomorrow"
                : `${daysUntil} days`}
            </Badge>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleDelete}
              disabled={isPending}
            >
              <Trash2 className="h-4 w-4 text-muted-foreground hover:text-destructive" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function BirthdaysList({ birthdays }: BirthdaysListProps) {
  if (birthdays.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <Cake className="h-12 w-12 text-muted-foreground mb-4" />
          <p className="text-muted-foreground mb-2">No birthdays tracked yet</p>
          <p className="text-sm text-muted-foreground">
            Add birthdays to never miss celebrating
          </p>
        </CardContent>
      </Card>
    );
  }

  // Sort by days until birthday
  const sortedBirthdays = [...birthdays].sort((a, b) => {
    return getDaysUntilBirthday(a.date) - getDaysUntilBirthday(b.date);
  });

  // Split into upcoming (next 30 days) and later
  const upcoming = sortedBirthdays.filter(
    (b) => getDaysUntilBirthday(b.date) <= 30
  );
  const later = sortedBirthdays.filter(
    (b) => getDaysUntilBirthday(b.date) > 30
  );

  return (
    <div className="space-y-6">
      {upcoming.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold">Coming Up</h2>
          <div className="grid gap-3 md:grid-cols-2">
            {upcoming.map((birthday) => (
              <BirthdayCard key={birthday.id} birthday={birthday} />
            ))}
          </div>
        </div>
      )}

      {later.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold text-muted-foreground">Later</h2>
          <div className="grid gap-3 md:grid-cols-2">
            {later.map((birthday) => (
              <BirthdayCard key={birthday.id} birthday={birthday} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
