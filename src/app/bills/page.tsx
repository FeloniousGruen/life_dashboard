import { prisma } from "@/lib/db";
import { BillsList } from "./bills-list";
import { AddBillDialog } from "./add-bill-dialog";
import { GmailControls } from "./gmail-controls";
import { getGmailConnection } from "./gmail-actions";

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

async function getPendingBillsCount() {
  return prisma.detectedBill.count({
    where: { status: "pending" },
  });
}

export default async function BillsPage() {
  const [bills, gmailConnection, pendingBillsCount] = await Promise.all([
    getBills(),
    getGmailConnection(),
    getPendingBillsCount(),
  ]);

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Bills</h1>
          <p className="text-muted-foreground">
            Track and manage your recurring bills and payments
          </p>
        </div>
        <div className="flex items-center gap-2">
          <GmailControls
            connection={gmailConnection}
            pendingBillsCount={pendingBillsCount}
          />
          <AddBillDialog />
        </div>
      </div>

      <BillsList bills={bills} />
    </div>
  );
}
