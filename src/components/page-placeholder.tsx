type PagePlaceholderProps = {
  title: string;
  description: string;
  heading: string;
  message: string;
};

export function PagePlaceholder({ title, description, heading, message }: PagePlaceholderProps) {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-950">{title}</h1>
        <p className="mt-3 max-w-2xl leading-7 text-slate-600">{description}</p>
      </div>
      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-10">
        <span className="inline-flex rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
          Coming soon
        </span>
        <h2 className="mt-6 text-xl font-semibold tracking-tight text-slate-900">{heading}</h2>
        <p className="mt-3 max-w-xl leading-7 text-slate-600">{message}</p>
      </section>
    </div>
  );
}
