// Days and months roll over at midnight Pacific, no matter what timezone the
// server itself is running in.
const formatter = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Los_Angeles',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
});

module.exports = function getPacificDate(date = new Date()) {
  const parts = {};
  formatter.formatToParts(date).forEach((part) => {
    parts[part.type] = Number(part.value);
  });
  return {
    day: parts.day,
    month: parts.month,
    year: parts.year,
  };
};
