// Two fake animated bubbles shown while the session history is loading.

export default function SkeletonBubble() {
  return (
    <>
      {/* User bubble — right-aligned, short, violet tint */}
      <div className="flex justify-end">
        <div className="h-9 w-44 animate-pulse rounded-2xl rounded-br-sm bg-indigo-100 dark:bg-indigo-900/30" />
      </div>

      {/* Assistant bubble — left-aligned, two lines, gray */}
      <div className="flex items-start gap-2.5">
        <div className="mt-0.5 h-7 w-7 shrink-0 animate-pulse rounded-full bg-gray-200 dark:bg-gray-700" />
        <div className="flex flex-col gap-2">
          <div className="h-3.5 w-56 animate-pulse rounded bg-gray-200 dark:bg-gray-700" />
          <div className="h-3.5 w-44 animate-pulse rounded bg-gray-200 dark:bg-gray-700" />
        </div>
      </div>
    </>
  );
}
