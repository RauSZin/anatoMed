/**
 * Interfaces de repositório (design §1).
 *
 * A UI depende apenas destes contratos. A implementação muda entre a fase web
 * (IndexedDB) e a fase desktop (SQLite via Tauri), mas a interface é estável.
 */
import type {
  Block,
  Condition,
  ReviewState,
  Source,
  Structure,
  StructureImage,
} from '@/types/domain';

/** Conjunto de dados de conteúdo já traduzido para o modelo de domínio. */
export interface ContentUpsert {
  blocks: Block[];
  structures: Structure[];
  images: StructureImage[];
  sources: Source[];
  conditions: Condition[];
  /** Vínculos estrutura↔síndrome. */
  links: { structureId: string; conditionId: string }[];
}

/**
 * Acesso ao conteúdo (blocos, estruturas, imagens, síndromes, fontes).
 * Operações de leitura para a UI e de upsert para o importador.
 */
export interface ContentRepository {
  listBlocks(): Promise<Block[]>;
  listStructures(blockId: string): Promise<Structure[]>;
  getStructure(structureId: string): Promise<Structure | undefined>;
  listImages(structureId: string): Promise<StructureImage[]>;
  listConditionsForStructure(structureId: string): Promise<Condition[]>;
  getCondition(conditionId: string): Promise<Condition | undefined>;
  getSource(sourceId: string): Promise<Source | undefined>;

  /**
   * Aplica conteúdo de forma incremental (upsert por id).
   * NUNCA remove ReviewState — isso é responsabilidade exclusiva da camada de
   * review e não é tocado por este método (design §4.3, R5.3).
   */
  upsertContent(content: ContentUpsert): Promise<void>;
}

/** Acesso ao estado de SRS dos flashcards. */
export interface ReviewRepository {
  getByStructure(structureId: string): Promise<ReviewState | undefined>;
  listDue(blockId: string, now: Date): Promise<ReviewState[]>;
  /** Estruturas do bloco ainda sem ReviewState (cards novos). */
  listNew(blockId: string): Promise<Structure[]>;
  save(state: ReviewState): Promise<void>;
  countDue(blockId: string, now: Date): Promise<number>;
}
