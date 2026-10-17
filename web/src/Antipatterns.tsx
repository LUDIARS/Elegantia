import { useEffect, useState } from 'react';
import type { Antipattern, AntipatternList } from '../../shared/antipattern.js';
import { get } from './api.js';
import './antipatterns.css';
const sourceLabels = { catalog: 'カタログ', genius: 'Genius登録' };
function augurLabel(augur: Antipattern['augur']): string {
  return augur ? augur.metric + ' p' + augur.percentile + ' ≤ ' + augur.threshold + augur.unit + '（対象: ' + augur.scope + '）' : 'なし（レビュー指摘のみ）';
}
/** Lists catalog and Genius-registered antipatterns, filtered by the same words as the criteria search. */
export function Antipatterns({ search, refresh }: { search: string; refresh: number }) {
  const [items, setItems] = useState<Antipattern[]>();
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController(); setError('');
    get<AntipatternList>('/api/antipatterns', controller.signal).then(value => setItems(value.items))
      .catch(() => { if (!controller.signal.aborted) setError('アンチパターンを取得できませんでした。再取得できます。'); });
    return () => controller.abort();
  }, [refresh, retry]);
  const words = search.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
  const visible = items?.filter(item => words.every(word => [item.id, item.title, item.summary, item.fix, ...item.detect,
    item.augur?.metric ?? ''].join(' ').toLocaleLowerCase().includes(word))) ?? [];
  return <section className="antipatterns" aria-label="アンチパターン一覧">
    <h2>アンチパターン · {items ? visible.length + ' / ' + items.length : '—'}</h2>
    <p className="muted">UXを下げる実装の例です。レビューで指摘し、自動テストの指定があるものはAugurで計測します。</p>
    {error && <p role="alert">{error} <button onClick={() => setRetry(value => value + 1)}>再取得</button></p>}
    {!items && !error && <p role="status">アンチパターンを読み込み中…</p>}
    {items && !visible.length && <p>条件に一致するアンチパターンはありません。</p>}
    {visible.map(item => <details className="antipattern" key={item.id}>
      <summary><span className="item-id">{item.id} / REV. {item.revision}</span> {item.title}<span className="badge">{sourceLabels[item.source]}</span></summary>
      <p>{item.summary}</p>
      <h3>レビューで探す兆候</h3><ul>{item.detect.map(line => <li key={line}>{line}</li>)}</ul>
      <h3>推奨する直し方</h3><p>{item.fix}</p>
      <h3>自動テスト</h3><p>{augurLabel(item.augur)}</p>
    </details>)}
  </section>;
}
