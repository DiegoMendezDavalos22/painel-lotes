import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { createBatch, getBatch, listBatches, live } from './api.js';
import { labels, parseCsv } from './model.js';
import './style.css';

const dateTime = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
const sampleUrl = new URL('remessas-exemplo.csv', document.baseURI).href;

function App() {
  const [batches, setBatches] = useState([]);
  const [detail, setDetail] = useState(null);
  const [cursor, setCursor] = useState(null);
  const [issuesOnly, setIssuesOnly] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(true);
  const [pending, setPending] = useState(null);
  const fileInput = useRef(null);
  const batch = detail?.batch;
  const rows = detail?.rows.filter(row => !issuesOnly || row.errorCode) ?? [];

  async function run(action) {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (failure) {
      setError(failure instanceof TypeError && live ? 'Conexão com a API indisponível.' : failure.message);
    } finally {
      setBusy(false);
    }
  }

  async function refresh(wantedId) {
    const page = await listBatches();
    setBatches(page.items);
    setCursor(page.nextBefore);
    const id = wantedId ?? page.items[0]?.id;
    setDetail(id ? await getBatch(id) : null);
  }

  useEffect(() => { void run(refresh); }, []);

  async function send(request) {
    setPending(request);
    const result = await createBatch(request.input, request.key);
    setPending(null);
    setDetail(result);
    setIssuesOnly(false);
    setNotice(`Lote #${result.batch.id} importado.`);
    await refresh(result.batch.id);
  }

  function importFile(event) {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    setPending(null);
    setNotice('');
    void run(async () => {
      if (file.size > 128 * 1024) throw new Error('Escolha um CSV de até 128 KB.');
      const input = parseCsv(file.name, await file.text());
      await send({ input, key: crypto.randomUUID() });
    });
  }

  return (
    <>
      <header className="top">
        <div className="shell brand">
          <span className="mark" aria-hidden="true"><i /><i /><i /></span>
          <strong>Lotes</strong>
          <span className="mode"><i />{live ? 'API local' : 'Demonstração'}</span>
        </div>
      </header>
      <main className="shell">
        <section className="intro">
          <div>
            <h1>Conferência de remessas</h1>
            <p>Importe seu CSV e veja quais registros precisam de revisão.</p>
          </div>
          <div className="actions">
            <a href={sampleUrl} download>Baixar CSV de exemplo</a>
            <button className="primary" type="button" disabled={busy} onClick={() => fileInput.current.click()}>
              Importar CSV <span aria-hidden="true">↑</span>
            </button>
            <input hidden type="file" accept=".csv,text/csv" ref={fileInput} onChange={importFile} />
          </div>
        </section>
        {error && <div className="alert" role="alert">
          <span>{error}</span>
          <button type="button" disabled={busy} onClick={() => run(pending ? () => send(pending) : refresh)}>
            {pending ? 'Repetir envio' : 'Recarregar lotes'}
          </button>
        </div>}
        <div role="status" className="status">{busy ? 'Carregando…' : notice}</div>
        <div className="workspace">
          <aside className="panel history">
            <h2>Histórico de lotes</h2>
            {!batches.length && <p className="muted empty">{busy ? 'Carregando lotes…' : 'Nenhum lote importado.'}</p>}
            <ul>
              {batches.map(item => <li key={item.id}>
                <button type="button" aria-pressed={batch?.id === item.id} disabled={busy} onClick={() => run(async () => {
                  setDetail(await getBatch(item.id));
                  setIssuesOnly(false);
                })}>
                  <strong>{item.source}</strong>
                  <small>#{item.id} · {dateTime.format(new Date(item.createdAt))}</small>
                  <span className={item.rejected ? 'pill warning' : 'pill success'}>
                    {item.rejected ? `${item.rejected} para revisar` : 'Validado'}
                  </span>
                </button>
              </li>)}
            </ul>
            {cursor !== null && <button className="more" type="button" disabled={busy} onClick={() => run(async () => {
              const page = await listBatches(cursor);
              setBatches(previous => [...previous, ...page.items]);
              setCursor(page.nextBefore);
            })}>Ver lotes anteriores</button>}
          </aside>
          {batch ? <section className="panel audit" aria-labelledby="batch-name">
            <div className="audit-head">
              <small>Lote #{batch.id}</small>
              <h2 id="batch-name">{batch.source}</h2>
              <p>{dateTime.format(new Date(batch.createdAt))}</p>
            </div>
            <dl className="metrics">
              <div><dt>Registros</dt><dd>{batch.total}</dd></div>
              <div><dt>Aceitos</dt><dd>{batch.accepted}</dd></div>
              <div><dt>Para revisar</dt><dd>{batch.rejected}</dd></div>
            </dl>
            <div className="toolbar">
              <h3>Registros do lote</h3>
              <label><input type="checkbox" checked={issuesOnly} onChange={event => setIssuesOnly(event.target.checked)} /> Só divergências</label>
            </div>
            <div className="table-wrap" tabIndex="0" role="region" aria-label="Registros do lote">
              <table>
                <thead><tr><th scope="col">Nº</th><th scope="col">Referência</th><th scope="col">Destino</th><th scope="col">Un.</th><th scope="col">Resultado</th></tr></thead>
                <tbody>{rows.map(row => <tr key={row.line}>
                  <td>{row.line}</td><td>{row.reference ?? '—'}</td><td>{row.destination ?? '—'}</td><td>{row.units ?? '—'}</td>
                  <td><span className={row.errorCode ? 'pill warning' : 'pill success'}>{labels[row.errorCode] ?? 'Aceito'}</span></td>
                </tr>)}</tbody>
              </table>
            </div>
            {!rows.length && <p className="empty muted">Nenhuma divergência neste lote.</p>}
          </section> : <section className="panel audit empty"><h2>Detalhes do lote</h2><p className="muted">Os registros analisados aparecem aqui após a importação.</p></section>}
        </div>
        {!live && <footer>Dados fictícios. Os lotes importados duram até recarregar a página.</footer>}
      </main>
    </>
  );
}

createRoot(document.getElementById('root')).render(<App />);
