const getPacificDate = require('./getPacificDate');

module.exports = function getDay() {
  const period = getPacificDate();
  return `${period.month}/${period.day}/${period.year}`;
}
