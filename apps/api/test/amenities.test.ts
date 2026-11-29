import { describe, expect, it } from 'vitest';
import { amenityBookingFee, canShowBookerIdentity } from '../src/amenities/amenities.service.js';

describe('amenity booking policy', () => {
  it('does not require booking for open-use amenities in normal hours', () => expect(() => amenityBookingFee('open_use', true, true, 500)).toThrow());
  it('charges only for restricted off-hours reservations', () => {
    expect(amenityBookingFee('open_use', true, false, 500)).toBe(500);
    expect(amenityBookingFee('reservation', true, true, 500)).toBe(0);
  });
  it('does not create booking requirements for unrestricted open-use amenities', () => expect(() => amenityBookingFee('open_use', false, false, 0)).toThrow());
  it('shows booker identity only when manager policy and booker choice both allow it', () => {
    expect(canShowBookerIdentity(false, false, true, true)).toBe(true);
    expect(canShowBookerIdentity(false, false, true, false)).toBe(false);
    expect(canShowBookerIdentity(false, false, false, true)).toBe(false);
    expect(canShowBookerIdentity(true, false, false, false)).toBe(true);
  });
});
