import {
  buildStepIdByName,
  fetchPositionBoard,
  fetchPositionCandidates,
  moveCard,
} from '../positionService';
import { ApiError, isNotFoundError } from '../apiClient';
import doubleWrappedFixture from './fixtures/interviewflow-double-wrapped.json';

const POSITION_ID = 42;
const fetchMock = global.fetch as jest.Mock;

function mockFetchOnce(response: Partial<Response> & { jsonValue?: unknown; textValue?: string }) {
  const fakeResponse = {
    ok: response.ok ?? true,
    status: response.status ?? 200,
    json: async () => response.jsonValue,
    text: async () => response.textValue ?? '',
  } as Response;
  fetchMock.mockResolvedValueOnce(fakeResponse);
  return fetchMock;
}

afterEach(() => {
  fetchMock.mockReset();
});

describe('fetchPositionBoard', () => {
  // DO NOT update this fixture without consulting STORY-0001 § Workaround 1.
  // The wire shape is double-wrapped because of a backend controller bug
  // (positionController.ts:22). If the backend ever flattens the response,
  // this test fails on purpose — that's the early-warning system.
  it('pins the current double-wrapped wire shape and exposes a flat object', async () => {
    mockFetchOnce({ jsonValue: doubleWrappedFixture });

    const board = await fetchPositionBoard(POSITION_ID);

    expect(board.positionName).toBe('Senior backend engineer');
    expect(board.interviewSteps).toHaveLength(3);
    expect(board.interviewSteps[0].name).toBe('Initial Screening');
  });

  it('sorts interview steps ascending by orderIndex with stable order on ties', async () => {
    mockFetchOnce({
      jsonValue: {
        interviewFlow: {
          positionName: 'Tied steps',
          interviewFlow: {
            id: 1,
            description: null,
            interviewSteps: [
              { id: 30, interviewFlowId: 1, interviewTypeId: 1, name: 'C', orderIndex: 2 },
              { id: 10, interviewFlowId: 1, interviewTypeId: 1, name: 'A', orderIndex: 1 },
              { id: 20, interviewFlowId: 1, interviewTypeId: 1, name: 'B', orderIndex: 2 },
            ],
          },
        },
      },
    });

    const board = await fetchPositionBoard(POSITION_ID);

    expect(board.interviewSteps.map((step) => step.id)).toEqual([10, 30, 20]);
  });

  it('throws an ApiError that isNotFoundError recognises when the GET returns 404', async () => {
    mockFetchOnce({ ok: false, status: 404, textValue: 'Position not found' });

    await expect(fetchPositionBoard(POSITION_ID)).rejects.toBeInstanceOf(ApiError);
    mockFetchOnce({ ok: false, status: 404, textValue: 'Position not found' });
    await expect(fetchPositionBoard(POSITION_ID)).rejects.toMatchObject({ status: 404 });
    let captured: unknown;
    mockFetchOnce({ ok: false, status: 404, textValue: 'Position not found' });
    try {
      await fetchPositionBoard(POSITION_ID);
    } catch (error) {
      captured = error;
    }
    expect(isNotFoundError(captured)).toBe(true);
  });
});

describe('fetchPositionCandidates', () => {
  it('trims whitespace on currentInterviewStep and maps API id → candidateId', async () => {
    mockFetchOnce({
      jsonValue: [
        {
          fullName: 'Jane Smith',
          currentInterviewStep: ' Technical Interview ',
          averageScore: 4,
          id: 7,
          applicationId: 42,
        },
      ],
    });

    const candidates = await fetchPositionCandidates(POSITION_ID);

    expect(candidates).toEqual([
      {
        applicationId: 42,
        candidateId: 7,
        fullName: 'Jane Smith',
        averageScore: 4,
        currentInterviewStep: 'Technical Interview',
      },
    ]);
  });
});

describe('moveCard', () => {
  it('PUTs to /candidates/:candidateId with stringified ids in the body', async () => {
    mockFetchOnce({ ok: true, status: 204 });

    await moveCard({ candidateId: 7, applicationId: 42, destStepId: 3 });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [requestUrl, requestInit] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(String(requestUrl)).toContain('/candidates/7');
    expect(requestInit.method).toBe('PUT');
    expect(JSON.parse(String(requestInit.body))).toEqual({
      applicationId: '42',
      currentInterviewStep: '3',
    });
  });
});

describe('buildStepIdByName', () => {
  const steps = [
    { id: 1, name: 'Initial Screening', orderIndex: 1 },
    { id: 2, name: 'Technical Interview', orderIndex: 2 },
  ];

  it('returns a Map keyed by trimmed step name', () => {
    const map = buildStepIdByName(steps);
    expect(map.get('Initial Screening')).toBe(1);
    expect(map.get('Technical Interview')).toBe(2);
  });

  it('returns undefined for unknown names', () => {
    const map = buildStepIdByName(steps);
    expect(map.get('Unknown Step')).toBeUndefined();
  });
});
