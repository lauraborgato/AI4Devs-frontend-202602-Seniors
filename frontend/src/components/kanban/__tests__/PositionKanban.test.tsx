import React from 'react';
import { render, screen, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { PositionKanban } from '../PositionKanban';
import doubleWrappedFixture from '../../../services/__tests__/fixtures/interviewflow-double-wrapped.json';

const POSITION_ID = 42;
const POSITION_PATH = `/positions/${POSITION_ID}/kanban`;

const candidatesFixture = [
  {
    fullName: 'Jane Smith',
    currentInterviewStep: 'Initial Screening',
    averageScore: 4,
    id: 1,
    applicationId: 100,
  },
  {
    fullName: 'John Doe',
    currentInterviewStep: 'Technical Interview',
    averageScore: 3,
    id: 2,
    applicationId: 200,
  },
];

const fetchMock = global.fetch as jest.Mock;

function buildResponse(overrides: {
  ok?: boolean;
  status?: number;
  jsonValue?: unknown;
  textValue?: string;
}): Response {
  return {
    ok: overrides.ok ?? true,
    status: overrides.status ?? 200,
    json: async () => overrides.jsonValue,
    text: async () => overrides.textValue ?? '',
  } as Response;
}

function mockHappyPath() {
  fetchMock.mockImplementation((input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes('/interviewflow')) {
      return Promise.resolve(buildResponse({ jsonValue: doubleWrappedFixture }));
    }
    if (url.includes('/candidates')) {
      return Promise.resolve(buildResponse({ jsonValue: candidatesFixture }));
    }
    return Promise.reject(new Error(`Unexpected URL ${url}`));
  });
}

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/positions/:id/kanban" element={<PositionKanban />} />
        <Route path="/positions" element={<div>Positions List</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

afterEach(() => {
  fetchMock.mockReset();
});

describe('PositionKanban — initial fetch states', () => {
  it('shows the loading spinner while both GETs are in flight', () => {
    fetchMock.mockImplementation(() => new Promise(() => undefined));

    renderAt(POSITION_PATH);

    expect(screen.getByText('Loading board…')).toBeInTheDocument();
  });

  it('renders the position title, columns, and cards once both GETs resolve', async () => {
    mockHappyPath();

    renderAt(POSITION_PATH);

    await waitFor(() =>
      expect(
        screen.getByRole('heading', { name: 'Senior backend engineer' }),
      ).toBeInTheDocument(),
    );
    expect(screen.getByRole('heading', { name: 'Initial Screening' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Technical Interview' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Manager Interview' })).toBeInTheDocument();
    expect(screen.getByText('Jane Smith')).toBeInTheDocument();
    expect(screen.getByText('John Doe')).toBeInTheDocument();
  });

  it('shows the empty-404 state when the interviewflow GET returns 404', async () => {
    fetchMock.mockImplementation((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/interviewflow')) {
        return Promise.resolve(buildResponse({ ok: false, status: 404, textValue: 'Position not found' }));
      }
      return Promise.resolve(buildResponse({ jsonValue: candidatesFixture }));
    });

    renderAt(POSITION_PATH);

    await waitFor(() =>
      expect(screen.getByText('This position could not be found.')).toBeInTheDocument(),
    );
    expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument();
  });

  it('shows the error state with a Retry button when a GET fails non-404, and retrying re-fetches', async () => {
    let attempts = 0;
    fetchMock.mockImplementation((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/interviewflow')) {
        attempts += 1;
        if (attempts === 1) {
          return Promise.resolve(buildResponse({ ok: false, status: 500 }));
        }
        return Promise.resolve(buildResponse({ jsonValue: doubleWrappedFixture }));
      }
      return Promise.resolve(buildResponse({ jsonValue: candidatesFixture }));
    });

    renderAt(POSITION_PATH);

    const retryButton = await screen.findByRole('button', { name: 'Retry' });
    await act(async () => {
      await userEvent.click(retryButton);
    });
    await waitFor(() =>
      expect(
        screen.getByRole('heading', { name: 'Senior backend engineer' }),
      ).toBeInTheDocument(),
    );
  });
});

describe('PositionKanban — header & navigation', () => {
  it('renders the back-arrow link with the documented aria-label', async () => {
    mockHappyPath();

    renderAt(POSITION_PATH);

    const backLink = await screen.findByRole('link', { name: 'Back to positions' });
    expect(backLink).toHaveAttribute('href', '/positions');
  });
});

describe('PositionKanban — invalid route param', () => {
  it('shows the error state when the route param is not a positive integer', async () => {
    renderAt('/positions/abc/kanban');

    await waitFor(() =>
      expect(screen.getByText('Invalid position id.')).toBeInTheDocument(),
    );
  });
});
