import { describe, expect, it } from 'vitest';
import { api, authed, registerUser } from './helpers.js';

describe('Auth', () => {
  it('registers a new user and returns a token', async () => {
    const res = await api()
      .post('/api/auth/register')
      .send({ name: 'Ahmed', email: 'ahmed@test.com', password: '123456' });


    expect(res.status).toBe(201);
    expect(res.body.token).toBeTypeOf('string');
    expect(res.body.user.email).toBe('ahmed@test.com');
    expect(res.body.user.password).toBeUndefined(); // الباسورد ميتبعتش أبداً
  });

  it('rejects duplicate emails with 409', async () => {
    await registerUser('Ahmed', 'ahmed@test.com');
    const res = await api()
      .post('/api/auth/register')
      .send({ name: 'Other', email: 'ahmed@test.com', password: '123456' });
    expect(res.status).toBe(409);
  });

  it('validates input (short password -> 400)', async () => {
    const res = await api()
      .post('/api/auth/register')
      .send({ name: 'Ahmed', email: 'a@test.com', password: '123' });
    expect(res.status).toBe(400);
  });

  it('logs in with correct credentials and rejects wrong password', async () => {
    await registerUser('Ahmed', 'ahmed@test.com');

    const ok = await api().post('/api/auth/login').send({ email: 'ahmed@test.com', password: '123456' });
    expect(ok.status).toBe(200);

    const bad = await api().post('/api/auth/login').send({ email: 'ahmed@test.com', password: 'wrong-pass' });
    expect(bad.status).toBe(401);
  });

  it('protects /me', async () => {
    const noToken = await api().get('/api/auth/me');
    expect(noToken.status).toBe(401);

    const { token } = await registerUser('Ahmed', 'ahmed@test.com');
    const res = await api().get('/api/auth/me').set(authed(token));
    expect(res.status).toBe(200);
    expect(res.body.user.name).toBe('Ahmed');
  });
});

