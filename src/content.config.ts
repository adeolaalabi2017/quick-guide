import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const diagramSchema = z.object({
  type: z.enum(['svg', 'webp']),
  src: z.string().optional(),
  svgInline: z.string().optional(),
  alt: z.string(),
  caption: z.string().optional(),
}).optional();

const flashcardSchema = z.object({
  id: z.string(),
  front: z.string(),
  back: z.string(),
  hint: z.string().optional(),
  tag: z.string(),
  diagram: diagramSchema,
});

const questionSchema = z.object({
  id: z.string(),
  prompt: z.string(),
  options: z.array(z.string()).length(4),
  correctIndex: z.number().int().min(0).max(3),
  explanation: z.string(),
  diagram: diagramSchema,
});

const topics = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/topics' }),
  schema: z.object({
    grade: z.enum(['year-4', 'year-5', 'year-6']),
    subject: z.enum([
      'mathematics',
      'basic-science',
      'english-studies',
      'national-values',
      'quantitative-aptitude',
      'verbal-aptitude',
    ]),
    paper: z.enum(['paper-1', 'paper-2']),
    term: z.enum(['term-1', 'term-2', 'term-3']),
    title: z.string(),
    slug: z.string(),
    revisionSummary: z.string(),
    flashcards: z.array(flashcardSchema).min(1),
    questions: z.array(questionSchema).min(1),
  }),
});

export const collections = { topics };
