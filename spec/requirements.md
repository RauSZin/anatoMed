# Requisitos — Anatomia SRS (app de estudo anatômico-clínico)

## Visão geral

Um aplicativo de desktop local (estilo Anki), de uso pessoal e offline, que ajuda
estudantes de medicina a decorar peças anatômicas por repetição espaçada (SRS) e,
a partir de cada estrutura revisada, consultar as síndromes/condições clínicas
associadas (uma página de conteúdo por síndrome).

O conteúdo (peças, síndromes, fontes) é importável via JSON e separado do
código, de modo que o usuário possa alimentar o app com qualquer bibliografia
estruturada: roteiro de peças (atlas), diretrizes de sociedades/conselhos,
protocolos de hospitais e roteiros de professores.

Princípios que guiam o escopo:

- Todas as peças do roteiro entram como flashcards, tendo ou não desfecho
  clínico. Uma peça pode existir só para reconhecimento, sem síndrome alguma.
- A profundidade clínica emerge da quantidade, não de métrica calculada: quanto
  mais síndromes uma estrutura tiver ligadas a ela, mais itens de estudo aparecem.
  Não há peso, autoridade ponderada ou nível calculado.
- A camada clínica é apenas leitura. O SRS vive somente nos flashcards de
  imagem das peças.

## Glossário

- Bloco (Block): agrupamento de estudo por aparelho/sistema ou disciplina
  (ex.: Gastro, Cardio, Respiratório).
- Estrutura (Structure): peça anatômica estudada (ex.: jejuno). Hierárquica.
- Síndrome/Condição (Condition): entidade clínica ligada a uma ou mais
  estruturas, apresentada como uma página única de conteúdo (markdown).
- Fonte (Source): referência bibliográfica de onde o conteúdo de uma síndrome
  provém (manual, diretriz, protocolo, roteiro). Usada só como referência.
- Flashcard: card de estudo de uma estrutura (imagem + resposta), com estado
  de SRS.
- SRS: Spaced Repetition System. Algoritmo de agendamento de revisões (FSRS).

## Requisitos

### R1 — Organização por blocos e estruturas
História: Como estudante, quero navegar o conteúdo por blocos (aparelhos) e,
dentro deles, pela hierarquia de estruturas, para estudar por tema.

Critérios (EARS):
1. QUANDO o usuário abre o app, ENTÃO o sistema DEVE listar os blocos disponíveis.
2. QUANDO o usuário seleciona um bloco, ENTÃO o sistema DEVE exibir as estruturas
   daquele bloco respeitando a hierarquia (pai/filho).
3. O sistema DEVE suportar estruturas aninhadas em qualquer profundidade
   (ex.: Sistema digestório → Intestino delgado → Jejuno).

### R2 — Flashcards de imagem com SRS
História: Como estudante, quero revisar peças anatômicas como flashcards de
imagem com repetição espaçada, para memorizar de forma eficiente.

Critérios:
1. QUANDO uma estrutura tem imagem(ns), ENTÃO o sistema DEVE poder gerar
   flashcard(s) de imagem para ela.
2. QUANDO o usuário inicia uma sessão de estudo de um bloco, ENTÃO o sistema DEVE
   apresentar apenas os cards vencidos (due) segundo o agendamento SRS.
3. QUANDO o usuário avalia um card (Again/Hard/Good/Easy), ENTÃO o sistema DEVE
   atualizar o agendamento com o algoritmo FSRS e persistir o novo estado.
4. O sistema DEVE permitir adicionar imagens de forma incremental (uploads ao
   longo do tempo) sem recomeçar o progresso.
5. O sistema DEVE incluir no estudo todas as peças do roteiro, tenham elas
   síndromes associadas ou não.

### R3 — Transição anatomia → clínica (apenas leitura)
História: Como estudante, ao revisar uma peça, quero ver as síndromes clínicas
ligadas a ela e poder abrir cada uma para leitura.

Critérios:
1. QUANDO o usuário revisa/abre uma estrutura, ENTÃO o sistema DEVE apresentar a
   lista de síndromes associadas a ela.
2. QUANDO uma estrutura não tem síndromes, ENTÃO o sistema DEVE apenas tratá-la
   como reconhecimento de peça, sem camada clínica.
3. QUANDO o usuário seleciona uma síndrome, ENTÃO o sistema DEVE exibir sua página
   de conteúdo (markdown) com tudo sobre a doença.
4. O sistema DEVE indicar, para cada síndrome, a(s) fonte(s) de referência.
5. A camada clínica DEVE ser apenas leitura (não entra no SRS).

### R4 — Síndromes como página única, reutilizáveis
História: Como estudante, quero que cada síndrome seja uma página de conteúdo
e possa estar ligada a mais de uma estrutura, para não duplicar conteúdo.

Critérios:
1. O sistema DEVE representar cada síndrome como um único documento de conteúdo
   (markdown), sem divisão obrigatória em seções.
2. O sistema DEVE permitir que uma síndrome esteja associada a múltiplas estruturas.

### R5 — Importação de conteúdo (JSON)
História: Como estudante, quero importar todo o conteúdo via arquivo JSON
(gerado manualmente ou por IA local que eu reviso), para alimentar o app com
qualquer bibliografia.

Critérios:
1. O sistema DEVE importar um arquivo JSON contendo blocos, estruturas, fontes e
   síndromes (com os vínculos estrutura↔síndrome), validando o esquema antes de
   aplicar.
2. QUANDO o JSON é inválido, ENTÃO o sistema DEVE recusar a importação e relatar os
   erros de validação de forma legível.
3. O sistema DEVE suportar importações incrementais (adicionar/atualizar conteúdo
   sem apagar o progresso de SRS existente).
4. O sistema DEVE permitir importar/associar imagens das peças referenciadas.

### R6 — Progresso local e privado
História: Como estudante, quero que o meu progresso fique salvo localmente no
meu computador, offline, para ser só meu e nunca depender de servidor.

Critérios:
1. O sistema DEVE persistir todo o estado (conteúdo + progresso de SRS) em um banco
   de dados local no computador do usuário.
2. O sistema DEVE funcionar totalmente offline.
3. O sistema DEVE manter arquivos de livros/protocolos (PDFs) apenas como
   referência local, nunca redistribuídos.

### R7 — Empacotamento como executável
História: Como estudante, quero um executável que eu rode no meu PC, para ter
um app próprio com meu progresso.

Critérios:
1. O sistema DEVE ser construído de forma a poder ser empacotado como aplicativo de
   desktop (executável) para o sistema operacional do usuário.
2. O build final do executável DEVE poder ser gerado pelo usuário na própria máquina
   via um comando documentado.

## Fora de escopo (por enquanto)

- IA embutida no app. A geração de rascunhos de conteúdo fica a cargo de IA local
  do usuário, fora do app; o app apenas importa e o usuário revisa.
- SRS na camada clínica (síndromes são apenas leitura).
- Pesos, autoridade ponderada ou níveis calculados de relevância.
- Multiusuário / contas / sincronização em nuvem.
- Compartilhamento/redistribuição de conteúdo protegido por direitos autorais.

## Decisões registradas

- Plataforma: app desktop local (web app empacotável via Tauri), offline.
- Banco local: SQLite.
- Conteúdo: importável em JSON, separado do código.
- Flashcards: imagens, uploads incrementais; todas as peças do roteiro entram.
- Camada clínica: apenas leitura; síndrome = uma página markdown; reutilizável.
- SRS: algoritmo FSRS, somente nos flashcards de imagem.
