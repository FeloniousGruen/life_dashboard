"use client";

import { useState, useTransition, FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Pencil,
  Trash2,
  ExternalLink,
  CheckCircle2,
  History,
} from "lucide-react";
import { updateBill, deleteBill, markBillPaid } from "./actions";
import { formatCurrency, getDaysUntil } from "@/lib/utils";

interface Payment {
  id: string;
  paidDate: Date;
  amount: number;
}

interface Bill {
  id: string;
  name: string;
  amount: number;
  dueDay: number;
  frequency: string;
  frequencyInterval: number | null;
  frequencyUnit: string | null;
  category: string;
  autopay: boolean;
  notes: string | null;
  url: string | null;
  nextDueDate: Date;
  payments: Payment[];
}

interface BillDetailDialogProps {
  bill: Bill | null;
  isOpen: boolean;
  onClose: () => void;
}

const categoryColors: Record<string, string> = {
  utilities: "bg-blue-500",
  subscription: "bg-purple-500",
  insurance: "bg-green-500",
  rent: "bg-orange-500",
  loan: "bg-red-500",
  other: "bg-gray-500",
};

function formatFrequency(bill: Bill): string {
  if (bill.frequency === "custom" && bill.frequencyInterval && bill.frequencyUnit) {
    return `Every ${bill.frequencyInterval} ${bill.frequencyUnit}`;
  }
  return bill.frequency.charAt(0).toUpperCase() + bill.frequency.slice(1);
}

function formatDate(date: Date): string {
  return new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric"
  });
}

export function BillDetailDialog({ bill, isOpen, onClose }: BillDetailDialogProps) {
  const [mode, setMode] = useState<"view" | "edit">("view");
  const [isPending, startTransition] = useTransition();
  const [frequency, setFrequency] = useState(bill?.frequency || "monthly");

  if (!bill) return null;

  const nextDue = new Date(bill.nextDueDate);
  const daysUntil = getDaysUntil(nextDue);
  const isUrgent = daysUntil <= 3;
  const isDueSoon = daysUntil <= 7;

  const handleClose = () => {
    setMode("view");
    onClose();
  };

  const handleEdit = () => {
    setFrequency(bill.frequency);
    setMode("edit");
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    startTransition(async () => {
      await updateBill(bill.id, formData);
      setMode("view");
    });
  };

  const handleMarkPaid = () => {
    startTransition(async () => {
      await markBillPaid(bill.id, bill.amount);
    });
  };

  const handleDelete = () => {
    if (confirm("Are you sure you want to delete this bill?")) {
      startTransition(async () => {
        await deleteBill(bill.id);
        handleClose();
      });
    }
  };

  // Calculate total paid
  const totalPaid = bill.payments.reduce((sum, p) => sum + p.amount, 0);

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        {mode === "view" ? (
          <>
            <DialogHeader>
              <div className="flex items-start justify-between">
                <div>
                  <DialogTitle className="text-xl">{bill.name}</DialogTitle>
                  <div className="flex items-center gap-2 mt-1">
                    <div className={`h-2 w-2 rounded-full ${categoryColors[bill.category] || categoryColors.other}`} />
                    <span className="text-sm text-muted-foreground capitalize">{bill.category}</span>
                    {bill.autopay && (
                      <Badge variant="outline" className="text-xs">Autopay</Badge>
                    )}
                  </div>
                </div>
                <Button variant="ghost" size="icon" onClick={handleEdit}>
                  <Pencil className="h-4 w-4" />
                </Button>
              </div>
            </DialogHeader>

            <div className="space-y-4">
              {/* Amount and Due Date */}
              <div className="grid grid-cols-2 gap-4 p-4 bg-muted/30 rounded-lg">
                <div>
                  <p className="text-sm text-muted-foreground">Amount</p>
                  <p className="text-2xl font-bold">{formatCurrency(bill.amount)}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Next Due</p>
                  <p className="text-lg font-medium">{formatDate(nextDue)}</p>
                  <p className={`text-sm ${isUrgent ? "text-red-500" : isDueSoon ? "text-yellow-600" : "text-muted-foreground"}`}>
                    {daysUntil === 0 ? "Due today" : daysUntil === 1 ? "Due tomorrow" : daysUntil < 0 ? `${Math.abs(daysUntil)} days overdue` : `In ${daysUntil} days`}
                  </p>
                </div>
              </div>

              {/* Details */}
              <div className="space-y-2">
                <div className="flex justify-between py-2 border-b">
                  <span className="text-sm text-muted-foreground">Frequency</span>
                  <span className="text-sm font-medium">{formatFrequency(bill)}</span>
                </div>
                {bill.url && (
                  <div className="flex justify-between py-2 border-b">
                    <span className="text-sm text-muted-foreground">Payment Portal</span>
                    <a href={bill.url} target="_blank" rel="noopener noreferrer" className="text-sm text-primary flex items-center gap-1">
                      Open <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                )}
                {bill.notes && (
                  <div className="py-2 border-b">
                    <span className="text-sm text-muted-foreground">Notes</span>
                    <p className="text-sm mt-1">{bill.notes}</p>
                  </div>
                )}
              </div>

              {/* Payment History */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-sm font-medium flex items-center gap-2">
                    <History className="h-4 w-4" />
                    Payment History
                  </h3>
                  {bill.payments.length > 0 && (
                    <span className="text-xs text-muted-foreground">
                      Total: {formatCurrency(totalPaid)}
                    </span>
                  )}
                </div>
                {bill.payments.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-4 text-center bg-muted/30 rounded-lg">
                    No payments recorded yet
                  </p>
                ) : (
                  <div className="max-h-48 overflow-y-auto space-y-1">
                    {bill.payments.map((payment) => (
                      <div key={payment.id} className="flex justify-between py-2 px-3 bg-muted/30 rounded">
                        <span className="text-sm">{formatDate(payment.paidDate)}</span>
                        <span className="text-sm font-medium">{formatCurrency(payment.amount)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex gap-2 pt-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={handleMarkPaid}
                  disabled={isPending}
                >
                  <CheckCircle2 className="h-4 w-4 mr-2" />
                  Mark Paid
                </Button>
                <Button
                  variant="outline"
                  onClick={handleDelete}
                  disabled={isPending}
                >
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            </div>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Edit Bill</DialogTitle>
            </DialogHeader>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Bill Name</label>
                <Input
                  name="name"
                  defaultValue={bill.name}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Amount</label>
                  <Input
                    name="amount"
                    type="number"
                    step="0.01"
                    defaultValue={bill.amount}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Next Due Date</label>
                  <Input
                    name="dueDate"
                    type="date"
                    defaultValue={new Date(bill.nextDueDate).toISOString().split('T')[0]}
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Frequency</label>
                <select
                  name="frequency"
                  value={frequency}
                  onChange={(e) => setFrequency(e.target.value)}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  <option value="monthly">Monthly</option>
                  <option value="quarterly">Quarterly</option>
                  <option value="annually">Annually</option>
                  <option value="one-time">One-time</option>
                  <option value="custom">Custom...</option>
                </select>

                {frequency === "custom" && (
                  <div className="flex items-center gap-2 mt-2 p-3 border rounded-lg bg-muted/30">
                    <span className="text-sm">Every</span>
                    <Input
                      name="frequencyInterval"
                      type="number"
                      min="1"
                      defaultValue={bill.frequencyInterval || 1}
                      className="w-20"
                      required
                    />
                    <select
                      name="frequencyUnit"
                      defaultValue={bill.frequencyUnit || "months"}
                      className="flex h-10 rounded-md border border-input bg-background px-3 py-2 text-sm"
                    >
                      <option value="days">days</option>
                      <option value="weeks">weeks</option>
                      <option value="months">months</option>
                    </select>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Category</label>
                <select
                  name="category"
                  defaultValue={bill.category}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  <option value="utilities">Utilities</option>
                  <option value="subscription">Subscription</option>
                  <option value="insurance">Insurance</option>
                  <option value="rent">Rent/Mortgage</option>
                  <option value="loan">Loan</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Payment URL (optional)</label>
                <Input
                  name="url"
                  type="url"
                  defaultValue={bill.url || ""}
                  placeholder="https://..."
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Notes (optional)</label>
                <Input
                  name="notes"
                  defaultValue={bill.notes || ""}
                  placeholder="Any additional notes..."
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  name="autopay"
                  id="autopay-edit"
                  defaultChecked={bill.autopay}
                  className="rounded border-input"
                />
                <label htmlFor="autopay-edit" className="text-sm">
                  Autopay enabled
                </label>
              </div>

              <div className="flex gap-2 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1"
                  onClick={() => setMode("view")}
                >
                  Cancel
                </Button>
                <Button type="submit" className="flex-1" disabled={isPending}>
                  {isPending ? "Saving..." : "Save Changes"}
                </Button>
              </div>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
