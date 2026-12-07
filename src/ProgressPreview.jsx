import React, { useEffect, useRef } from 'react';
import { chapters } from './drive';
import './progress-preview.css';

const symbols = ['🚦', '🤝', '🚘', '⚙️', '⛔', '🛣️'];
const tones = ['#198775', '#9f653f', '#3266b0', '#7856a4', '#b94651', '#527d31'];

function statusOf(history, id) {
  const counts = history[id];
  if (typeof counts?.lastCorrect === 'boolean') return counts.lastCorrect ? 'correct' : 'attempted';
  return counts?.right > 0 ? 'correct' : counts?.wrong > 0 ? 'attempted' : 'unseen';
}

const statusLabels = {
  correct: 'Đã trả lời đúng',
  attempted: 'Đã trả lời sai',
  unseen: 'Chưa làm',
};

export default function ProgressPreview({ profile, profileCode, history, chapter, onSelect, onBack, onPractice }) {
  const heading = useRef(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [chapter]);

  const pieces = chapters.map((topic, index) => {
    const items = profile.pool.filter(q => q.chapter === index);
    const correct = items.filter(q => statusOf(history, q.id) === 'correct').length;
    return { ...topic, index, items, correct };
  }).filter(piece => piece.items.length);
  const selected = pieces.find(piece => piece.index === chapter);
  const count = selected ? selected.items.length : profile.pool.length;
  const correct = selected ? selected.correct : pieces.reduce((total, piece) => total + piece.correct, 0);

  return <section className="preview-view" aria-labelledby="preview-heading">
    <button className="quiet back-control preview-back" onClick={selected ? () => onSelect(null) : onBack}>
      {selected ? 'Preview quá trình học' : 'Cá nhân'}
    </button>
    <div className="preview-banner" style={selected ? { '--piece-tone': tones[selected.index] } : undefined}>
      <div className="preview-title">
        {selected && <span className="preview-icon" aria-hidden="true">{symbols[selected.index]}</span>}
        <div>
          <div className="preview-kicker">Hạng {profileCode}{selected ? ' · Preview quá trình học' : ''}</div>
          <h1 id="preview-heading" ref={heading} tabIndex={-1}>{selected ? selected.title : 'Preview quá trình học'}</h1>
        </div>
      </div>
      <div className="preview-score"><strong>{correct}/{count}</strong> câu đã trả lời đúng</div>
      <progress value={correct} max={count} aria-label="Số câu đã trả lời đúng" />
      {selected && correct < count && <button className="preview-practice" onClick={() => onPractice(
        selected.items.filter(q => statusOf(history, q.id) !== 'correct'), selected.title,
      )}>Luyện {count - correct} câu chưa đúng</button>}
    </div>
    {selected ? <>
      <ul className="preview-legend" aria-label="Chú giải">
        {Object.entries(statusLabels).map(([status, label]) => <li key={status}><i className={`status-${status}`} aria-hidden="true" />{label}</li>)}
      </ul>
      <div className="question-puzzle" style={{ '--piece-tone': tones[selected.index] }} key={selected.index}>
        {selected.items.map((item, index) => {
          const status = statusOf(history, item.id);
          return <button key={item.id} className={`question-piece piece status-${status}`}
            aria-label={`Câu ${item.id} · ${statusLabels[status]}`}
            onClick={() => onPractice(selected.items, selected.title, index)}>
            <span>{item.id}</span>
            {status === 'attempted' && <span className="piece-indicator" aria-hidden="true">•</span>}
          </button>;
        })}
      </div>
    </> : <>
      <p className="preview-help">Chọn một chủ đề để mở mảnh ghép. Trạng thái mỗi câu cập nhật theo lần trả lời gần nhất.</p>
      <div className="topic-puzzle">
        {pieces.map(piece => {
          const complete = piece.correct === piece.items.length;
          return <button className={`topic-piece piece ${complete ? 'piece-complete' : ''}`} key={piece.index}
            style={{ '--piece-tone': tones[piece.index] }} onClick={() => onSelect(piece.index)}>
            <span className="topic-art" aria-hidden="true"><span>{symbols[piece.index]}</span></span>
            <strong>{piece.title}</strong>
            <span className="piece-count">{complete ? 'Hoàn thành · ' : ''}{piece.correct}/{piece.items.length} câu</span>
          </button>;
        })}
      </div>
    </>}
  </section>;
}
