"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  getDetectedBills,
  importDetectedBill,
  dismissDetectedBill,
} from "./gmail-actions";
import { Mail, Check, X, AlertCircle, Loader2 } from "lucide-react";

interface DetectedBill {
  id: string;
  emailId: string;
  emailSubject: string;
  emailFrom: string;
  emailDate: Date;
  emailSnippet: string | null;
  billerName: string | null;
  amount: number | null;
  dueDate: Date | null;
  category: string | null;
  confidence: number;
  parseErrors: string | null;
}

interface DetectedBillsDialogProps {
  pendingCount: number;
}

export function DetectedBillsDialog({ pendingCount }: DetectedBillsDialogProps) {
  const [open, setOpen] = useState(false);
  const [bills, setBills] = useState<DetectedBill[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      loadBills();
    }
  }, [open]);

  async function loadBills() {
    setLoading(true);
    const detected = await getDetectedBills();
    setBills(detected);
    setLoading(false);
  }

  if (pendingCount === 0) {
    return null;
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="relative">
          <Mail className="h-4 w-4 mr-2" />
          Review Detected Bills
          <Badge className="ml-2 bg-orange-500">{pendingCount}</Badge>
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Detected Bills from Email</DialogTitle>
          <DialogDescription>
            Review and import bills detected from your Gmail. You can edit values before importing.
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        ) : bills.length === 0 ? (
          <p className="text-center py-8 text-muted-foreground">
            No pending bills to review
          </p>
        ) : (
          <div className="space-y-4">
            {bills.map((bill) => (
              <DetectedBillCard
                key={bill.id}
                bill={bill}
                onImport={() => loadBills()}
                onDismiss={() => loadBills()}
              />
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

interface DetectedBillCardProps {
  bill: DetectedBill;
  onImport: () => void;
  onDismiss: () => void;
}

function DetectedBillCard({ bill, onImport, onDismiss }: DetectedBillCardProps) {
  const [editing, setEditing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [dismissing, setDismissing] = useState(false);

  // Editable fields
  const [name, setName] = useState(bill.billerName || "");
  const [amount, setAmount] = useState(bill.amount?.toString() || "");
  const [dueDay, setDueDay] = useState(
    bill.dueDate ? new Date(bill.dueDate).getDate().toString() : ""
  );
  const [category, setCategory] = useState(bill.category || "utilities");

  const confidencePercent = Math.round(bill.confidence * 100);
  const confidenceColor =
    confidencePercent >= 70
      ? "bg-green-500"
      : confidencePercent >= 50
      ? "bg-yellow-500"
      : "bg-orange-500";

  async function handleImport() {
    if (!name || !amount || !dueDay) {
      setEditing(true);
      return;
    }

    setImporting(true);
    try {
      await importDetectedBill(bill.id, {
        name,
        amount: parseFloat(amount),
        dueDay: parseInt(dueDay),
        frequency: "monthly",
        category,
        autopay: false,
      });
      onImport();
    } catch (error) {
      console.error("Failed to import:", error);
    }
    setImporting(false);
  }

  async function handleDismiss() {
    setDismissing(true);
    try {
      await dismissDetectedBill(bill.id);
      onDismiss();
    } catch (error) {
      console.error("Failed to dismiss:", error);
    }
    setDismissing(false);
  }

  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            {/* Header with confidence */}
            <div className="flex items-center gap-2 mb-2">
              <Badge className={confidenceColor}>
                {confidencePercent}% confidence
              </Badge>
              {bill.parseErrors && (
                <Badge variant="outline" className="text-orange-600">
                  <AlertCircle className="h-3 w-3 mr-1" />
                  Partial
                </Badge>
              )}
            </div>

            {/* Email info */}
            <p className="text-sm text-muted-foreground truncate">
              From: {bill.emailFrom}
            </p>
            <p className="text-sm font-medium truncate mb-2">
              {bill.emailSubject}
            </p>

            {/* Editable fields */}
            {editing ? (
              <div className="grid grid-cols-2 gap-2 mt-3">
                <div>
                  <label className="text-xs text-muted-foreground">Name</label>
                  <Input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Biller name"
                    className="h-8"
                  />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground">Amount ($)</label>
                  <Input
                    type="number"
                    step="0.01"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0.00"
                    className="h-8"
                  />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground">Due Day</label>
                  <Input
                    type="number"
                    min="1"
                    max="31"
                    value={dueDay}
                    onChange={(e) => setDueDay(e.target.value)}
                    placeholder="15"
                    className="h-8"
                  />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="h-8 w-full rounded-md border border-input bg-background px-3 text-sm"
                  >
                    <option value="utilities">Utilities</option>
                    <option value="communications">Communications</option>
                    <option value="insurance">Insurance</option>
                    <option value="credit card">Credit Card</option>
                    <option value="subscription">Subscription</option>
                    <option value="mortgage">Mortgage</option>
                    <option value="loan">Loan</option>
                    <option value="healthcare">Healthcare</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-4 mt-2">
                <span className="font-semibold">
                  {bill.billerName || "Unknown biller"}
                </span>
                <span className="text-lg font-bold">
                  {bill.amount !== null ? `$${bill.amount.toFixed(2)}` : "$???"}
                </span>
                {bill.dueDate && (
                  <span className="text-sm text-muted-foreground">
                    Due: {new Date(bill.dueDate).toLocaleDateString()}
                  </span>
                )}
              </div>
            )}

            {bill.parseErrors && (
              <p className="text-xs text-orange-600 mt-1">{bill.parseErrors}</p>
            )}
          </div>

          {/* Actions */}
          <div className="flex flex-col gap-2">
            {editing ? (
              <>
                <Button size="sm" onClick={handleImport} disabled={importing}>
                  {importing ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Check className="h-4 w-4" />
                  )}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setEditing(false)}
                >
                  Cancel
                </Button>
              </>
            ) : (
              <>
                <Button
                  size="sm"
                  onClick={handleImport}
                  disabled={importing}
                  title="Import as bill"
                >
                  {importing ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Check className="h-4 w-4" />
                  )}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setEditing(true)}
                  title="Edit before importing"
                >
                  Edit
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={handleDismiss}
                  disabled={dismissing}
                  title="Not a bill"
                >
                  {dismissing ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <X className="h-4 w-4" />
                  )}
                </Button>
              </>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
