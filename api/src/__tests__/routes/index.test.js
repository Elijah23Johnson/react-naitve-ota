const request = require('supertest');
const express = require('express');
const routes = require('../routes/index');

describe('Routes', () => {
  let app;

  beforeEach(() => {
    app = express();
    app.use(express.json());
    app.use('/api', routes);
  });

  describe('GET /api/check-update', () => {
    it('should respond to check update endpoint', async () => {
      const response = await request(app)
        .get('/api/check-update')
        .query({ version: '1.0.0' });

      // Should not return 404 (endpoint exists)
      expect(response.status).not.toBe(404);
    });
  });

  describe('GET /api/download/:version', () => {
    it('should respond to download endpoint', async () => {
      const response = await request(app)
        .get('/api/download/1.0.0');

      // Should not return 404 (endpoint exists)
      expect(response.status).not.toBe(404);
    });
  });

  describe('GET /api/health', () => {
    it('should return health status', async () => {
      const response = await request(app)
        .get('/api/health');

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        status: 'ok',
        timestamp: expect.any(String),
        uptime: expect.any(Number)
      });
    });
  });

  describe('GET /api/metrics', () => {
    it('should return metrics', async () => {
      const response = await request(app)
        .get('/api/metrics');

      expect(response.status).toBe(200);
      expect(response.text).toContain('http_requests_total');
    });
  });

  describe('404 handler', () => {
    it('should return 404 for unknown routes', async () => {
      const response = await request(app)
        .get('/api/unknown-route');

      expect(response.status).toBe(404);
      expect(response.body).toEqual({
        error: 'Route not found'
      });
    });
  });
});
