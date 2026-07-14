const test = require('node:test');
const assert = require('node:assert/strict');
const { getMaxBidForTeam, validateBidForTeam } = require('./auctionValidation');

test('limits first bid so the team keeps minimum bid for the remaining roster slots', () => {
  const result = getMaxBidForTeam({ purse: 100, playersBought: 0, playersPerTeam: 5, minimumBid: 10 });
  assert.equal(result, 60);
});

test('limits later bids so the team still keeps minimum bid for the remaining players', () => {
  const result = getMaxBidForTeam({ purse: 20, playersBought: 3, playersPerTeam: 5, minimumBid: 10 });
  assert.equal(result, 10);
});

test('rejects bids that would leave too little balance for the remaining players', () => {
  const result = validateBidForTeam({ purse: 20, playersBought: 3, playersPerTeam: 5, minimumBid: 10, bidAmount: 20 });
  assert.equal(result.isValid, false);
  assert.equal(result.maxBid, 10);
  assert.match(result.message, /remaining 1 player/i);
});
