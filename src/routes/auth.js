const express = require('express')
const router = express.Router()
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const pool = require('../config/db')

router.post('/register', async (req, res) => {
  const { pseudo, email, password, codm_username, country } = req.body
  try {
    const hash = await bcrypt.hash(password, 10)
    const result = await pool.query(
      `INSERT INTO users (pseudo, email, password_hash, codm_username, country)
       VALUES ($1, $2, $3, $4, $5) RETURNING id, pseudo, email, level, wallet_balance`,
      [pseudo, email, hash, codm_username, country]
    )
    const user = result.rows[0]
    const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: '7d' })
    res.json({ success: true, token, user })
  } catch (err) {
    if (err.code === '23505') {
      res.status(400).json({ success: false, message: 'Pseudo ou email déjà utilisé' })
    } else {
      res.status(500).json({ success: false, message: err.message })
    }
  }
})

router.post('/login', async (req, res) => {
  const { pseudo, password } = req.body
  try {
    const result = await pool.query(
      'SELECT * FROM users WHERE pseudo = $1 OR email = $1',
      [pseudo]
    )
    if (result.rows.length === 0) {
      return res.status(401).json({ success: false, message: 'Utilisateur introuvable' })
    }
    const user = result.rows[0]
    const valid = await bcrypt.compare(password, user.password_hash)
    if (!valid) {
      return res.status(401).json({ success: false, message: 'Mot de passe incorrect' })
    }
    const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: '7d' })
    res.json({
      success: true, token,
      user: {
        id: user.id, pseudo: user.pseudo, email: user.email,
        level: user.level, wallet_balance: user.wallet_balance,
        wins: user.wins, tournaments_played: user.tournaments_played,
        total_earned: user.total_earned, country: user.country,
      }
    })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

module.exports = router