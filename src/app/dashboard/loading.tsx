/** Shown the moment a page in the panel is tapped, while its numbers are added up. */
export default function Loading() {
  return (
    <div aria-hidden className="space-y-8">
      <div className="space-y-3">
        <span className="skeleton block h-11 w-56 rounded-lg" />
        <span className="skeleton block h-5 w-40 rounded-md" />
      </div>
      <span className="skeleton block h-40 rounded-[22px] md:rounded-2xl" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className="skeleton block h-32 rounded-[20px]" />
        ))}
      </div>
      <span className="skeleton block h-72 rounded-[22px] md:rounded-2xl" />
    </div>
  );
}
