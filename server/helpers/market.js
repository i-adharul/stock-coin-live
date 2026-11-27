// Day and time in New York. Intl knows the daylight saving changes, so no date library is needed.
const newYorkFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York",
  weekday: "short",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function newYorkTime(date) {
  const parts = newYorkFormat.formatToParts(date);
  const value = (type) => parts.find((el) => el.type === type).value;

  return { weekday: value("weekday"), minutes: Number(value("hour")) * 60 + Number(value("minute")) };
}

// US stock market: Monday to Friday, 09:30 to 16:00 New York time. Holidays are not covered.
function isMarketOpen(date = new Date()) {
  const { weekday, minutes } = newYorkTime(date);
  if (weekday === "Sat" || weekday === "Sun") return false;
  return minutes >= 9 * 60 + 30 && minutes < 16 * 60;
}

// The next opening (09:30 New York on a weekday) after the given moment. It walks forward half an hour
// at a time until the market goes from closed to open, so daylight saving time needs no extra code.
function nextOpen(date = new Date()) {
  const step = 30 * 60 * 1000;
  let time = Math.floor(date.getTime() / step) * step + step;
  while (!(isMarketOpen(new Date(time)) && !isMarketOpen(new Date(time - step)))) {
    time += step;
  }
  return new Date(time);
}

module.exports = { isMarketOpen, nextOpen };
