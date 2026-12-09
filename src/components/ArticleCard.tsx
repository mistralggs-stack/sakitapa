import Link from "next/link";
import type { Article } from "@/content/types";
import { getTopic } from "@/content/topics";
import { getDictionary } from "@/i18n/dictionaries";
import { formatDate } from "@/lib/site";

export function ArticleCard({ article }: { article: Article }) {
  const topic = getTopic(article.topic);
  const d = getDictionary(article.locale);
  return (
    <Link
      href={`/${article.locale}/articles/${article.slug}`}
      className="block rounded-lg border border-slate-200 bg-white p-5 transition hover:border-teal-500 hover:shadow-sm"
    >
      {topic && <p className="text-xs font-semibold uppercase tracking-wide text-teal-700">{topic.name[article.locale]}</p>}
      <h3 className="mt-1 text-lg font-semibold text-slate-900">{article.title}</h3>
      <p className="mt-2 line-clamp-3 text-sm text-slate-600">{article.summary}</p>
      <p className="mt-3 text-xs text-slate-500">{d.article.updated} {formatDate(article.updatedAt, article.locale)}</p>
    </Link>
  );
}
