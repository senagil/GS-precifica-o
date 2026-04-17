// ============================================================
//  GS Gestão de Precificação — app.js
// ============================================================

// ───────────────── DATABASE (localStorage) ──────────────────

const DB = {
  get: (key) => JSON.parse(localStorage.getItem('gs_' + key) || '[]'),
  set: (key, val) => localStorage.setItem('gs_' + key, JSON.stringify(val)),
  nextId: (key) => {
    const d = DB.get(key);
    return d.length ? Math.max(...d.map(i => i.id || 0)) + 1 : 1;
  }
};

// ──────────────────── NAVIGATION ─────────────────────────────

function navigate(page) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById('page-' + page).classList.add('active');
  document.querySelector(`[data-page="${page}"]`).classList.add('active');
  if (window.innerWidth <= 768) closeSidebar();
  // Render page
  const renders = {
    dashboard: renderDashboard,
    ingredientes: renderIngredientes,
    receitas: renderReceitas,
    precificacao: renderPrecificacao,
    gastos: renderGastos,
    historico: renderHistorico
  };
  if (renders[page]) renders[page]();
}

function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
  document.getElementById('overlay').classList.toggle('active');
}

function closeSidebar() {
  document.getElementById('sidebar').classList.remove('open');
}

// ─────────────────── TOAST ───────────────────────────────────

function toast(msg, type = 'success') {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = `toast ${type} show`;
  setTimeout(() => t.classList.remove('show'), 3000);
}

// ─────────────────── MODAL ───────────────────────────────────

function abrirModal(id) {
  document.getElementById('overlay').classList.add('active');
  const m = document.getElementById(id);
  m.style.display = 'flex';
  setTimeout(() => m.classList.add('active'), 10);
}

function fecharModal() {
  document.querySelectorAll('.modal').forEach(m => {
    m.classList.remove('active');
    setTimeout(() => { m.style.display = 'none'; }, 250);
  });
  document.getElementById('overlay').classList.remove('active');
  if (window.innerWidth <= 768) closeSidebar();
}

// ─────────────────── FORMATAR ────────────────────────────────

const R$ = (v) => 'R$ ' + Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// ═══════════════════════════════════════════════════════════════
//  INGREDIENTES
// ═══════════════════════════════════════════════════════════════

function abrirModalIngrediente(id = null) {
  document.getElementById('modal-ingrediente-title').textContent = id ? 'Editar Ingrediente' : 'Novo Ingrediente';
  document.getElementById('ing-id').value = '';
  document.getElementById('ing-nome').value = '';
  document.getElementById('ing-unidade').value = 'kg';
  document.getElementById('ing-qtd').value = '';
  document.getElementById('ing-custo').value = '';
  document.getElementById('ing-custo-unit').value = '';
  document.getElementById('ing-categoria').value = 'base';

  if (id) {
    const ing = DB.get('ingredientes').find(i => i.id === id);
    if (ing) {
      document.getElementById('ing-id').value = ing.id;
      document.getElementById('ing-nome').value = ing.nome;
      document.getElementById('ing-unidade').value = ing.unidade;
      document.getElementById('ing-qtd').value = ing.qtd;
      document.getElementById('ing-custo').value = ing.custo;
      document.getElementById('ing-custo-unit').value = R$(ing.custoUnit);
      document.getElementById('ing-categoria').value = ing.categoria || 'outros';
    }
  }
  abrirModal('modal-ingrediente');
}

function calcCustoUnit() {
  const qtd = parseFloat(document.getElementById('ing-qtd').value) || 0;
  const custo = parseFloat(document.getElementById('ing-custo').value) || 0;
  const unit = qtd > 0 ? custo / qtd : 0;
  document.getElementById('ing-custo-unit').value = unit > 0 ? R$(unit) : '';
}

function salvarIngrediente() {
  const nome = document.getElementById('ing-nome').value.trim();
  const unidade = document.getElementById('ing-unidade').value;
  const qtd = parseFloat(document.getElementById('ing-qtd').value);
  const custo = parseFloat(document.getElementById('ing-custo').value);

  if (!nome || !qtd || !custo) { toast('Preencha todos os campos obrigatórios.', 'error'); return; }

  const custoUnit = custo / qtd;
  const ingredientes = DB.get('ingredientes');
  const id = parseInt(document.getElementById('ing-id').value) || null;

  if (id) {
    const idx = ingredientes.findIndex(i => i.id === id);
    if (idx >= 0) ingredientes[idx] = { ...ingredientes[idx], nome, unidade, qtd, custo, custoUnit, categoria: document.getElementById('ing-categoria').value };
  } else {
    ingredientes.push({ id: DB.nextId('ingredientes'), nome, unidade, qtd, custo, custoUnit, categoria: document.getElementById('ing-categoria').value });
  }

  DB.set('ingredientes', ingredientes);
  fecharModal();
  renderIngredientes();
  toast(id ? 'Ingrediente atualizado!' : 'Ingrediente cadastrado!');
}

function deletarIngrediente(id) {
  if (!confirm('Excluir este ingrediente?')) return;
  DB.set('ingredientes', DB.get('ingredientes').filter(i => i.id !== id));
  renderIngredientes();
  toast('Ingrediente removido.', 'info');
}

function renderIngredientes() {
  const todos = DB.get('ingredientes');
  const busca = (document.getElementById('busca-ingrediente')?.value || '').toLowerCase();
  const lista = todos.filter(i => i.nome.toLowerCase().includes(busca));
  const tbody = document.getElementById('tbody-ingredientes');
  if (!tbody) return;

  if (lista.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6"><div class="empty-state"><div class="empty-icon">🧺</div><p>Nenhum ingrediente cadastrado ainda.</p></div></td></tr>`;
    return;
  }

  tbody.innerHTML = lista.map(i => `
    <tr>
      <td><strong>${i.nome}</strong></td>
      <td><span class="badge badge-amber">${i.unidade}</span></td>
      <td>${i.qtd} ${i.unidade}</td>
      <td>${R$(i.custo)}</td>
      <td><strong style="color:var(--amber-500)">${R$(i.custoUnit)}</strong> / ${i.unidade}</td>
      <td>
        <button class="btn-icon" onclick="abrirModalIngrediente(${i.id})" title="Editar">✏️</button>
        <button class="btn-icon" onclick="deletarIngrediente(${i.id})" title="Excluir">🗑</button>
      </td>
    </tr>
  `).join('');
}

function filtrarIngredientes() { renderIngredientes(); }

// ═══════════════════════════════════════════════════════════════
//  RECEITAS
// ═══════════════════════════════════════════════════════════════

let linhasIngrediente = [];

function abrirModalReceita(id = null) {
  document.getElementById('modal-receita-title').textContent = id ? 'Editar Receita' : 'Nova Receita';
  document.getElementById('rec-id').value = '';
  document.getElementById('rec-nome').value = '';
  document.getElementById('rec-rendimento').value = 1;
  document.getElementById('rec-tempo').value = 60;
  document.getElementById('rec-categoria').value = 'paes';
  linhasIngrediente = [];

  if (id) {
    const rec = DB.get('receitas').find(r => r.id === id);
    if (rec) {
      document.getElementById('rec-id').value = rec.id;
      document.getElementById('rec-nome').value = rec.nome;
      document.getElementById('rec-rendimento').value = rec.rendimento;
      document.getElementById('rec-tempo').value = rec.tempo;
      document.getElementById('rec-categoria').value = rec.categoria || 'paes';
      linhasIngrediente = rec.ingredientes.map(i => ({ ...i }));
    }
  }

  if (linhasIngrediente.length === 0) linhasIngrediente = [{ ingId: '', qtd: '' }];
  renderLinhasIngrediente();
  abrirModal('modal-receita');
}

function adicionarLinhaIngrediente() {
  linhasIngrediente.push({ ingId: '', qtd: '' });
  renderLinhasIngrediente();
}

function removerLinhaIngrediente(idx) {
  linhasIngrediente.splice(idx, 1);
  renderLinhasIngrediente();
}

function renderLinhasIngrediente() {
  const ingredientes = DB.get('ingredientes');
  const opts = ingredientes.map(i => `<option value="${i.id}">${i.nome} (${i.unidade})</option>`).join('');
  const lista = document.getElementById('ing-receita-lista');

  lista.innerHTML = linhasIngrediente.map((l, idx) => `
    <div class="ing-linha" id="ing-linha-${idx}">
      <select class="input" onchange="atualizarLinhaIng(${idx}, 'ingId', this.value)">
        <option value="">— Selecione —</option>
        ${ingredientes.map(i => `<option value="${i.id}" ${l.ingId == i.id ? 'selected' : ''}>${i.nome} (${i.unidade})</option>`).join('')}
      </select>
      <input type="number" class="input" placeholder="Qtd" step="0.001" min="0"
        value="${l.qtd}" onchange="atualizarLinhaIng(${idx}, 'qtd', this.value)">
      <div class="ing-custo-calc" id="custo-linha-${idx}">${calcCustoLinha(l)}</div>
      <button class="btn-icon" onclick="removerLinhaIngrediente(${idx})">✕</button>
    </div>
  `).join('');

  atualizarCustoTotalReceita();
}

function calcCustoLinha(l) {
  if (!l.ingId || !l.qtd) return '—';
  const ing = DB.get('ingredientes').find(i => i.id == l.ingId);
  if (!ing) return '—';
  return R$(ing.custoUnit * parseFloat(l.qtd));
}

function atualizarLinhaIng(idx, campo, valor) {
  linhasIngrediente[idx][campo] = campo === 'qtd' ? parseFloat(valor) : valor;
  document.getElementById(`custo-linha-${idx}`).textContent = calcCustoLinha(linhasIngrediente[idx]);
  atualizarCustoTotalReceita();
}

function atualizarCustoTotalReceita() {
  const total = linhasIngrediente.reduce((sum, l) => {
    if (!l.ingId || !l.qtd) return sum;
    const ing = DB.get('ingredientes').find(i => i.id == l.ingId);
    return sum + (ing ? ing.custoUnit * parseFloat(l.qtd || 0) : 0);
  }, 0);
  document.getElementById('custo-receita-total').textContent = R$(total);
}

function calcCustoReceita(ingredientes) {
  return ingredientes.reduce((sum, l) => {
    const ing = DB.get('ingredientes').find(i => i.id == l.ingId);
    return sum + (ing ? ing.custoUnit * parseFloat(l.qtd || 0) : 0);
  }, 0);
}

function salvarReceita() {
  const nome = document.getElementById('rec-nome').value.trim();
  const rendimento = parseInt(document.getElementById('rec-rendimento').value) || 1;
  const tempo = parseInt(document.getElementById('rec-tempo').value) || 0;
  const categoria = document.getElementById('rec-categoria').value;

  if (!nome) { toast('Informe o nome da receita.', 'error'); return; }

  const ings = linhasIngrediente.filter(l => l.ingId && l.qtd);
  if (ings.length === 0) { toast('Adicione pelo menos um ingrediente.', 'error'); return; }

  const custoTotal = calcCustoReceita(ings);
  const receitas = DB.get('receitas');
  const id = parseInt(document.getElementById('rec-id').value) || null;

  if (id) {
    const idx = receitas.findIndex(r => r.id === id);
    if (idx >= 0) receitas[idx] = { ...receitas[idx], nome, rendimento, tempo, categoria, ingredientes: ings, custoTotal };
  } else {
    receitas.push({ id: DB.nextId('receitas'), nome, rendimento, tempo, categoria, ingredientes: ings, custoTotal });
  }

  DB.set('receitas', receitas);
  fecharModal();
  renderReceitas();
  renderPrecificacao();
  toast(id ? 'Receita atualizada!' : 'Receita salva!');
}

function deletarReceita(id) {
  if (!confirm('Excluir esta receita?')) return;
  DB.set('receitas', DB.get('receitas').filter(r => r.id !== id));
  renderReceitas();
  toast('Receita removida.', 'info');
}

const CAT_ICONS = { paes: '🍞', bolos: '🎂', doces: '🍬', salgados: '🥟', biscoitos: '🍪', outros: '🍽️' };

function renderReceitas() {
  const todos = DB.get('receitas');
  const busca = (document.getElementById('busca-receita')?.value || '').toLowerCase();
  const lista = todos.filter(r => r.nome.toLowerCase().includes(busca));
  const container = document.getElementById('cards-receitas');
  if (!container) return;

  if (lista.length === 0) {
    container.innerHTML = `<div class="empty-state"><div class="empty-icon">📋</div><p>Nenhuma receita cadastrada.</p></div>`;
    return;
  }

  container.innerHTML = lista.map(r => `
    <div class="receita-card">
      <div class="receita-card-header">
        <div>
          <div class="receita-nome">${CAT_ICONS[r.categoria] || '🍽️'} ${r.nome}</div>
          <div class="receita-meta">
            <span class="badge badge-amber">${r.categoria}</span>
            <span class="badge badge-blue">⏱ ${r.tempo} min</span>
            <span class="badge badge-purple">🍽 ${r.rendimento} un</span>
          </div>
        </div>
      </div>
      <div class="receita-custo">${R$(r.custoTotal)} <span>custo total</span></div>
      <div style="font-size:0.82rem;color:var(--text-light);margin-top:4px">${R$(r.custoTotal / r.rendimento)} por unidade</div>
      <div class="receita-acoes">
        <button class="btn-primary" style="flex:1;padding:8px" onclick="calcularComReceita(${r.id})">💰 Precificar</button>
        <button class="btn-icon" onclick="abrirModalReceita(${r.id})">✏️</button>
        <button class="btn-icon" onclick="deletarReceita(${r.id})">🗑</button>
      </div>
    </div>
  `).join('');
}

function filtrarReceitas() { renderReceitas(); }

function calcularComReceita(id) {
  navigate('precificacao');
  setTimeout(() => {
    document.getElementById('sel-receita-calc').value = id;
    carregarReceitaCalc();
  }, 100);
}

// ═══════════════════════════════════════════════════════════════
//  PRECIFICAÇÃO / MARKUP
// ═══════════════════════════════════════════════════════════════

function renderPrecificacao() {
  const sel = document.getElementById('sel-receita-calc');
  if (!sel) return;
  const receitas = DB.get('receitas');
  sel.innerHTML = '<option value="">— Selecione uma receita —</option>' +
    receitas.map(r => `<option value="${r.id}">${CAT_ICONS[r.categoria] || '🍽️'} ${r.nome}</option>`).join('');
}

function carregarReceitaCalc() {
  const id = parseInt(document.getElementById('sel-receita-calc').value);
  const box = document.getElementById('resumo-receita-calc');

  if (!id) { box.style.display = 'none'; return; }

  const r = DB.get('receitas').find(rec => rec.id === id);
  if (!r) return;

  document.getElementById('rendimento').value = r.rendimento;

  // Detail ingredients
  const ings = r.ingredientes.map(l => {
    const ing = DB.get('ingredientes').find(i => i.id == l.ingId);
    if (!ing) return '';
    const custo = ing.custoUnit * parseFloat(l.qtd || 0);
    return `<p><span>${ing.nome} (${l.qtd} ${ing.unidade})</span><strong>${R$(custo)}</strong></p>`;
  }).join('');

  box.style.display = 'block';
  box.innerHTML = `
    <p><span>⏱ Tempo:</span><strong>${r.tempo} min</strong></p>
    <p><span>🍽 Rendimento:</span><strong>${r.rendimento} unidades</strong></p>
    <p><span>💰 Custo Total:</span><strong style="color:var(--amber-500)">${R$(r.custoTotal)}</strong></p>
    <div style="border-top:1px solid var(--border);margin:8px 0;padding-top:8px;font-size:0.82rem">
      ${ings}
    </div>
  `;

  calcularMarkup();
}

function calcularMarkup() {
  const id = parseInt(document.getElementById('sel-receita-calc').value);
  if (!id) return;

  const r = DB.get('receitas').find(rec => rec.id === id);
  if (!r) return;

  const markup = parseFloat(document.getElementById('markup-pct').value) || 0;
  const rateio = parseFloat(document.getElementById('rateio-pct').value) || 0;
  const rendimento = parseInt(document.getElementById('rendimento').value) || 1;
  const maoObra = parseFloat(document.getElementById('mao-obra').value) || 0;

  const gastoFixoTotal = DB.get('gastos').reduce((s, g) => s + parseFloat(g.valor), 0);
  const rateioValor = gastoFixoTotal * (rateio / 100);

  const custoIngredientes = r.custoTotal;
  const custoTotal = custoIngredientes + maoObra + rateioValor;
  const custoPorUnidade = custoTotal / rendimento;
  const markupValor = custoPorUnidade * (markup / 100);
  const precoSugerido = custoPorUnidade + markupValor;
  const lucroPorUnidade = markupValor;
  const lucroTotal = lucroPorUnidade * rendimento;

  const resultado = document.getElementById('resultado-calc');
  resultado.innerHTML = `
    <div class="resultado-content">
      <div class="resultado-titulo">📊 ${r.nome}</div>

      <div class="resultado-linha">
        <span class="rl-label">Custo ingredientes</span>
        <span class="rl-value">${R$(custoIngredientes)}</span>
      </div>
      <div class="resultado-linha">
        <span class="rl-label">Mão de obra</span>
        <span class="rl-value">${R$(maoObra)}</span>
      </div>
      <div class="resultado-linha">
        <span class="rl-label">Rateio gastos fixos (${rateio}%)</span>
        <span class="rl-value">${R$(rateioValor)}</span>
      </div>
      <div class="resultado-linha">
        <span class="rl-label"><strong>Custo total</strong></span>
        <span class="rl-value"><strong>${R$(custoTotal)}</strong></span>
      </div>
      <div class="resultado-linha">
        <span class="rl-label">Rendimento</span>
        <span class="rl-value">${rendimento} unidades</span>
      </div>
      <div class="resultado-linha">
        <span class="rl-label">Custo por unidade</span>
        <span class="rl-value">${R$(custoPorUnidade)}</span>
      </div>
      <div class="resultado-linha">
        <span class="rl-label">Markup (${markup}%)</span>
        <span class="rl-value pos">+ ${R$(markupValor)}</span>
      </div>
      <div class="resultado-linha">
        <span class="rl-label">Lucro total (lote)</span>
        <span class="rl-value pos">${R$(lucroTotal)}</span>
      </div>
      <div class="resultado-linha destaque">
        <span class="rl-label">💰 Preço sugerido / unidade</span>
        <span class="rl-value">${R$(precoSugerido)}</span>
      </div>

      <button class="btn-salvar-hist" onclick="salvarHistorico(${JSON.stringify({
        receitaId: r.id, nome: r.nome, custoIngredientes, maoObra, rateioValor,
        custoTotal, custoPorUnidade, markup, precoSugerido, lucroPorUnidade, lucroTotal, rendimento
      }).replace(/'/g, "&#39;")})">
        💾 Salvar no Histórico
      </button>
    </div>
  `;
}

// ═══════════════════════════════════════════════════════════════
//  GASTOS FIXOS
// ═══════════════════════════════════════════════════════════════

function abrirModalGasto(id = null) {
  document.getElementById('modal-gasto-title').textContent = id ? 'Editar Gasto' : 'Novo Gasto Fixo';
  document.getElementById('gasto-id').value = '';
  document.getElementById('gasto-desc').value = '';
  document.getElementById('gasto-cat').value = 'aluguel';
  document.getElementById('gasto-valor').value = '';
  document.getElementById('gasto-rec').value = 'mensal';

  if (id) {
    const g = DB.get('gastos').find(g => g.id === id);
    if (g) {
      document.getElementById('gasto-id').value = g.id;
      document.getElementById('gasto-desc').value = g.desc;
      document.getElementById('gasto-cat').value = g.cat;
      document.getElementById('gasto-valor').value = g.valor;
      document.getElementById('gasto-rec').value = g.rec;
    }
  }
  abrirModal('modal-gasto');
}

function salvarGasto() {
  const desc = document.getElementById('gasto-desc').value.trim();
  const valor = parseFloat(document.getElementById('gasto-valor').value);
  if (!desc || !valor) { toast('Preencha descrição e valor.', 'error'); return; }

  const gastos = DB.get('gastos');
  const id = parseInt(document.getElementById('gasto-id').value) || null;
  const novo = { desc, cat: document.getElementById('gasto-cat').value, valor, rec: document.getElementById('gasto-rec').value };

  if (id) {
    const idx = gastos.findIndex(g => g.id === id);
    if (idx >= 0) gastos[idx] = { ...gastos[idx], ...novo };
  } else {
    gastos.push({ id: DB.nextId('gastos'), ...novo });
  }

  DB.set('gastos', gastos);
  fecharModal();
  renderGastos();
  toast(id ? 'Gasto atualizado!' : 'Gasto cadastrado!');
}

function deletarGasto(id) {
  if (!confirm('Excluir este gasto?')) return;
  DB.set('gastos', DB.get('gastos').filter(g => g.id !== id));
  renderGastos();
  toast('Gasto removido.', 'info');
}

function renderGastos() {
  const gastos = DB.get('gastos');
  const total = gastos.reduce((s, g) => s + g.valor, 0);

  const sumEl = document.getElementById('gastos-summary');
  if (sumEl) {
    const cats = [...new Set(gastos.map(g => g.cat))];
    sumEl.innerHTML = `
      <div class="gasto-sum-card">
        <div class="gasto-sum-label">Total Mensal</div>
        <div class="gasto-sum-value" style="color:var(--red-500)">${R$(total)}</div>
      </div>
      <div class="gasto-sum-card">
        <div class="gasto-sum-label">Nº de Gastos</div>
        <div class="gasto-sum-value">${gastos.length}</div>
      </div>
      <div class="gasto-sum-card">
        <div class="gasto-sum-label">Categorias</div>
        <div class="gasto-sum-value">${cats.length}</div>
      </div>
    `;
  }

  const tbody = document.getElementById('tbody-gastos');
  if (!tbody) return;

  if (gastos.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5"><div class="empty-state"><div class="empty-icon">📌</div><p>Nenhum gasto fixo cadastrado.</p></div></td></tr>`;
    return;
  }

  tbody.innerHTML = gastos.map(g => `
    <tr>
      <td><strong>${g.desc}</strong></td>
      <td><span class="badge badge-blue">${g.cat}</span></td>
      <td><strong style="color:var(--red-500)">${R$(g.valor)}</strong></td>
      <td><span class="badge badge-amber">${g.rec}</span></td>
      <td>
        <button class="btn-icon" onclick="abrirModalGasto(${g.id})">✏️</button>
        <button class="btn-icon" onclick="deletarGasto(${g.id})">🗑</button>
      </td>
    </tr>
  `).join('');
}

// ═══════════════════════════════════════════════════════════════
//  HISTÓRICO
// ═══════════════════════════════════════════════════════════════

function salvarHistorico(data) {
  const hist = DB.get('historico');
  hist.unshift({
    id: Date.now(),
    data: new Date().toLocaleString('pt-BR'),
    ...data
  });
  DB.set('historico', hist);
  toast('Salvo no histórico! 📁', 'success');
}

function limparHistorico() {
  if (!confirm('Limpar todo o histórico?')) return;
  DB.set('historico', []);
  renderHistorico();
  toast('Histórico limpo.', 'info');
}

function deletarHistoricoItem(id) {
  DB.set('historico', DB.get('historico').filter(h => h.id !== id));
  renderHistorico();
  toast('Item removido.', 'info');
}

function renderHistorico() {
  const todos = DB.get('historico');
  const busca = (document.getElementById('busca-historico')?.value || '').toLowerCase();
  const lista = todos.filter(h => h.nome.toLowerCase().includes(busca));
  const container = document.getElementById('historico-lista');
  if (!container) return;

  if (lista.length === 0) {
    container.innerHTML = `<div class="empty-state"><div class="empty-icon">🗂️</div><p>Nenhum cálculo salvo ainda.</p></div>`;
    return;
  }

  container.innerHTML = lista.map(h => `
    <div class="historico-item">
      <div class="hist-header">
        <div>
          <div class="hist-nome">🧾 ${h.nome}</div>
          <div class="hist-data">📅 ${h.data}</div>
        </div>
        <button class="btn-icon" onclick="deletarHistoricoItem(${h.id})">🗑</button>
      </div>
      <div class="hist-grid">
        <div class="hist-item">
          <div class="hist-item-label">Custo total</div>
          <div class="hist-item-value">${R$(h.custoTotal)}</div>
        </div>
        <div class="hist-item">
          <div class="hist-item-label">Custo / un</div>
          <div class="hist-item-value">${R$(h.custoPorUnidade)}</div>
        </div>
        <div class="hist-item">
          <div class="hist-item-label">Markup</div>
          <div class="hist-item-value">${h.markup}%</div>
        </div>
        <div class="hist-item">
          <div class="hist-item-label">💰 Preço sugerido</div>
          <div class="hist-item-value" style="color:var(--amber-500);font-size:1.1rem">${R$(h.precoSugerido)}</div>
        </div>
        <div class="hist-item">
          <div class="hist-item-label">Lucro / un</div>
          <div class="hist-item-value" style="color:var(--green-500)">${R$(h.lucroPorUnidade)}</div>
        </div>
        <div class="hist-item">
          <div class="hist-item-label">Rendimento</div>
          <div class="hist-item-value">${h.rendimento} un</div>
        </div>
      </div>
    </div>
  `).join('');
}

function filtrarHistorico() { renderHistorico(); }

// ═══════════════════════════════════════════════════════════════
//  DASHBOARD
// ═══════════════════════════════════════════════════════════════

function renderDashboard() {
  const ingredientes = DB.get('ingredientes');
  const receitas = DB.get('receitas');
  const gastos = DB.get('gastos');
  const historico = DB.get('historico');

  const totalGastos = gastos.reduce((s, g) => s + g.valor, 0);
  const melhorLucro = historico.length ? Math.max(...historico.map(h => h.lucroPorUnidade)) : 0;

  const statsEl = document.getElementById('stats-grid');
  if (statsEl) {
    statsEl.innerHTML = `
      <div class="stat-card">
        <div class="stat-icon amber">🧺</div>
        <div class="stat-info">
          <div class="stat-value">${ingredientes.length}</div>
          <div class="stat-label">Ingredientes cadastrados</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon green">📋</div>
        <div class="stat-info">
          <div class="stat-value">${receitas.length}</div>
          <div class="stat-label">Receitas</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon red">📌</div>
        <div class="stat-info">
          <div class="stat-value">${R$(totalGastos)}</div>
          <div class="stat-label">Gastos fixos/mês</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon purple">🗂️</div>
        <div class="stat-info">
          <div class="stat-value">${historico.length}</div>
          <div class="stat-label">Cálculos salvos</div>
        </div>
      </div>
    `;
  }

  // Top produtos
  const topEl = document.getElementById('top-produtos');
  if (topEl) {
    const sorted = [...historico].sort((a, b) => b.lucroPorUnidade - a.lucroPorUnidade).slice(0, 5);
    if (sorted.length === 0) {
      topEl.innerHTML = '<p style="color:var(--text-light);font-size:0.85rem">Nenhum cálculo salvo ainda.</p>';
    } else {
      topEl.innerHTML = sorted.map(h => `
        <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 0;border-bottom:1px solid var(--border)">
          <span style="font-size:0.9rem">${h.nome}</span>
          <span style="font-weight:700;color:var(--green-500)">${R$(h.lucroPorUnidade)}/un</span>
        </div>
      `).join('');
    }
  }

  // Alertas
  const alertasEl = document.getElementById('alertas');
  if (alertasEl) {
    const alertas = [];
    if (ingredientes.length === 0) alertas.push({ tipo: 'amber', msg: '⚠️ Cadastre ingredientes para usar o sistema.' });
    if (receitas.length === 0) alertas.push({ tipo: 'blue', msg: '📋 Crie sua primeira receita.' });
    if (gastos.length === 0) alertas.push({ tipo: 'red', msg: '📌 Adicione seus gastos fixos para um markup mais preciso.' });
    if (alertas.length === 0) alertas.push({ tipo: 'green', msg: '✅ Sistema configurado corretamente!' });

    alertasEl.innerHTML = alertas.map(a => `
      <div class="badge badge-${a.tipo}" style="display:block;margin-bottom:8px;padding:10px 14px;border-radius:10px;font-size:0.85rem;font-weight:400">${a.msg}</div>
    `).join('');
  }
}

// ═══════════════════════════════════════════════════════════════
//  IA INTEGRATION
// ═══════════════════════════════════════════════════════════════

function openIA() {
  document.getElementById('ia-prompt').value = '';
  document.getElementById('ia-resposta').style.display = 'none';
  abrirModal('modal-ia');
}

function setIAPrompt(txt) {
  document.getElementById('ia-prompt').value = txt;
}

async function consultarIA() {
  const prompt = document.getElementById('ia-prompt').value.trim();
  if (!prompt) { toast('Digite sua pergunta.', 'error'); return; }

  const btn = document.getElementById('btn-ia-send');
  const respostaEl = document.getElementById('ia-resposta');

  btn.disabled = true;
  btn.textContent = 'Consultando IA...';
  respostaEl.style.display = 'block';
  respostaEl.innerHTML = '<div class="ia-loading">⏳ Aguardando resposta da IA...</div>';

  // Build context from current DB
  const ings = DB.get('ingredientes');
  const receitas = DB.get('receitas');
  const gastos = DB.get('gastos');
  const totalGastos = gastos.reduce((s, g) => s + g.valor, 0);

  const contexto = `
Você é um consultor especialista em precificação e gestão para padarias.
Contexto atual do sistema do usuário:
- Ingredientes cadastrados: ${ings.length} (${ings.map(i => i.nome).slice(0, 5).join(', ')}${ings.length > 5 ? '...' : ''})
- Receitas cadastradas: ${receitas.length} (${receitas.map(r => r.nome).slice(0, 3).join(', ')}${receitas.length > 3 ? '...' : ''})
- Total de gastos fixos mensais: R$ ${totalGastos.toFixed(2)}
Responda de forma prática, objetiva e em português. Use emojis para tornar a resposta mais visual. Máximo 300 palavras.
  `.trim();

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1000,
        system: contexto,
        messages: [{ role: 'user', content: prompt }]
      })
    });

    const data = await response.json();

    if (data.content && data.content[0]) {
      respostaEl.textContent = data.content[0].text;
    } else if (data.error) {
      respostaEl.textContent = '⚠️ ' + (data.error.message || 'Erro na consulta. Tente novamente.');
    } else {
      respostaEl.textContent = '⚠️ Resposta inválida da IA.';
    }
  } catch (e) {
    // Fallback com resposta local baseada em palavras-chave
    respostaEl.textContent = gerarRespostaLocal(prompt);
  }

  btn.disabled = false;
  btn.textContent = 'Perguntar à IA ✨';
}

function gerarRespostaLocal(prompt) {
  const p = prompt.toLowerCase();
  if (p.includes('markup') || p.includes('precif')) {
    return `💡 Dica de Markup para Padaria:\n\nPara produtos de padaria, o markup recomendado varia por categoria:\n\n🍞 Pães: 80–120% sobre o custo\n🎂 Bolos decorados: 150–250%\n🥟 Salgados: 100–150%\n🍪 Biscoitos/Doces: 120–200%\n\nFormula básica:\nPreço = Custo Total × (1 + Markup/100)\n\nLembre-se de incluir gastos fixos (aluguel, energia) no rateio do custo para cobrir todas as despesas.`;
  } else if (p.includes('gasto') || p.includes('fixo') || p.includes('equilíbrio')) {
    return `📌 Gastos Fixos em Padaria:\n\nPrincipais gastos a considerar:\n\n🏠 Aluguel: 15-25% do faturamento\n⚡ Energia: 5-8%\n👥 Funcionários: 25-35%\n🔧 Manutenção: 2-4%\n📦 Embalagens: 3-5%\n\nPonto de equilíbrio = Gastos Fixos ÷ Margem de Contribuição\n\nCadastre todos seus gastos fixos no sistema para que o rateio no markup seja calculado automaticamente!`;
  } else {
    return `🥐 Dica para sua Padaria:\n\nAlgumas práticas recomendadas para gestão de precificação:\n\n✅ Atualize os preços dos ingredientes mensalmente\n✅ Inclua TODOS os gastos fixos no sistema\n✅ Use markup diferente por categoria de produto\n✅ Revise os preços a cada 3 meses\n✅ Considere a mão de obra no custo das receitas\n\nUse os campos de Markup e Rateio na calculadora para chegar ao preço ideal!`;
  }
}

// ═══════════════════════════════════════════════════════════════
//  PWA SERVICE WORKER REGISTRATION
// ═══════════════════════════════════════════════════════════════

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js')
      .then(() => console.log('SW registrado ✅'))
      .catch(err => console.log('SW erro:', err));
  });
}

// ═══════════════════════════════════════════════════════════════
//  INIT
// ═══════════════════════════════════════════════════════════════

document.addEventListener('DOMContentLoaded', () => {
  // Seed sample data if empty
  if (DB.get('ingredientes').length === 0) {
    DB.set('ingredientes', [
      { id: 1, nome: 'Farinha de Trigo', unidade: 'kg', qtd: 5, custo: 15.90, custoUnit: 3.18, categoria: 'base' },
      { id: 2, nome: 'Açúcar Refinado', unidade: 'kg', qtd: 2, custo: 8.60, custoUnit: 4.30, categoria: 'acucares' },
      { id: 3, nome: 'Manteiga', unidade: 'kg', qtd: 1, custo: 28.90, custoUnit: 28.90, categoria: 'gorduras' },
      { id: 4, nome: 'Ovos', unidade: 'dz', qtd: 2, custo: 18.00, custoUnit: 9.00, categoria: 'ovos' },
      { id: 5, nome: 'Leite Integral', unidade: 'l', qtd: 2, custo: 9.80, custoUnit: 4.90, categoria: 'laticinios' },
      { id: 6, nome: 'Fermento Biológico', unidade: 'g', qtd: 500, custo: 12.00, custoUnit: 0.024, categoria: 'fermentos' },
    ]);
  }

  if (DB.get('receitas').length === 0) {
    DB.set('receitas', [
      {
        id: 1, nome: 'Pão Francês', categoria: 'paes', rendimento: 20, tempo: 120,
        ingredientes: [
          { ingId: 1, qtd: 0.5 }, { ingId: 6, qtd: 10 }, { ingId: 5, qtd: 0.25 }
        ],
        custoTotal: 1.59 + 0.24 + 1.225
      },
      {
        id: 2, nome: 'Bolo de Cenoura', categoria: 'bolos', rendimento: 12, tempo: 90,
        ingredientes: [
          { ingId: 1, qtd: 0.3 }, { ingId: 2, qtd: 0.25 }, { ingId: 3, qtd: 0.1 }, { ingId: 4, qtd: 0.25 }
        ],
        custoTotal: 0.954 + 1.075 + 2.89 + 2.25
      }
    ]);
  }

  if (DB.get('gastos').length === 0) {
    DB.set('gastos', [
      { id: 1, desc: 'Aluguel', cat: 'aluguel', valor: 1500, rec: 'mensal' },
      { id: 2, desc: 'Energia Elétrica', cat: 'energia', valor: 450, rec: 'mensal' },
      { id: 3, desc: 'Água', cat: 'agua', valor: 120, rec: 'mensal' },
    ]);
  }

  renderDashboard();
});
