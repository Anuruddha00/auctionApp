function getRemainingSlotsAfterBid({ playersBought, playersPerTeam }) {
  return Math.max(0, Number(playersPerTeam || 0) - Number(playersBought || 0) - 1);
}

function getMaxBidForTeam({ purse, playersBought, playersPerTeam, minimumBid }) {
  const remainingSlots = getRemainingSlotsAfterBid({ playersBought, playersPerTeam });
  const reserveNeeded = remainingSlots * Number(minimumBid || 0);
  return Math.max(0, Number(purse || 0) - reserveNeeded);
}

function validateBidForTeam({ purse, playersBought, playersPerTeam, minimumBid, bidAmount }) {
  const remainingSlots = getRemainingSlotsAfterBid({ playersBought, playersPerTeam });
  const reserveNeeded = remainingSlots * Number(minimumBid || 0);
  const maxBid = getMaxBidForTeam({ purse, playersBought, playersPerTeam, minimumBid });
  const isValid = Number(bidAmount || 0) <= maxBid;
  return {
    isValid,
    maxBid,
    reserveNeeded,
    remainingSlots,
    message: isValid
      ? null
      : `This bid exceeds the remaining budget rule. Keep at least ${reserveNeeded} for the remaining ${remainingSlots} player${remainingSlots === 1 ? '' : 's'}.`
  };
}

module.exports = {
  getRemainingSlotsAfterBid,
  getMaxBidForTeam,
  validateBidForTeam,
};
