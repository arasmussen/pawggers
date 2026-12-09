const Rewards = {
  BuriedPawggers: '14e531d6-97bb-415f-ba72-5e360c12d608',
  CheckIn: '9cd8cf57-bf98-449b-8cb2-d51422893c69',
  EarlyBirds: '38d4c179-b2fb-42ca-bbfb-9a4b22ffd8d0',
  GiveawayEntry: 'dc83e251-b7a9-4e62-9dbf-9f403932cca5',
  Hydrate: '1b00178a-fef6-4375-b1a1-c16975bb54c6',
  PetEmmy: '29e054a3-38bd-49bc-a05e-cc0612634a18',
  Zoomies: 'b5a08d5c-d391-4b8a-bb52-cf5c199e1030',
  GameBreak: '54e2cbbe-93cb-4681-81de-7460423f251c',
  CultureBreak: '118b733c-e104-45de-a4f8-21dad6403d8f',
  MusicBreak: 'd6e700bb-ff96-4377-9455-bbe7dc0970b9',
  WatchBreak: '1c908f03-3af4-469d-9453-5d9ff388fca5',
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
