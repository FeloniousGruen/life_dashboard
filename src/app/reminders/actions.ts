"use server";

import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";

export async function addReminder(formData: FormData) {
  const title = formData.get("title") as string;
  const description = formData.get("description") as string | null;
  const dueDate = new Date(formData.get("dueDate") as string);
  const category = formData.get("category") as string;
  const priority = formData.get("priority") as string;
  const recurring = formData.get("recurring") === "on";
  const frequency = formData.get("frequency") as string | null;

  await prisma.reminder.create({
    data: {
      title,
      description: description || null,
      dueDate,
      category,
      priority,
      recurring,
      frequency: recurring ? frequency : null,
    },
  });

  revalidatePath("/reminders");
  revalidatePath("/");
}

export async function toggleReminder(reminderId: string, completed: boolean) {
  await prisma.reminder.update({
    where: { id: reminderId },
    data: { completed },
  });

  revalidatePath("/reminders");
  revalidatePath("/");
}

export async function deleteReminder(reminderId: string) {
  await prisma.reminder.delete({
    where: { id: reminderId },
  });

  revalidatePath("/reminders");
  revalidatePath("/");
}
