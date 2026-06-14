export default function LibraryLoading() {
  return (
    <main className="min-h-screen bg-slate-50 px-6 py-10">
      <section className="mx-auto w-full max-w-6xl animate-pulse">
        <div className="h-10 w-64 rounded bg-slate-200" />
        <div className="mt-8 h-32 rounded-md border border-slate-200 bg-white" />
        <div className="mt-10 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 9 }).map((_, index) => (
            <div className="h-64 rounded-md border border-slate-200 bg-white" key={index} />
          ))}
        </div>
      </section>
    </main>
  );
}
