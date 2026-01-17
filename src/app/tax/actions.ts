"use server";

import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";

export async function addTaxDeadline(formData: FormData) {
  const name = formData.get("name") as string;
  const date = new Date(formData.get("date") as string);
  const description = formData.get("description") as string | null;
  const year = parseInt(formData.get("year") as string);
  const recurring = formData.get("recurring") === "on";

  await prisma.taxDeadline.create({
    data: {
      name,
      date,
      description: description || null,
      year,
      recurring,
    },
  });

  revalidatePath("/tax");
  revalidatePath("/");
}

export async function toggleTaxDeadline(deadlineId: string, completed: boolean) {
  await prisma.taxDeadline.update({
    where: { id: deadlineId },
    data: { completed },
  });

  revalidatePath("/tax");
  revalidatePath("/");
}

export async function deleteTaxDeadline(deadlineId: string) {
  await prisma.taxDeadline.delete({
    where: { id: deadlineId },
  });

  revalidatePath("/tax");
  revalidatePath("/");
}

type Country = "UK" | "US" | "AU";

export async function seedTaxDeadlines(country: Country) {
  const currentYear = new Date().getFullYear();
  const taxYear = currentYear - 1; // Tax year we're filing for

  let deadlines: Array<{
    name: string;
    date: Date;
    description: string;
    year: number;
    recurring: boolean;
  }> = [];

  switch (country) {
    case "UK":
      deadlines = [
        {
          name: "Self Assessment Registration Deadline",
          date: new Date(currentYear, 9, 5), // October 5
          description: "Register for Self Assessment if you're newly self-employed",
          year: taxYear,
          recurring: true,
        },
        {
          name: "Paper Tax Return Deadline",
          date: new Date(currentYear, 9, 31), // October 31
          description: "Deadline for paper Self Assessment tax returns",
          year: taxYear,
          recurring: true,
        },
        {
          name: "Online Tax Return Deadline",
          date: new Date(currentYear + 1, 0, 31), // January 31 next year
          description: "Deadline for online Self Assessment tax returns and payment",
          year: taxYear,
          recurring: true,
        },
        {
          name: "Second Payment on Account",
          date: new Date(currentYear, 6, 31), // July 31
          description: "Second payment on account for Self Assessment",
          year: taxYear,
          recurring: true,
        },
        {
          name: "First Payment on Account",
          date: new Date(currentYear + 1, 0, 31), // January 31 next year
          description: "First payment on account for next tax year",
          year: currentYear,
          recurring: true,
        },
        {
          name: "P60 Deadline",
          date: new Date(currentYear, 4, 31), // May 31
          description: "Employers must provide P60 to employees",
          year: taxYear,
          recurring: true,
        },
      ];
      break;

    case "US":
      deadlines = [
        {
          name: "Federal Tax Return Due",
          date: new Date(currentYear, 3, 15), // April 15
          description: "File Form 1040 or request extension",
          year: taxYear,
          recurring: true,
        },
        {
          name: "Q1 Estimated Tax Payment",
          date: new Date(currentYear, 3, 15), // April 15
          description: "First quarterly estimated tax payment for self-employed",
          year: currentYear,
          recurring: true,
        },
        {
          name: "Q2 Estimated Tax Payment",
          date: new Date(currentYear, 5, 15), // June 15
          description: "Second quarterly estimated tax payment",
          year: currentYear,
          recurring: true,
        },
        {
          name: "Q3 Estimated Tax Payment",
          date: new Date(currentYear, 8, 15), // September 15
          description: "Third quarterly estimated tax payment",
          year: currentYear,
          recurring: true,
        },
        {
          name: "Extended Tax Return Due",
          date: new Date(currentYear, 9, 15), // October 15
          description: "Final deadline if you filed for extension",
          year: taxYear,
          recurring: true,
        },
        {
          name: "Q4 Estimated Tax Payment",
          date: new Date(currentYear + 1, 0, 15), // January 15 next year
          description: "Fourth quarterly estimated tax payment",
          year: currentYear,
          recurring: true,
        },
      ];
      break;

    case "AU":
      // Australian financial year runs July 1 - June 30
      deadlines = [
        {
          name: "Individual Tax Return Due (Self-lodged)",
          date: new Date(currentYear, 9, 31), // October 31
          description: "Deadline for self-lodged individual tax returns",
          year: taxYear,
          recurring: true,
        },
        {
          name: "Tax Agent Lodgement (Most Individuals)",
          date: new Date(currentYear + 1, 4, 15), // May 15 next year
          description: "Deadline if using a registered tax agent (most individuals)",
          year: taxYear,
          recurring: true,
        },
        {
          name: "PAYG Instalment - Q1",
          date: new Date(currentYear, 9, 28), // October 28
          description: "First quarter PAYG instalment for businesses",
          year: currentYear,
          recurring: true,
        },
        {
          name: "PAYG Instalment - Q2",
          date: new Date(currentYear + 1, 1, 28), // February 28 next year
          description: "Second quarter PAYG instalment for businesses",
          year: currentYear,
          recurring: true,
        },
        {
          name: "PAYG Instalment - Q3",
          date: new Date(currentYear + 1, 3, 28), // April 28 next year
          description: "Third quarter PAYG instalment for businesses",
          year: currentYear,
          recurring: true,
        },
        {
          name: "PAYG Instalment - Q4",
          date: new Date(currentYear, 6, 28), // July 28
          description: "Fourth quarter PAYG instalment for businesses",
          year: taxYear,
          recurring: true,
        },
        {
          name: "BAS Monthly Due",
          date: new Date(currentYear, new Date().getMonth() + 1, 21), // 21st of next month
          description: "Monthly Business Activity Statement due",
          year: currentYear,
          recurring: true,
        },
      ];
      break;
  }

  // Filter out deadlines that have already passed
  const now = new Date();
  const futureDeadlines = deadlines.filter((d) => d.date >= now);

  if (futureDeadlines.length > 0) {
    await prisma.taxDeadline.createMany({
      data: futureDeadlines,
    });
  }

  revalidatePath("/tax");
  revalidatePath("/");
}

// Keep the old function name for backwards compatibility
export async function seedUSTaxDeadlines() {
  return seedTaxDeadlines("US");
}
