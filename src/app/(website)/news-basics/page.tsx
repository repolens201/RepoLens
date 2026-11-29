"use client";

import { useEffect, useState } from "react";
import type { Article, NewsResponse } from "@/types/news";

const PAGE_SIZE = 6;

export default function NewsBasicsPage() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [page, setPage] = useState(1);
  const [totalResults, setTotalResults] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const totalPages = Math.ceil(totalResults / PAGE_SIZE);

  useEffect(() => {
    const controller = new AbortController();

    async function loadNews() {
      setLoading(true);
      setError("");

      try {
        const response = await fetch(
          `/api/news?page=${page}&pageSize=${PAGE_SIZE}`,
          { signal: controller.signal },
        );
        const data = (await response.json()) as NewsResponse;

        if (!response.ok || data.status !== "ok") {
          throw new Error(data.message ?? data.code ?? "News load nahi ho saki.");
        }

        setArticles(data.articles ?? []);
        setTotalResults(data.totalResults ?? 0);
      } catch (loadError) {
        if (loadError instanceof Error && loadError.name === "AbortError") return;
        setError(loadError instanceof Error ? loadError.message : "Kuch ghalat ho gaya.");
        setArticles([]);
        setTotalResults(0);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadNews();
    return () => controller.abort();
  }, [page]);

  return (
    <main className="space-y-6 p-6">
      <header>
        <p className="text-sm font-medium uppercase tracking-[0.18em] text-slate-500">United States</p>
        <h1 className="mt-1 text-3xl font-semibold text-slate-950">Top Headlines</h1>
        <p className="mt-2 text-slate-600">Total results: {totalResults}</p>
      </header>

      {error && <p role="alert" className="rounded-lg border border-red-300 bg-red-50 p-4 text-red-800">{error}</p>}
      {loading && <p role="status" className="text-slate-600">Loading headlines…</p>}

      {!loading && !error && articles.length === 0 && (
        <p className="rounded-lg border border-slate-200 bg-white p-4 text-slate-600">Is page ke liye koi headline nahi mili.</p>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {articles.map((article) => (
          <article key={article.url} className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            {article.urlToImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={article.urlToImage} alt={article.title} className="h-48 w-full object-cover" />
            ) : (
              <div className="flex h-48 items-center justify-center bg-slate-100 text-slate-500">No image</div>
            )}
            <div className="space-y-3 p-5">
              <p className="text-sm text-slate-500">{article.source.name} · By {article.author ?? "Unknown"}</p>
              <h2 className="text-lg font-semibold text-slate-950">{article.title}</h2>
              {article.description && <p className="text-sm leading-6 text-slate-600">{article.description}</p>}
              <p className="text-xs text-slate-500">{new Date(article.publishedAt).toLocaleDateString()}</p>
              <a href={article.url} target="_blank" rel="noopener noreferrer" className="inline-block text-sm font-medium text-teal-700 underline">
                Read more
              </a>
            </div>
          </article>
        ))}
      </div>

      <nav aria-label="News pagination" className="flex items-center gap-4 pt-2">
        <button
          type="button"
          disabled={page <= 1 || loading}
          onClick={() => setPage((currentPage) => currentPage - 1)}
          className="rounded-md border border-slate-300 px-4 py-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Previous
        </button>
        <span aria-live="polite">Page {page} of {totalPages || 1}</span>
        <button
          type="button"
          disabled={page >= totalPages || loading || totalPages === 0}
          onClick={() => setPage((currentPage) => currentPage + 1)}
          className="rounded-md border border-slate-300 px-4 py-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Next
        </button>
      </nav>
    </main>
  );
}
