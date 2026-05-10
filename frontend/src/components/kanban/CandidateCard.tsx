import React from 'react';
import { Card } from 'react-bootstrap';
import { Draggable } from '@hello-pangea/dnd';
import { CandidateCardData } from '../../services/positionService';
import { ScoreDots } from './ScoreDots';

type CandidateCardProps = {
  candidate: CandidateCardData;
  index: number;
};

export const CandidateCard: React.FC<CandidateCardProps> = ({ candidate, index }) => {
  return (
    <Draggable draggableId={String(candidate.applicationId)} index={index}>
      {(provided, snapshot) => (
        <Card
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
          className={`kanban-card mb-2 shadow-sm ${snapshot.isDragging ? 'kanban-card--dragging' : ''}`}
        >
          <Card.Body className="p-3">
            <h6 className="kanban-card__name mb-2">{candidate.fullName}</h6>
            <ScoreDots score={candidate.averageScore} />
          </Card.Body>
        </Card>
      )}
    </Draggable>
  );
};
