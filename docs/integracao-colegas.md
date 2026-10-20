# Como ligar o seu modelo ao painel

Guia para os colegas do grupo: eucalipto e reservatórios de irrigação.

## A ideia em uma frase

O seu programa analisa a imagem e devolve um número. O painel mostra esse número no mapa, num gráfico ao longo do tempo e com um alerta quando for preciso. Você não precisa fazer nenhuma tela.

## O que o seu programa precisa fazer

Rodar como um pequeno servidor HTTP, em qualquer linguagem. Em Python, com FastAPI, são cerca de 30 linhas. Ele responde a duas chamadas:

**1. `GET /health`** diz quem ele é.

```json
{ "type": "eucalyptus_count", "name": "Contador do Fulano", "version": "1.0" }
```

O campo `type` deve ser um destes dois: `eucalyptus_count` ou `pool_capacity`.

**2. `POST /analyze`** recebe a análise e devolve o resultado.

O painel envia dois campos, num formulário `multipart/form-data`:

- `image`: a imagem do talhão em PNG, recortada do satélite. Com o envio manual, é a foto que o usuário enviou.
- `params`: um texto em JSON com as coordenadas do talhão (`bbox` com `west`, `south`, `east` e `north`), a área em hectares (`areaHa`) e a resolução em metros por pixel (`metersPerPixel`).

Se o seu modelo usa outra imagem, como uma cena do CBERS-4A de 2 m, ignore `image` e use o `bbox` para recortar a sua própria cena.

O programa devolve:

```json
{
  "summary": { "metric": "tree_count", "value": 1480, "unit": "árvores", "error": 120 },
  "detections": [ { "x": 120, "y": 88, "w": 8, "h": 8, "score": 0.91 } ],
  "overlay_png_base64": "opcional: imagem com as detecções desenhadas"
}
```

Só `summary` é obrigatório. `error` é a margem de erro do seu modelo, se você souber. O painel mostra `value ± error`. `detections` e `overlay_png_base64` são opcionais. Se vierem, o painel desenha as detecções sobre o mapa.

| Modelo | `metric` | `unit` | O que o painel faz com o valor |
|---|---|---|---|
| Eucalipto | `tree_count` | `árvores` | Calcula árvores por hectare, falhas de plantio em relação à densidade planejada e a produção estimada de madeira |
| Reservatório | `volume_m3` | `m³` | Mostra o percentual cheio, os dias de autonomia e a data em que esvazia |

A especificação formal está em `contracts/adapter.openapi.yaml`. Um exemplo completo e funcionando está em `adapters/stub/main.py`.

## Como testar sozinho

```bash
curl http://localhost:8000/health
curl -F image=@talhao.png -F 'params={"metersPerPixel":2}' http://localhost:8000/analyze
```

Se as duas respostas tiverem o formato acima, o modelo está pronto para o painel.

## Como entra no painel

Basta trocar o endereço do simulador pelo do seu programa, numa linha de configuração (`ADAPTER_URLS` no `docker-compose.yml`). O painel, o banco de dados e as telas não mudam. Hoje cada tipo tem um simulador que gera números plausíveis, para o painel funcionar enquanto os modelos não ficam prontos.

## Prazo

Modelo que responder às duas chamadas até **12 de novembro de 2026** aparece no TCC do painel como integrado. Depois dessa data, o TCC do painel registra aquele tipo como simulado. Isso não afeta o seu TCC, que continua independente.
