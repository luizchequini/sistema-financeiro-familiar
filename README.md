# Sistema de Controle Financeiro Familiar - CORRIGIDO ✅

Sistema de controle de receitas e despesas familiar com Node.js, Express e SQLite. Permite gerenciar transações recorrentes organizadas por datas fixas (dia 5 e dia 20).

## 🐛 Correções Implementadas

Este arquivo corrige os seguintes erros encontrados no sistema original:

### 1. **Erro de Sintaxe com `await`** ❌ → ✅
- **Problema**: `Uncaught SyntaxError: await is only valid in async functions`
- **Causa**: Faltava o `if` de validação antes da linha de `mostrarMensagem`
- **Solução**: Adicionada validação completa dos campos antes de fazer a requisição

### 2. **Função não definida** ❌ → ✅
- **Problema**: `Uncaught ReferenceError: adicionarTransacao is not defined`
- **Causa**: Estrutura do código JavaScript estava incompleta
- **Solução**: Código JavaScript completo e corretamente estruturado

### 3. **Endpoint incorreto** ❌ → ✅
- **Problema**: Função `marcarComoPago` usava endpoint errado (`/api/transacoes/:id/pago`)
- **Causa**: Desalinhamento entre frontend e backend
- **Solução**: Corrigido para usar `/api/pagamentos` com os parâmetros corretos:
  - `transacao_id`
  - `data_ocorrencia`
  - `status`

### 4. **Campos incorretos** ❌ → ✅
- **Problema**: Código usava `data_pagamento` mas o servidor retorna `data_ocorrencia`
- **Solução**: Atualizado todas as referências para `data_ocorrencia`

### 5. **Referência de resumo incorreta** ❌ → ✅
- **Problema**: Código usava `resumo.saldoFinal` mas o servidor retorna `resumo.saldoFinalMes`
- **Solução**: Corrigido para usar o campo correto

### 6. **Parâmetros da função marcarComoPago** ❌ → ✅
- **Problema**: Função não recebia os parâmetros necessários
- **Solução**: Atualizada para receber `id`, `dataOcorrencia` e `statusAtual`

---

## 📋 Pré-requisitos

- **Node.js** (versão 14 ou superior)
- **npm** (Node Package Manager)

Para verificar se estão instalados:
```bash
node --version
npm --version
```

---

## 🚀 Instalação

### 1. Criar estrutura de pastas
```bash
mkdir sistema-financeiro-familiar
cd sistema-financeiro-familiar
```

### 2. Copiar os arquivos

Você precisa ter os seguintes arquivos:
- `package.json` - Configuração de dependências
- `server.js` - Servidor backend com Express e SQLite
- `public/index.html` - **USE O ARQUIVO CORRIGIDO** ✅

### 3. Instalar dependências
```bash
npm install
```

Isso instalará:
- `express` ^4.22.1 - Framework web
- `sqlite3` ^5.1.7 - Banco de dados
- `body-parser` ^1.20.2 - Processamento de requisições

### 4. Criar a pasta public
```bash
mkdir public
```

### 5. Colocar o index.html na pasta public
Copie o arquivo `index.html` CORRIGIDO para dentro da pasta `public/`.

### 6. Iniciar o servidor
```bash
npm start
```

O servidor iniciará em: **http://localhost:3000**

---

## 📁 Estrutura de Pastas

```
sistema-financeiro-familiar/
│
├── node_modules/           # Dependências (criado automaticamente)
├── public/                 # Arquivos estáticos
│   └── index.html         # Interface web (CORRIGIDO ✅)
│
├── package.json           # Configuração do projeto
├── server.js             # Servidor backend
└── financeiro.db         # Banco SQLite (criado automaticamente)
```

---

## 🎯 Como Usar

### Adicionar Transação
1. Preencha todos os campos do formulário:
   - **Descrição**: Ex: "Salário Luiz"
   - **Valor**: Valor em R$
   - **Tipo**: Receita ou Despesa
   - **Dia**: 5 ou 20
   - **Responsável**: Luiz, Paula ou Ambos
   - **Meses de recorrência**: Quantos meses a transação se repete
   - **Data de início**: A partir de quando começa

2. Clique em **"Adicionar Transação"**

### Visualizar Transações
- Use os filtros de **Mês** e **Ano** para ver transações específicas
- O sistema mostra:
  - Resumo financeiro (receitas, despesas, saldos)
  - Transações do dia 5
  - Transações do dia 20

### Marcar como Pago/Não Pago
- Clique no botão ao lado de cada transação para alterar seu status
- O sistema registra cada pagamento individualmente por data

### Remover Transação
- Clique no botão **"Remover"**
- A transação é desativada (não deletada) do banco

---

## 🔧 Recursos Técnicos

### Backend (server.js)
- **Express**: Servidor web
- **SQLite**: Banco de dados local
- **Tabelas**:
  - `transacoes`: Definições de transações
  - `pagamentos_realizados`: Status de cada ocorrência

### Frontend (index.html)
- **HTML5 + CSS3**: Interface moderna e responsiva
- **JavaScript Async/Await**: Requisições assíncronas
- **Fetch API**: Comunicação com o backend

### Endpoints da API
- `GET /api/transacoes?mes=X&ano=Y` - Lista transações do mês
- `GET /api/resumo?mes=X&ano=Y` - Resumo financeiro do mês
- `POST /api/transacoes` - Adiciona nova transação
- `PUT /api/pagamentos` - Atualiza status de pagamento ✅ **CORRIGIDO**
- `DELETE /api/transacoes/:id` - Remove (desativa) transação

---

## 🎨 Interface

O sistema possui:
- ✅ Design moderno com gradientes
- 📊 Cards coloridos para resumo financeiro
- 📅 Separação clara por dia de pagamento
- 🎯 Interface intuitiva e responsiva
- ⚡ Atualizações em tempo real

---

## 🛠️ Solução de Problemas

### Erro: "Cannot find module 'express'"
```bash
npm install
```

### Erro: "Address already in use"
Outro processo está usando a porta 3000. Mude no `server.js`:
```javascript
const PORT = 3001; // Ou outra porta disponível
```

### Erro ao adicionar transação
- Verifique se todos os campos estão preenchidos
- Verifique o console do navegador (F12) para mais detalhes

### Banco de dados corrompido
Delete o arquivo `financeiro.db` e reinicie o servidor. Ele será recriado automaticamente.

---

## 📝 Notas Importantes

1. O banco de dados SQLite é criado automaticamente na primeira execução
2. Transações removidas são apenas desativadas, não deletadas
3. O sistema trabalha com recorrências mensais a partir de uma data inicial
4. Cada ocorrência de pagamento é registrada individualmente

---

## 🤝 Suporte

Se encontrar problemas:
1. Verifique se está usando o arquivo `index.html` **CORRIGIDO** ✅
2. Confirme que todas as dependências estão instaladas
3. Verifique o console do navegador (F12) para erros JavaScript
4. Verifique o terminal do servidor para erros do backend

---

## 📄 Licença

ISC

---

## ✅ Checklist de Instalação

- [ ] Node.js e npm instalados
- [ ] Pasta do projeto criada
- [ ] Arquivo `package.json` copiado
- [ ] Arquivo `server.js` copiado
- [ ] Dependências instaladas (`npm install`)
- [ ] Pasta `public` criada
- [ ] Arquivo `index.html` CORRIGIDO colocado na pasta `public/`
- [ ] Servidor iniciado (`npm start`)
- [ ] Sistema acessível em http://localhost:3000

**Agora seu sistema está funcionando corretamente! 🎉**
