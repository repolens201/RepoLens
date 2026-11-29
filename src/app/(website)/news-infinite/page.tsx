"use client";

import { useEffect, useRef, useState } from "react";
import InfiniteScroll from "react-infinite-scroll-component";
import type { Article, NewsResponse } from "@/types/news";

const PAGE_SIZE = 6;

export default function NewsInfinitePage() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [page, setPage] = useState(1);
  const [totalResults, setTotalResults] = useState(0);
  const [error, setError] = useState("");
  const [loadingFirstPage, setLoadingFirstPage] = useState(true);
  const loadingMoreRef = useRef(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadFirstPage() {
      setLoadingFirstPage(true);
      setError("");

      try {
        const response = await fetch(
          `/api/news?page=1&pageSize=${PAGE_SIZE}`,
          { signal: controller.signal },
        );
        const data = (await response.json()) as NewsResponse;

        if (!response.ok || data.status !== "ok") {
          throw new Error(data.message ?? data.code ?? "News load nahi ho saki.");
        }

        // Replace the initial page, so React Strict Mode cannot duplicate it.
        setArticles(data.articles ?? []);
        setTotalResults(data.totalResults ?? 0);
        setPage(1);
      } catch (loadError) {
        if (loadError instanceof Error && loadError.name === "AbortError") return;
        setError(loadError instanceof Error ? loadError.message : "Kuch ghalat ho gaya.");
      } finally {
        if (!controller.signal.aborted) setLoadingFirstPage(false);
      }
    }

    void loadFirstPage();
    return () => controller.abort();
  }, []);

  async function loadMore() {
    if (loadingMoreRef.current || articles.length >= totalResults) return;
    loadingMoreRef.current = true;
    setError("");
    const nextPage = page + 1;

    try {
      const response = await fetch(
        `/api/news?page=${nextPage}&pageSize=${PAGE_SIZE}`,
      );
      const data = (await response.json()) as NewsResponse;

      if (!response.ok || data.status !== "ok") {
        throw new Error(data.message ?? data.code ?? "Mazeed news load nahi ho saki.");
      }

      setArticles((currentArticles) => currentArticles.concat(data.articles ?? []));
      setTotalResults(data.totalResults ?? totalResults);
      setPage(nextPage);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Kuch ghalat ho gaya.");
    } finally {
      loadingMoreRef.current = false;
    }
  }

  return (
    <main className="space-y-6 p-6">
      <header>
        <p className="text-sm font-medium uppercase tracking-[0.18em] text-slate-500">United States</p>
        <h1 className="mt-1 text-3xl font-semibold text-slate-950">Top Headlines</h1>
        <p className="mt-2 text-slate-600">Scroll down to load more news.</p>
      </header>

      {error && <p role="alert" className="rounded-lg border border-red-300 bg-red-50 p-4 text-red-800">{error}</p>}
      {loadingFirstPage ? (
        <p role="status" className="py-4 text-center text-slate-600">Loading headlines…</p>
      ) : (
        <InfiniteScroll
          dataLength={articles.length}
          next={loadMore}
          hasMore={articles.length < totalResults}
          loader={<p className="py-4 text-center text-slate-600">Loading more headlines…</p>}
          endMessage={error ? null : <p className="py-4 text-center text-slate-500">No more articles</p>}
          style={{ overflow: "hidden" }}
        >
          <div className="grid gap-4 md:grid-cols-2">
            {articles.map((article, index) => (
              <article key={`${article.url}-${index}`} className="overflow-hidden rounded-xl border border-slate-200 bg-white">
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
        </InfiniteScroll>
      )}
    </main>
  );
}
