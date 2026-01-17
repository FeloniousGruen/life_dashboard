"use server";

import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";

export async function addBirthday(formData: FormData) {
  const name = formData.get("name") as string;
  const date = new Date(formData.get("date") as string);
  const notes = formData.get("notes") as string | null;

  await prisma.birthday.create({
    data: {
      name,
      date,
      notes: notes || null,
    },
  });

  revalidatePath("/birthdays");
  revalidatePath("/");
}

export async function deleteBirthday(birthdayId: string) {
  await prisma.birthday.delete({
    where: { id: birthdayId },
  });

  revalidatePath("/birthdays");
  revalidatePath("/");
}
