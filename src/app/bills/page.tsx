import { prisma } from "@/lib/db";
import { BillsList } from "./bills-list";
import { AddBillDialog } from "./add-bill-dialog";

async function getBills() {
  const bills = await prisma.bill.findMany({
    orderBy: { nextDueDate: "asc" },
    include: {
      payments: {
        orderBy: { paidDate: "desc" },
      },
    },
  });
  return bills;
}

export default async function BillsPage() {
  const bills = await getBills();

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Bills</h1>
          <p className="text-muted-foreground">
            Track and manage your recurring bills and payments
          </p>
        </div>
        <AddBillDialog />
      </div>

      <BillsList bills={bills} />
    </div>
  );
}
