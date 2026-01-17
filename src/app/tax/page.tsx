import { prisma } from "@/lib/db";
import { TaxDeadlinesList } from "./tax-list";
import { AddTaxDeadlineDialog } from "./add-tax-dialog";
import { SeedTaxDeadlines } from "./seed-tax-deadlines";

async function getTaxDeadlines() {
  const deadlines = await prisma.taxDeadline.findMany({
    orderBy: [{ completed: "asc" }, { date: "asc" }],
  });
  return deadlines.map((d) => ({
    ...d,
    date: d.date.toISOString(),
    createdAt: d.createdAt.toISOString(),
    updatedAt: d.updatedAt.toISOString(),
  }));
}

export default async function TaxPage() {
  const deadlines = await getTaxDeadlines();

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Tax Deadlines</h1>
          <p className="text-muted-foreground">
            Track important tax dates and filing deadlines
          </p>
        </div>
        <div className="flex gap-2">
          <SeedTaxDeadlines hasDeadlines={deadlines.length > 0} />
          <AddTaxDeadlineDialog />
        </div>
      </div>

      <TaxDeadlinesList deadlines={deadlines} />
    </div>
  );
}
