function deviceAuth(req, res, next) {
  const deviceKey = req.headers['x-device-key'];
  if (!deviceKey || deviceKey !== process.env.DEVICE_KEY) {
    return res.status(401).json({ error: 'Unauthorized device access' });
  }
  next();
}
module.exports = deviceAuth;