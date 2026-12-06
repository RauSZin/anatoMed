/**
 * Adaptador do algoritmo FSRS (design §3).
 *
 * TODA a dependência de `ts-fsrs` fica confinada neste arquivo. O resto do app
 * usa apenas os tipos de domínio (ReviewState, Rating) e as funções abaixo.
 * Se a assinatura exata da lib divergir ao instalar, o ajuste é só aqui.
 *
 * Alvo: ts-fsrs v6 (API DefaultScheduler, FSRS-7). Datas no domínio são ISO
 * 8601 (string); aqui convertemos de/para Date e para o `Card` da lib.
 *
 * ⚠️ Verificar contra a lib instalada: este módulo assume a forma pública do
 * ts-fsrs v6 (createEmptyCard(date), DefaultScheduler().next(card, now, grade),
 * enum Rating/State). Rode o typecheck com as deps instaladas e ajuste se
 * necessário.
 */
import {
  createEmptyCard,
  DefaultScheduler,
  Rating,
  type Card,
  type Grade,
} from 'ts-fsrs';
import type { CardState, ReviewState } from '@/types/domain';

/** Nota que o usuário dá ao revisar um card (design §3). */
export type ReviewRating = 'again' | 'hard' | 'good' | 'easy';

const RATING_MAP: Record<ReviewRating, Grade> = {
  again: Rating.Again,
  hard: Rating.Hard,
  good: Rating.Good,
  easy: Rating.Easy,
};

/** Converte o Card da lib (datas Date) para o nosso ReviewState (datas ISO). */
function cardToReviewState(
  card: Card,
  base: Pick<ReviewState, 'id' | 'structureId' | 'imageId'>,
): ReviewState {
  return {
    id: base.id,
    structureId: base.structureId,
    imageId: base.imageId,
    due: card.due.toISOString(),
    stability: card.stability,
    difficulty: card.difficulty,
    reps: card.reps,
    lapses: card.lapses,
    state: card.state as CardState,
    lastReview: card.last_review
      ? card.last_review.toISOString()
      : undefined,
  };
}

/** Converte o nosso ReviewState de volta para o Card da lib. */
function reviewStateToCard(state: ReviewState): Card {
  return {
    due: new Date(state.due),
    stability: state.stability,
    difficulty: state.difficulty,
    // Campos de recência: a lib recalcula a partir de last_review/now; mantemos
    // os contadores persistidos.
    elapsed_days: 0,
    scheduled_days: 0,
    reps: state.reps,
    lapses: state.lapses,
    state: state.state,
    last_review: state.lastReview ? new Date(state.lastReview) : undefined,
  } as Card;
}

/**
 * Cria o estado inicial de SRS de um flashcard novo (ainda não agendado).
 * O card nasce "due agora", pronto para a primeira revisão.
 */
export function createInitialReviewState(args: {
  id: string;
  structureId: string;
  imageId?: string;
  now?: Date;
}): ReviewState {
  const now = args.now ?? new Date();
  const card = createEmptyCard(now);
  return cardToReviewState(card, {
    id: args.id,
    structureId: args.structureId,
    imageId: args.imageId,
  });
}

/**
 * Aplica uma nota a um ReviewState e retorna o novo estado agendado.
 * Núcleo do loop de revisão (design §3).
 */
export function applyRating(
  state: ReviewState,
  rating: ReviewRating,
  now: Date = new Date(),
): ReviewState {
  const scheduler = new DefaultScheduler();
  const card = reviewStateToCard(state);
  const result = scheduler.next(card, now, RATING_MAP[rating]);
  return cardToReviewState(result.card, {
    id: state.id,
    structureId: state.structureId,
    imageId: state.imageId,
  });
}
