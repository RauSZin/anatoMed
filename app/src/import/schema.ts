/**
 * Esquema Zod do arquivo JSON de importação (design §5).
 *
 * A forma do JSON é a visão do AUTOR do conteúdo, que difere do modelo
 * persistido: usa `block`/`parent` por id, `conditions` como lista de ids e
 * `images` embutidas na estrutura. O importador (import/importer.ts) traduz
 * esta forma para as entidades de domínio.
 */
import { z } from 'zod';

const sourceTypeSchema = z.enum([
  'diretriz',
  'protocolo',
  'roteiro',
  'manual',
  'atlas',
]);

/** id estável, não vazio, definido pelo autor. */
const idSchema = z
  .string()
  .trim()
  .min(1, 'id não pode ser vazio');

const blockSchema = z.object({
  id: idSchema,
  name: z.string().trim().min(1, 'nome do bloco é obrigatório'),
  order: z.number().int(),
});

const sourceSchema = z.object({
  id: idSchema,
  name: z.string().trim().min(1, 'nome da fonte é obrigatório'),
  type: sourceTypeSchema,
  reference: z.string().optional(),
});

const importImageSchema = z.object({
  file: z.string().trim().min(1, 'caminho do arquivo de imagem é obrigatório'),
  caption: z.string().optional(),
});

const structureSchema = z.object({
  id: idSchema,
  block: idSchema,
  parent: idSchema.optional(),
  name: z.string().trim().min(1, 'nome da estrutura é obrigatório'),
  latin_name: z.string().optional(),
  order: z.number().int(),
  images: z.array(importImageSchema).optional(),
  conditions: z.array(idSchema).optional(),
});

const conditionSchema = z.object({
  id: idSchema,
  name: z.string().trim().min(1, 'nome da síndrome é obrigatório'),
  source: idSchema.optional(),
  content_markdown: z
    .string()
    .min(1, 'content_markdown da síndrome é obrigatório'),
});

/** Esquema do arquivo de importação completo. */
export const importFileSchema = z.object({
  version: z.literal(1),
  blocks: z.array(blockSchema),
  sources: z.array(sourceSchema).optional(),
  structures: z.array(structureSchema),
  conditions: z.array(conditionSchema).optional(),
});

export type ImportFile = z.infer<typeof importFileSchema>;
export type ImportBlock = z.infer<typeof blockSchema>;
export type ImportSource = z.infer<typeof sourceSchema>;
export type ImportStructure = z.infer<typeof structureSchema>;
export type ImportCondition = z.infer<typeof conditionSchema>;
export type ImportImage = z.infer<typeof importImageSchema>;
