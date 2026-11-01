import { FormControl } from '@angular/forms';
import { describe, expect, it } from 'vitest';
import { passwordStrengthValidator } from './password-strength.validator';

describe('passwordStrengthValidator', () => {
  const validate = (value: string) => passwordStrengthValidator()(new FormControl(value));

  it('should accept an empty value for an optional password', () => {
    expect(validate('')).toBeNull();
  });

  it.each([
    ['too short', 'Ab1!'],
    ['missing uppercase', 'abcdef1!'],
    ['missing lowercase', 'ABCDEF1!'],
    ['missing digit', 'Abcdefg!'],
    ['missing special character', 'Abcdef12']
  ])('should reject a password %s', (_label, password) => {
    expect(validate(password)).toEqual({ passwordStrength: true });
  });

  it('should accept a strong password', () => {
    expect(validate('Password123!')).toBeNull();
  });
});
