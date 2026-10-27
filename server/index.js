require('dotenv').config()
const express = require('express')
const mongoose = require('mongoose')
const cors = require('cors')
const http = require('http')
const createSocketServer = require('./socket')
const QuoteRequest = require('./models/QuoteRequest')

const app = express()
const allowOrigin = (origin, callback) => {
  const isLocalDevelopmentOrigin = origin && /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin)
  const isConfiguredOrigin = origin && origin === process.env.CLIENT_ORIGIN

  if (!origin || isLocalDevelopmentOrigin || isConfiguredOrigin) {
    return callback(null, true)
  }

  return callback(new Error('Origin not allowed by CORS'))
}

app.use(cors({ origin: allowOrigin }))
app.use(express.json({ limit: '5mb' }))

app.use('/api/auth', require('./routes/auth'))
app.use('/api/messages', require('./routes/messages'))
app.use('/api/requests', require('./routes/requests'))
app.use('/api/clients', require('./routes/clients'))
app.use('/api/invoices', require('./routes/invoices'))

mongoose
  .connect(process.env.MONGO_URI)
  .then(async () => {
    console.log('MongoDB connected')
    await QuoteRequest.init()
    const server = http.createServer(app)
    const io = createSocketServer(server, allowOrigin)
    app.set('io', io)
    server.listen(process.env.PORT, () => {
      console.log(`Server running on port ${process.env.PORT}`)
    })
  })
  .catch((err) => console.error('Database error:', err.message))
