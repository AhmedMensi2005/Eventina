// Backend times are already Tunisian local time: format them without converting.
export function formatDay(value: string) {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" })
    .format(new Date(`${value.slice(0, 10)}T12:00:00`));
}

export function formatTime(value: string) {
  return value.slice(11, 16);
}

export function formatHour(value: string) {
  return `${value.slice(11, 13)}h`;
}
