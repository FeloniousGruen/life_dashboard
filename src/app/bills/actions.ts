"use server";

import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";

// Calculate the next due date based on the current due date and frequency
function calculateNextDueDate(
  currentDueDate: Date,
  frequency: string,
  frequencyInterval?: number | null,
  frequencyUnit?: string | null
): Date {
  const next = new Date(currentDueDate);

  if (frequency === "custom" && frequencyInterval && frequencyUnit) {
    switch (frequencyUnit) {
      case "days":
        next.setDate(next.getDate() + frequencyInterval);
        break;
      case "weeks":
        next.setDate(next.getDate() + frequencyInterval * 7);
        break;
      case "months":
        next.setMonth(next.getMonth() + frequencyInterval);
        break;
    }
  } else {
    switch (frequency) {
      case "monthly":
        next.setMonth(next.getMonth() + 1);
        break;
      case "quarterly":
        next.setMonth(next.getMonth() + 3);
        break;
      case "annually":
        next.setFullYear(next.getFullYear() + 1);
        break;
      case "one-time":
        // One-time bills don't advance - they stay at the same date
        break;
      default:
        next.setMonth(next.getMonth() + 1);
    }
  }

  return next;
}

// Get the first upcoming due date from a given start date
function getInitialDueDate(
  startDate: Date,
  frequency: string,
  frequencyInterval?: number | null,
  frequencyUnit?: string | null
): Date {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Start with the provided date
  let dueDate = new Date(startDate);
  dueDate.setHours(0, 0, 0, 0);

  // If the date is in the past, advance it until it's in the future
  while (dueDate < today && frequency !== "one-time") {
    dueDate = calculateNextDueDate(dueDate, frequency, frequencyInterval, frequencyUnit);
  }

  return dueDate;
}

export async function addBill(formData: FormData) {
  try {
    const name = formData.get("name") as string;
    const amount = parseFloat(formData.get("amount") as string);
    const dueDateStr = formData.get("dueDate") as string;
    const frequency = formData.get("frequency") as string;
    const category = formData.get("category") as string;
    const url = formData.get("url") as string | null;
    const notes = formData.get("notes") as string | null;
    const autopay = formData.get("autopay") === "on";

    // Custom frequency fields
    const frequencyIntervalStr = formData.get("frequencyInterval") as string | null;
    const frequencyUnit = formData.get("frequencyUnit") as string | null;
    const frequencyInterval = frequencyIntervalStr ? parseInt(frequencyIntervalStr) : null;

    // Parse the date and extract the day of month
    const dueDate = new Date(dueDateStr);
    const dueDay = dueDate.getDate();

    // Calculate the initial next due date
    const nextDueDate = getInitialDueDate(dueDate, frequency, frequencyInterval, frequencyUnit);

    console.log("Creating bill:", { name, amount, dueDay, frequency, frequencyInterval, frequencyUnit, category, nextDueDate });

    await prisma.bill.create({
      data: {
        name,
        amount,
        dueDay,
        frequency,
        frequencyInterval,
        frequencyUnit,
        category,
        url: url || null,
        notes: notes || null,
        autopay,
        nextDueDate,
      },
    });

    console.log("Bill created successfully");
    revalidatePath("/bills");
    revalidatePath("/");
  } catch (error) {
    console.error("Error creating bill:", error);
    throw error;
  }
}

export async function markBillPaid(billId: string, amount: number) {
  // Get the current bill to calculate next due date
  const bill = await prisma.bill.findUnique({
    where: { id: billId },
  });

  if (!bill) {
    throw new Error("Bill not found");
  }

  // Record the payment
  await prisma.payment.create({
    data: {
      billId,
      amount,
      paidDate: new Date(),
    },
  });

  // Calculate and update the next due date
  const nextDueDate = calculateNextDueDate(
    bill.nextDueDate,
    bill.frequency,
    bill.frequencyInterval,
    bill.frequencyUnit
  );

  await prisma.bill.update({
    where: { id: billId },
    data: { nextDueDate },
  });

  revalidatePath("/bills");
  revalidatePath("/");
}

export async function deleteBill(billId: string) {
  await prisma.bill.delete({
    where: { id: billId },
  });

  revalidatePath("/bills");
  revalidatePath("/");
}

export async function updateBill(billId: string, formData: FormData) {
  try {
    const name = formData.get("name") as string;
    const amount = parseFloat(formData.get("amount") as string);
    const dueDateStr = formData.get("dueDate") as string;
    const frequency = formData.get("frequency") as string;
    const category = formData.get("category") as string;
    const url = formData.get("url") as string | null;
    const notes = formData.get("notes") as string | null;
    const autopay = formData.get("autopay") === "on";

    // Custom frequency fields
    const frequencyIntervalStr = formData.get("frequencyInterval") as string | null;
    const frequencyUnit = formData.get("frequencyUnit") as string | null;
    const frequencyInterval = frequencyIntervalStr ? parseInt(frequencyIntervalStr) : null;

    // Parse the date and extract the day of month
    const dueDate = new Date(dueDateStr);
    const dueDay = dueDate.getDate();

    // Calculate the next due date
    const nextDueDate = getInitialDueDate(dueDate, frequency, frequencyInterval, frequencyUnit);

    await prisma.bill.update({
      where: { id: billId },
      data: {
        name,
        amount,
        dueDay,
        frequency,
        frequencyInterval,
        frequencyUnit,
        category,
        url: url || null,
        notes: notes || null,
        autopay,
        nextDueDate,
      },
    });

    revalidatePath("/bills");
    revalidatePath("/");
    revalidatePath("/budget");
  } catch (error) {
    console.error("Error updating bill:", error);
    throw error;
  }
}
