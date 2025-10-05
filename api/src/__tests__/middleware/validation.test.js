const request = require('supertest');
const express = require('express');
const { validateRequest } = require('../middleware/validation');
const Joi = require('joi');

describe('validateRequest middleware', () => {
  let app;

  beforeEach(() => {
    app = express();
    app.use(express.json());
  });

  it('should pass validation for valid request', async () => {
    const schema = {
      body: Joi.object({
        name: Joi.string().required(),
        email: Joi.string().email().required()
      })
    };

    app.post('/test', validateRequest(schema), (req, res) => {
      res.json({ message: 'Valid request' });
    });

    const response = await request(app)
      .post('/test')
      .send({
        name: 'John Doe',
        email: 'john@example.com'
      });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ message: 'Valid request' });
  });

  it('should return validation error for invalid request', async () => {
    const schema = {
      body: Joi.object({
        name: Joi.string().required(),
        email: Joi.string().email().required()
      })
    };

    app.post('/test', validateRequest(schema), (req, res) => {
      res.json({ message: 'Valid request' });
    });

    const response = await request(app)
      .post('/test')
      .send({
        name: 'John Doe'
        // missing email
      });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: 'Validation error',
      details: expect.arrayContaining([
        expect.objectContaining({
          message: expect.stringContaining('email')
        })
      ])
    });
  });

  it('should validate query parameters', async () => {
    const schema = {
      query: Joi.object({
        page: Joi.number().integer().min(1).required(),
        limit: Joi.number().integer().min(1).max(100).required()
      })
    };

    app.get('/test', validateRequest(schema), (req, res) => {
      res.json({ message: 'Valid query' });
    });

    const response = await request(app)
      .get('/test')
      .query({
        page: 1,
        limit: 10
      });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ message: 'Valid query' });
  });

  it('should validate path parameters', async () => {
    const schema = {
      params: Joi.object({
        id: Joi.string().uuid().required()
      })
    };

    app.get('/test/:id', validateRequest(schema), (req, res) => {
      res.json({ message: 'Valid params' });
    });

    const response = await request(app)
      .get('/test/123e4567-e89b-12d3-a456-426614174000');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ message: 'Valid params' });
  });

  it('should validate multiple schemas', async () => {
    const schema = {
      body: Joi.object({
        name: Joi.string().required()
      }),
      query: Joi.object({
        include: Joi.string().valid('details', 'summary').optional()
      })
    };

    app.post('/test', validateRequest(schema), (req, res) => {
      res.json({ message: 'Valid request' });
    });

    const response = await request(app)
      .post('/test?include=details')
      .send({
        name: 'John Doe'
      });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ message: 'Valid request' });
  });

  it('should handle validation errors gracefully', async () => {
    const schema = {
      body: Joi.object({
        name: Joi.string().required()
      })
    };

    app.post('/test', validateRequest(schema), (req, res) => {
      res.json({ message: 'Valid request' });
    });

    const response = await request(app)
      .post('/test')
      .send({});

    expect(response.status).toBe(400);
    expect(response.body).toHaveProperty('error', 'Validation error');
    expect(response.body).toHaveProperty('details');
  });
});
