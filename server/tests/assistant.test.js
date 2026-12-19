import { describe, expect, it } from 'vitest';
import { api, authed, registerUser } from './helpers.js';

describe('Assistant apply', () => {
  it('creates a workspace tree and reports unregistered emails', async () => {
    const { token } = await registerUser('Ahmed', 'ahmed@test.com');
    const steps = [
      { type: 'createWorkspace', ref: 'w1', name: 'Marketing' },
      { type: 'createBoard', ref: 'b1', workspace: 'w1', title: 'Campaign' },
      { type: 'createList', ref: 'l1', board: 'b1', title: 'To Do' },
      { type: 'createCard', list: 'l1', title: 'Write brief', priority: 'high' },
      { type: 'addMember', workspace: 'w1', email: 'ghost@test.com' },
    ];
    const res = await api().post('/api/assistant/apply').set(authed(token)).send({ steps });

    expect(res.status).toBe(200);
    expect(res.body.results).toHaveLength(5);
    expect(res.body.results.slice(0, 4).every((r) => r.ok)).toBe(true);
    expect(res.body.results[4]).toMatchObject({ ok: false, error: 'not_registered' });
  });

  it('rejects unknown step types', async () => {
    const { token } = await registerUser('Ahmed', 'ahmed@test.com');
    const res = await api()
      .post('/api/assistant/apply')
      .set(authed(token))
      .send({ steps: [{ type: 'deleteEverything' }] });
    expect(res.status).toBe(400);
  });
});