/**
 * Resolução de imagens por `fileRef` (design §1).
 *
 * Fase web: as imagens de exemplo vivem em content/images/ e são resolvidas
 * em build time pelo Vite (import.meta.glob), casando o fileRef do JSON
 * (ex.: "images/jejuno-01.svg") com a URL do asset.
 *
 * Fase desktop (Tauri): esta função será substituída por uma que lê da pasta
 * de dados do app. A assinatura (fileRef -> URL|undefined) permanece.
 */

// Mapa { caminho relativo ao content/ : URL do asset }.
const modules = import.meta.glob('../../content/images/*', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

// Reindexável por "images/<arquivo>" (como o fileRef aparece no JSON).
const byFileRef = new Map<string, string>();
for (const [path, url] of Object.entries(modules)) {
  const name = path.split('/').pop();
  if (name) byFileRef.set(`images/${name}`, url);
}

/**
 * Retorna a URL utilizável no <img src>, ou undefined se não encontrada.
 * Async para manter a mesma assinatura da implementação desktop (I/O real).
 */
export function getImageSource(fileRef: string): Promise<string | undefined> {
  return Promise.resolve(byFileRef.get(fileRef));
}
