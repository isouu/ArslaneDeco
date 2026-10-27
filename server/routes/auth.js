const express = require('express')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const Admin = require('../models/Admin')
const auth = require('../middleware/auth')

const router = express.Router()

router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body

    if (!username || !password) {
      return res.status(400).json({
        message: 'L’identifiant et le mot de passe sont obligatoires.',
      })
    }

    const admin = await Admin.findOne({
      username: username.toLowerCase(),
    })

    if (!admin) {
      return res.status(401).json({
        message: 'Identifiant ou mot de passe incorrect.',
      })
    }

    const match = await bcrypt.compare(password, admin.password)

    if (!match) {
      return res.status(401).json({
        message: 'Identifiant ou mot de passe incorrect.',
      })
    }

    const token = jwt.sign(
      { id: admin._id },
      process.env.JWT_SECRET,
      {
        expiresIn: '1d',
      }
    )

    res.json({ token })
  } catch (error) {
    console.error(error)
    res.status(500).json({
      message: 'Erreur du serveur.',
    })
  }
})

router.get('/me', auth, async (req, res) => {
  try {
    const admin = await Admin.findById(req.adminId).select('-password')

    if (!admin) {
      return res.status(401).json({
        message: 'Accès non autorisé.',
      })
    }

    res.json({
      username: admin.username,
    })
  } catch (error) {
    res.status(500).json({
      message: 'Erreur du serveur.',
    })
  }
})

module.exports = router