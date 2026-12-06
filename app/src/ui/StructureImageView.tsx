import { useEffect, useState } from 'react';
import { getImageSource } from '@/data/images';
import type { StructureImage } from '@/types/domain';

/**
 * Exibe a imagem de uma estrutura. O caminho (fileRef) é resolvido pela camada
 * de imagens (web: assets servidos pelo Vite a partir de content/; desktop:
 * pasta de dados do app). Mostra legenda quando houver.
 */
export function StructureImageView({ image }: { image: StructureImage }) {
  const [src, setSrc] = useState<string | undefined>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void getImageSource(image.fileRef).then((url) => {
      if (!cancelled) setSrc(url);
    });
    return () => {
      cancelled = true;
    };
  }, [image.fileRef]);

  return (
    <figure className="m-0">
      {failed || !src ? (
        <div className="flex h-48 items-center justify-center rounded bg-gray-50 text-sm text-gray-400">
          {failed ? 'Imagem não encontrada' : 'Carregando imagem…'}
        </div>
      ) : (
        <img
          src={src}
          alt={image.caption ?? 'Imagem da estrutura'}
          className="mx-auto max-h-80 rounded object-contain"
          onError={() => setFailed(true)}
        />
      )}
      {image.caption && (
        <figcaption className="mt-2 text-center text-sm text-gray-500">
          {image.caption}
        </figcaption>
      )}
    </figure>
  );
}
