import React from 'react';
import { Droppable } from '@hello-pangea/dnd';
import { CandidateCardData, InterviewStep } from '../../services/positionService';
import { CandidateCard } from './CandidateCard';

type KanbanColumnProps = {
  step: InterviewStep;
  candidates: CandidateCardData[];
};

export const KanbanColumn: React.FC<KanbanColumnProps> = ({ step, candidates }) => {
  return (
    <Droppable droppableId={String(step.id)}>
      {(provided, snapshot) => (
        <div
          className={`kanban-column ${snapshot.isDraggingOver ? 'kanban-column--drag-over' : ''}`}
        >
          <h3 className="kanban-column__header">{step.name}</h3>
          <div
            ref={provided.innerRef}
            {...provided.droppableProps}
            className="kanban-column__list"
          >
            {candidates.map((candidate, index) => (
              <CandidateCard
                key={candidate.applicationId}
                candidate={candidate}
                index={index}
              />
            ))}
            {provided.placeholder}
          </div>
        </div>
      )}
    </Droppable>
  );
};
