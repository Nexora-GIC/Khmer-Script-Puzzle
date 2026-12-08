import { ValidationPipe } from '@nestjs/common';
import { Transform } from 'class-transformer';

/**
 * For controllers whose DTOs carry class-validator rules: wrong or extra fields → 400.
 * Used with @UsePipes per controller, not globally (play DTOs have no rules yet).
 */
export const validate = new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true });

/** Trim strings before they are checked. */
export const Trim = () => Transform(({ value }) => (typeof value === 'string' ? value.trim() : value));
