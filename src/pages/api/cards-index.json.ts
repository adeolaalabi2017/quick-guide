import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';

export const GET: APIRoute = async () => {
  const allTopics = await getCollection('topics');
  const allCards = allTopics.flatMap((t) => {
    const topicKey = `${t.data.grade}/${t.data.subject}/${t.data.slug}`;
    return t.data.flashcards.map((c) => ({ ...c, topicKey }));
  });

  return new Response(JSON.stringify(allCards), {
    headers: { 'Content-Type': 'application/json' },
  });
};
