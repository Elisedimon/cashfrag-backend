const express = require('express')
const router = express.Router()
const pool = require('../config/db')
const auth = require('../middleware/auth')

router.get('/me', auth, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, pseudo, email, codm_username, country, level, wallet_balance, total_earned, wins, tournaments_played FROM users WHERE id = $1',
      [req.userId]
    )
    res.json({ success: true, user: result.rows[0] })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

router.get('/me/history', auth, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT r.*, t.name as tournament_name, t.game, t.format
       FROM registrations r
       JOIN tournaments t ON r.tournament_id = t.id
       WHERE r.user_id = $1
       ORDER BY r.paid_at DESC LIMIT 20`,
      [req.userId]
    )
    res.json({ success: true, history: result.rows })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

router.get('/leaderboard', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, pseudo, country, level, wins, total_earned FROM users ORDER BY total_earned DESC LIMIT 20'
    )
    res.json({ success: true, leaderboard: result.rows })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

module.exports = router