import { Card, CardContent } from "@/components/ui/card";
import { FileText } from "lucide-react";

export default function DocumentsPage() {
  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Documents</h1>
        <p className="text-muted-foreground">
          Store and organize important documents
        </p>
      </div>

      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <FileText className="h-12 w-12 text-muted-foreground mb-4" />
          <p className="text-muted-foreground mb-2">Coming soon</p>
          <p className="text-sm text-muted-foreground text-center max-w-md">
            This section will help you upload and organize receipts, tax forms,
            warranties, and other important documents.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
