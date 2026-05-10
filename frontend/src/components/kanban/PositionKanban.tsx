import React, { useCallback, useEffect, useMemo, useReducer } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Button, Spinner, Toast, ToastContainer } from 'react-bootstrap';
import { ArrowLeft } from 'react-bootstrap-icons';
import {
  DragDropContext,
  DropResult,
} from '@hello-pangea/dnd';
import {
  CandidateCardData,
  PositionBoard,
  fetchPositionBoard,
  fetchPositionCandidates,
  moveCard,
} from '../../services/positionService';
import { isNotFoundError } from '../../services/apiClient';
import { KanbanColumn } from './KanbanColumn';
import './kanban.css';

const TOAST_AUTO_HIDE_MS = 4000;

type Phase = 'loading' | 'empty-404' | 'error' | 'ready';

type State = {
  phase: Phase;
  board: PositionBoard | null;
  candidates: CandidateCardData[];
  errorMessage: string;
  toastMessage: string;
};

type Action =
  | { type: 'FETCH_START' }
  | { type: 'FETCH_SUCCESS'; board: PositionBoard; candidates: CandidateCardData[] }
  | { type: 'FETCH_FAIL_404' }
  | { type: 'FETCH_FAIL_OTHER'; message: string }
  | { type: 'OPTIMISTIC_MOVE'; applicationId: number; destStepName: string }
  | { type: 'ROLLBACK'; previousCandidates: CandidateCardData[]; toastMessage: string }
  | { type: 'TOAST_DISMISS' };

const initialState: State = {
  phase: 'loading',
  board: null,
  candidates: [],
  errorMessage: '',
  toastMessage: '',
};

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'FETCH_START':
      return { ...initialState, phase: 'loading' };
    case 'FETCH_SUCCESS':
      return {
        phase: 'ready',
        board: action.board,
        candidates: action.candidates,
        errorMessage: '',
        toastMessage: '',
      };
    case 'FETCH_FAIL_404':
      return { ...initialState, phase: 'empty-404' };
    case 'FETCH_FAIL_OTHER':
      return { ...initialState, phase: 'error', errorMessage: action.message };
    case 'OPTIMISTIC_MOVE':
      return {
        ...state,
        candidates: state.candidates.map((candidate) =>
          candidate.applicationId === action.applicationId
            ? { ...candidate, currentInterviewStep: action.destStepName }
            : candidate,
        ),
      };
    case 'ROLLBACK':
      return {
        ...state,
        candidates: action.previousCandidates,
        toastMessage: action.toastMessage,
      };
    case 'TOAST_DISMISS':
      return { ...state, toastMessage: '' };
    default:
      return state;
  }
}

export const PositionKanban: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const positionId = parseRouteId(id);
  const [state, dispatch] = useReducer(reducer, initialState);

  const loadBoard = useCallback(async () => {
    if (positionId === null) {
      dispatch({ type: 'FETCH_FAIL_OTHER', message: 'Invalid position id.' });
      return;
    }
    dispatch({ type: 'FETCH_START' });
    try {
      const [board, candidates] = await Promise.all([
        fetchPositionBoard(positionId),
        fetchPositionCandidates(positionId),
      ]);
      dispatch({ type: 'FETCH_SUCCESS', board, candidates });
    } catch (error) {
      if (isNotFoundError(error)) {
        dispatch({ type: 'FETCH_FAIL_404' });
        return;
      }
      dispatch({
        type: 'FETCH_FAIL_OTHER',
        message: 'Could not load the board. Try again.',
      });
    }
  }, [positionId]);

  useEffect(() => {
    loadBoard();
  }, [loadBoard]);

  const handleDragEnd = useCallback(
    async (result: DropResult) => {
      if (state.phase !== 'ready' || !state.board) return;
      const { source, destination, draggableId } = result;
      if (!destination) return;
      if (destination.droppableId === source.droppableId) return;

      const applicationId = Number(draggableId);
      const destStepId = Number(destination.droppableId);
      const destStep = state.board.interviewSteps.find((step) => step.id === destStepId);
      if (!destStep) return;

      const movedCandidate = state.candidates.find(
        (candidate) => candidate.applicationId === applicationId,
      );
      if (!movedCandidate) return;

      const previousCandidates = state.candidates;
      dispatch({ type: 'OPTIMISTIC_MOVE', applicationId, destStepName: destStep.name });

      try {
        await moveCard({
          candidateId: movedCandidate.candidateId,
          applicationId,
          destStepId,
        });
      } catch (error) {
        console.warn('moveCard failed', error);
        dispatch({
          type: 'ROLLBACK',
          previousCandidates,
          toastMessage: 'Could not move candidate. Try again.',
        });
      }
    },
    [state],
  );

  return (
    <main className="kanban-page">
      <PageHeader positionName={state.board?.positionName} />
      <PageBody state={state} onRetry={loadBoard} onDragEnd={handleDragEnd} />
      <ToastContainer position="bottom-end" className="p-3">
        <Toast
          show={Boolean(state.toastMessage)}
          onClose={() => dispatch({ type: 'TOAST_DISMISS' })}
          delay={TOAST_AUTO_HIDE_MS}
          autohide
          bg="danger"
        >
          <Toast.Body className="text-white">{state.toastMessage}</Toast.Body>
        </Toast>
      </ToastContainer>
    </main>
  );
};

const PageHeader: React.FC<{ positionName: string | undefined }> = ({ positionName }) => (
  <header className="kanban-page__header">
    <Link to="/positions" aria-label="Back to positions" className="kanban-page__back-link">
      <ArrowLeft size={24} />
    </Link>
    <h1 className="kanban-page__title">{positionName ?? ''}</h1>
  </header>
);

type PageBodyProps = {
  state: State;
  onRetry: () => void;
  onDragEnd: (result: DropResult) => void;
};

const PageBody: React.FC<PageBodyProps> = ({ state, onRetry, onDragEnd }) => {
  if (state.phase === 'loading') {
    return <LoadingState />;
  }
  if (state.phase === 'empty-404') {
    return <NotFoundState />;
  }
  if (state.phase === 'error') {
    return <ErrorState message={state.errorMessage} onRetry={onRetry} />;
  }
  return <ReadyBoard state={state} onDragEnd={onDragEnd} />;
};

const LoadingState: React.FC = () => (
  <div className="d-flex align-items-center gap-2" role="status" aria-live="polite">
    <Spinner animation="border" size="sm" />
    <span>Loading board…</span>
  </div>
);

const NotFoundState: React.FC = () => (
  <div>
    <p>This position could not be found.</p>
    <Link to="/positions" aria-label="Back to positions">
      Back to positions
    </Link>
  </div>
);

const ErrorState: React.FC<{ message: string; onRetry: () => void }> = ({ message, onRetry }) => (
  <div>
    <p>{message}</p>
    <Button onClick={onRetry}>Retry</Button>
  </div>
);

const ReadyBoard: React.FC<{ state: State; onDragEnd: (result: DropResult) => void }> = ({
  state,
  onDragEnd,
}) => {
  const groupedCandidates = useMemo(
    () => groupCandidatesByStepName(state.candidates),
    [state.candidates],
  );
  if (!state.board) return null;
  return (
    <DragDropContext onDragEnd={onDragEnd}>
      <div className="kanban-board">
        {state.board.interviewSteps.map((step) => (
          <KanbanColumn
            key={step.id}
            step={step}
            candidates={groupedCandidates.get(step.name) ?? []}
          />
        ))}
      </div>
    </DragDropContext>
  );
};

function parseRouteId(rawId: string | undefined): number | null {
  if (!rawId) return null;
  const numericId = Number(rawId);
  return Number.isFinite(numericId) && numericId > 0 ? numericId : null;
}

function groupCandidatesByStepName(
  candidates: CandidateCardData[],
): Map<string, CandidateCardData[]> {
  const grouped = new Map<string, CandidateCardData[]>();
  for (const candidate of candidates) {
    const list = grouped.get(candidate.currentInterviewStep) ?? [];
    list.push(candidate);
    grouped.set(candidate.currentInterviewStep, list);
  }
  return grouped;
}
