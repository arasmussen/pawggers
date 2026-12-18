const Rewards = require('../util/rewardIds');

module.exports = {
  [Rewards.BuriedPawggers]: require('./dig'),
  [Rewards.CheckIn]: require('./checkins'),
  [Rewards.EarlyBirds]: require('./earlybirds'),
  [Rewards.GiveawayEntry]: require('./giveawayentry'),
  [Rewards.Hydrate]: require('./hydrate'),
  [Rewards.PetEmmy]: require('./petemmy'),
  [Rewards.Zoomies]: require('./zoomies'),
};
