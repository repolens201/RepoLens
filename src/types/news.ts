export interface Article {
  source: { id: string | null; name: string };
  author: string | null;
  title: string;
  description: string | null;
  url: string;
  urlToImage: string | null;
  publishedAt: string;
}

export interface NewsResponse {
  status: string;
  totalResults: number;
  articles: Article[];
  message?: string;
  code?: string;
}
