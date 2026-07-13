import { z } from 'zod';

export const ResearchRequestSchema = z.object({
  companyName: z.string({
    required_error: 'Company name is required',
  })
  .trim()
  .min(1, 'Company name cannot be empty')
  .max(100, 'Company name is too long')
  .regex(/^[a-zA-Z0-9\s.,&'-]+$/, 'Company name contains invalid characters'),
});
