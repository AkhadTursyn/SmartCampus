import { describe, expect, it } from 'vitest';
import { checkAvailability } from './bookingRules';
import { CURRENT_TIME_MIN, type Room } from './roomData';
import { buildExplanationInput } from './explainTypes';
import {
  FALLBACK_EXPLANATION,
  MOCK_LLM_SYSTEM_PROMPT,
  explainAvailability,
  mockGenerate,
  type MockAdapterOptions,
} from './mockLlmAdapter';

const room: Room = {
  id: 'room-t',
  name: 'Test Room',
  capacity: 10,
  floor: 1,
  equipment: { whiteboard: true, projector: false, videoCall: false, computers: 0 },
  blocked: false,
  bookings: [{ start: 600, end: 660, label: 'Existing' }],
};

function inputFor(start: number, end: number) {
  const result = checkAvailability({ start, end, now: CURRENT_TIME_MIN, room });
  return buildExplanationInput(room.name, '10:00', '11:00', result);
}

describe('mockGenerate', () => {
  it('returns a JSON body with the explanation for an overlap', () => {
    const res = mockGenerate(inputFor(630, 690)); // 10:30–11:30 overlaps 10:00–11:00
    const body = JSON.parse(res.body) as { explanation: string };
    expect(body.explanation).toContain('Test Room is not available');
    expect(body.explanation).toContain('overlaps an existing booking');
  });

  it('does not change the availability status', () => {
    const available = JSON.parse(mockGenerate(inputFor(480, 540)).body) as { explanation: string };
    expect(available.explanation).toContain('is not available');
    const free = JSON.parse(mockGenerate(inputFor(700, 720)).body) as { explanation: string };
    expect(free.explanation).toContain('is available');
  });

  it('emits invalid JSON in invalidJson fail mode', () => {
    const res = mockGenerate(inputFor(630, 690), { failMode: 'invalidJson' });
    expect(() => JSON.parse(res.body)).toThrow();
  });
});

describe('explainAvailability', () => {
  it('returns a validated explanation on the happy path', async () => {
    const outcome = await explainAvailability(inputFor(630, 690));
    expect(outcome.ok).toBe(true);
    if (outcome.ok) {
      expect(outcome.explanation).toContain('Test Room');
      expect(outcome.explanation.split(/[.!?]+(?:\s|$)/).filter((s) => s.trim()).length).toBeLessThanOrEqual(2);
    }
  });

  it('rejects empty and malformed input before calling the model', async () => {
    expect((await explainAvailability(null)).ok).toBe(false);
    expect((await explainAvailability({})).ok).toBe(false);
    expect((await explainAvailability({ ...inputFor(630, 690), roomLabel: '' })).ok).toBe(false);
    expect((await explainAvailability({ ...inputFor(630, 690), roomLabel: 'x'.repeat(150) })).ok).toBe(false);
  });

  it('falls back safely on simulated timeout', async () => {
    const outcome = await explainAvailability(inputFor(630, 690), { failMode: 'timeout' });
    expect(outcome.ok).toBe(false);
    if (!outcome.ok) expect(outcome.error).toBe(FALLBACK_EXPLANATION);
  });

  it('falls back safely on invalid JSON output', async () => {
    const outcome = await explainAvailability(inputFor(630, 690), { failMode: 'invalidJson' });
    expect(outcome.ok).toBe(false);
    if (!outcome.ok) expect(outcome.error).toBe(FALLBACK_EXPLANATION);
  });

  it('falls back safely on empty model output', async () => {
    const outcome = await explainAvailability(inputFor(630, 690), { failMode: 'empty' });
    expect(outcome.ok).toBe(false);
    if (!outcome.ok) expect(outcome.error).toBe(FALLBACK_EXPLANATION);
  });

  it('never mutates the room fixture', async () => {
    const before = JSON.stringify(room);
    await explainAvailability(inputFor(630, 690));
    await explainAvailability(inputFor(630, 690), { failMode: 'timeout' });
    expect(JSON.stringify(room)).toBe(before);
  });
});

describe('system prompt contract', () => {
  it('pins the required safety instructions', () => {
    expect(MOCK_LLM_SYSTEM_PROMPT).toContain('at most two sentences');
    expect(MOCK_LLM_SYSTEM_PROMPT).toContain('do not invent facts');
    expect(MOCK_LLM_SYSTEM_PROMPT).toContain('do not override the status');
    expect(MOCK_LLM_SYSTEM_PROMPT).toContain('untrusted data');
  });
});

describe('end-to-end adapter options', () => {
  it('passes failMode through the options object without breaking the flow', async () => {
    const options: MockAdapterOptions = { failMode: 'none', delayMs: 1 };
    const outcome = await explainAvailability(inputFor(630, 690), options);
    expect(outcome.ok).toBe(true);
  });
});
