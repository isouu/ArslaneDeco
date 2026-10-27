const express = require('express')
const mongoose = require('mongoose')
const Message = require('../models/Message')
const auth = require('../middleware/auth')

const router = express.Router()

router.post('/', async (req, res) => {
  const { name, phone, message = '' } = req.body || {}

  if (
    typeof name !== 'string' ||
    typeof phone !== 'string' ||
    typeof message !== 'string' ||
    !name.trim() ||
    !phone.trim()
  ) {
    return res.status(400).json({
      message: 'Le nom et le numéro de téléphone sont obligatoires. Le message doit être du texte.',
    })
  }

  const normalizedPhone = phone.trim()
  if (!/^\d{10}$/.test(normalizedPhone)) {
    return res.status(400).json({ message: 'Le numéro de téléphone doit contenir exactement 10 chiffres.' })
  }

  try {
    const createdMessage = await Message.create({
      name: name.trim(),
      phone: normalizedPhone,
      message: message.trim(),
    })

    return res.status(201).json({
      message: 'Votre demande a bien été envoyée.',
      id: createdMessage._id,
    })
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: 'Certaines informations de contact sont trop longues.' })
    }

    console.error('Unable to save contact message:', error)
    return res.status(500).json({ message: 'Impossible d’envoyer votre demande pour le moment.' })
  }
})

router.get('/', auth, async (_req, res) => {
  try {
    const [messages, total, newCount] = await Promise.all([
      Message.find().sort({ createdAt: -1 }).limit(100).lean(),
      Message.countDocuments(),
      Message.countDocuments({ status: 'new' }),
    ])

    return res.json({ messages, total, newCount })
  } catch (error) {
    console.error('Unable to load contact messages:', error)
    return res.status(500).json({ message: 'Impossible de charger les messages pour le moment.' })
  }
})

router.patch('/:id/status', auth, async (req, res) => {
  const { id } = req.params
  const { status } = req.body || {}

  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ message: 'Identifiant de message invalide.' })
  }
  if (!['new', 'read'].includes(status)) {
    return res.status(400).json({ message: 'Le statut doit être « nouveau » ou « lu ».' })
  }

  try {
    const message = await Message.findByIdAndUpdate(
      id,
      { status },
      { new: true, runValidators: true },
    ).lean()

    if (!message) {
      return res.status(404).json({ message: 'Message introuvable.' })
    }

    return res.json({ message })
  } catch (error) {
    console.error('Unable to update contact message status:', error)
    return res.status(500).json({ message: 'Impossible de modifier le statut du message pour le moment.' })
  }
})

router.delete('/:id', auth, async (req, res) => {
  const { id } = req.params
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ message: 'Identifiant de message invalide.' })
  }

  try {
    const message = await Message.findByIdAndDelete(id)
    if (!message) {
      return res.status(404).json({ message: 'Message introuvable.' })
    }

    return res.json({ message: 'Message supprimé.' })
  } catch (error) {
    console.error('Unable to delete contact message:', error)
    return res.status(500).json({ message: 'Impossible de supprimer ce message pour le moment.' })
  }
})

module.exports = router
