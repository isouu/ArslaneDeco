const jwt = require('jsonwebtoken')

const auth = (req, res, next) => {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : null

  if (!token) {
    return res.status(401).json({ message: 'Accès non autorisé.' })
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET)
    req.adminId = decoded.id
    next()
  } catch (error) {
    res.status(401).json({ message: 'Votre session a expiré. Veuillez vous reconnecter.' })
  }
}

module.exports = auth
