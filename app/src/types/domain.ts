/**
 * Tipos de domínio do anatoMed (design §2 — Modelo de dados).
 *
 * Estes tipos representam o modelo persistido na camada de repositório.
 * São independentes da implementação (web/IndexedDB ou desktop/SQLite) e da
 * biblioteca de SRS.
 */

/** Tipo de fonte bibliográfica (design §2). */
export type SourceType =
  | 'diretriz'
  | 'protocolo'
  | 'roteiro'
  | 'manual'
  | 'atlas';

/** Bloco: agrupamento de estudo por aparelho/sistema ou disciplina. */
export interface Block {
  id: string;
  name: string;
  order: number;
}

/** Estrutura/peça anatômica. Hierárquica via parentId. */
export interface Structure {
  id: string;
  blockId: string;
  parentId?: string;
  name: string;
  latinName?: string;
  order: number;
}

/** Imagem associada a uma estrutura. */
export interface StructureImage {
  id: string;
  structureId: string;
  /** Caminho/chave do arquivo de imagem (relativo ao conteúdo importado). */
  fileRef: string;
  caption?: string;
  order: number;
}

/** Fonte/referência bibliográfica (opcionalmente ligada a uma síndrome). */
export interface Source {
  id: string;
  name: string;
  type: SourceType;
  reference?: string;
}

/** Síndrome/condição clínica — página única de conteúdo (markdown). */
export interface Condition {
  id: string;
  name: string;
  contentMarkdown: string;
  sourceId?: string;
}

/** Vínculo N:N entre estrutura e síndrome. */
export interface StructureCondition {
  structureId: string;
  conditionId: string;
}

/**
 * Estado de um card no agendamento FSRS.
 * Valores alinhados ao enum State do ts-fsrs:
 * 0=New, 1=Learning, 2=Review, 3=Relearning.
 */
export type CardState = 0 | 1 | 2 | 3;

/**
 * Estado de SRS por flashcard (design §2 — ReviewState).
 *
 * No MVP há 1 card por estrutura; imageId é opcional e previsto para evoluir
 * a "um card por imagem" sem migração destrutiva.
 *
 * Datas são armazenadas como ISO 8601 (string) para persistência estável
 * entre IndexedDB e SQLite.
 */
export interface ReviewState {
  id: string;
  structureId: string;
  imageId?: string;
  /** Próxima revisão (ISO 8601). */
  due: string;
  stability: number;
  difficulty: number;
  reps: number;
  lapses: number;
  state: CardState;
  /** Última revisão (ISO 8601), ausente enquanto o card é novo. */
  lastReview?: string;
}
