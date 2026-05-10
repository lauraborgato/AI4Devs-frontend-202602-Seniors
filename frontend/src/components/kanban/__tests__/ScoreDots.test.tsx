import React from 'react';
import { render, screen } from '@testing-library/react';
import { ScoreDots } from '../ScoreDots';

describe('ScoreDots', () => {
  it.each([
    { score: 0, expectedFilled: 0 },
    { score: 3, expectedFilled: 3 },
    { score: 4.4, expectedFilled: 4 },
    { score: 4.5, expectedFilled: 5 },
    { score: 5, expectedFilled: 5 },
    { score: 6, expectedFilled: 5 },
    { score: -1, expectedFilled: 0 },
  ])('renders $expectedFilled filled dots for score=$score and clamps to [0, 5]', ({ score, expectedFilled }) => {
    render(<ScoreDots score={score} />);

    const wrapper = screen.getByRole('img', { name: `Score: ${expectedFilled} out of 5` });
    expect(wrapper).toBeInTheDocument();

    const filled = screen.queryAllByTestId('kanban-score-dot-filled');
    const empty = screen.queryAllByTestId('kanban-score-dot-empty');

    expect(filled).toHaveLength(expectedFilled);
    expect(empty).toHaveLength(5 - expectedFilled);
  });
});
