import React, { ReactNode } from 'react';
import { DragDropContext, Droppable } from '@hello-pangea/dnd';

export const renderWithDnd = (children: ReactNode) => (
  <DragDropContext onDragEnd={() => undefined}>
    <Droppable droppableId="test-drop">
      {(provided) => (
        <div ref={provided.innerRef} {...provided.droppableProps}>
          {children}
          {provided.placeholder}
        </div>
      )}
    </Droppable>
  </DragDropContext>
);
