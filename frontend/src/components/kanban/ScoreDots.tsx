import React from 'react';

const MAX_SCORE = 5;

type ScoreDotsProps = {
  score: number;
};

export const ScoreDots: React.FC<ScoreDotsProps> = ({ score }) => {
  const filledCount = clampToScale(Math.round(score));
  const dots = Array.from({ length: MAX_SCORE }, (_, index) => index < filledCount);

  return (
    <div
      className="kanban-score-dots"
      role="img"
      aria-label={`Score: ${filledCount} out of ${MAX_SCORE}`}
    >
      {dots.map((isFilled, index) => (
        <span
          key={index}
          className={`kanban-score-dot ${isFilled ? 'kanban-score-dot--filled' : 'kanban-score-dot--empty'}`}
          data-testid={isFilled ? 'kanban-score-dot-filled' : 'kanban-score-dot-empty'}
        />
      ))}
    </div>
  );
};

function clampToScale(value: number): number {
  if (value < 0) return 0;
  if (value > MAX_SCORE) return MAX_SCORE;
  return value;
}
