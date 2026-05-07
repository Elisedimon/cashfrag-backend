const express = require('express')
const cors = require('cors')
require('dotenv').config()

require('./config/db')

const app = express()
const PORT = process.env.PORT || 5000

app.use(cors({
  origin: [
    'http://localhost:5173',
    'https://cashfrag.vercel.app',
    process.env.FRONTEND_URL
  ].filter(Boolean),
  credentials: true
}))

app.use(express.json())

app.use('/api/auth', require('./routes/auth'))
app.use('/api/tournaments', require('./routes/tournaments'))
app.use('/api/users', require('./routes/users'))

app.get('/', (req, res) => {
  res.json({ 
    message: '🎮 CashFrag API is running!',
    version: '1.0.0',
    status: 'ok'
  })
})

app.listen(PORT, () => {
  console.log(`✅ Serveur démarré sur http://localhost:${PORT}`)
})