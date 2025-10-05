const request = require('supertest');
const express = require('express');
const jwt = require('jsonwebtoken');
const { authenticateToken } = require('../middleware/auth');

describe('authenticateToken middleware', () => {
  let app;

  beforeEach(() => {
    app = express();
    app.use(express.json());
    
    // Test route with auth middleware
    app.get('/protected', authenticateToken, (req, res) => {
      res.json({ message: 'Access granted', user: req.user });
    });
  });

  it('should allow access with valid token', async () => {
    const token = jwt.sign({ userId: '123' }, process.env.JWT_SECRET);

    const response = await request(app)
      .get('/protected')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      message: 'Access granted',
      user: { userId: '123' }
    });
  });

  it('should deny access without token', async () => {
    const response = await request(app)
      .get('/protected');

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      error: 'Access token required'
    });
  });

  it('should deny access with invalid token', async () => {
    const response = await request(app)
      .get('/protected')
      .set('Authorization', 'Bearer invalid-token');

    expect(response.status).toBe(403);
    expect(response.body).toEqual({
      error: 'Invalid or expired token'
    });
  });

  it('should deny access with malformed authorization header', async () => {
    const response = await request(app)
      .get('/protected')
      .set('Authorization', 'InvalidFormat token');

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      error: 'Access token required'
    });
  });

  it('should handle missing authorization header', async () => {
    const response = await request(app)
      .get('/protected');

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      error: 'Access token required'
    });
  });
});
