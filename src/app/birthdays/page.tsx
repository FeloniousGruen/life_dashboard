import { prisma } from "@/lib/db";
import { BirthdaysList } from "./birthdays-list";
import { AddBirthdayDialog } from "./add-birthday-dialog";

async function getBirthdays() {
  const birthdays = await prisma.birthday.findMany({
    orderBy: { date: "asc" },
  });
  return birthdays.map((b) => ({
    ...b,
    date: b.date.toISOString(),
    createdAt: b.createdAt.toISOString(),
    updatedAt: b.updatedAt.toISOString(),
  }));
}

export default async function BirthdaysPage() {
  const birthdays = await getBirthdays();

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Birthdays</h1>
          <p className="text-muted-foreground">
            Never forget an important birthday
          </p>
        </div>
        <AddBirthdayDialog />
      </div>

      <BirthdaysList birthdays={birthdays} />
    </div>
  );
}
