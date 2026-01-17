import { Card, CardContent } from "@/components/ui/card";
import { StickyNote } from "lucide-react";

export default function NotesPage() {
  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Notes</h1>
        <p className="text-muted-foreground">
          Quick notes and journal entries
        </p>
      </div>

      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <StickyNote className="h-12 w-12 text-muted-foreground mb-4" />
          <p className="text-muted-foreground mb-2">Coming soon</p>
          <p className="text-sm text-muted-foreground text-center max-w-md">
            This section will provide a space for quick notes, ideas,
            and daily journal entries.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
