/** The launch edition is an exception; subsequent editions unlock January 1 UTC. */
export function latestBentoYear(now = new Date()) {
  return Math.max(2026, now.getUTCFullYear() - 1);
}

export function bentoYears(years: number[], now = new Date()) {
  return [...new Set(years)].filter((year) => year >= 2026 && year <= latestBentoYear(now)).sort((a, b) => b - a);
}

export function calendarMonths(year: number, activity: { date: string; minutes: number }[]) {
  const byDay = new Map(activity.map((day) => [day.date, day.minutes]));
  return Array.from({ length: 12 }, (_, month) => {
    const offset = (new Date(Date.UTC(year, month, 1)).getUTCDay() + 6) % 7;
    const count = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    return {
      month,
      offset,
      days: Array.from({ length: count }, (_, index) => {
        const date = `${year}-${String(month + 1).padStart(2, "0")}-${String(index + 1).padStart(2, "0")}`;
        const minutes = byDay.get(date) ?? 0;
        return { date, minutes, level: minutes === 0 ? 0 : minutes < 60 ? 1 : minutes < 180 ? 2 : minutes < 360 ? 3 : 4 };
      }),
    };
  });
}