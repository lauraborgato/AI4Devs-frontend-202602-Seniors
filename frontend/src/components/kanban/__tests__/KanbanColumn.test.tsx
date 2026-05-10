import React from 'react';
import { render, screen } from '@testing-library/react';
import { DragDropContext } from '@hello-pangea/dnd';
import { KanbanColumn } from '../KanbanColumn';
import { CandidateCardData, InterviewStep } from '../../../services/positionService';

const step: InterviewStep = { id: 2, name: 'Technical Interview', orderIndex: 2 };
const candidates: CandidateCardData[] = [
  {
    applicationId: 1,
    candidateId: 1,
    fullName: 'Jane Smith',
    averageScore: 4,
    currentInterviewStep: 'Technical Interview',
  },
  {
    applicationId: 2,
    candidateId: 2,
    fullName: 'John Doe',
    averageScore: 3,
    currentInterviewStep: 'Technical Interview',
  },
];

describe('KanbanColumn', () => {
  it('renders the step name as the column header and one card per candidate', () => {
    render(
      <DragDropContext onDragEnd={() => undefined}>
        <KanbanColumn step={step} candidates={candidates} />
      </DragDropContext>,
    );

    expect(
      screen.getByRole('heading', { name: 'Technical Interview' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Jane Smith')).toBeInTheDocument();
    expect(screen.getByText('John Doe')).toBeInTheDocument();
  });
});
