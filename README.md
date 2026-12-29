# Bingo: cartelas e sorteio

Site para gerar cartelas de bingo (75 bolas) com código e código de barras,
registrar quem comprou e descobrir o ganhador automaticamente durante o sorteio.
Não precisa de servidor, instalação nem internet.

## Rodar no computador

Dê dois cliques em `index.html` (Chrome, Edge ou Firefox).

## Como usar

1. **Cartelas**: preencha nome, prêmio e data, escolha a quantidade e clique em *Gerar cartelas*.
   Em *Imprimir / salvar PDF*, deixe a escala em 100% (ou "Padrão").
2. **Vendas**: informe as cartelas (`5`, `8-12`, `1, 4, 9` ou o código lido pelo leitor),
   o nome e o telefone.
3. **Sorteio**: digite cada número e aperte Enter (ou clique no painel).
   Quando uma cartela completa, o nome do ganhador aparece na tela.

Um leitor de código de barras USB funciona como um teclado: clique no campo e bipe.

## Onde os dados ficam

Tudo é salvo **no navegador do computador que você usa**. Nada vai para o repositório.

- Faça **Salvar backup** depois das vendas. Limpar os dados do navegador apaga tudo.
- Para levar para outro computador, ou do arquivo local para o site publicado,
  use *Salvar backup* em um e *Restaurar backup* no outro.
- O backup tem nomes e telefones: não envie para o repositório.

## Publicar com GitHub Pages

```bash
git init
git add .
git commit -m "Site de bingo"
git branch -M main
git remote add origin https://github.com/SEU-USUARIO/bingo.git
git push -u origin main
```

No GitHub: **Settings → Pages → Deploy from a branch → main / (root)**.
O site fica em `https://SEU-USUARIO.github.io/bingo/`.

## Testes (opcional, exige Node.js)

```bash
node --test
```
