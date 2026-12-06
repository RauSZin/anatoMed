/**
 * Importador: valida o JSON (Zod) e traduz para o modelo de domínio
 * (ContentUpsert), checando integridade referencial antes de persistir.
 *
 * design §4.3 / R5: validar antes de aplicar; recusar com erros legíveis;
 * upsert incremental por id; nunca apagar ReviewState.
 */
import { z } from 'zod';
import { importFileSchema, type ImportFile } from '@/import/schema';
import type { ContentUpsert } from '@/data/repository';
import type {
  Block,
  Condition,
  Source,
  Structure,
  StructureImage,
} from '@/types/domain';

export class ImportValidationError extends Error {
  /** Mensagens legíveis, uma por problema encontrado. */
  readonly issues: string[];
  constructor(issues: string[]) {
    super(`Importação inválida:\n- ${issues.join('\n- ')}`);
    this.name = 'ImportValidationError';
    this.issues = issues;
  }
}

/** Formata os erros do Zod em mensagens legíveis com o caminho do campo. */
function formatZodIssues(error: z.ZodError): string[] {
  return error.issues.map((issue) => {
    const path = issue.path.length > 0 ? issue.path.join('.') : '(raiz)';
    return `${path}: ${issue.message}`;
  });
}

/**
 * Gera um id determinístico para a imagem a partir do id da estrutura e do
 * caminho do arquivo. Determinístico => reimportação faz upsert, não duplica.
 */
function imageId(structureId: string, fileRef: string): string {
  return `${structureId}::${fileRef}`;
}

/**
 * Valida referências cruzadas que o Zod sozinho não cobre:
 * - structure.block aponta para um bloco existente;
 * - structure.parent (se houver) aponta para uma estrutura existente;
 * - condition.source (se houver) aponta para uma fonte existente;
 * - structure.conditions referenciam síndromes existentes.
 */
function checkReferences(file: ImportFile): string[] {
  const issues: string[] = [];
  const blockIds = new Set(file.blocks.map((b) => b.id));
  const structureIds = new Set(file.structures.map((s) => s.id));
  const sourceIds = new Set((file.sources ?? []).map((s) => s.id));
  const conditionIds = new Set((file.conditions ?? []).map((c) => c.id));

  for (const s of file.structures) {
    if (!blockIds.has(s.block)) {
      issues.push(
        `structure "${s.id}": bloco "${s.block}" não existe em blocks[]`,
      );
    }
    if (s.parent !== undefined && !structureIds.has(s.parent)) {
      issues.push(
        `structure "${s.id}": parent "${s.parent}" não existe em structures[]`,
      );
    }
    if (s.parent === s.id) {
      issues.push(`structure "${s.id}": não pode ser pai de si mesma`);
    }
    for (const cid of s.conditions ?? []) {
      if (!conditionIds.has(cid)) {
        issues.push(
          `structure "${s.id}": condition "${cid}" não existe em conditions[]`,
        );
      }
    }
  }

  for (const c of file.conditions ?? []) {
    if (c.source !== undefined && !sourceIds.has(c.source)) {
      issues.push(
        `condition "${c.id}": source "${c.source}" não existe em sources[]`,
      );
    }
  }

  return issues;
}

/** Traduz o arquivo validado para o modelo de domínio. */
function toContentUpsert(file: ImportFile): ContentUpsert {
  const blocks: Block[] = file.blocks.map((b) => ({
    id: b.id,
    name: b.name,
    order: b.order,
  }));

  const sources: Source[] = (file.sources ?? []).map((s) => ({
    id: s.id,
    name: s.name,
    type: s.type,
    reference: s.reference,
  }));

  const conditions: Condition[] = (file.conditions ?? []).map((c) => ({
    id: c.id,
    name: c.name,
    contentMarkdown: c.content_markdown,
    sourceId: c.source,
  }));

  const structures: Structure[] = [];
  const images: StructureImage[] = [];
  const links: { structureId: string; conditionId: string }[] = [];

  for (const s of file.structures) {
    structures.push({
      id: s.id,
      blockId: s.block,
      parentId: s.parent,
      name: s.name,
      latinName: s.latin_name,
      order: s.order,
    });

    (s.images ?? []).forEach((img, index) => {
      images.push({
        id: imageId(s.id, img.file),
        structureId: s.id,
        fileRef: img.file,
        caption: img.caption,
        order: index,
      });
    });

    for (const cid of s.conditions ?? []) {
      links.push({ structureId: s.id, conditionId: cid });
    }
  }

  return { blocks, structures, images, sources, conditions, links };
}

/**
 * Valida e converte um objeto JSON já parseado.
 * @throws ImportValidationError se o esquema ou as referências forem inválidos.
 */
export function parseImport(raw: unknown): ContentUpsert {
  const result = importFileSchema.safeParse(raw);
  if (!result.success) {
    throw new ImportValidationError(formatZodIssues(result.error));
  }
  const refIssues = checkReferences(result.data);
  if (refIssues.length > 0) {
    throw new ImportValidationError(refIssues);
  }
  return toContentUpsert(result.data);
}

/**
 * Valida e converte uma string JSON (ex.: conteúdo de um arquivo selecionado).
 * @throws ImportValidationError para JSON malformado ou inválido.
 */
export function parseImportText(text: string): ContentUpsert {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    throw new ImportValidationError([`JSON malformado: ${msg}`]);
  }
  return parseImport(raw);
}
