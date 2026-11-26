# Mapa de Danos do Acervo

Registre observações em uma fotografia de uma peça, acompanhe alterações entre vistorias e imprima uma prancha para o arquivo do acervo. A demonstração inclui um estudo ilustrado original de cerâmica, com três marcações. Abra o repositório em um servidor estático local para começar.

[Comparar dois registros de vistoria na Lofrano Tecnologia](https://lofranotecnologia.com.br/aplicacoes/mapa-de-danos-do-acervo.html)

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Acesse `http://127.0.0.1:8000/` em um navegador moderno. Imagens pessoais e anotações são processadas no dispositivo.

## Uma vistoria completa

1. Abra uma fotografia JPEG ou PNG do dispositivo. Cada arquivo pode ter até 10 MB e 16 megapixels. A identificação SHA-256 exige HTTPS ou `localhost`.
2. Use **Desenhar área** e arraste o retângulo, ou escolha **Adicionar por coordenadas** para trabalhar pelo teclado. Ajuste as coordenadas em pixels da fotografia, o tipo, a intensidade e a observação. Confirme em **Aplicar alteração**.
3. Em **Iniciar nova vistoria**, as marcações atuais viram a referência para a próxima inspeção. Consulte a referência pelo botão **Anterior** e as anteriores pelo seletor de histórico. O arquivo comporta vinte registros históricos além da dupla atual. Ao atingir o limite, salve o projeto e abra a foto como nova peça em outra aba para iniciar uma série.
4. **Salvar JSON** exporta as marcações, dimensões e impressão digital da foto. Guarde a fotografia separadamente. Ao abrir esse JSON novamente, selecione o mesmo arquivo de imagem quando solicitado.
5. **Imprimir prancha** inclui a imagem anotada e a tabela de observações da vistoria exibida. O navegador também permite salvar o relatório em PDF.

## Como interpretar

A cobertura conta cada pixel anotado uma vez mesmo quando há retângulos sobrepostos. A porcentagem representa uma área da fotografia. A ferramenta não estima dimensões físicas da peça, não diagnostica causas nem prescreve tratamentos. Uma marca retirada indica que saiu do registro. A imagem, sozinha, não estabelece que a alteração física desapareceu.

## Integração, testes e build

`src/engine.js` exporta `simulate(document)`. Leia o [contrato público](CONTRACT.md) e o [exemplo numérico completo](CONTRACT.json). Para processar a entrada de exemplo, use `node scripts/calcular.mjs examples/motor.json` com Node.js 22.

No Linux com Node.js 22, Python 3, Bubblewrap e namespaces de usuário, rode `npm test`. A suíte executa offline. `npm run build` gera `dist/` para hospedagem estática, sem instalar dependências npm. O repositório inclui o fluxo GitHub Actions sob `.github/workflows/`.

## Licença e autoria visual

Código, textos, cenários e a composição ilustrada em `assets/estudo-ceramico.webp` são distribuídos sob a [licença MIT](LICENSE). A amostra é uma ilustração original, criada para essa ferramenta. A licença das fotos escolhidas pelo usuário pertence aos respectivos titulares. Veja as [atribuições de terceiros](THIRD_PARTY_NOTICES.md).

### Autoria do motor de área

A interface, o exemplo, a validação das anotações e o particionamento horizontal da fotografia em faixas verticais já integram o projeto. O núcleo gerado da função `unionPixels(slabs)` calcula a área efetivamente coberta nessas faixas, inclusive onde os retângulos se sobrepõem. O arquivo final `src/engine.js` reúne o conteúdo integral de `ENGINE-PREFIX.txt` e o núcleo, nessa ordem. O contrato público permanece em `CONTRACT.md`.
