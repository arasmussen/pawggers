const getPacificDate = require('./getPacificDate');

module.exports = function getPeriod() {
  const period = getPacificDate();
  return JSON.stringify(`${period.month}/${period.year}`);
}
