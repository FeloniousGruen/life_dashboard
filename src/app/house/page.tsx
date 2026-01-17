import { Card, CardContent } from "@/components/ui/card";
import { Home } from "lucide-react";

export default function HousePage() {
  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">House</h1>
        <p className="text-muted-foreground">
          Track home maintenance, warranties, and service providers
        </p>
      </div>

      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <Home className="h-12 w-12 text-muted-foreground mb-4" />
          <p className="text-muted-foreground mb-2">Coming soon</p>
          <p className="text-sm text-muted-foreground text-center max-w-md">
            This section will help you track home maintenance schedules,
            appliance warranties, and service provider contacts.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
