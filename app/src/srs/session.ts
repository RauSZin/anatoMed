/**
 * Montagem da sessão de estudo (design §3, R2).
 *
 * Uma sessão de um bloco = cards vencidos (due <= agora) + cards novos
 * (estruturas sem ReviewState ainda), embaralhados. Cada item carrega a
 * estrutura, suas imagens e o ReviewState (criado sob demanda para os novos).
 */
import type { ContentRepository, ReviewRepository } from '@/data/repository';
import { createInitialReviewState } from '@/srs/fsrs';
import type { ReviewState, Structure, StructureImage } from '@/types/domain';

/** Um item (card) da fila de estudo. */
export interface StudyItem {
  structure: Structure;
  images: StructureImage[];
  review: ReviewState;
  /** true se o card foi criado agora (estrutura ainda sem agendamento). */
  isNew: boolean;
}

/** Embaralhamento Fisher–Yates (não muta o array original). */
function shuffle<T>(items: T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function reviewStateId(structureId: string): string {
  return `review::${structureId}`;
}

/**
 * Monta a fila de estudo de um bloco.
 *
 * Inclui TODAS as peças do roteiro (R2.5): as vencidas pelo agendamento e as
 * novas (sem estado), independentemente de terem síndromes associadas.
 * Não persiste os ReviewState dos cards novos aqui — isso acontece quando o
 * usuário avalia o card (a sessão apenas os materializa em memória).
 */
export async function buildStudySession(
  content: ContentRepository,
  review: ReviewRepository,
  blockId: string,
  now: Date = new Date(),
): Promise<StudyItem[]> {
  const dueStates = await review.listDue(blockId, now);
  const newStructures = await review.listNew(blockId);

  const items: StudyItem[] = [];

  // Cards vencidos: resolvem a estrutura e as imagens a partir do estado.
  for (const state of dueStates) {
    const structure = await content.getStructure(state.structureId);
    if (!structure) continue; // estado órfão (conteúdo removido): ignora
    const images = await content.listImages(structure.id);
    items.push({ structure, images, review: state, isNew: false });
  }

  // Cards novos: criam um ReviewState inicial (due = agora) em memória.
  for (const structure of newStructures) {
    const images = await content.listImages(structure.id);
    const review = createInitialReviewState({
      id: reviewStateId(structure.id),
      structureId: structure.id,
      now,
    });
    items.push({ structure, images, review, isNew: true });
  }

  return shuffle(items);
}

export { reviewStateId };
