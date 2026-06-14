export default function Loading() {
  return (
    <main className="min-h-screen bg-slate-50 px-6 py-10">
      <section className="mx-auto w-full max-w-6xl animate-pulse">
        <div className="h-5 w-48 rounded bg-slate-200" />
        <div className="mt-6 h-14 max-w-3xl rounded bg-slate-200" />
        <div className="mt-5 h-6 max-w-2xl rounded bg-slate-200" />
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div className="h-48 rounded-md border border-slate-200 bg-white" key={index} />
          ))}
        </div>
      </section>
    </main>
  );
}
