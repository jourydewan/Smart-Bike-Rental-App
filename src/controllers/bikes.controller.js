const { findBikeById } = require('../services/bikes.service');

// GET /api/v1/bikes/:bikeId   (RBK-03)
async function getBikeDetails(req, res) {
  const { bikeId } = req.params;

  if (!/^[1-9]\d*$/.test(bikeId)) {
    return res.status(400).json({ message: 'bikeId must be a positive integer' });
  }

  const bike = await findBikeById(Number(bikeId));
  return res.status(200).json({ bike });
}

module.exports = { getBikeDetails };
