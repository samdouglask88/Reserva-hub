export function localDay(date: Date) {
  const pad = (value: number) => String(value).padStart(2, "0");
  return (
    date.getFullYear() +
    "-" +
    pad(date.getMonth() + 1) +
    "-" +
    pad(date.getDate())
  );
}

export function monthDays(month: Date) {
  const year = month.getFullYear();
  const index = month.getMonth();
  const offset = (new Date(year, index, 1).getDay() + 6) % 7;
  const count = new Date(year, index + 1, 0).getDate();
  return Array.from(
    { length: Math.ceil((offset + count) / 7) * 7 },
    (_, cell) => {
      const day = cell - offset + 1;
      return day > 0 && day <= count ? new Date(year, index, day) : null;
    },
  );
}

export function dayOverlaps(day: string, startsAt: string, endsAt: string) {
  const start = new Date(day + "T00:00");
  const end = new Date(start);
  end.setDate(start.getDate() + 1);
  return (
    Date.parse(startsAt) < end.getTime() && Date.parse(endsAt) > start.getTime()
  );
}
