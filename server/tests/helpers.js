import request from 'supertest';
import app from '../src/app.js';

export const api = () => request(app);

export const registerUser = async (name, email, password = '123456') => {
  const res = await api().post('/api/auth/register').send({ name, email, password });
  return { token: res.body.token, user: res.body.user };
};

export const authed = (token) => ({ Authorization: `Bearer ${token}` });

// بيجهز workspace + board + عمودين
export const setupBoard = async (token) => {
  const ws = await api().post('/api/workspaces').set(authed(token)).send({ name: 'Team' });
  const workspaceId = ws.body.workspace._id;

  const b = await api()
    .post(`/api/workspaces/${workspaceId}/boards`)
    .set(authed(token))
    .send({ title: 'Board' });
  const boardId = b.body.board._id;

  const mkList = async (title) =>
    (await api().post(`/api/boards/${boardId}/lists`).set(authed(token)).send({ title })).body.list;

  const todo = await mkList('To Do');
  const done = await mkList('Done');
  return { workspaceId, boardId, todo, done };
};

export const createCard = async (token, boardId, listId, title) =>
  (
    await api()
      .post(`/api/boards/${boardId}/lists/${listId}/cards`)
      .set(authed(token))
      .send({ title })
  ).body.card;