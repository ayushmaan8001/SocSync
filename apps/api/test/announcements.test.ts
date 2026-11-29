import { describe, expect, it } from 'vitest';
import { announcementRequestHash } from '../src/announcements/announcements.service.js';

describe('announcement targeting', () => {
  it('creates a stable idempotency fingerprint independent of audience ordering', () => {
    const one = { scope: 'tower' as const, towerId: 'tower-a' };
    const two = { scope: 'floor' as const, towerId: 'tower-b', floorId: 'floor-2' };
    const announcement = { title: 'Water outage', body: 'Synthetic notice', audiences: [one, two] };

    expect(announcementRequestHash(announcement)).toBe(announcementRequestHash({ ...announcement, audiences: [two, one] }));
    expect(announcementRequestHash(announcement)).not.toBe(announcementRequestHash({ ...announcement, audiences: [one] }));
  });
});
