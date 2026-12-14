# Painel de lotes

Conferência de remessas em uma interface React. Importe um arquivo CSV, veja quantos registros passaram na validação e abra **Só divergências** para descobrir quais precisam de correção.

![Captura da demonstração](docs/demo.png)

## Experimente

[Abrir demonstração](https://diegomendezdavalos22.github.io/painel-lotes/)

1. Baixe o CSV de exemplo pelo botão do painel.
2. Importe o arquivo. O exemplo tem seis registros, com uma referência duplicada e uma quantidade inválida.
3. Ative **Só divergências** e navegue pelo histórico de lotes.

O modo demonstração roda no navegador com dados fictícios. As importações da sessão ficam em memória. O parser trata valores entre aspas e limita cada arquivo a 128 KB e 250 registros.

## Executar localmente

Requisitos de desenvolvimento — Node.js 22 e npm.

```bash
npm ci
npm run dev
```

Abra `http://localhost:5173`. Para testar integração real, inicie a [API Java de lotes](https://github.com/DiegoMendezDavalos22/api-lotes-logisticos) na porta 8080 e rode `VITE_USE_API=true npm run dev`. O proxy do Vite encaminha requisições para a API, que registra os lotes no PostgreSQL. O painel reaproveita a mesma chave quando você repete um envio após erro.

```bash
npm test
npm run build
```

## About this project

A React interface for auditing CSV shipment batches. The public demo runs with fictional data. Local development can connect to a Spring Boot API for persistent batch history and retry-safe imports.
