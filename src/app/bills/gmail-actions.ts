'use server';

import { prisma } from '@/lib/db';
import { revalidatePath } from 'next/cache';
import { scanEmailsForBills } from '@/lib/gmail/scanner';
import { refreshAccessToken } from '@/lib/gmail/oauth';

// Get Gmail connection status
export async function getGmailConnection() {
  const connection = await prisma.gmailConnection.findFirst();
  if (!connection) {
    return null;
  }

  return {
    email: connection.email,
    lastSyncAt: connection.lastSyncAt,
    isExpired: connection.tokenExpiry < new Date(),
  };
}

// Disconnect Gmail
export async function disconnectGmail() {
  await prisma.gmailConnection.deleteMany();
  await prisma.detectedBill.deleteMany({ where: { status: 'pending' } });
  revalidatePath('/bills');
}

// Get valid access token (refresh if needed)
async function getValidAccessToken(): Promise<string | null> {
  const connection = await prisma.gmailConnection.findFirst();
  if (!connection) {
    return null;
  }

  // Check if token is expired (with 5 min buffer)
  const bufferTime = 5 * 60 * 1000;
  if (connection.tokenExpiry.getTime() - bufferTime < Date.now()) {
    try {
      const refreshed = await refreshAccessToken(connection.refreshToken);
      await prisma.gmailConnection.update({
        where: { id: connection.id },
        data: {
          accessToken: refreshed.access_token,
          tokenExpiry: new Date(refreshed.expiry_date),
        },
      });
      return refreshed.access_token;
    } catch (error) {
      console.error('Failed to refresh token:', error);
      return null;
    }
  }

  return connection.accessToken;
}

// Scan emails for bills
export async function scanEmails(options: { daysBack?: number } = {}) {
  const accessToken = await getValidAccessToken();
  if (!accessToken) {
    return { success: false, error: 'Not connected to Gmail' };
  }

  try {
    const result = await scanEmailsForBills(accessToken, {
      daysBack: options.daysBack || 30,
      maxEmails: 100,
    });

    // Store detected bills (skip duplicates)
    let newCount = 0;
    for (const bill of result.bills) {
      const existing = await prisma.detectedBill.findUnique({
        where: { emailId: bill.emailId },
      });

      if (!existing) {
        // Handle parseErrors from legacy mode
        const parseErrors = bill.parsed?.parseErrors?.length
          ? bill.parsed.parseErrors.join('; ')
          : null;

        await prisma.detectedBill.create({
          data: {
            emailId: bill.emailId,
            emailSubject: bill.emailSubject,
            emailFrom: bill.emailFrom,
            emailDate: bill.emailDate,
            emailSnippet: bill.emailSnippet,
            billerName: bill.billerName,
            amount: bill.amount,
            dueDate: bill.dueDate ? new Date(bill.dueDate) : null,
            category: bill.category,
            confidence: bill.confidence,
            parseErrors: bill.reasoning || parseErrors,
            status: 'pending',
          },
        });
        newCount++;
      }
    }

    // Update last sync time
    await prisma.gmailConnection.updateMany({
      data: { lastSyncAt: new Date() },
    });

    revalidatePath('/bills');

    return {
      success: true,
      scannedCount: result.bills.length,
      newCount,
      stats: result.stats,
    };
  } catch (error) {
    console.error('Failed to scan emails:', error);
    return { success: false, error: 'Failed to scan emails' };
  }
}

// Get pending detected bills
export async function getDetectedBills() {
  return prisma.detectedBill.findMany({
    where: { status: 'pending' },
    orderBy: { confidence: 'desc' },
  });
}

// Import a detected bill as a real bill
export async function importDetectedBill(
  detectedBillId: string,
  billData: {
    name: string;
    amount: number;
    dueDay: number;
    frequency: string;
    category: string;
    autopay: boolean;
    notes?: string;
    dueDate?: Date | null; // Use the detected due date if available
  }
) {
  // Use the detected due date if provided, otherwise calculate from dueDay
  const nextDueDate = billData.dueDate
    ? new Date(billData.dueDate)
    : calculateNextDueDate(billData.dueDay);

  // Create the bill
  const bill = await prisma.bill.create({
    data: {
      name: billData.name,
      amount: billData.amount,
      dueDay: billData.dueDay,
      frequency: billData.frequency,
      category: billData.category,
      autopay: billData.autopay,
      notes: billData.notes,
      nextDueDate,
    },
  });

  // Mark detected bill as imported
  await prisma.detectedBill.update({
    where: { id: detectedBillId },
    data: {
      status: 'imported',
      importedBillId: bill.id,
    },
  });

  revalidatePath('/bills');
  return bill;
}

// Dismiss a detected bill (mark as not a bill)
export async function dismissDetectedBill(detectedBillId: string) {
  await prisma.detectedBill.update({
    where: { id: detectedBillId },
    data: { status: 'dismissed' },
  });
  revalidatePath('/bills');
}

// Helper to calculate next due date from day of month
function calculateNextDueDate(dueDay: number): Date {
  const now = new Date();
  const currentDay = now.getDate();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  let nextDue: Date;
  if (dueDay > currentDay) {
    // Due date is later this month
    nextDue = new Date(currentYear, currentMonth, dueDay);
  } else {
    // Due date is next month
    nextDue = new Date(currentYear, currentMonth + 1, dueDay);
  }

  // Handle months with fewer days
  if (nextDue.getDate() !== dueDay) {
    nextDue = new Date(nextDue.getFullYear(), nextDue.getMonth() + 1, 0);
  }

  return nextDue;
}
