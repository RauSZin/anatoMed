/**
 * Ponto de acesso à camada de dados.
 *
 * A UI importa daqui e recebe instâncias que satisfazem os contratos
 * ContentRepository / ReviewRepository. Na fase desktop basta trocar as
 * fábricas por implementações Tauri/SQLite — a UI não muda.
 */
import type { ContentRepository, ReviewRepository } from '@/data/repository';
import {
  WebContentRepository,
  WebReviewRepository,
} from '@/data/webRepository';

let contentRepo: ContentRepository | undefined;
let reviewRepo: ReviewRepository | undefined;

export function getContentRepository(): ContentRepository {
  if (!contentRepo) contentRepo = new WebContentRepository();
  return contentRepo;
}

export function getReviewRepository(): ReviewRepository {
  if (!reviewRepo) reviewRepo = new WebReviewRepository();
  return reviewRepo;
}

export type {
  ContentRepository,
  ReviewRepository,
  ContentUpsert,
} from '@/data/repository';
