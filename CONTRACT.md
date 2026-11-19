# Contrato público do motor de comparação de vistorias · v1

O módulo ECMAScript exporta `function simulate(document)`. Recebe somente JSON e valida antes de produzir um resultado. A entrada e todas as linhas são objetos com exatamente os campos descritos aqui. Entrada inválida deve resultar em `TypeError` ou `RangeError`. O motor é determinístico e mantém o documento recebido intacto.

| Campo de entrada | Domínio |
|---|---|
| `schemaVersion` | Número inteiro `1` |
| `width`, `height` | Inteiros de 1 a 20.000 pixels, cada |
| `before`, `after` | Cada campo é uma lista de 0 a 80 anotações na mesma imagem |

Uma anotação tem os campos `id`, `x`, `y`, `w`, `h`, `kind`, `level`, `note`. O identificador tem entre 1 e 32 caracteres ASCII, começa com letra e contém somente letras, dígitos, hífen ou sublinhado. Cada vistoria possui identificadores únicos. A mesma marca conserva seu identificador entre as duas vistorias. As posições e o tamanho são inteiros. `x` e `y` são não negativos, `w` e `h` são positivos e o retângulo cabe por completo na imagem. A origem é o canto superior esquerdo.

`kind` admite `abrasao`, `fissura`, `mancha`, `perda` e `outro`. `level` é o inteiro 1, 2 ou 3. `note` é texto de 0 a 400 unidades UTF-16, inclusive, com `LF` permitido. Os demais controles U+0000–U+001F e U+007F são inválidos. Campos numéricos não aceitam strings, booleanos, frações ou conversões.

O resultado possui exatamente `schemaVersion`, `imagePixels`, `beforePixels`, `afterPixels`, `added`, `removed`, `updated` e `unchanged`. A versão é 1. `imagePixels` é a área inteira da fotografia. `beforePixels` e `afterPixels` medem a união dos retângulos de cada respectiva vistoria. As bordas finais são exclusivas. Retângulos que se tocam somente por uma borda não se sobrepõem. Use memória proporcional às anotações, pois fotos podem ter centenas de milhões de pixels.

As quatro listas contêm identificadores em ordem lexicográfica ASCII. `added` existe apenas na segunda vistoria. `removed` existe apenas na primeira. Das marcas em ambas, `updated` contém as que mudaram qualquer um dos demais campos e `unchanged` contém as idênticas. Comparações preservam integralmente os valores UTF-16 e a caixa dos identificadores. `removed` descreve a documentação.

A interface confere dimensões e SHA-256 da fotografia local antes de montar as vistorias sobre ela. O motor trabalha sobre dimensões e dados anotados; identificação da imagem, arquivos, apresentação, geometria de tela e impressão são responsabilidades separadas da interface.
