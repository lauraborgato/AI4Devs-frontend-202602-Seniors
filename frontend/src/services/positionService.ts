import { apiFetch } from './apiClient';

export type InterviewStep = {
  id: number;
  name: string;
  orderIndex: number;
};

export type PositionBoard = {
  positionName: string;
  interviewSteps: InterviewStep[];
};

export type CandidateCardData = {
  applicationId: number;
  candidateId: number;
  fullName: string;
  averageScore: number;
  currentInterviewStep: string;
};

type DoubleWrappedInterviewFlowResponse = {
  interviewFlow: {
    positionName: string;
    interviewFlow: {
      id: number;
      description: string | null;
      interviewSteps: InterviewStep[];
    };
  };
};

type CandidatesByPositionResponseRow = {
  fullName: string;
  currentInterviewStep: string;
  averageScore: number;
  id: number;
  applicationId: number;
};

export async function fetchPositionBoard(positionId: number): Promise<PositionBoard> {
  const data = await apiFetch<DoubleWrappedInterviewFlowResponse>(
    `/position/${positionId}/interviewflow`,
  );
  const { positionName, interviewFlow } = data.interviewFlow;
  return {
    positionName,
    interviewSteps: sortStepsByOrderIndex(interviewFlow.interviewSteps),
  };
}

export async function fetchPositionCandidates(positionId: number): Promise<CandidateCardData[]> {
  const rows = await apiFetch<CandidatesByPositionResponseRow[]>(
    `/position/${positionId}/candidates`,
  );
  return rows.map(toCandidateCardData);
}

export async function moveCard(args: {
  candidateId: number;
  applicationId: number;
  destStepId: number;
}): Promise<void> {
  const { candidateId, applicationId, destStepId } = args;
  await apiFetch<void>(`/candidates/${candidateId}`, {
    method: 'PUT',
    body: JSON.stringify({
      applicationId: String(applicationId),
      currentInterviewStep: String(destStepId),
    }),
  });
}

export function buildStepIdByName(steps: InterviewStep[]): Map<string, number> {
  return new Map(steps.map((step) => [step.name.trim(), step.id]));
}

function sortStepsByOrderIndex(steps: InterviewStep[]): InterviewStep[] {
  return [...steps].sort((a, b) => a.orderIndex - b.orderIndex);
}

function toCandidateCardData(row: CandidatesByPositionResponseRow): CandidateCardData {
  return {
    applicationId: row.applicationId,
    candidateId: row.id,
    fullName: row.fullName,
    averageScore: row.averageScore,
    currentInterviewStep: row.currentInterviewStep.trim(),
  };
}
