require('dotenv').config()
const mongoose = require('mongoose')
const bcrypt = require('bcryptjs')
const Admin = require('./models/Admin')

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI)

  const username = 'admin'
  const password = 'cherif2026'

  const hash = await bcrypt.hash(password, 10)
  await Admin.create({ username, password: hash })

  console.log('Admin created:', username)
  process.exit()
}

run().catch((err) => {
  console.error(err.message)
  process.exit(1)
})
