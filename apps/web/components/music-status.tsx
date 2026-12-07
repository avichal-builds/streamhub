export function MusicProblem({ retry }: { retry: () => unknown }) {
  return (
    <div role="alert">
      <p className="text-lg">Music can’t be loaded right now.</p>
      <button
        type="button"
        onClick={() => void retry()}
        className="mt-4 h-11 rounded-full bg-raised px-5 font-semibold hover:bg-lifted"
      >
        Try again
      </button>
    </div>
  );
}

export function TrackListLoading() {
  return (
    <div aria-busy="true" aria-label="Loading songs" className="space-y-4 py-2">
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="flex items-center gap-3.5">
          <div className="size-12 rounded bg-raised" />
          <div className="h-4 w-2/5 rounded bg-raised" />
        </div>
      ))}
    </div>
  );
}
