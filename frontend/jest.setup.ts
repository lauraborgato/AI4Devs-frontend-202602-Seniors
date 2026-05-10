import '@testing-library/jest-dom';

// jsdom (shipped by react-scripts 5) does not provide a global `fetch`. Define
// one so tests can `jest.spyOn(global, 'fetch')`. The default implementation
// rejects so a missing per-test mock fails loudly rather than hanging.
if (typeof globalThis.fetch === 'undefined') {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (globalThis as any).fetch = jest.fn(() =>
    Promise.reject(new Error('global.fetch was not mocked in this test')),
  );
}
