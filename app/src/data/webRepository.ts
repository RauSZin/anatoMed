/**
 * Implementação web dos repositórios (fase de desenvolvimento), sobre IndexedDB.
 *
 * Respeita o contrato de repository.ts. A UI não sabe que isto é IndexedDB;
 * na fase desktop (Tauri) outra implementação do mesmo contrato usará SQLite.
 */
import type {
  ContentRepository,
  ContentUpsert,
  ReviewRepository,
} from '@/data/repository';
import {
  STORES,
  getAll,
  getAllByIndex,
  getByKey,
  withTx,
} from '@/data/idb';
import type {
  Block,
  Condition,
  ReviewState,
  Source,
  Structure,
  StructureImage,
  StructureCondition,
} from '@/types/domain';

function byOrder<T extends { order: number }>(a: T, b: T): number {
  return a.order - b.order;
}

export class WebContentRepository implements ContentRepository {
  async listBlocks(): Promise<Block[]> {
    const blocks = await getAll<Block>(STORES.blocks);
    return blocks.sort(byOrder);
  }

  async listStructures(blockId: string): Promise<Structure[]> {
    const structures = await getAllByIndex<Structure>(
      STORES.structures,
      'byBlock',
      blockId,
    );
    return structures.sort(byOrder);
  }

  async getStructure(structureId: string): Promise<Structure | undefined> {
    return getByKey<Structure>(STORES.structures, structureId);
  }

  async listImages(structureId: string): Promise<StructureImage[]> {
    const images = await getAllByIndex<StructureImage>(
      STORES.images,
      'byStructure',
      structureId,
    );
    return images.sort(byOrder);
  }

  async listConditionsForStructure(
    structureId: string,
  ): Promise<Condition[]> {
    const links = await getAllByIndex<StructureCondition>(
      STORES.links,
      'byStructure',
      structureId,
    );
    const conditions = await Promise.all(
      links.map((l) => getByKey<Condition>(STORES.conditions, l.conditionId)),
    );
    return conditions.filter((c): c is Condition => c !== undefined);
  }

  async getCondition(conditionId: string): Promise<Condition | undefined> {
    return getByKey<Condition>(STORES.conditions, conditionId);
  }

  async getSource(sourceId: string): Promise<Source | undefined> {
    return getByKey<Source>(STORES.sources, sourceId);
  }

  /**
   * Upsert incremental por id. Não toca no store de ReviewState (R5.3).
   * Tudo numa única transação readwrite para atomicidade.
   */
  async upsertContent(content: ContentUpsert): Promise<void> {
    await withTx(
      [
        STORES.blocks,
        STORES.structures,
        STORES.images,
        STORES.sources,
        STORES.conditions,
        STORES.links,
      ],
      'readwrite',
      (tx) => {
        for (const b of content.blocks) tx.objectStore(STORES.blocks).put(b);
        for (const s of content.structures)
          tx.objectStore(STORES.structures).put(s);
        for (const img of content.images)
          tx.objectStore(STORES.images).put(img);
        for (const src of content.sources)
          tx.objectStore(STORES.sources).put(src);
        for (const c of content.conditions)
          tx.objectStore(STORES.conditions).put(c);
        for (const link of content.links)
          tx.objectStore(STORES.links).put(link);
      },
    );
  }
}

export class WebReviewRepository implements ReviewRepository {
  async getByStructure(
    structureId: string,
  ): Promise<ReviewState | undefined> {
    const states = await getAllByIndex<ReviewState>(
      STORES.reviews,
      'byStructure',
      structureId,
    );
    return states[0];
  }

  async listDue(blockId: string, now: Date): Promise<ReviewState[]> {
    const structures = await getAllByIndex<Structure>(
      STORES.structures,
      'byBlock',
      blockId,
    );
    const structureIds = new Set(structures.map((s) => s.id));
    const all = await getAll<ReviewState>(STORES.reviews);
    const nowIso = now.toISOString();
    return all.filter(
      (r) => structureIds.has(r.structureId) && r.due <= nowIso,
    );
  }

  async listNew(blockId: string): Promise<Structure[]> {
    const structures = await getAllByIndex<Structure>(
      STORES.structures,
      'byBlock',
      blockId,
    );
    const reviews = await getAll<ReviewState>(STORES.reviews);
    const withState = new Set(reviews.map((r) => r.structureId));
    return structures.filter((s) => !withState.has(s.id)).sort(byOrder);
  }

  async save(state: ReviewState): Promise<void> {
    await withTx([STORES.reviews], 'readwrite', (tx) => {
      tx.objectStore(STORES.reviews).put(state);
    });
  }

  async countDue(blockId: string, now: Date): Promise<number> {
    const due = await this.listDue(blockId, now);
    return due.length;
  }
}
