import { prisma } from '../lib/prisma.js'
import { DEFAULT_SETTINGS } from '../validators/settingsValidator.js'

// Preferências salvas, completadas com o padrão (quem nunca mudou nada tem `{}` no banco)
const withDefaults = (saved) => ({ ...DEFAULT_SETTINGS, ...saved })

/** GET /settings */
export async function getSettings(userId) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { settings: true } })
  return withDefaults(user?.settings)
}

/** PATCH /settings — grava só as chaves enviadas, mantendo as outras. */
export async function updateSettings(userId, changes) {
  const settings = { ...(await getSettings(userId)), ...changes }
  await prisma.user.update({ where: { id: userId }, data: { settings } })
  return settings
}
