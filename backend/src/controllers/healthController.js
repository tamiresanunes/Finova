/** GET /api/health — usado para saber se a API está no ar. */
export function health(_req, res) {
  res.json({ status: 'ok' })
}
