import { beforeEach, describe, expect, it } from 'vitest'
import { createTestUser } from './helpers.js'

let owner
beforeEach(async () => {
  owner = await createTestUser()
})

const settings = async (api = owner.api) => (await api.get('/api/settings')).body

describe('configurações (BE18) no banco real', () => {
  it('quem nunca mudou nada recebe o padrão', async () => {
    expect(await settings()).toEqual({
      spendingAlerts: true,
      goalReminders: true,
      weeklySummary: false,
      animations: true,
      hideBalances: false,
      autoBackup: true,
    })
  })

  it('PATCH muda só as chaves enviadas e vale nas próximas leituras; cada usuário tem as suas', async () => {
    const response = await owner.api.patch('/api/settings', { hideBalances: true })
    expect(response.status).toBe(200)
    expect(response.body).toMatchObject({ hideBalances: true, animations: true })

    await owner.api.patch('/api/settings', { animations: false })
    expect(await settings()).toMatchObject({ hideBalances: true, animations: false })

    const other = await createTestUser()
    expect(await settings(other.api)).toMatchObject({ hideBalances: false, animations: true })
  })
})
