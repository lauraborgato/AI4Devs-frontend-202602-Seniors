import React from 'react';
import { render, screen } from '@testing-library/react';
import { CandidateCard } from '../CandidateCard';
import { CandidateCardData } from '../../../services/positionService';
import { renderWithDnd } from './testHelpers';

const candidate: CandidateCardData = {
  applicationId: 42,
  candidateId: 7,
  fullName: 'Jane Smith',
  averageScore: 4,
  currentInterviewStep: 'Technical Interview',
};

describe('CandidateCard', () => {
  it('renders the candidate full name', () => {
    render(renderWithDnd(<CandidateCard candidate={candidate} index={0} />));
    expect(screen.getByText('Jane Smith')).toBeInTheDocument();
  });

  it('renders a ScoreDots wired to the candidate averageScore', () => {
    render(renderWithDnd(<CandidateCard candidate={candidate} index={0} />));
    expect(
      screen.getByRole('img', { name: 'Score: 4 out of 5' }),
    ).toBeInTheDocument();
  });
});
