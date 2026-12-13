import { CANDIDATES, CLUB_CREST_IMAGE, type Candidate } from '../data/candidates';

async function toDataUrl(url: string): Promise<string> {
  if (url.startsWith('data:')) return url;
  try {
    const res = await fetch(url);
    const blob = await res.blob();
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () =>
        resolve(typeof reader.result === 'string' ? reader.result : url);
      reader.onerror = () => reject(new Error('Image conversion failed'));
      reader.readAsDataURL(blob);
    });
  } catch {
    return url;
  }
}

export async function downloadSingleFileHtml(
  photos: Record<Candidate['id'], string>
): Promise<void> {
  const [crestData, ...candidateImages] = await Promise.all([
    toDataUrl(CLUB_CREST_IMAGE),
    ...CANDIDATES.map((c) => toDataUrl(photos[c.id])),
  ]);

  const serializedCandidates = CANDIDATES.map((c, idx) => ({
    id: c.id,
    order: c.order,
    name: c.name,
    party: c.party,
    slogan: c.slogan,
    proposals: c.proposals,
    image: candidateImages[idx],
  }));

  const html = `<!doctype html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>BAUTISTAS FC — Elecciones Históricas</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@700;800&family=DM+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@500;700&display=swap" rel="stylesheet" />
  <style>
    :root {
      --bg: #070B14;
      --surface: #0B1221;
      --surface-2: #0F192E;
      --blue: #1D6BFF;
      --orange: #FF6B00;
      --text: #F1F5F9;
      --muted: #94A3B8;
      --border: rgba(148, 163, 184, 0.16);
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'DM Sans', system-ui, sans-serif;
      background: var(--bg);
      color: var(--text);
      line-height: 1.5;
      min-height: 100vh;
    }
    .display { font-family: 'Barlow Condensed', sans-serif; }
    .mono { font-family: 'JetBrains Mono', monospace; font-variant-numeric: tabular-nums; }
    .container { max-width: 1200px; margin: 0 auto; padding: 0 20px; }
    header {
      border-bottom: 1px solid var(--border);
      background: rgba(7, 11, 20, 0.92);
      backdrop-filter: blur(8px);
      position: sticky;
      top: 0;
      z-index: 30;
    }
    .header-inner {
      display: flex; align-items: center; justify-content: space-between; gap: 24px;
      height: 64px;
    }
    .brand {
      display: flex; align-items: center; gap: 10px;
      font-family: 'Barlow Condensed', sans-serif;
      font-size: 1.5rem; font-weight: 800; color: #fff; text-decoration: none;
      white-space: nowrap;
    }
    .brand img { width: 32px; height: 32px; border-radius: 6px; object-fit: cover; }
    nav { display: flex; gap: 24px; }
    nav a { color: var(--muted); text-decoration: none; font-size: 0.9rem; font-weight: 500; white-space: nowrap; }
    nav a:hover { color: #fff; }
    .btn-gradient {
      background: linear-gradient(90deg, var(--blue), var(--orange));
      color: #fff; border: none; border-radius: 8px;
      padding: 10px 18px; font-weight: 700; font-size: 0.9rem; cursor: pointer;
      white-space: nowrap; text-decoration: none; display: inline-flex; align-items: center; justify-content: center;
    }
    .btn-gradient:disabled {
      background: #131D33; color: #64748B; cursor: not-allowed; border: 1px solid var(--border);
    }
    .hero {
      background:
        radial-gradient(60% 80% at 15% 15%, rgba(29, 107, 255, 0.22), transparent 70%),
        radial-gradient(55% 75% at 85% 20%, rgba(255, 107, 0, 0.2), transparent 70%),
        linear-gradient(180deg, #0B1221 0%, #070B14 100%);
      border-bottom: 1px solid var(--border);
      padding: 52px 0 44px;
    }
    .hero-grid { display: flex; align-items: center; gap: 28px; flex-wrap: wrap; }
    .hero-crest { width: 88px; height: 88px; border-radius: 16px; object-fit: cover; border: 1px solid rgba(255,255,255,0.14); }
    .kicker { color: #FF8A00; font-size: 0.8rem; font-weight: 600; margin-bottom: 6px; }
    h1 { font-family: 'Barlow Condensed', sans-serif; font-size: clamp(2.25rem, 4.5vw, 3.6rem); line-height: 1.02; font-weight: 800; text-wrap: balance; }
    .hero-sub { color: #CBD5E1; margin-top: 10px; max-width: 640px; }
    section { padding: 48px 0; }
    .section-title { font-family: 'Barlow Condensed', sans-serif; font-size: 2.1rem; font-weight: 800; margin-bottom: 24px; }
    .cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 20px; }
    .card-wrap {
      padding: 1px; border-radius: 12px;
      background: linear-gradient(145deg, rgba(29,107,255,0.4), rgba(255,107,0,0.4));
    }
    .card-wrap.leader { background: linear-gradient(135deg, var(--orange), var(--blue)); box-shadow: 0 0 28px -8px rgba(255,107,0,0.45); }
    .card {
      background: var(--surface); border-radius: 11px; overflow: hidden;
      display: flex; flex-direction: column; height: 100%;
    }
    .portrait { position: relative; aspect-ratio: 3/4; background: var(--surface-2); overflow: hidden; }
    .portrait img { width: 100%; height: 100%; object-fit: cover; object-position: top; display: block; }
    .scrim { position: absolute; inset: 0; background: linear-gradient(to top, #0B1221 5%, rgba(11,18,33,0.35) 55%, transparent); }
    .portrait-meta { position: absolute; inset: auto 0 0 0; padding: 18px; }
    .party { font-size: 0.78rem; color: #CBD5E1; }
    .cand-name { font-family: 'Barlow Condensed', sans-serif; font-size: 2.25rem; font-weight: 800; line-height: 1.05; color: #fff; }
    .card-body { padding: 14px 18px 20px; display: flex; flex-direction: column; flex: 1; justify-content: space-between; }
    .slogan { font-style: italic; font-size: 0.9rem; color: #E2E8F0; }
    .divider { height: 1px; background: linear-gradient(90deg, rgba(29,107,255,0.4), rgba(148,163,184,0.2), rgba(255,107,0,0.4)); margin: 14px 0; }
    .proposals { list-style: none; display: grid; gap: 7px; font-size: 0.88rem; color: #CBD5E1; }
    .proposals li::before { content: '✓ '; color: #FF8A00; font-weight: 700; }
    .card-foot { margin-top: 18px; }
    .tally-line { display: flex; justify-content: space-between; font-size: 0.78rem; color: var(--muted); margin-bottom: 10px; }
    .results-grid { display: grid; grid-template-columns: 1.35fr 1fr; gap: 20px; }
    @media (max-width: 900px) { .results-grid { grid-template-columns: 1fr; } nav { display: none; } }
    .panel { background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 22px; }
    .bar-row { border: 1px solid var(--border); background: rgba(15,25,46,0.55); border-radius: 10px; padding: 14px; margin-bottom: 12px; }
    .bar-row.leader { border-color: rgba(255,107,0,0.6); background: linear-gradient(90deg, rgba(29,107,255,0.12), rgba(255,107,0,0.12)); }
    .bar-top { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 10px; }
    .track { height: 10px; border-radius: 999px; background: #070B14; overflow: hidden; }
    .fill { height: 100%; border-radius: 999px; background: linear-gradient(90deg, var(--blue), #3B82F6, var(--orange)); transform-origin: left; transition: transform 450ms cubic-bezier(0.16, 1, 0.3, 1); }
    .history-list { list-style: none; display: grid; gap: 10px; max-height: 380px; overflow-y: auto; }
    .history-item { display: flex; justify-content: space-between; gap: 10px; background: rgba(15,25,46,0.65); border: 1px solid var(--border); border-radius: 8px; padding: 10px 12px; font-size: 0.88rem; }
    footer { border-top: 1px solid var(--border); padding: 26px 0; color: var(--muted); font-size: 0.85rem; }
    .footer-inner { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; }
    .link-btn { background: none; border: none; color: var(--muted); cursor: pointer; font-size: 0.82rem; text-decoration: underline; }
    .link-btn:hover { color: #fff; }
    .modal-backdrop { position: fixed; inset: 0; background: rgba(4,7,14,0.82); display: none; align-items: center; justify-content: center; padding: 16px; z-index: 50; }
    .modal-backdrop.open { display: flex; }
    .modal { background: var(--surface); border: 1px solid rgba(255,107,0,0.45); border-radius: 14px; width: 100%; max-width: 440px; padding: 24px; }
    .opt { display: flex; gap: 10px; align-items: flex-start; border: 1px solid var(--border); border-radius: 10px; padding: 12px; margin-top: 10px; cursor: pointer; }
    .input { width: 100%; background: #070B14; border: 1px solid #334155; color: #fff; border-radius: 8px; padding: 10px 12px; margin-top: 8px; font-size: 0.9rem; }
    .err { color: #FF7A45; font-size: 0.8rem; margin-top: 6px; }
  </style>
</head>
<body>
  <header>
    <div class="container header-inner">
      <a href="#top" class="brand">
        <img src="${crestData}" alt="Escudo Bautistas FC" />
        <span>BAUTISTAS FC</span>
      </a>
      <nav>
        <a href="#candidatos">Candidatos</a>
        <a href="#resultados">Resultados</a>
        <a href="#historial">Historial</a>
      </nav>
      <a href="#candidatos" class="btn-gradient">Ir a votar</a>
    </div>
  </header>

  <main id="top">
    <div class="hero">
      <div class="container hero-grid">
        <img src="${crestData}" alt="Escudo oficial de BAUTISTAS FC" class="hero-crest" />
        <div>
          <p class="kicker">EA Sports FC · Elecciones Históricas del Club</p>
          <h1>Elige al próximo presidente de BAUTISTAS FC</h1>
          <p class="hero-sub">Cuatro candidaturas compiten por dirigir el club en el modo clubes y rumbo a FC27. Emite tu voto en directo o sigue el escrutinio en tiempo real.</p>
        </div>
      </div>
    </div>

    <section id="candidatos" class="container">
      <h2 class="section-title">Candidaturas Oficiales</h2>
      <div id="cards-grid" class="cards"></div>
    </section>

    <section id="resultados" class="container">
      <h2 class="section-title">Resultados en Directo</h2>
      <div class="results-grid">
        <div class="panel">
          <div id="bars-list"></div>
        </div>
        <div id="historial" class="panel">
          <h3 class="display" style="font-size:1.5rem; margin-bottom:14px;">Historial de votos en directo</h3>
          <ul id="history-list" class="history-list"></ul>
        </div>
      </div>
    </section>
  </main>

  <footer>
    <div class="container footer-inner">
      <span>BAUTISTAS FC · Elecciones Históricas del Club</span>
      <button type="button" id="reset-btn" class="link-btn">Reiniciar encuesta</button>
    </div>
  </footer>

  <div id="vote-modal" class="modal-backdrop" role="dialog" aria-modal="true">
    <form id="vote-form" class="modal">
      <h3 id="modal-title" class="display" style="font-size:1.9rem;">Confirmar voto</h3>
      <p id="modal-party" style="font-size:0.85rem; color:var(--muted); margin-bottom:12px;"></p>
      <label class="opt">
        <input type="radio" name="voteMode" value="anonymous" checked />
        <div><strong>Votar en anónimo</strong><div style="font-size:0.8rem; color:var(--muted);">Aparecerá como 🕵️ Voto Anónimo</div></div>
      </label>
      <label class="opt">
        <input type="radio" name="voteMode" value="nickname" />
        <div><strong>Votar con mi apodo</strong><div style="font-size:0.8rem; color:var(--muted);">Muestra tu nick/gamertag en el historial</div></div>
      </label>
      <div id="nick-wrap" style="display:none; margin-top:10px;">
        <input id="nick-input" class="input" type="text" maxlength="28" placeholder="Tu apodo o gamertag (Ej: JuanitoFIFA)" />
        <p id="nick-error" class="err"></p>
      </div>
      <div style="display:flex; justify-content:flex-end; gap:10px; margin-top:18px;">
        <button type="button" id="cancel-btn" style="background:none; border:1px solid #334155; color:#CBD5E1; border-radius:8px; padding:9px 14px; cursor:pointer;">Cancelar</button>
        <button type="submit" class="btn-gradient">Confirmar voto</button>
      </div>
    </form>
  </div>

  <script>
    const CANDIDATES = ${JSON.stringify(serializedCandidates)};
    const KEYS = {
      votes: 'bautistas_fc_votes',
      history: 'bautistas_fc_history',
      voted: 'bautistas_fc_voted_candidate'
    };
    const defaultVotes = () => ({ marmota: 0, canelones: 0, emperador: 0, calvo: 0 });
    function loadState() {
      let votes = defaultVotes();
      let history = [];
      let voted = null;
      try {
        const v = JSON.parse(localStorage.getItem(KEYS.votes) || 'null');
        if (v) votes = { ...defaultVotes(), ...v };
        const h = JSON.parse(localStorage.getItem(KEYS.history) || '[]');
        if (Array.isArray(h)) history = h;
        voted = localStorage.getItem(KEYS.voted);
      } catch {}
      return { votes, history, voted };
    }
    let state = loadState();
    let pendingId = null;

    function saveState() {
      localStorage.setItem(KEYS.votes, JSON.stringify(state.votes));
      localStorage.setItem(KEYS.history, JSON.stringify(state.history));
      if (state.voted) localStorage.setItem(KEYS.voted, state.voted);
      else localStorage.removeItem(KEYS.voted);
    }

    function render() {
      const total = Object.values(state.votes).reduce((a, b) => a + b, 0);
      const maxVotes = Math.max(...Object.values(state.votes));
      const leaders = total > 0 ? CANDIDATES.filter(c => state.votes[c.id] === maxVotes).map(c => c.id) : [];

      const grid = document.getElementById('cards-grid');
      grid.innerHTML = CANDIDATES.map(c => {
        const count = state.votes[c.id] || 0;
        const pct = total > 0 ? ((count / total) * 100).toFixed(1) : '0.0';
        const isLeader = leaders.includes(c.id);
        const isMyVote = state.voted === c.id;
        return \`
          <div class="card-wrap \${isLeader ? 'leader' : ''}">
            <article class="card">
              <div class="portrait">
                <img src="\${c.image}" alt="\${c.name}" />
                <div class="scrim"></div>
                <div class="portrait-meta">
                  <div class="party">\${c.order} · \${c.party} \${isLeader ? '· 👑 Líder' : ''}</div>
                  <div class="cand-name">\${c.name}</div>
                </div>
              </div>
              <div class="card-body">
                <div>
                  <p class="slogan">“\${c.slogan}”</p>
                  <div class="divider"></div>
                  <ul class="proposals">\${c.proposals.map(p => \`<li>\${p}</li>\`).join('')}</ul>
                </div>
                <div class="card-foot">
                  <div class="tally-line"><span>Votos</span><span class="mono">\${count} · \${pct}%</span></div>
                  <button class="btn-gradient" style="width:100%;" \${state.voted ? 'disabled' : ''} onclick="openVote('\${c.id}')">
                    \${isMyVote ? 'Tu voto · ' + c.name : state.voted ? 'Votación cerrada' : 'Votar por ' + c.name}
                  </button>
                </div>
              </div>
            </article>
          </div>\`;
      }).join('');

      const bars = document.getElementById('bars-list');
      const sorted = [...CANDIDATES].sort((a, b) => (state.votes[b.id] || 0) - (state.votes[a.id] || 0));
      bars.innerHTML = sorted.map(c => {
        const count = state.votes[c.id] || 0;
        const pct = total > 0 ? (count / total) * 100 : 0;
        const isLeader = leaders.includes(c.id);
        return \`
          <div class="bar-row \${isLeader ? 'leader' : ''}">
            <div class="bar-top">
              <div><strong>\${c.name}</strong> \${isLeader ? '<span style="color:#FF8A00; font-size:0.8rem;">· Líder actual</span>' : ''}<div style="font-size:0.78rem; color:var(--muted);">\${c.party}</div></div>
              <div class="mono" style="text-align:right;"><strong>\${pct.toFixed(1)}%</strong><div style="font-size:0.75rem; color:var(--muted);">\${count} votos</div></div>
            </div>
            <div class="track"><div class="fill" style="transform:scaleX(\${Math.max(pct / 100, count > 0 ? 0.02 : 0)})"></div></div>
          </div>\`;
      }).join('');

      const hist = document.getElementById('history-list');
      hist.innerHTML = state.history.length === 0
        ? '<li style="color:var(--muted); font-size:0.9rem;">Aún no se han registrado votos en la urna.</li>'
        : state.history.map(item => \`
          <li class="history-item">
            <span>\${item.isAnonymous ? '🕵️ Voto Anónimo para <strong>' + item.candidateName + '</strong>' : '🔥 <strong style="color:#FF9B4D;">' + item.voterName + '</strong> ha votado por <strong>' + item.candidateName + '</strong>'}</span>
            <span class="mono" style="color:var(--muted); font-size:0.75rem;">\${item.timestamp}</span>
          </li>\`).join('');
    }

    window.openVote = function(id) {
      if (state.voted) return;
      pendingId = id;
      const c = CANDIDATES.find(x => x.id === id);
      document.getElementById('modal-title').textContent = 'Votar por ' + c.name;
      document.getElementById('modal-party').textContent = c.party;
      document.querySelector('input[name="voteMode"][value="anonymous"]').checked = true;
      document.getElementById('nick-wrap').style.display = 'none';
      document.getElementById('nick-input').value = '';
      document.getElementById('nick-error').textContent = '';
      document.getElementById('vote-modal').classList.add('open');
    };

    document.querySelectorAll('input[name="voteMode"]').forEach(el => {
      el.addEventListener('change', (e) => {
        const show = e.target.value === 'nickname';
        document.getElementById('nick-wrap').style.display = show ? 'block' : 'none';
        if (show) document.getElementById('nick-input').focus();
      });
    });

    document.getElementById('cancel-btn').addEventListener('click', () => {
      document.getElementById('vote-modal').classList.remove('open');
    });

    document.getElementById('vote-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const mode = document.querySelector('input[name="voteMode"]:checked').value;
      const nick = document.getElementById('nick-input').value.trim();
      if (mode === 'nickname' && nick.length < 2) {
        document.getElementById('nick-error').textContent = 'Introduce tu apodo (mínimo 2 caracteres).';
        return;
      }
      const c = CANDIDATES.find(x => x.id === pendingId);
      state.votes[c.id] = (state.votes[c.id] || 0) + 1;
      state.voted = c.id;
      const now = new Date().toLocaleTimeString('es-ES', { hour12: false });
      state.history.unshift({
        id: Date.now().toString(),
        candidateName: c.name,
        voterName: mode === 'nickname' ? nick : null,
        isAnonymous: mode === 'anonymous',
        timestamp: now
      });
      saveState();
      document.getElementById('vote-modal').classList.remove('open');
      render();
    });

    document.getElementById('reset-btn').addEventListener('click', () => {
      state = { votes: defaultVotes(), history: [], voted: null };
      saveState();
      render();
    });

    render();
  </script>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'bautistas-fc-elecciones.html';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
