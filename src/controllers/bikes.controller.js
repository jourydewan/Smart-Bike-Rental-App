// ============================================================
// bikes.controller.js
// HTTP layer for bikes (Sprint 2: RBK-03).
// ============================================================

const { findBikeById } = require('../services/bikes.service');

/**
 * RBK-03
 * GET /api/v1/bikes/:bikeId
 * Returns the specifications and current physical condition of one bike.
 */
async function getBikeDetails(req, res) {
  const { bikeId } = req.params;

  // bikeId must be a whole number >= 1 (rejects "abc", "0", "-1", "2.5") -> 400 Bad Request
  if (!/^[1-9]\d*$/.test(bikeId)) {
    return res.status(400).json({ message: 'bikeId must be a positive integer' });
  }

  // Service throws HttpError(404) if the bike doesn't exist -> errorHandler sends the 404
  const bike = await findBikeById(Number(bikeId));
  return res.status(200).json({ bike });
}

module.exports = { getBikeDetails };
