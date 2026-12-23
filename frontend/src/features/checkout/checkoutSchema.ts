import { z } from 'zod';

export const CHECKOUT_MESSAGES = {
  name: 'Enter your full name (at least 2 characters)',
  mobile: 'Enter a 10-digit Indian mobile number starting with 6–9',
  email: 'Enter a valid email address',
  address: 'Enter your house, street, and area',
  city: 'Enter your city',
  state: 'Enter your state or union territory',
  pin: 'Enter a valid 6-digit PIN code',
} as const;

export const checkoutSchema = z.object({
  name: z.string().trim().min(2, CHECKOUT_MESSAGES.name).max(120),
  mobile: z.string().trim().regex(/^[6-9]\d{9}$/, CHECKOUT_MESSAGES.mobile),
  email: z.string().trim().email(CHECKOUT_MESSAGES.email),
  address: z.string().trim().min(5, CHECKOUT_MESSAGES.address).max(200),
  city: z.string().trim().min(2, CHECKOUT_MESSAGES.city).max(80),
  state: z.string().trim().min(2, CHECKOUT_MESSAGES.state).max(80),
  pin: z.string().trim().regex(/^[1-9]\d{5}$/, CHECKOUT_MESSAGES.pin),
});

export type CheckoutFormValues = z.infer<typeof checkoutSchema>;
