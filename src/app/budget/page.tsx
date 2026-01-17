import { prisma } from "@/lib/db";
import { BudgetClient } from "./budget-client";
import { subDays, subMonths, subYears, startOfDay, endOfDay } from "date-fns";

async function getBudgetData() {
  const now = new Date();

  // Get all payments with bill data
  const payments = await prisma.payment.findMany({
    include: {
      bill: {
        select: {
          name: true,
          category: true,
        },
      },
    },
    orderBy: { paidDate: "desc" },
  });

  // Get all bills for reference
  const bills = await prisma.bill.findMany({
    select: {
      id: true,
      name: true,
      category: true,
      amount: true,
    },
  });

  // Serialize dates for client
  const serializedPayments = payments.map((p) => ({
    id: p.id,
    amount: p.amount,
    paidDate: p.paidDate.toISOString(),
    billId: p.billId,
    billName: p.bill.name,
    category: p.bill.category,
  }));

  return {
    payments: serializedPayments,
    bills,
  };
}

export default async function BudgetPage() {
  const data = await getBudgetData();

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Budget & Spending</h1>
        <p className="text-muted-foreground">
          Track your spending patterns and analyze your bills.
        </p>
      </div>

      <BudgetClient payments={data.payments} bills={data.bills} />
    </div>
  );
}
