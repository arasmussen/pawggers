const Rewards = {
  BuriedPawggers: '5aa81e72-5708-434c-ac2e-3dd45e94aa2f',
  CheckIn: '077911f2-ee5a-41e9-b386-54952e40873d',
  EarlyBirds: '18e618a5-476f-4f63-a353-8c6ff9b5562c',
  GiveawayEntry: '4ab117c9-da32-4ea6-b411-78bc65b4decd',
  Hydrate: '24bc0256-ad10-47c0-9564-b97fe440ec7a',
  PetEmmy: 'fc268e39-e2f4-4676-a1b4-dfc8282d9336',
  Zoomies: 'd1fad0bd-6b82-4f1f-a3bf-996a2384df6f',
  GameBreak: '85e194ec-5f62-482a-bfd5-35d338ad5ee9',
  CultureBreak: '4bdf28a0-3b6f-4768-bb26-1479c8fbd7c3',
  MusicBreak: '5d064c6a-7c1e-44b1-b069-be628e509df0',
  WatchBreak: '41a5bd8b-7106-47a0-83cc-9ada96702d8b',
};

module.exports = {
  [Rewards.BuriedPawggers]: require('./dig'),
  [Rewards.CheckIn]: require('./checkins'),
  [Rewards.EarlyBirds]: require('./earlybirds'),
  [Rewards.GiveawayEntry]: require('./giveawayentry'),
  [Rewards.Hydrate]: require('./hydrate'),
  [Rewards.PetEmmy]: require('./petemmy'),
  [Rewards.Zoomies]: require('./zoomies'),
};
