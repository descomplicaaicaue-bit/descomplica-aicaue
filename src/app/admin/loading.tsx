export default function AdminLoading() {
  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">
      <section className="mx-auto w-full max-w-7xl animate-pulse">
        <div className="h-10 w-52 rounded bg-slate-200" />
        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div className="h-32 rounded-md border border-slate-200 bg-white" key={index} />
          ))}
        </div>
        <div className="mt-6 h-96 rounded-md border border-slate-200 bg-white" />
      </section>
    </main>
  );
}
