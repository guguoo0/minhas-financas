/**
 * MinhasFinanças - Sistema de Controle Financeiro
 * Categorias: Investimento, Buffer, Namorada, Gastos Pessoais, Reserva, Gastos Fixos
 */

// ===== HELPER FUNCTIONS =====
function formatMoney(v) { return 'R$ ' + v.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
function formatDate(d) { if (!d) return '—'; const [y,m,day] = d.split('-'); return `${day}/${m}/${y}`; }
function getMesAtual() { const n = new Date(); return `${n.getFullYear()}-${String(n.getMonth()+1).padStart(2,'0')}`; }
function getMesAnterior() { const n = new Date(); n.setMonth(n.getMonth()-1); return `${n.getFullYear()}-${String(n.getMonth()+1).padStart(2,'0')}`; }
function getMesAno() { const n = new Date(); return n.toLocaleString('pt-BR',{month:'short',year:'2-digit'}); }

function getCatStyle(cat) {
    const s = { 
        'Gastos Fixos': ['#8892A4', 'rgba(136,146,164,.15)'], 
        'Investimento': ['#1D9E75', 'rgba(29,158,117,.12)'], 
        'Reserva Emergência': ['#378ADD', 'rgba(55,138,221,.12)'], 
        'Namorada': ['#D4537E', 'rgba(212,83,126,.12)'], 
        'Gastos Pessoais': ['#EF9F27', 'rgba(239,159,39,.12)'], 
        'Buffer': ['#8892A4', 'rgba(136,146,164,.12)']
    };
    return s[cat] || ['#8892A4', 'rgba(136,146,164,.15)'];
}

// ===== DATA MODULE =====
const STORAGE_KEY = 'financas_pro';
const DEFAULT_ORCAMENTO = { 
    salario: 700, 
    fixos: 43, 
    investimento: 210, 
    reserva: 70, 
    namorada: 100, 
    pessoais: 100 
};

let state = { 
    orcamento: { ...DEFAULT_ORCAMENTO }, 
    gastos: [], 
    reservaSaldo: 0, 
    investimentos: [], 
    metas: [] 
};

function loadState() { 
    try { 
        const s = localStorage.getItem(STORAGE_KEY); 
        if (s) {
            const parsed = JSON.parse(s);
            state = parsed;
            if (!state.investimentos) state.investimentos = []; 
            if (!state.metas) state.metas = []; 
            if (!state.orcamento.lazer) delete state.orcamento.lazer;
            if (!state.orcamento.alimentacao) delete state.orcamento.alimentacao;
        }
    } catch(e) {} 
    return state; 
}

function saveState() { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }

function getTotalGastosMes() { 
    const m = getMesAtual(); 
    return state.gastos.filter(g => g.data && g.data.startsWith(m)).reduce((s,g) => s+g.valor, 0); 
}

function getGastosMes() { 
    const m = getMesAtual(); 
    return state.gastos.filter(g => g.data && g.data.startsWith(m)); 
}

function getGastosMesAnt() { 
    const m = getMesAnterior(); 
    return state.gastos.filter(g => g.data && g.data.startsWith(m)); 
}

function getBufferValue() { 
    const o = state.orcamento; 
    const gastosCat = getGastosMes().reduce((a,g) => { a[g.categoria] = (a[g.categoria]||0)+g.valor; return a; }, {}); 
    const planejado = Math.max(0, o.salario - o.fixos - o.investimento - o.reserva - o.namorada - o.pessoais); 
    return planejado - (gastosCat['Buffer']||0); 
}

// ===== UI MODULE =====
let charts = { pie: null, compare: null };

function updateSidebar() {
    document.getElementById('sb-sal').textContent = formatMoney(state.orcamento.salario);
    document.getElementById('sb-mes').textContent = getMesAno();
    document.getElementById('sb-gasto').textContent = formatMoney(getTotalGastosMes());
    document.getElementById('top-chip').textContent = formatMoney(state.orcamento.salario) + ' / mês';
}

function updateDashboard() {
    const o = state.orcamento;
    const totalGastos = getTotalGastosMes();
    const buf = getBufferValue();
    
    const cards = [
        { label: 'Salário', value: o.salario, color: 'green', accent: 'var(--green)' },
        { label: 'Investimento', value: o.investimento, color: 'green', accent: 'var(--green)' },
        { label: 'Reserva', value: o.reserva, color: 'blue', accent: 'var(--blue)' },
        { label: 'Namorada', value: o.namorada, color: 'pink', accent: 'var(--pink)' },
        { label: 'Gastos Pessoais', value: o.pessoais, color: 'amber', accent: 'var(--amber)' },
        { label: 'Gastos Fixos', value: o.fixos, color: 'gray', accent: 'var(--gray)' },
        { label: 'Buffer', value: Math.max(0, buf), color: 'gray', accent: 'var(--gray)' },
        { label: 'Gastos no Mês', value: totalGastos, color: 'pink', accent: 'var(--pink)' }
    ];
    
    document.getElementById('dashboardCards').innerHTML = cards.map(c => `
        <div class="card">
            <div class="card-accent" style="background:${c.accent}"></div>
            <div class="card-label">${c.label}</div>
            <div class="card-value" style="color:var(--${c.color})">${formatMoney(c.value)}</div>
            <div class="card-sub">${c.label === 'Gastos no Mês' ? 'total deste mês' : 'planejado'}</div>
        </div>
    `).join('');
    
    // Budget bars
    const categories = [
        { label: 'Investimento', val: o.investimento, color: 'var(--green)', pct: Math.round((o.investimento/o.salario)*100) },
        { label: 'Buffer', val: Math.max(0, buf), color: 'var(--gray)', pct: Math.round((Math.max(0,buf)/o.salario)*100) },
        { label: 'Namorada', val: o.namorada, color: 'var(--pink)', pct: Math.round((o.namorada/o.salario)*100) },
        { label: 'Gastos Pessoais', val: o.pessoais, color: 'var(--amber)', pct: Math.round((o.pessoais/o.salario)*100) },
        { label: 'Reserva Emergência', val: o.reserva, color: 'var(--blue)', pct: Math.round((o.reserva/o.salario)*100) },
        { label: 'Gastos Fixos', val: o.fixos, color: '#8892A4', pct: Math.round((o.fixos/o.salario)*100) }
    ];
    
    document.getElementById('budget-bars').innerHTML = categories.map(c => `
        <div class="budget-row">
            <div class="budget-label">${c.label}</div>
            <div class="budget-bar"><div class="budget-fill" style="width:${c.pct}%;background:${c.color}"></div></div>
            <div class="budget-val">${formatMoney(c.val)}</div>
            <div class="budget-pct">${c.pct}%</div>
        </div>
    `).join('');
    
    // Últimos gastos
    const gastosRecentes = [...state.gastos].reverse().slice(0, 5);
    const dashLista = document.getElementById('dash-gastos-lista');
    if (gastosRecentes.length === 0) {
        dashLista.innerHTML = '<div class="empty">Nenhum gasto registrado este mês.</div>';
    } else {
        dashLista.innerHTML = gastosRecentes.map(g => {
            const [fg, bg] = getCatStyle(g.categoria);
            return `
                <div class="budget-row" style="margin-bottom:12px">
                    <div><div style="font-weight:600">${g.descricao}</div>
                    <span class="cat-badge" style="color:${fg};background:${bg}">${g.categoria}</span></div>
                    <div class="budget-val" style="color:var(--pink)">-${formatMoney(g.valor)}</div>
                </div>
            `;
        }).join('');
    }
    
    // Metas no dashboard
    const metas = state.metas;
    const dashMetas = document.getElementById('dash-metas');
    if (metas.length === 0) {
        dashMetas.innerHTML = '<div class="empty">Nenhuma meta criada. Vá em "Metas" para começar!</div>';
    } else {
        dashMetas.innerHTML = metas.slice(0, 3).map(m => {
            const pct = ((m.atual||0)/m.valor)*100;
            return `
                <div style="margin-bottom:16px">
                    <div style="display:flex;justify-content:space-between;margin-bottom:6px">
                        <span style="font-weight:600">🎯 ${m.nome}</span>
                        <span class="budget-val">${formatMoney(m.atual||0)} / ${formatMoney(m.valor)}</span>
                    </div>
                    <div class="progress-bar"><div class="progress-fill" style="width:${pct}%;background:var(--green)"></div></div>
                </div>
            `;
        }).join('');
    }
}

function updateGastosTable() {
    const tbody = document.getElementById('gastos-tbody');
    const empty = document.getElementById('gastos-empty');
    const sorted = [...state.gastos].reverse();
    
    if (sorted.length === 0) {
        tbody.innerHTML = '';
        empty.style.display = 'block';
        return;
    }
    empty.style.display = 'none';
    
    tbody.innerHTML = sorted.map((g, i) => {
        const idx = state.gastos.length - 1 - i;
        const [fg, bg] = getCatStyle(g.categoria);
        return `
            <tr>
                <td style="font-family:var(--mono);font-size:12px">${formatDate(g.data)}</td>
                <td>${g.descricao}</td>
                <td><span class="cat-badge" style="color:${fg};background:${bg}">${g.categoria}</span></td>
                <td style="color:var(--pink);font-family:var(--mono);font-weight:600">-${formatMoney(g.valor)}</td>
                <td><button class="btn btn-danger" style="padding:6px 12px;font-size:12px" onclick="app.removeGasto(${idx})">✕</button></td>
            </tr>
        `;
    }).join('');
}

function updateAnalise() {
    const gastosMes = getGastosMes();
    const total = gastosMes.reduce((s,g)=>s+g.valor,0);
    const o = state.orcamento;
    
    const diags = [];
    if (total === 0) {
        diags.push({ type: 'tip', icon: '💡', title: 'Comece a registrar seus gastos', body: 'Registre suas despesas para receber análises personalizadas!' });
    }
    
    const categories = ['Gastos Fixos', 'Investimento', 'Reserva Emergência', 'Namorada', 'Gastos Pessoais', 'Buffer'];
    const orcMap = { 'Gastos Fixos':'fixos', 'Investimento':'investimento', 'Reserva Emergência':'reserva', 'Namorada':'namorada', 'Gastos Pessoais':'pessoais', 'Buffer':'buffer' };
    
    categories.forEach(cat => {
        const orcKey = orcMap[cat];
        const planejado = orcKey === 'buffer' ? getBufferValue() : o[orcKey] || 0;
        const gasto = gastosMes.filter(g => g.categoria === cat).reduce((s,g)=>s+g.valor,0);
        if (gasto > planejado && planejado > 0) {
            diags.push({ type: 'warn', icon: '⚠️', title: `${cat} estourou o orçamento`, body: `Planejado: ${formatMoney(planejado)} | Gasto: ${formatMoney(gasto)} | Excesso: ${formatMoney(gasto-planejado)}` });
        } else if (gasto > planejado * 0.9 && gasto <= planejado && planejado > 0) {
            diags.push({ type: 'info', icon: '⚠️', title: `${cat} perto do limite`, body: `Você já usou ${Math.round((gasto/planejado)*100)}% do orçamento desta categoria.` });
        }
    });
    
    if (diags.filter(d=>d.type==='warn').length === 0 && total > 0) {
        diags.push({ type: 'good', icon: '✅', title: 'Parabéns!', body: 'Você está dentro do orçamento em todas as categorias. Continue assim!' });
    }
    
    document.getElementById('diagnostico').innerHTML = diags.map(d => `
        <div class="insight-card" style="border-left:3px solid ${d.type==='warn'?'var(--amber)':d.type==='good'?'var(--green)':'var(--purple)'}">
            <div style="font-weight:700;margin-bottom:6px">${d.icon} ${d.title}</div>
            <div style="font-size:13px;color:var(--gray)">${d.body}</div>
        </div>
    `).join('');
    
    // Sugestões
    const sugestoes = [];
    if (state.metas.length === 0) sugestoes.push('🎯 Crie uma meta financeira! Ter um objetivo claro ajuda a manter o foco nos gastos.');
    if (state.investimentos.length === 0) sugestoes.push('📈 Comece a investir! Mesmo os R$210/mês planejados fazem diferença no longo prazo.');
    if (state.reservaSaldo < 700) sugestoes.push('🛡️ Sua reserva está abaixo de R$700. Priorize completar a meta de 1 salário!');
    if (sugestoes.length === 0) sugestoes.push('💪 Você está no caminho certo! Continue registrando seus gastos e acompanhando suas metas.');
    
    document.getElementById('sugestoes').innerHTML = sugestoes.map(s => `
        <div style="background:var(--bg3);border-radius:12px;padding:14px;margin-bottom:10px;border-left:3px solid var(--purple)">
            💡 ${s}
        </div>
    `).join('');
}

function updateMetas() {
    const container = document.getElementById('metas-list');
    if (state.metas.length === 0) {
        container.innerHTML = '<div class="empty">Nenhuma meta criada. Crie sua primeira meta acima!</div>';
        return;
    }
    
    container.innerHTML = state.metas.map(m => {
        const pct = ((m.atual||0)/m.valor)*100;
        return `
            <div class="meta-item">
                <div class="meta-header">
                    <span class="meta-nome">🎯 ${m.nome}</span>
                    <span class="meta-valor">${formatMoney(m.atual||0)} / ${formatMoney(m.valor)}</span>
                </div>
                <div class="meta-progress">
                    <div class="progress-label"><span>Progresso</span><span>${pct.toFixed(1)}%</span></div>
                    <div class="progress-bar"><div class="progress-fill" style="width:${pct}%;background:var(--green)"></div></div>
                </div>
                <div class="meta-actions">
                    <input type="number" id="aport-meta-${m.id}" placeholder="Aportar R$" class="inp" style="width:120px">
                    <button class="btn btn-primary" onclick="app.aportarMeta(${m.id})">+ Aportar</button>
                    <button class="btn btn-danger" onclick="app.deleteMeta(${m.id})">🗑️ Excluir</button>
                </div>
                ${(m.valor - (m.atual||0)) > 0 ? `<div style="margin-top:10px;font-size:12px;color:var(--gray)">Faltam ${formatMoney(m.valor - (m.atual||0))} para completar a meta!</div>` : '<div style="margin-top:10px;color:var(--green)">🎉 Meta alcançada! Parabéns!</div>'}
            </div>
        `;
    }).join('');
}

function updateInvestimentos() {
    const totalInv = state.investimentos.reduce((s,i)=>s+i.valor,0);
    const porTipo = { RF:0, FII:0 };
    state.investimentos.forEach(i => { if (porTipo[i.tipo]!==undefined) porTipo[i.tipo] += i.valor; });
    
    document.getElementById('investimentos-list').innerHTML = `
        <div style="margin-bottom:20px">
            <div style="display:flex;justify-content:space-between;padding:12px 0;border-bottom:1px solid var(--border)">
                <span style="font-weight:700">Total Investido</span>
                <span style="font-size:24px;font-weight:800;color:var(--green)">${formatMoney(totalInv)}</span>
            </div>
            <div style="display:flex;justify-content:space-between;padding:10px 0">
                <span>Renda Fixa (Tesouro/CDB)</span>
                <span style="font-family:var(--mono)">${formatMoney(porTipo.RF)}</span>
            </div>
            <div style="display:flex;justify-content:space-between;padding:10px 0">
                <span>Fundos Imobiliários (FIIs)</span>
                <span style="font-family:var(--mono)">${formatMoney(porTipo.FII)}</span>
            </div>
        </div>
    `;
    
    // Projeção
    let rf = porTipo.RF, fii = porTipo.FII, proj = [];
    const aporteMensal = state.orcamento.investimento;
    for (let i=0; i<12; i++) {
        rf = rf * 1.0083 + (aporteMensal * 0.66);
        fii = fii * 1.01 + (aporteMensal * 0.34);
        proj.push({ mes: i+1, rf, fii, total: rf + fii });
    }
    
    document.getElementById('projecao-investimentos').innerHTML = `
        <div style="overflow-x:auto">
            <table class="data-table">
                <thead>
                    <tr><th>Mês</th><th>Renda Fixa</th><th>FIIs</th><th>Total</th></tr>
                </thead>
                <tbody>
                    ${proj.map(p => `
                        <tr>
                            <td>${p.mes}</td>
                            <td>${formatMoney(p.rf)}</td>
                            <td>${formatMoney(p.fii)}</td>
                            <td style="color:var(--green);font-weight:700">${formatMoney(p.total)}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
        <div style="margin-top:16px;font-size:12px;color:var(--gray);text-align:center">
            * Projeção com rendimento estimado: RF 10% a.a. | FIIs 12% a.a.
        </div>
    `;
    
    document.getElementById('inv-dicas').innerHTML = `
        <div style="background:var(--bg3);padding:16px;border-radius:12px;margin-bottom:12px">
            <div style="font-weight:700;margin-bottom:8px">📌 Renda Fixa (Tesouro Selic / CDB)</div>
            <div style="font-size:13px;color:var(--gray)">R$140/mês. Invista em Tesouro Direto ou CDB com liquidez diária. Seguro e rende mais que poupança.</div>
        </div>
        <div style="background:var(--bg3);padding:16px;border-radius:12px;margin-bottom:12px">
            <div style="font-weight:700;margin-bottom:8px">🏢 Fundos Imobiliários (MXRF11)</div>
            <div style="font-size:13px;color:var(--gray)">R$70/mês. Fundo que paga dividendos mensais isentos de IR. Ótimo para começar.</div>
        </div>
        <div style="background:var(--bg3);padding:16px;border-radius:12px">
            <div style="font-weight:700;margin-bottom:8px">⚡ Pague-se primeiro</div>
            <div style="font-size:13px;color:var(--gray)">No dia do salário, transfira R$210 para investimentos antes de qualquer gasto. O hábito é mais importante que o valor.</div>
        </div>
    `;
}

function updateReserva() {
    const saldo = state.reservaSaldo;
    const meta1 = 700;
    const meta2 = 2100;
    
    const pct1 = Math.min(100, (saldo / meta1) * 100);
    const pct2 = Math.min(100, (saldo / meta2) * 100);
    
    document.getElementById('r-bar1').style.width = pct1 + '%';
    document.getElementById('r-bar2').style.width = pct2 + '%';
    document.getElementById('r-meta1-pct').textContent = pct1.toFixed(1) + '%';
    document.getElementById('r-meta2-pct').textContent = pct2.toFixed(1) + '%';
    document.getElementById('r-saldo').textContent = formatMoney(saldo);
    
    let proj = saldo;
    const meses = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
    document.getElementById('reserva-proj').innerHTML = `
        <div style="overflow-x:auto">
            <table class="data-table">
                <thead><tr><th>Mês</th><th>Aporte</th><th>Saldo</th><th>Status</th></tr></thead>
                <tbody>
                    ${meses.map(m => {
                        proj += 70;
                        const status = proj >= 2100 ? '✅ Meta 2' : proj >= 700 ? '✅ Meta 1' : `Faltam ${formatMoney(700 - proj)}`;
                        return `<tr><td>${m}</td><td>+R$70</td><td>${formatMoney(proj)}</td><td style="color:${proj>=700?'var(--green)':'var(--amber)'}">${status}</td></tr>`;
                    }).join('')}
                </tbody>
            </table>
        </div>
    `;
}

function updateConfig() {
    const fields = ['salario', 'fixos', 'investimento', 'reserva', 'namorada', 'pessoais'];
    document.getElementById('config-fields').innerHTML = fields.map(k => `
        <div>
            <label style="font-size:13px;color:var(--gray);display:block;margin-bottom:6px">
                ${k === 'salario' ? '💰 Salário' : k === 'fixos' ? '🏠 Gastos Fixos' : k === 'investimento' ? '📈 Investimento' : k === 'reserva' ? '🛡️ Reserva' : k === 'namorada' ? '💕 Namorada' : '🪮 Gastos Pessoais'}
            </label>
            <input class="inp" type="number" id="cfg-${k}" value="${state.orcamento[k]}" step="0.01" min="0">
        </div>
    `).join('');
}

function updateCharts() {
    const gastosMes = getGastosMes();
    const categories = ['Gastos Fixos', 'Investimento', 'Reserva Emergência', 'Namorada', 'Gastos Pessoais', 'Buffer'];
    const valores = categories.map(c => gastosMes.filter(g=>g.categoria===c).reduce((s,g)=>s+g.valor,0));
    const cores = ['#8892A4', '#1D9E75', '#378ADD', '#D4537E', '#EF9F27', '#888780'];
    
    const ctxPie = document.getElementById('pieChart').getContext('2d');
    if (charts.pie) charts.pie.destroy();
    charts.pie = new Chart(ctxPie, { 
        type: 'doughnut', 
        data: { labels: categories, datasets: [{ data: valores, backgroundColor: cores, borderRadius: 8 }] }, 
        options: { responsive: true, maintainAspectRatio: true, plugins: { legend: { position: 'bottom', labels: { color: '#F0F4FF', font: { size: 11 } } } } } 
    });
    
    const totalAtual = gastosMes.reduce((s,g)=>s+g.valor,0);
    const totalAnt = getGastosMesAnt().reduce((s,g)=>s+g.valor,0);
    const ctxComp = document.getElementById('compareChart').getContext('2d');
    if (charts.compare) charts.compare.destroy();
    charts.compare = new Chart(ctxComp, { 
        type: 'bar', 
        data: { labels: ['Mês Anterior', 'Mês Atual'], datasets: [{ label: 'Total de Gastos', data: [totalAnt, totalAtual], backgroundColor: ['#8892A4', '#D4537E'], borderRadius: 8 }] }, 
        options: { responsive: true, maintainAspectRatio: true, plugins: { legend: { labels: { color: '#F0F4FF' } } } } 
    });
}

function updateAlerts() {
    const gastosMes = getGastosMes();
    const alerts = [];
    const o = state.orcamento;
    
    const categories = ['Gastos Fixos', 'Investimento', 'Reserva Emergência', 'Namorada', 'Gastos Pessoais'];
    const orcMap = { 'Gastos Fixos':'fixos', 'Investimento':'investimento', 'Reserva Emergência':'reserva', 'Namorada':'namorada', 'Gastos Pessoais':'pessoais' };
    
    categories.forEach(cat => {
        const orcKey = orcMap[cat];
        const planejado = o[orcKey] || 0;
        const gasto = gastosMes.filter(g=>g.categoria===cat).reduce((s,g)=>s+g.valor,0);
        if (gasto > planejado && planejado > 0) {
            alerts.push({ type: 'danger', message: `${cat}: R$ ${(gasto-planejado).toFixed(2)} acima do orçamento!` });
        } else if (gasto > planejado * 0.9 && gasto <= planejado) {
            alerts.push({ type: 'warning', message: `${cat}: atingiu ${Math.round((gasto/planejado)*100)}% do orçamento.` });
        }
    });
    
    const bufGasto = gastosMes.filter(g=>g.categoria==='Buffer').reduce((s,g)=>s+g.valor,0);
    const bufPlanejado = getBufferValue() + bufGasto;
    if (bufGasto > bufPlanejado && bufPlanejado > 0) {
        alerts.push({ type: 'warning', message: `Buffer: você usou todo o espaço de folga do mês.` });
    }
    
    if (state.reservaSaldo < 700) {
        alerts.push({ type: 'warning', message: `Reserva de emergência abaixo de 1 salário (${formatMoney(state.reservaSaldo)}). Priorize completar a meta!` });
    }
    
    const container = document.getElementById('alertContainer');
    if (alerts.length === 0) {
        container.innerHTML = '';
        return;
    }
    
    container.innerHTML = alerts.map(a => `
        <div class="alert alert-warning">
            <span class="alert-icon">⚠️</span>
            <div class="alert-content">${a.message}</div>
        </div>
    `).join('');
}

function updateAll() { 
    updateSidebar(); 
    updateDashboard(); 
    updateGastosTable(); 
    updateAnalise(); 
    updateMetas(); 
    updateInvestimentos(); 
    updateReserva(); 
    updateConfig(); 
    updateCharts(); 
    updateAlerts(); 
}

function showToast(msg) { 
    const t = document.getElementById('toast'); 
    t.textContent = msg; 
    t.classList.add('show'); 
    setTimeout(() => t.classList.remove('show'), 3000); 
}

function showConfirm(title, msg, onConfirm) {
    const modal = document.getElementById('confirmModal');
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-message').textContent = msg;
    const confirmBtn = document.getElementById('modalConfirm');
    const cancelBtn = document.getElementById('modalCancel');
    
    const handler = () => { 
        onConfirm(); 
        modal.classList.remove('active'); 
        confirmBtn.removeEventListener('click', handler); 
        cancelBtn.removeEventListener('click', cancelHandler); 
    };
    const cancelHandler = () => { 
        modal.classList.remove('active'); 
        confirmBtn.removeEventListener('click', handler); 
        cancelBtn.removeEventListener('click', cancelHandler); 
    };
    
    confirmBtn.addEventListener('click', handler);
    cancelBtn.addEventListener('click', cancelHandler);
    modal.classList.add('active');
}

// ===== ACTIONS EXPORTADAS =====
const app = {
    addGasto: () => {
        const data = document.getElementById('g-data').value;
        const desc = document.getElementById('g-desc').value.trim();
        const cat = document.getElementById('g-cat').value;
        const valor = parseFloat(document.getElementById('g-val').value);
        const obs = document.getElementById('g-obs').value;
        
        if (!desc || !cat || isNaN(valor) || valor <= 0) {
            showToast('⚠️ Preencha todos os campos corretamente!');
            return;
        }
        
        state.gastos.push({ data, descricao: desc, categoria: cat, valor, obs, id: Date.now() });
        saveState();
        document.getElementById('g-desc').value = '';
        document.getElementById('g-val').value = '';
        document.getElementById('g-obs').value = '';
        document.getElementById('g-cat').value = '';
        showToast('✅ Gasto adicionado com sucesso!');
        updateAll();
    },
    
    removeGasto: (idx) => {
        showConfirm('Excluir Gasto', 'Tem certeza que deseja excluir este gasto?', () => {
            state.gastos.splice(idx, 1);
            saveState();
            showToast('🗑️ Gasto removido');
            updateAll();
        });
    },
    
    addMeta: () => {
        const nome = document.getElementById('meta-nome').value.trim();
        const valor = parseFloat(document.getElementById('meta-valor').value);
        
        if (!nome || isNaN(valor) || valor <= 0) {
            showToast('⚠️ Preencha nome e valor da meta!');
            return;
        }
        
        state.metas.push({ nome, valor, atual: 0, id: Date.now() });
        saveState();
        document.getElementById('meta-nome').value = '';
        document.getElementById('meta-valor').value = '';
        showToast('🎯 Meta criada com sucesso!');
        updateAll();
    },
    
    aportarMeta: (id) => {
        const input = document.getElementById(`aport-meta-${id}`);
        const valor = parseFloat(input.value);
        if (isNaN(valor) || valor <= 0) {
            showToast('⚠️ Digite um valor válido!');
            return;
        }
        const meta = state.metas.find(m => m.id === id);
        if (meta) {
            meta.atual = Math.min(meta.valor, (meta.atual || 0) + valor);
            saveState();
            input.value = '';
            showToast(`💰 R$ ${valor.toFixed(2)} aportado na meta!`);
            updateAll();
        }
    },
    
    deleteMeta: (id) => {
        showConfirm('Excluir Meta', 'Tem certeza que deseja excluir esta meta?', () => {
            state.metas = state.metas.filter(m => m.id !== id);
            saveState();
            showToast('🗑️ Meta removida');
            updateAll();
        });
    },
    
    addInvestimento: () => {
        const tipo = document.getElementById('inv-tipo').value;
        const valor = parseFloat(document.getElementById('inv-valor').value);
        
        if (isNaN(valor) || valor <= 0) {
            showToast('⚠️ Digite um valor válido!');
            return;
        }
        
        state.investimentos.push({ tipo, valor, id: Date.now(), data: new Date().toISOString() });
        saveState();
        document.getElementById('inv-valor').value = '';
        showToast(`📈 R$ ${valor.toFixed(2)} investido em ${tipo === 'RF' ? 'Renda Fixa' : 'FIIs'}!`);
        updateAll();
    },
    
    aportarReserva: () => {
        const valor = parseFloat(document.getElementById('r-aportar').value);
        if (isNaN(valor) || valor <= 0) {
            showToast('⚠️ Digite um valor válido!');
            return;
        }
        state.reservaSaldo += valor;
        saveState();
        document.getElementById('r-aportar').value = '';
        showToast(`🛡️ R$ ${valor.toFixed(2)} adicionado à reserva!`);
        updateAll();
    },
    
    saveConfig: () => {
        const keys = ['salario', 'fixos', 'investimento', 'reserva', 'namorada', 'pessoais'];
        keys.forEach(k => {
            const v = parseFloat(document.getElementById(`cfg-${k}`).value);
            if (!isNaN(v) && v >= 0) state.orcamento[k] = v;
        });
        saveState();
        showToast('⚙️ Configurações salvas!');
        updateAll();
    },
    
    resetData: () => {
        showConfirm('Resetar Dados', 'ATENÇÃO: Isso apagará TODOS os seus dados (gastos, metas, investimentos). Tem certeza?', () => {
            state = { 
                orcamento: { ...DEFAULT_ORCAMENTO }, 
                gastos: [], 
                reservaSaldo: 0, 
                investimentos: [], 
                metas: [] 
            };
            saveState();
            updateAll();
            showToast('🔄 Dados resetados com sucesso!');
        });
    },
    
    exportData: () => {
        const data = JSON.stringify(state, null, 2);
        const blob = new Blob([data], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `financas_${new Date().toISOString().split('T')[0]}.json`;
        a.click();
        URL.revokeObjectURL(url);
        showToast('📁 Dados exportados com sucesso!');
    },
    
    importData: () => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'application/json';
        input.onchange = (e) => {
            const file = e.target.files[0];
            const reader = new FileReader();
            reader.onload = (ev) => {
                try {
                    const data = JSON.parse(ev.target.result);
                    if (data.orcamento && data.gastos) {
                        state = data;
                        if (!state.investimentos) state.investimentos = [];
                        if (!state.metas) state.metas = [];
                        saveState();
                        updateAll();
                        showToast('📥 Dados importados com sucesso!');
                    } else {
                        showToast('❌ Arquivo inválido!');
                    }
                } catch {
                    showToast('❌ Erro ao ler o arquivo!');
                }
            };
            reader.readAsText(file);
        };
        input.click();
    }
};

// ===== INICIALIZAÇÃO =====
document.addEventListener('DOMContentLoaded', () => {
    loadState();
    updateAll();
    document.getElementById('g-data').valueAsDate = new Date();
    
    // Navegação
    document.querySelectorAll('.nav-item').forEach(btn => {
        btn.addEventListener('click', () => {
            const page = btn.dataset.page;
            document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
            document.getElementById(`sec-${page}`).classList.add('active');
            document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
            btn.classList.add('active');
            
            const titles = {
                dashboard: { title: 'Dashboard', sub: 'Visão geral do seu planejamento financeiro' },
                gastos: { title: 'Gastos', sub: 'Registre todas as suas despesas' },
                analise: { title: 'Análise', sub: 'Entenda onde seu dinheiro vai' },
                metas: { title: 'Metas', sub: 'Acompanhe seus objetivos financeiros' },
                investimentos: { title: 'Investimentos', sub: 'Gerencie sua carteira' },
                reserva: { title: 'Reserva', sub: 'Sua proteção financeira' },
                config: { title: 'Configurações', sub: 'Personalize seu orçamento' }
            };
            document.getElementById('page-title').textContent = titles[page]?.title || 'Dashboard';
            document.getElementById('page-sub').textContent = titles[page]?.sub || '';
            if (page === 'analise') updateCharts();
        });
    });
    
    // Menu mobile
    const menuToggle = document.getElementById('menuToggle');
    const sidebar = document.getElementById('sidebar');
    const sidebarClose = document.getElementById('sidebarClose');
    const overlay = document.getElementById('sidebarOverlay');
    
    menuToggle?.addEventListener('click', () => sidebar.classList.add('open'));
    sidebarClose?.addEventListener('click', () => sidebar.classList.remove('open'));
    overlay?.addEventListener('click', () => sidebar.classList.remove('open'));
    
    // Export/Import
    document.getElementById('exportBtn')?.addEventListener('click', () => app.exportData());
    document.getElementById('importBtn')?.addEventListener('click', () => app.importData());
});