// Day and time in New York. Intl knows the daylight saving changes, so no date library is needed.
function newYorkTime(date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const value = (type) => parts.find((el) => el.type === type).value;

  return { weekday: value("weekday"), minutes: Number(value("hour")) * 60 + Number(value("minute")) };
}

// US stock market: Monday to Friday, 09:30 to 16:00 New York time. Holidays are not covered.
function isMarketOpen(date = new Date()) {
  const { weekday, minutes } = newYorkTime(date);
  if (weekday === "Sat" || weekday === "Sun") return false;
  return minutes >= 9 * 60 + 30 && minutes < 16 * 60;
}

module.exports = { isMarketOpen };
