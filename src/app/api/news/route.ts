import { NextResponse } from "next/server";

const DEFAULT_PAGE_SIZE = 6;
const MAX_PAGE_SIZE = 100;

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const requestedPage = Number(requestUrl.searchParams.get("page")) || 1;
  const requestedPageSize =
    Number(requestUrl.searchParams.get("pageSize")) || DEFAULT_PAGE_SIZE;
  const page = Math.max(1, Math.floor(requestedPage));
  const pageSize = Math.min(MAX_PAGE_SIZE, Math.max(1, Math.floor(requestedPageSize)));
  const apiKey = process.env.NEWS_API_KEY;

  if (!apiKey) {
    return NextResponse.json(
      { status: "error", message: "NEWS_API_KEY .env.local mein set nahi hai." },
      { status: 500 },
    );
  }

  const newsUrl = new URL("https://newsapi.org/v2/top-headlines");
  newsUrl.searchParams.set("country", "us");
  newsUrl.searchParams.set("page", String(page));
  newsUrl.searchParams.set("pageSize", String(pageSize));
  newsUrl.searchParams.set("apiKey", apiKey);

  try {
    const response = await fetch(newsUrl, { cache: "no-store" });
    const data = await response.json();
    return NextResponse.json(data, { status: response.status });
  } catch {
    return NextResponse.json(
      { status: "error", message: "News API se connect nahi ho saka." },
      { status: 502 },
    );
  }
}
