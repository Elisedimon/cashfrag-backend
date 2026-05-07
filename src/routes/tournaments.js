const express = require('express')
const router = express.Router()
const pool = require('../config/db')
const auth = require('../middleware/auth')

router.get('/', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM tournaments ORDER BY starts_at ASC')
    res.json({ success: true, tournaments: result.rows })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

router.get('/:id', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM tournaments WHERE id = $1', [req.params.id])
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Tournoi introuvable' })
    }
    res.json({ success: true, tournament: result.rows[0] })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

router.post('/:id/register', auth, async (req, res) => {
  const { payment_method } = req.body
  const tournamentId = req.params.id
  const userId = req.userId
  try {
    const tResult = await pool.query('SELECT * FROM tournaments WHERE id = $1', [tournamentId])
    if (tResult.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Tournoi introuvable' })
    }
    const tournament = tResult.rows[0]
    if (tournament.current_players >= tournament.max_players) {
      return res.status(400).json({ success: false, message: 'Tournoi complet' })
    }
    if (payment_method === 'wallet') {
      const uResult = await pool.query('SELECT wallet_balance FROM users WHERE id = $1', [userId])
      if (uResult.rows[0].wallet_balance < tournament.entry_fee) {
        return res.status(400).json({ success: false, message: 'Solde insuffisant' })
      }
      await pool.query(
        'UPDATE users SET wallet_balance = wallet_balance - $1 WHERE id = $2',
        [tournament.entry_fee, userId]
      )
    }
    await pool.query(
      'INSERT INTO registrations (user_id, tournament_id, payment_method) VALUES ($1, $2, $3)',
      [userId, tournamentId, payment_method]
    )
    await pool.query(
      'UPDATE tournaments SET current_players = current_players + 1 WHERE id = $1',
      [tournamentId]
    )
    await pool.query(
      `INSERT INTO transactions (user_id, type, amount, description, payment_method)
       VALUES ($1, 'inscription', $2, $3, $4)`,
      [userId, tournament.entry_fee, `Inscription: ${tournament.name}`, payment_method]
    )
    res.json({ success: true, message: 'Inscription réussie !' })
  } catch (err) {
    if (err.code === '23505') {
      res.status(400).json({ success: false, message: 'Tu es déjà inscrit à ce tournoi' })
    } else {
      res.status(500).json({ success: false, message: err.message })
    }
  }
})

module.exports = router