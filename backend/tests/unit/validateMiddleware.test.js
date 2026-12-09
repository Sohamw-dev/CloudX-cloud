import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { validate } from '../../src/middleware/validate.js';
import { ApiError } from '../../src/utils/ApiError.js';

describe('Zod Validate Middleware', () => {
  it('parses and coerces valid query and body inputs', () => {
    const middleware = validate({
      query: z.object({ page: z.coerce.number().int().min(1) }),
      body: z.object({ name: z.string().trim().min(2) }),
    });

    const req = {
      query: { page: '3' },
      body: { name: '  Report.pdf  ' },
      params: {},
    };
    const next = vi.fn();

    middleware(req, {}, next);

    expect(next).toHaveBeenCalledWith();
    expect(req.validated.query).toEqual({ page: 3 });
    expect(req.body).toEqual({ name: 'Report.pdf' });
  });

  it('forwards structured ApiError on validation failure', () => {
    const middleware = validate({
      body: z.object({ email: z.string().email() }),
    });

    const req = { query: {}, body: { email: 'not-an-email' }, params: {} };
    const next = vi.fn();

    middleware(req, {}, next);

    const passedError = next.mock.calls[0][0];
    expect(passedError).toBeInstanceOf(ApiError);
    expect(passedError.statusCode).toBe(400);
    expect(passedError.code).toBe('VALIDATION_ERROR');
    expect(passedError.details[0]).toMatchObject({
      location: 'body',
      path: 'email',
    });
  });
});
