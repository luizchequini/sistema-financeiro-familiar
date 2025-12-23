const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const app = express();
const PORT = 3000;

// Middleware
app.use(express.json());
app.use(express.static('public'));

// Inicializar banco de dados SQLite
const db = new sqlite3.Database('./financeiro.db', (err) => {
    if (err) {
        console.error('Erro ao conectar ao banco:', err);
    } else {
        console.log('✅ Conectado ao SQLite');
        criarTabelas();
    }
});

// Criar tabelas se não existirem
function criarTabelas() {
    db.serialize(() => {
        // Tabela de definições de transações
        db.run(`
            CREATE TABLE IF NOT EXISTS transacoes (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                tipo TEXT NOT NULL,
                descricao TEXT NOT NULL,
                valor REAL NOT NULL,
                dia_pagamento TEXT NOT NULL,
                responsavel TEXT NOT NULL,
                recorrencia_meses INTEGER NOT NULL,
                data_inicio TEXT NOT NULL,
                ativo BOOLEAN DEFAULT 1,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        `, (err) => {
            if (err) console.error('Erro ao criar tabela transacoes:', err);
            else console.log('✅ Tabela transacoes criada/verificada');
        });

        // Tabela com UNIQUE constraint
        db.run(`
            CREATE TABLE IF NOT EXISTS pagamentos_realizados (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                transacao_id INTEGER NOT NULL,
                data_ocorrencia TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'NAO',
                FOREIGN KEY(transacao_id) REFERENCES transacoes(id),
                UNIQUE(transacao_id, data_ocorrencia)
            )
        `, (err) => {
            if (err) console.error('Erro ao criar tabela pagamentos_realizados:', err);
            else console.log('✅ Tabela pagamentos_realizados criada/verificada');
        });
    });
}

// Função para gerar próximas ocorrências de uma transação
function gerarOcorrenciasParaMes(transacao, mes, ano) {
    const ocorrencias = [];
    const dataInicioTransacao = new Date(transacao.data_inicio);
    const diaPagamento = parseInt(transacao.dia_pagamento);

    for (let i = 0; i < transacao.recorrencia_meses; i++) {
        const dataOcorrencia = new Date(dataInicioTransacao);
        dataOcorrencia.setMonth(dataOcorrencia.getMonth() + i);
        dataOcorrencia.setDate(diaPagamento);

        // Verifica se a ocorrência cai no mês e ano desejados
        if (dataOcorrencia.getFullYear() === ano && (dataOcorrencia.getMonth() + 1) === mes) {
            const anoStr = dataOcorrencia.getFullYear();
            const mesStr = String(dataOcorrencia.getMonth() + 1).padStart(2, '0');
            const diaStr = String(dataOcorrencia.getDate()).padStart(2, '0');
            ocorrencias.push({
                ...transacao,
                data_ocorrencia: `${anoStr}-${mesStr}-${diaStr}`
            });
        }
    }
    return ocorrencias;
}

// Função para obter o status de pagamento de uma ocorrência
function getStatusPagamento(transacaoId, dataOcorrencia, callback) {
    db.get(
        `SELECT status FROM pagamentos_realizados WHERE transacao_id = ? AND data_ocorrencia = ?`,
        [transacaoId, dataOcorrencia],
        (err, row) => {
            if (err) {
                console.error('Erro ao buscar status de pagamento:', err);
                callback('NAO');
            } else {
                callback(row ? row.status : 'NAO');
            }
        }
    );
}

// 🔥 NOVA FUNÇÃO: Calcular saldo acumulado desde o início até o mês anterior
function calcularSaldoAcumuladoAteAno(mesAtual, anoAtual, callback) {
    // Buscar a data de início mais antiga de todas as transações
    db.get('SELECT MIN(data_inicio) as data_mais_antiga FROM transacoes WHERE ativo = 1', (err, row) => {
        if (err || !row || !row.data_mais_antiga) {
            console.log('Nenhuma transação encontrada, saldo inicial = 0');
            return callback(0);
        }

        const dataInicio = new Date(row.data_mais_antiga);
        const anoInicio = dataInicio.getFullYear();
        const mesInicio = dataInicio.getMonth() + 1;

        console.log(`📅 Calculando saldo acumulado desde ${mesInicio}/${anoInicio} até ${mesAtual-1}/${anoAtual}`);

        // Buscar todas as transações ativas
        db.all('SELECT * FROM transacoes WHERE ativo = 1', (err, transacoes) => {
            if (err) {
                return callback(0);
            }

            let saldoAcumulado = 0;
            let mesesParaCalcular = [];

            // Gerar lista de todos os meses desde o início até o mês anterior ao consultado
            let anoCorrente = anoInicio;
            let mesCorrente = mesInicio;

            while (anoCorrente < anoAtual || (anoCorrente === anoAtual && mesCorrente < mesAtual)) {
                mesesParaCalcular.push({ mes: mesCorrente, ano: anoCorrente });
                
                mesCorrente++;
                if (mesCorrente > 12) {
                    mesCorrente = 1;
                    anoCorrente++;
                }
            }

            console.log(`📊 Processando ${mesesParaCalcular.length} meses anteriores`);

            // Função para processar cada mês sequencialmente
            const processarMes = (index) => {
                if (index >= mesesParaCalcular.length) {
                    console.log(`✅ Saldo acumulado total: R$ ${saldoAcumulado.toFixed(2)}`);
                    return callback(saldoAcumulado);
                }

                const { mes, ano } = mesesParaCalcular[index];
                let saldoDoMes = 0;
                let promises = [];

                // Gerar ocorrências para este mês
                transacoes.forEach(t => {
                    const ocorrenciasDoMes = gerarOcorrenciasParaMes(t, mes, ano);
                    ocorrenciasDoMes.forEach(oc => {
                        promises.push(new Promise(resolve => {
                            getStatusPagamento(oc.id, oc.data_ocorrencia, (status) => {
                                // Só conta se está marcado como PAGO
                                if (status === 'SIM') {
                                    if (oc.tipo === 'receita') {
                                        saldoDoMes += oc.valor;
                                    } else {
                                        saldoDoMes -= oc.valor;
                                    }
                                }
                                resolve();
                            });
                        }));
                    });
                });

                Promise.all(promises).then(() => {
                    saldoAcumulado += saldoDoMes;
                    console.log(`  ${mes}/${ano}: R$ ${saldoDoMes.toFixed(2)} | Acumulado: R$ ${saldoAcumulado.toFixed(2)}`);
                    processarMes(index + 1);
                }).catch(error => {
                    console.error(`Erro ao processar mês ${mes}/${ano}:`, error);
                    processarMes(index + 1);
                });
            };

            processarMes(0);
        });
    });
}

// GET: Listar transações do mês com status de pagamento
app.get('/api/transacoes', (req, res) => {
    const { mes, ano } = req.query;
    const mesInt = parseInt(mes);
    const anoInt = parseInt(ano);

    db.all('SELECT * FROM transacoes WHERE ativo = 1', (err, transacoes) => {
        if (err) {
            return res.status(500).json({ erro: err.message });
        }

        let todasOcorrencias = [];
        let promises = [];

        transacoes.forEach(t => {
            const ocorrenciasDoMes = gerarOcorrenciasParaMes(t, mesInt, anoInt);
            ocorrenciasDoMes.forEach(oc => {
                promises.push(new Promise(resolve => {
                    getStatusPagamento(oc.id, oc.data_ocorrencia, (status) => {
                        todasOcorrencias.push({ ...oc, pago: status });
                        resolve();
                    });
                }));
            });
        });

        Promise.all(promises).then(() => {
            todasOcorrencias.sort((a, b) => new Date(a.data_ocorrencia) - new Date(b.data_ocorrencia));
            res.json(todasOcorrencias);
        }).catch(error => {
            res.status(500).json({ erro: error.message });
        });
    });
});

// GET: Resumo por dia (5 e 20) e saldos COM ACUMULAÇÃO
app.get('/api/resumo', (req, res) => {
    const { mes, ano } = req.query;
    const mesInt = parseInt(mes);
    const anoInt = parseInt(ano);

    // 🔥 MUDANÇA: Usar a nova função de saldo acumulado
    calcularSaldoAcumuladoAteAno(mesInt, anoInt, (saldoAcumuladoAnterior) => {
        db.all('SELECT * FROM transacoes WHERE ativo = 1', (err, transacoes) => {
            if (err) {
                return res.status(500).json({ erro: err.message });
            }

            let todasOcorrencias = [];
            let promises = [];

            transacoes.forEach(t => {
                const ocorrenciasDoMes = gerarOcorrenciasParaMes(t, mesInt, anoInt);
                ocorrenciasDoMes.forEach(oc => {
                    promises.push(new Promise(resolve => {
                        getStatusPagamento(oc.id, oc.data_ocorrencia, (status) => {
                            todasOcorrencias.push({ ...oc, pago: status });
                            resolve();
                        });
                    }));
                });
            });

            Promise.all(promises).then(() => {
                const resumo = {
                    saldoAnterior: saldoAcumuladoAnterior, // 🔥 Saldo acumulado desde o início!
                    dia5: {
                        receitaConfirmada: 0, despesaConfirmada: 0,
                        receitaPendente: 0, despesaPendente: 0
                    },
                    dia20: {
                        receitaConfirmada: 0, despesaConfirmada: 0,
                        receitaPendente: 0, despesaPendente: 0
                    }
                };

                todasOcorrencias.forEach(t => {
                    const dia = t.dia_pagamento === '05' ? 'dia5' : 'dia20';
                    if (t.tipo === 'receita') {
                        if (t.pago === 'SIM') resumo[dia].receitaConfirmada += t.valor;
                        else resumo[dia].receitaPendente += t.valor;
                    } else {
                        if (t.pago === 'SIM') resumo[dia].despesaConfirmada += t.valor;
                        else resumo[dia].despesaPendente += t.valor;
                    }
                });

                // Calcular saldos progressivos
                resumo.dia5.saldoConfirmado = resumo.dia5.receitaConfirmada - resumo.dia5.despesaConfirmada;
                resumo.dia5.saldoPendente = resumo.dia5.receitaPendente - resumo.dia5.despesaPendente;
                resumo.dia5.saldoTotal = resumo.dia5.saldoConfirmado + resumo.dia5.saldoPendente;

                resumo.dia20.saldoConfirmado = resumo.dia20.receitaConfirmada - resumo.dia20.despesaConfirmada;
                resumo.dia20.saldoPendente = resumo.dia20.receitaPendente - resumo.dia20.despesaPendente;
                resumo.dia20.saldoTotal = resumo.dia20.receitaConfirmada + resumo.dia20.receitaPendente - 
                                          (resumo.dia20.despesaConfirmada + resumo.dia20.despesaPendente);

                // 🔥 SALDOS ACUMULADOS PROGRESSIVOS
                resumo.saldoAcumuladoAposDia5 = saldoAcumuladoAnterior + resumo.dia5.saldoConfirmado;
                resumo.saldoAcumuladoAposDia20 = resumo.saldoAcumuladoAposDia5 + resumo.dia20.saldoConfirmado;
                
                // Saldo final do mês (só pagamentos confirmados)
                resumo.saldoFinalMes = resumo.saldoAcumuladoAposDia20;
                
                // Saldo projetado (incluindo pendentes)
                resumo.saldoFinalMesComPendentes = saldoAcumuladoAnterior + 
                                                    resumo.dia5.saldoTotal + 
                                                    resumo.dia20.saldoTotal;

                res.json(resumo);
            }).catch(error => {
                res.status(500).json({ erro: error.message });
            });
        });
    });
});

// POST: Adicionar nova transação
app.post('/api/transacoes', (req, res) => {
    const { tipo, descricao, valor, dia_pagamento, responsavel, recorrencia_meses, data_inicio } = req.body;

    db.run(
        `INSERT INTO transacoes (tipo, descricao, valor, dia_pagamento, responsavel, recorrencia_meses, data_inicio)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [tipo, descricao, valor, dia_pagamento, responsavel, recorrencia_meses, data_inicio],
        function (err) {
            if (err) {
                return res.status(500).json({ erro: err.message });
            }
            res.json({ sucesso: true, id: this.lastID });
        }
    );
});

// PUT: Editar transação existente
app.put('/api/transacoes/:id', (req, res) => {
    const { id } = req.params;
    const { tipo, descricao, valor, dia_pagamento, responsavel, recorrencia_meses, data_inicio } = req.body;

    db.run(
        `UPDATE transacoes 
         SET tipo = ?, descricao = ?, valor = ?, dia_pagamento = ?, 
             responsavel = ?, recorrencia_meses = ?, data_inicio = ?
         WHERE id = ? AND ativo = 1`,
        [tipo, descricao, valor, dia_pagamento, responsavel, recorrencia_meses, data_inicio, id],
        function (err) {
            if (err) {
                return res.status(500).json({ erro: err.message });
            }
            if (this.changes === 0) {
                return res.status(404).json({ erro: 'Transação não encontrada' });
            }
            res.json({ sucesso: true });
        }
    );
});

// DELETE: Remover transação (marcar como inativa)
app.delete('/api/transacoes/:id', (req, res) => {
    const { id } = req.params;

    db.run('UPDATE transacoes SET ativo = 0 WHERE id = ?', [id], function (err) {
        if (err) {
            return res.status(500).json({ erro: err.message });
        }
        res.json({ sucesso: true });
    });
});

// PUT: Marcar ocorrência como paga/não paga
app.put('/api/pagamentos', (req, res) => {
    const { transacao_id, data_ocorrencia, status } = req.body;

    db.run(
        `INSERT INTO pagamentos_realizados (transacao_id, data_ocorrencia, status)
         VALUES (?, ?, ?)
         ON CONFLICT(transacao_id, data_ocorrencia) DO UPDATE SET status = ?`,
        [transacao_id, data_ocorrencia, status, status],
        function (err) {
            if (err) {
                console.error('Erro ao atualizar pagamento:', err);
                return res.status(500).json({ erro: err.message });
            }
            res.json({ sucesso: true });
        }
    );
});

// Iniciar servidor
app.listen(PORT, () => {
    console.log(`🚀 Servidor rodando em http://localhost:${PORT}`);
    console.log(`📊 Sistema de controle financeiro com SALDO ACUMULADO ativo!`);
});
