import Link from "next/link";
import { readingSteps } from "@/lib/education/lessons";
export function ReadingGuide({ page }: { page: keyof typeof readingSteps }) {
  return <details className="border-y border-slate-200 py-3 text-sm">
    <summary className="w-fit cursor-pointer font-medium text-teal-800">How to read this page</summary>
    <ol className="mt-3 list-decimal space-y-2 pl-5">{readingSteps[page].map(step => <li key={step}>{step}</li>)}</ol>
    <Link className="mt-3 inline-block text-teal-800 underline" href="/learn#reading">Learn how the metrics work together</Link>
  </details>;
}
