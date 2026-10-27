const express = require('express')
const Client = require('../models/Client')
const auth = require('../middleware/auth')

const router = express.Router()

router.get('/', auth, async (_req, res) => {
  try {
    const clients = await Client.find().sort({ lastName: 1, firstName: 1 }).lean()
    return res.json({ clients })
  } catch (error) {
    console.error('Impossible de charger les clients :', error)
    return res.status(500).json({ message: 'Impossible de charger les clients pour le moment.' })
  }
})

router.post('/', auth, async (req, res) => {
  const { firstName, lastName, phone, address = '' } = req.body || {}
  if (
    typeof firstName !== 'string' ||
    typeof lastName !== 'string' ||
    typeof phone !== 'string' ||
    typeof address !== 'string' ||
    !firstName.trim() ||
    !lastName.trim() ||
    !/^\d{10}$/.test(phone.trim()) ||
    address.length > 500
  ) {
    return res.status(400).json({ message: 'Saisissez un nom, un prénom et un numéro de téléphone valide (10 chiffres).' })
  }

  try {
    const client = await Client.create({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      phone: phone.trim(),
      address: address.trim(),
    })
    return res.status(201).json({ client })
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'Un client avec ce numéro de téléphone existe déjà.' })
    }
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: 'Les informations du client sont invalides ou trop longues.' })
    }
    console.error('Impossible de créer le client :', error)
    return res.status(500).json({ message: 'Impossible d’enregistrer le client pour le moment.' })
  }
})

module.exports = router
