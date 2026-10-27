const { Server } = require('socket.io')
const jwt = require('jsonwebtoken')

const createSocketServer = (httpServer, allowOrigin) => {
  const io = new Server(httpServer, {
    cors: {
      origin: allowOrigin,
      methods: ['GET', 'POST'],
    },
  })

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token
    if (typeof token !== 'string' || !token) {
      return next(new Error('Authentication required'))
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET)
      if (!decoded.id) return next(new Error('Authentication required'))
      socket.data.adminId = decoded.id
      return next()
    } catch {
      return next(new Error('Authentication required'))
    }
  })

  io.on('connection', (socket) => {
    socket.join('admins')
  })

  return io
}

module.exports = createSocketServer
