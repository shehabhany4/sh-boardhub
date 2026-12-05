import { describe, expect, it } from 'vitest';
import { api, authed, registerUser } from './helpers.js';

describe('Workspace permissions', () => {
  it('blocks non-members from reading a workspace', async () => {
    const owner = await registerUser('Owner', 'owner@test.com');
    const stranger = await registerUser('Stranger', 'stranger@test.com');

    const ws = await api().post('/api/workspaces').set(authed(owner.token)).send({ name: 'Private' });
    const id = ws.body.workspace._id;

    const res = await api().get(`/api/workspaces/${id}`).set(authed(stranger.token));
    expect(res.status).toBe(403);
  });

  it('lets a member read but not delete', async () => {
    const owner = await registerUser('Owner', 'owner@test.com');
    const member = await registerUser('Sara', 'sara@test.com');

    const ws = await api().post('/api/workspaces').set(authed(owner.token)).send({ name: 'Team' });
    const id = ws.body.workspace._id;

    const add = await api()
      .post(`/api/workspaces/${id}/members`)
      .set(authed(owner.token))
      .send({ email: 'sara@test.com' });
    expect(add.status).toBe(201);

    const read = await api().get(`/api/workspaces/${id}`).set(authed(member.token));
    expect(read.status).toBe(200);
    expect(read.body.role).toBe('member');

    const del = await api().delete(`/api/workspaces/${id}`).set(authed(member.token));
    expect(del.status).toBe(403);
  });

  it('lets the owner delete the workspace', async () => {
    const owner = await registerUser('Owner', 'owner@test.com');
    const ws = await api().post('/api/workspaces').set(authed(owner.token)).send({ name: 'Team' });
    const id = ws.body.workspace._id;

    const del = await api().delete(`/api/workspaces/${id}`).set(authed(owner.token));
    expect(del.status).toBe(200);
  });

  it('does not allow removing the owner', async () => {
    const owner = await registerUser('Owner', 'owner@test.com');
    const ws = await api().post('/api/workspaces').set(authed(owner.token)).send({ name: 'Team' });
    const id = ws.body.workspace._id;

    const res = await api()
      .delete(`/api/workspaces/${id}/members/${owner.user.id}`)
      .set(authed(owner.token));
    expect(res.status).toBe(400);
  });
});