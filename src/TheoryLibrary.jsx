import React, { useMemo, useState } from 'react';
import glossary from './glossary.json';
import signs from './signs.json';
import './library.css';

const gazette = [
  'https://congbaocdn.chinhphu.vn/CongBaoCP/VanBan/2024/11/43387/53148-1-20241359-136051-2024-tt-bgtvt.pdf',
  'https://congbaocdn.chinhphu.vn/CongBaoCP/VanBan/2024/11/43387/53152-1-20241361-136251-2024-tt-bgtvt.pdf',
];

const categories = [
  ['all', 'Tất cả'], ['basic', 'Khái niệm'], ['vehicle', 'Loại xe'],
  ['license', 'Hạng bằng'], ['sign', 'Biển báo'], ['rules', 'Quy tắc'], ['tech', 'Kỹ thuật'],
];
const signGroups = [
  ['all', 'Mọi nhóm'], ['ban', 'Cấm'], ['warn', 'Nguy hiểm'], ['order', 'Hiệu lệnh'],
  ['guide', 'Chỉ dẫn'], ['extra', 'Biển phụ'], ['highway', 'Cao tốc'],
];
const categoryNames = Object.fromEntries(categories);
const signGroupNames = Object.fromEntries(signGroups);
const groupMemory = {
  ban: 'Thường tròn viền đỏ. Đọc biểu tượng để biết đối tượng hoặc hành vi bị cấm.',
  warn: 'Thường là tam giác viền đỏ, nền vàng. Nhận biết mối nguy để chủ động giảm tốc và quan sát.',
  order: 'Thường tròn nền xanh. Biển STOP là trường hợp có hình bát giác đỏ.',
  guide: 'Thường có nền xanh, dạng vuông, chữ nhật hoặc mũi tên. Đọc hướng và thông tin trên biển.',
  extra: 'Đọc cùng biển chính để biết phạm vi, khoảng cách, đối tượng hoặc hướng áp dụng.',
  highway: 'Tìm thông tin về hướng, làn, khoảng cách và lối ra trước khi chuyển làn.',
};
const pageSize = 24;
const normalize = text => text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd');
const searchWords = text => normalize(text).replace(/[^a-z0-9]+/g, ' ').trim();
const compact = text => normalize(text).replace(/[^a-z0-9]/g, '');

function signCodes(code) {
  return code.split(' / ').flatMap(part => {
    const variant = part.match(/^([^ ]+) \(([^)]+)\)$/);
    return variant ? [variant[1], ...variant[2].split(',').map(letter => variant[1] + letter.trim())] : [part];
  });
}

const entries = [
  ...glossary.map(item => ({ ...item, id: item.title })),
  ...signs.map(item => ({ ...item, category: 'sign' })),
].map(item => ({
  ...item,
  codes: item.category === 'sign' ? signCodes(item.code).map(compact) : item.code ? [compact(item.code)] : [],
  searchText: searchWords([item.title, item.code, item.keywords, item.detail, item.memory, categoryNames[item.category]].filter(Boolean).join(' ')),
  searchTitle: searchWords(item.title),
}));

function signAsset(name) {
  return import.meta.env.BASE_URL + 'signs/' + name;
}

function LibraryEntry({ item, lawUrl, signStandardUrl }) {
  const isSign = item.category === 'sign';
  return <details className={`surface library-entry ${isSign ? 'sign-entry' : ''}`}>
    <summary>
      {isSign && item.images?.[0] && <img className="sign-thumb" src={signAsset(item.images[0])} loading="lazy" decoding="async" alt="" />}
      <span className="entry-label">
        <small>{isSign ? signGroupNames[item.group] : categoryNames[item.category]}{isSign ? ' · ' + item.code : ''}</small>
        <strong>{item.title}</strong>
      </span>
    </summary>
    <div className="entry-body">
      <p>{item.detail || 'Xem các biến thể trong hình và đối chiếu quy chuẩn cho tình huống cụ thể.'}</p>
      {item.memory && <p className="memory"><strong>Ghi nhớ</strong> {item.memory}</p>}
      {isSign && item.images?.length > 0 && <div className="sign-figures">
        {item.images.map(name => <a key={name} href={signAsset(name)} target="_blank" rel="noreferrer" aria-label={`Mở hình lớn ${item.code}`}>
          <img src={signAsset(name)} loading="lazy" decoding="async" alt={`Hình minh họa ${item.code}`} />
        </a>)}
      </div>}
      {isSign && item.images?.length > 0 && <small className="sign-media-note">{item.colorSample ? 'Hình màu từ bộ câu hỏi CSGT và hình in từ Công báo.' : 'Hình in từ Công báo có thể ở dạng đen trắng.'}</small>}
      {isSign ? <a className="entry-source" href={gazette[item.volume] + '#page=' + item.page} target="_blank" rel="noreferrer">QCVN 41:2024/BGTVT · {item.group === 'highway' ? 'Điều 47' : 'Mục ' + item.id}</a> :
        item.references ? item.references.map(reference => <div key={reference.url}>
          <a className="entry-source" href={reference.url} target="_blank" rel="noreferrer">{reference.label}</a>
        </div>) :
        item.article ? <a className="entry-source" href={lawUrl} target="_blank" rel="noreferrer">Điều {item.article} · 55/VBHN-VPQH</a> :
          item.category === 'rules' && item.title !== 'Xử lý khi gặp tai nạn' ? <a className="entry-source" href={signStandardUrl} target="_blank" rel="noreferrer">QCVN 41:2024/BGTVT</a> : null}
    </div>
  </details>;
}

export default function TheoryLibrary({ lawUrl, signStandardUrl }) {
  const [category, setCategory] = useState(null);
  const [group, setGroup] = useState('all');
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(pageSize);

  function selectCategory(next) {
    setCategory(next);
    setGroup('all');
    setLimit(pageSize);
  }

  const term = searchWords(query);
  const showResults = category !== null || term.length > 0;

  const filtered = useMemo(() => {
    if (!showResults) return [];
    const tokens = term ? term.split(' ') : [];
    const key = term.replaceAll(' ', '');
    return entries
      .filter(item => (!category || category === 'all' || item.category === category) && (group === 'all' || item.group === group))
      .map(item => {
        const exactCode = key && item.codes.includes(key);
        const startsWithCode = key.length >= 3 && item.codes.some(code => code.startsWith(key));
        const titleMatch = tokens.length && tokens.every(word => item.searchTitle.includes(word));
        const textMatch = tokens.every(word => item.searchText.includes(word));
        return [item, exactCode ? 4 : startsWithCode ? 3 : titleMatch ? 2 : textMatch ? 1 : 0];
      })
      .filter(([, score]) => score > 0)
      .sort(([, left], [, right]) => right - left)
      .map(([item]) => item);
  }, [category, group, term, showResults]);

  return <section className="library" aria-labelledby="library-title">
    <div className="section-heading library-heading"><h2 className="study-section-title" id="library-title">Từ điển lái xe</h2></div>
    <div className="library-controls">
      <label htmlFor="library-search">Tìm trong từ điển</label>
      <div className="search-row">
        <input id="library-search" type="search" value={query} onChange={event => { setQuery(event.target.value); setLimit(pageSize); }} placeholder="Ví dụ: làn đường, B1, P.130" />
        {query && <button className="quiet" onClick={() => { setQuery(''); setLimit(pageSize); document.getElementById('library-search')?.focus(); }}>Xóa</button>}
      </div>
      <div className="filters" role="group" aria-label="Loại mục">{categories.map(([id, name]) =>
        <button key={id} className="filter" aria-pressed={category === id} onClick={() => selectCategory(id)}>{name}</button>,
      )}</div>
      {category === 'sign' && <div className="filters sign-filters" role="group" aria-label="Nhóm biển báo">{signGroups.map(([id, name]) =>
        <button key={id} className="filter" aria-pressed={group === id} onClick={() => { setGroup(id); setLimit(pageSize); }}>{name}</button>,
      )}</div>}
    </div>
    {category === 'sign' && groupMemory[group] && <p className="sign-memory">{groupMemory[group]}</p>}
    {showResults && <>
      <p className="library-count" role="status">{filtered.length} mục{filtered.length > limit ? ` · Đang hiện ${limit}` : ''}</p>
      {filtered.length ? <div className="library-results">
        {filtered.slice(0, limit).map(item => <LibraryEntry key={item.id} item={item} lawUrl={lawUrl} signStandardUrl={signStandardUrl} />)}
      </div> : <p className="surface empty">Không tìm thấy mục phù hợp. Thử một từ ngắn hơn hoặc chọn Tất cả.</p>}
      {filtered.length > limit && <button className="secondary library-more" onClick={() => setLimit(current => current + pageSize)}>Hiện thêm {Math.min(pageSize, filtered.length - limit)} mục</button>}
    </>}
  </section>;
}
