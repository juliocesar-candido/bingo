/* Interface e armazenamento (tudo fica salvo neste navegador). */
(function () {
  'use strict';

  const CHAVE = 'bingo-dados-v1';
  const $ = (id) => document.getElementById(id);
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  let dados = carregar();
  let avisados = new Set(); // ganhadores que já apareceram no aviso

  /* ---------- armazenamento ---------- */

  function novoEvento(nome) {
    const alfabeto = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const bytes = crypto.getRandomValues(new Uint8Array(3));
    return {
      id: Date.now().toString(36) + bytes.join(''),
      prefixo: [...bytes].map((b) => alfabeto[b % alfabeto.length]).join(''),
      nome, premio: '', data: '',
      centroLivre: true, modo: 'cheia', soVendidas: true,
      cartelas: [], sorteados: [],
    };
  }

  function valido(d) {
    return d && Array.isArray(d.eventos) && d.eventos.length > 0 && d.eventos.every((e) =>
      e && typeof e.id === 'string' && /^[A-Z0-9]+$/.test(e.prefixo) &&
      Array.isArray(e.sorteados) && e.sorteados.every(Number.isInteger) &&
      Array.isArray(e.cartelas) && e.cartelas.every((c) =>
        Number.isInteger(c.num) && /^[A-Z0-9]+-\d+$/.test(c.codigo) &&
        typeof c.nome === 'string' && typeof c.telefone === 'string' &&
        Array.isArray(c.grade) && c.grade.length === 5 &&
        c.grade.every((l) => Array.isArray(l) && l.length === 5 && l.every(Number.isInteger))));
  }

  function carregar() {
    try {
      const salvo = localStorage.getItem(CHAVE);
      if (salvo) {
        const d = JSON.parse(salvo);
        if (valido(d)) return d;
        localStorage.setItem(CHAVE + '-corrompido', salvo);
      }
    } catch (e) { console.error(e); }
    const e = novoEvento('Meu Bingo');
    return { atual: e.id, eventos: [e] };
  }

  function salvar() {
    try {
      localStorage.setItem(CHAVE, JSON.stringify(dados));
    } catch (e) {
      alert('Não foi possível salvar no navegador. Faça um backup agora (botão "Salvar backup").');
    }
  }

  const evento = () => dados.eventos.find((e) => e.id === dados.atual) || dados.eventos[0];

  function baixar(nome, conteudo, tipo) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([conteudo], { type: tipo }));
    a.download = nome;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  // Aceita código completo (lido pelo leitor) ou o número da cartela.
  function acharCartela(texto) {
    const t = texto.trim().toUpperCase().replace(/['’]/g, '-'); // leitor em teclado ABNT
    if (/^\d+$/.test(t)) return evento().cartelas.find((c) => c.num === Number(t));
    return evento().cartelas.find((c) => c.codigo === t);
  }

  /* ---------- cartelas ---------- */

  function htmlCartela(c, ev, marcados) {
    const celulas = c.grade.flat().map((n) => {
      const marcada = marcados && (n === 0 || marcados.has(n));
      return `<div class="${marcada ? 'marcada' : ''}${n === 0 ? ' livre' : ''}">${n || 'LIVRE'}</div>`;
    }).join('');
    const detalhes = [ev.premio && 'Prêmio: ' + ev.premio,
      ev.data && ev.data.split('-').reverse().join('/')].filter(Boolean).join(' · ');
    return `<article class="cartela">
      <h3>${esc(ev.nome)}</h3>
      <p>${esc(detalhes)}</p>
      <div class="grade">${Bingo.LETRAS.map((l) => `<b>${l}</b>`).join('')}${celulas}</div>
      <div class="rodape">${Barcode.svg(c.codigo)}<strong>${c.codigo}</strong></div>
    </article>`;
  }

  function desenharFolhas() {
    const ev = evento();
    const porFolha = Number($('por-folha').value);
    let html = '';
    for (let i = 0; i < ev.cartelas.length; i += porFolha) {
      html += `<div class="folha f${porFolha}">` +
        ev.cartelas.slice(i, i + porFolha).map((c) => htmlCartela(c, ev)).join('') + '</div>';
    }
    $('folhas').innerHTML = html;
    const vendidas = ev.cartelas.filter((c) => c.nome).length;
    $('resumo').textContent = `${ev.cartelas.length} cartelas geradas, ${vendidas} vendidas.`;
  }

  /* ---------- vendas ---------- */

  function interpretarCartelas(texto) {
    const achadas = new Map();
    const erros = [];
    for (const parte of texto.split(/[,;\s]+/).filter(Boolean)) {
      const faixa = parte.match(/^(\d+)-(\d+)$/);
      if (faixa) {
        const [de, ate] = [Number(faixa[1]), Number(faixa[2])];
        if (de > ate || ate - de > 2000) { erros.push(parte); continue; }
        for (let n = de; n <= ate; n++) {
          const c = acharCartela(String(n));
          c ? achadas.set(c.num, c) : erros.push(String(n));
        }
      } else {
        const c = acharCartela(parte);
        c ? achadas.set(c.num, c) : erros.push(parte);
      }
    }
    return { cartelas: [...achadas.values()], erros };
  }

  function desenharTabela() {
    const termo = $('busca').value.trim().toLowerCase();
    const filtro = $('filtro').value;
    const lista = evento().cartelas.filter((c) => {
      if (filtro === 'vendidas' && !c.nome) return false;
      if (filtro === 'livres' && c.nome) return false;
      return `${c.codigo} ${c.nome} ${c.telefone}`.toLowerCase().includes(termo);
    });
    $('tabela').innerHTML = lista.map((c) => `<tr>
      <td>${c.codigo}</td>
      <td><input data-num="${c.num}" data-campo="nome" value="${esc(c.nome)}" aria-label="Nome da cartela ${c.num}"></td>
      <td><input data-num="${c.num}" data-campo="telefone" value="${esc(c.telefone)}" aria-label="Telefone da cartela ${c.num}"></td>
      <td>${c.nome ? `<button data-liberar="${c.num}">Liberar</button>` : ''}</td>
    </tr>`).join('') || '<tr><td colspan="4">Nenhuma cartela.</td></tr>';
  }

  /* ---------- sorteio ---------- */

  function situacao() {
    const ev = evento();
    const marcados = new Set(ev.sorteados);
    return ev.cartelas
      .filter((c) => !ev.soVendidas || c.nome)
      .map((c) => ({ c, resto: Bingo.faltam(c.grade, marcados, ev.modo) }))
      .sort((a, b) => a.resto.length - b.resto.length || a.c.num - b.c.num);
  }

  const dono = (c) => c.nome
    ? esc(c.nome) + (c.telefone ? ` (${esc(c.telefone)})` : '')
    : '<em>cartela não vendida</em>';

  function desenharSorteio() {
    const ev = evento();
    const marcados = new Set(ev.sorteados);

    $('painel-numeros').innerHTML = Bingo.LETRAS.map((letra, l) =>
      `<b>${letra}</b>` + Array.from({ length: 15 }, (_, i) => {
        const n = l * 15 + i + 1;
        return `<button data-bola="${n}" class="${marcados.has(n) ? 'saiu' : ''}">${n}</button>`;
      }).join('')).join('');

    const ultimo = ev.sorteados[ev.sorteados.length - 1];
    $('ultimo').innerHTML = ultimo
      ? `<span class="bola">${Bingo.letra(ultimo)} ${ultimo}</span>
         <span>${ev.sorteados.length} números sorteados. Anteriores: ${ev.sorteados.slice(-6, -1).reverse().join(', ') || '-'}</span>`
      : '<span>Nenhum número sorteado ainda.</span>';

    const lista = situacao();
    const ganhou = lista.filter((x) => x.resto.length === 0);
    $('ganhadores').innerHTML = ganhou.length
      ? `<div class="vitoria"><h2>BINGO! ${ganhou.length > 1 ? ganhou.length + ' cartelas ganhadoras' : 'Temos ganhador'}</h2>` +
        ganhou.map((x) => `<p>${dono(x.c)} · cartela ${x.c.codigo}</p>`).join('') + '</div>'
      : '';

    $('quase').innerHTML = lista.filter((x) => x.resto.length > 0).slice(0, 10).map((x) =>
      `<li><strong>${x.c.codigo}</strong> ${dono(x.c)}: faltam ${x.resto.length}` +
      (x.resto.length <= 5 ? ` (${x.resto.join(', ')})` : '') + '</li>').join('') ||
      '<li>Nenhuma cartela concorrendo.</li>';

    if (!ev.cartelas.length) $('s-aviso').textContent = 'Gere as cartelas antes do sorteio.';
    else if (ev.soVendidas && !ev.cartelas.some((c) => c.nome))
      $('s-aviso').textContent = 'Atenção: nenhuma cartela foi registrada como vendida, então ninguém está concorrendo.';

    const novos = ganhou.filter((x) => !avisados.has(x.c.codigo));
    avisados = new Set(ganhou.map((x) => x.c.codigo));
    if (novos.length) {
      $('aviso-nomes').innerHTML = novos.map((x) =>
        `<p class="nome">${dono(x.c)}</p><p>Cartela ${x.c.codigo}</p>`).join('');
      if (!$('aviso-ganhador').open) $('aviso-ganhador').showModal();
    }

    desenharConferida();
  }

  function desenharConferida() {
    const texto = $('conferir').value;
    if (!texto.trim()) { $('conferida').innerHTML = ''; return; }
    const c = acharCartela(texto);
    if (!c) { $('conferida').textContent = 'Cartela não encontrada neste bingo.'; return; }
    const ev = evento();
    const resto = Bingo.faltam(c.grade, ev.sorteados, ev.modo);
    const concorre = !ev.soVendidas || c.nome;
    $('conferida').innerHTML = `<p>${dono(c)}<br>${!concorre ? 'Não está concorrendo.'
      : resto.length ? 'Faltam ' + resto.length + ' números.' : '<strong>Cartela premiada!</strong>'}</p>` +
      htmlCartela(c, ev, new Set(ev.sorteados));
  }

  function marcar(n) {
    const ev = evento();
    if (!Number.isInteger(n) || n < 1 || n > 75) {
      $('s-aviso').textContent = 'Digite um número de 1 a 75.';
      return;
    }
    if (ev.sorteados.includes(n)) {
      $('s-aviso').textContent = `O número ${n} já foi marcado.`;
      return;
    }
    $('s-aviso').textContent = '';
    ev.sorteados.push(n);
    salvar();
    desenharSorteio();
  }

  /* ---------- geral ---------- */

  function desenhar() {
    const ev = evento();
    dados.atual = ev.id;
    $('evento').innerHTML = dados.eventos.map((e) =>
      `<option value="${esc(e.id)}" ${e.id === ev.id ? 'selected' : ''}>${esc(e.nome)}</option>`).join('');
    $('nome-evento').value = ev.nome;
    $('premio').value = ev.premio;
    $('data').value = ev.data;
    $('centro-livre').checked = ev.centroLivre;
    $('centro-livre').disabled = ev.cartelas.length > 0;
    $('modo').value = ev.modo;
    $('so-vendidas').checked = ev.soVendidas;
    $('s-aviso').textContent = '';
    $('v-aviso').textContent = '';
    desenharFolhas();
    desenharTabela();
    desenharSorteio();
  }

  function trocarEvento() {
    avisados = new Set();
    $('conferir').value = '';
    salvar();
    desenhar();
  }

  document.querySelector('nav').addEventListener('click', (e) => {
    const aba = e.target.dataset.aba;
    if (!aba) return;
    document.querySelectorAll('nav button').forEach((b) => b.classList.toggle('ativa', b === e.target));
    document.querySelectorAll('main > section').forEach((s) => { s.hidden = s.id !== 'aba-' + aba; });
    desenhar();
  });

  $('evento').addEventListener('change', (e) => { dados.atual = e.target.value; trocarEvento(); });

  $('novo-evento').addEventListener('click', () => {
    const nome = (prompt('Nome do novo bingo:') || '').trim();
    if (!nome) return;
    const ev = novoEvento(nome);
    dados.eventos.push(ev);
    dados.atual = ev.id;
    trocarEvento();
  });

  $('excluir-evento').addEventListener('click', () => {
    if (!confirm(`Excluir o bingo "${evento().nome}" com todas as cartelas e vendas?`)) return;
    dados.eventos = dados.eventos.filter((e) => e.id !== dados.atual);
    if (!dados.eventos.length) dados.eventos.push(novoEvento('Meu Bingo'));
    dados.atual = dados.eventos[0].id;
    trocarEvento();
  });

  for (const [id, campo] of [['nome-evento', 'nome'], ['premio', 'premio'], ['data', 'data']]) {
    $(id).addEventListener('change', (e) => {
      evento()[campo] = e.target.value.trim() || (campo === 'nome' ? 'Meu Bingo' : '');
      salvar();
      desenhar();
    });
  }

  $('gerar').addEventListener('click', () => {
    const ev = evento();
    const qtd = Number($('quantidade').value);
    if (!Number.isInteger(qtd) || qtd < 1 || ev.cartelas.length + qtd > 5000) {
      alert('Informe uma quantidade válida (máximo de 5000 cartelas por bingo).');
      return;
    }
    ev.centroLivre = $('centro-livre').checked;
    ev.cartelas.push(...Bingo.gerarCartelas(qtd, ev.cartelas, ev.prefixo, ev.centroLivre));
    salvar();
    desenhar();
  });

  $('apagar').addEventListener('click', () => {
    const ev = evento();
    if (!ev.cartelas.length ||
      !confirm('Apagar todas as cartelas, vendas e o sorteio? Cartelas já impressas deixarão de valer.')) return;
    const limpo = novoEvento(ev.nome); // prefixo novo: cartelas antigas não se confundem
    Object.assign(ev, { prefixo: limpo.prefixo, cartelas: [], sorteados: [] });
    trocarEvento();
  });

  $('por-folha').addEventListener('change', desenharFolhas);
  $('imprimir').addEventListener('click', () => window.print());

  $('form-venda').addEventListener('submit', (e) => {
    e.preventDefault();
    const nome = $('v-nome').value.trim();
    const { cartelas, erros } = interpretarCartelas($('v-cartelas').value);
    if (!nome || erros.length || !cartelas.length) {
      $('v-aviso').textContent = erros.length
        ? 'Nada foi registrado. Não encontrei: ' + erros.slice(0, 10).join(', ')
        : 'Informe o nome e ao menos uma cartela.';
      return;
    }
    const ocupadas = cartelas.filter((c) => c.nome && c.nome !== nome);
    if (ocupadas.length && !confirm('Já vendidas: ' +
      ocupadas.map((c) => `${c.num} (${c.nome})`).join(', ') + '. Trocar o comprador?')) return;
    for (const c of cartelas) Object.assign(c, { nome, telefone: $('v-telefone').value.trim() });
    salvar();
    e.target.reset();
    desenhar();
    $('v-aviso').textContent = `${cartelas.length} cartela(s) registrada(s) para ${nome}.`;
    $('v-cartelas').focus();
  });

  $('busca').addEventListener('input', desenharTabela);
  $('filtro').addEventListener('change', desenharTabela);

  $('tabela').addEventListener('input', (e) => {
    const { num, campo } = e.target.dataset;
    if (!campo) return;
    acharCartela(num)[campo] = e.target.value.trim();
    salvar();
  });

  $('tabela').addEventListener('click', (e) => {
    const num = e.target.dataset.liberar;
    if (!num || !confirm(`Remover o comprador da cartela ${num}?`)) return;
    Object.assign(acharCartela(num), { nome: '', telefone: '' });
    salvar();
    desenhar();
  });

  $('csv').addEventListener('click', () => {
    // O apóstrofo impede que o Excel trate o texto como fórmula.
    const campo = (t) => `"${String(t).replace(/^([=+\-@])/, "'$1").replace(/"/g, '""')}"`;
    const linhas = evento().cartelas.map((c) => [c.codigo, c.nome, c.telefone].map(campo).join(';'));
    baixar('vendas-bingo.csv', '\ufeffcodigo;nome;telefone\r\n' + linhas.join('\r\n'), 'text/csv');
  });

  $('modo').innerHTML = Object.entries(Bingo.MODOS)
    .map(([v, t]) => `<option value="${v}">${t}</option>`).join('');
  $('modo').addEventListener('change', (e) => {
    evento().modo = e.target.value;
    salvar();
    desenharSorteio();
  });
  $('so-vendidas').addEventListener('change', (e) => {
    evento().soVendidas = e.target.checked;
    salvar();
    $('s-aviso').textContent = '';
    desenharSorteio();
  });

  $('form-numero').addEventListener('submit', (e) => {
    e.preventDefault();
    marcar(Number($('numero').value));
    $('numero').value = '';
    if (!$('aviso-ganhador').open) $('numero').focus();
  });

  $('painel-numeros').addEventListener('click', (e) => {
    const n = Number(e.target.dataset.bola);
    if (!n) return;
    const ev = evento();
    if (!ev.sorteados.includes(n)) return marcar(n);
    if (!confirm(`Desmarcar o número ${n}?`)) return;
    ev.sorteados = ev.sorteados.filter((x) => x !== n);
    salvar();
    desenharSorteio();
  });

  $('desfazer').addEventListener('click', () => {
    evento().sorteados.pop();
    $('s-aviso').textContent = '';
    salvar();
    desenharSorteio();
  });

  $('zerar').addEventListener('click', () => {
    if (!confirm('Apagar todos os números sorteados deste bingo?')) return;
    evento().sorteados = [];
    salvar();
    desenharSorteio();
  });

  $('form-conferir').addEventListener('submit', (e) => {
    e.preventDefault();
    desenharConferida();
    $('conferir').select();
  });

  $('exportar').addEventListener('click', () => {
    const hoje = new Date().toLocaleDateString('sv');
    baixar(`backup-bingo-${hoje}.json`, JSON.stringify(dados), 'application/json');
  });

  $('importar').addEventListener('change', async (e) => {
    const arquivo = e.target.files[0];
    e.target.value = '';
    if (!arquivo) return;
    try {
      const novo = JSON.parse(await arquivo.text());
      if (!valido(novo)) throw new Error('formato');
      if (!confirm('Substituir todos os dados atuais pelos do backup?')) return;
      dados = novo;
      trocarEvento();
    } catch (erro) {
      alert('Esse arquivo não é um backup válido.');
    }
  });

  // Mantém duas abas do navegador em sincronia, sem uma sobrescrever a outra.
  window.addEventListener('storage', (e) => {
    if (e.key !== CHAVE) return;
    dados = carregar();
    desenhar();
  });

  salvar();
  // Ao abrir a página, ganhadores já conhecidos aparecem só no quadro verde, sem repetir o aviso.
  avisados = new Set(situacao().filter((x) => !x.resto.length).map((x) => x.c.codigo));
  desenhar();
})();
