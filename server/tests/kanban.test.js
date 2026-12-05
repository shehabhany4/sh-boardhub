import mongoose from 'mongoose';
import { describe, expect, it } from 'vitest';
import { api, authed, createCard, registerUser, setupBoard } from './helpers.js';

describe('Kanban ordering', () => {
  it('appends cards with increasing positions', async () => {
    const { token } = await registerUser('Ahmed', 'ahmed@test.com');
    const { boardId, todo } = await setupBoard(token);

    const a = await createCard(token, boardId, todo._id, 'A');
    const b = await createCard(token, boardId, todo._id, 'B');
    const c = await createCard(token, boardId, todo._id, 'C');

    expect([a.position, b.position, c.position]).toEqual([1000, 2000, 3000]);
  });

  it('puts a moved card between two neighbours (average position)', async () => {
    const { token } = await registerUser('Ahmed', 'ahmed@test.com');
    const { boardId, todo, done } = await setupBoard(token);

    const a = await createCard(token, boardId, todo._id, 'A');
    const b = await createCard(token, boardId, todo._id, 'B');
    const x = await createCard(token, boardId, done._id, 'X');

    const res = await api()
      .patch(`/api/boards/${boardId}/cards/${x._id}/move`)
      .set(authed(token))
      .send({ listId: todo._id, prevCardId: a._id, nextCardId: b._id });

    expect(res.status).toBe(200);
    expect(res.body.card.list).toBe(todo._id);
    expect(res.body.card.position).toBe(1500);
  });

  it('returns lists and cards sorted by position', async () => {
    const { token } = await registerUser('Ahmed', 'ahmed@test.com');
    const { boardId, todo } = await setupBoard(token);
    await createCard(token, boardId, todo._id, 'A');
    await createCard(token, boardId, todo._id, 'B');

    const res = await api().get(`/api/boards/${boardId}`).set(authed(token));
    expect(res.status).toBe(200);
    expect(res.body.lists).toHaveLength(2);
    expect(res.body.cards.map((c) => c.title)).toEqual(['A', 'B']);
  });

  it('rejects assignees who are not workspace members', async () => {
    const { token } = await registerUser('Ahmed', 'ahmed@test.com');
    const { boardId, todo } = await setupBoard(token);
    const card = await createCard(token, boardId, todo._id, 'A');

    const res = await api()
      .patch(`/api/boards/${boardId}/cards/${card._id}`)
      .set(authed(token))
      .send({ assignees: [new mongoose.Types.ObjectId().toString()] });

    expect(res.status).toBe(400);
  });

  it('denies board access to non-members', async () => {
    const owner = await registerUser('Owner', 'owner@test.com');
    const stranger = await registerUser('Stranger', 'stranger@test.com');
    const { boardId } = await setupBoard(owner.token);

    const res = await api().get(`/api/boards/${boardId}`).set(authed(stranger.token));
    expect(res.status).toBe(403);
  });

  it('computes stats with the Done list counted as completed', async () => {
    const { token } = await registerUser('Ahmed', 'ahmed@test.com');
    const { boardId, todo, done } = await setupBoard(token);
    await createCard(token, boardId, todo._id, 'A');
    await createCard(token, boardId, done._id, 'B');

    const res = await api().get(`/api/boards/${boardId}/stats`).set(authed(token));
    expect(res.status).toBe(200);
    expect(res.body.totals.cards).toBe(2);
    expect(res.body.totals.completed).toBe(1);
    expect(res.body.activity).toHaveLength(7);
  });
});
