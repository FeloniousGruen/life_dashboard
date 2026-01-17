import { Card, CardContent } from "@/components/ui/card";
import { Target } from "lucide-react";

export default function GoalsPage() {
  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Financial Goals</h1>
        <p className="text-muted-foreground">
          Set and track your savings and financial goals
        </p>
      </div>

      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <Target className="h-12 w-12 text-muted-foreground mb-4" />
          <p className="text-muted-foreground mb-2">Coming soon</p>
          <p className="text-sm text-muted-foreground text-center max-w-md">
            This section will help you create savings goals, track progress,
            and celebrate milestones along the way.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
