import { describe, expect, it, vi } from 'vitest';
import type { Session } from '../../src/logic/session-types';
import { createStroke } from '../../src/notes/draw-stroke';

function setup(due = true) {
  const session = { addStroke: vi.fn(), live: vi.fn() };
  const local = vi.fn();
  const stroke = createStroke({
    session: session as unknown as Session,
    tool: () => 'pen',
    color: () => 2,
    slide: () => 4,
    smoothing: () => 0,
    local,
    due: () => due,
  });
  return { stroke, session, local };
}

describe('createStroke', () => {
  it('goes live while extending and commits a smoothed line at the end', () => {
    const { stroke, session, local } = setup();
    stroke.begin([0.1, 0.1]);
    stroke.extend([
      [0.2, 0.2],
      [0.3, 0.3],
    ]);
    expect(session.live).toHaveBeenCalledWith(4, 'pen', 2, expect.any(Array));
    stroke.end(true);
    expect(session.addStroke).toHaveBeenCalledWith(4, 'pen', 2, expect.any(Array));
    expect(local).toHaveBeenLastCalledWith([]);
  });

  it('commits a dot for a click without movement', () => {
    const { stroke, session } = setup();
    stroke.begin([0.5, 0.5]);
    stroke.end(true);
    expect(session.addStroke).toHaveBeenCalledWith(4, 'pen', 2, [0.5, 0.5, 0.5, 0.5]);
  });

  it('commits nothing when asked not to, and does not send live updates when not due', () => {
    const { stroke, session } = setup(false);
    stroke.begin([0.1, 0.1]);
    stroke.extend([[0.2, 0.2]]);
    stroke.end(false);
    expect(session.addStroke).not.toHaveBeenCalled();
    expect(session.live).not.toHaveBeenCalled();
  });

  it('ignores moves before begin', () => {
    const { stroke, local } = setup();
    stroke.extend([[0.2, 0.2]]);
    expect(local).not.toHaveBeenCalled();
  });
});
