import React, { useEffect, useRef, useState } from 'react';
import { achievementGroups } from './achievements';
import { profiles } from './drive';
import './learning-achievements.css';

const icons = { quick: '↗', bank: '≡', topic: '◆', critical: '!', repair: '✓', exam: '★', streak: '✦', diamond: '✧', crown: '♦' };
const tiers = { bronze: 'Đồng', silver: 'Bạc', gold: 'Vàng', diamond: 'Kim cương', crown: 'Vương miện' };
const dateFormat = new Intl.DateTimeFormat('vi-VN');

function MedalEmblem({ icon }) {
  return <span className="medal-emblem" aria-hidden="true">
    <span className="medal-shape">{icons[icon]}</span>
  </span>;
}

export default function LearningAchievements({ progress, profileCode }) {
  const [selection, setSelection] = useState(null);
  const [tooltip, setTooltip] = useState(null);
  const listDialog = useRef(null);
  const code = selection ?? profileCode;
  const unlocked = progress.achievements?.[code]?.unlocked ?? {};
  const groups = achievementGroups(progress, code);
  const medals = groups.flatMap((group, groupIndex) => group.medals.map((medal, index) => ({
    ...medal,
    startsGroup: groupIndex > 0 && index === 0,
  })));
  const earned = medals.filter(medal => Object.hasOwn(unlocked, medal.id)).length;
  const active = tooltip?.code === code ? medals.find(medal => medal.id === tooltip.id) : null;

  useEffect(() => {
    if (!tooltip) return;
    const close = () => setTooltip(null);
    const dismiss = event => {
      if (event.key === 'Escape' || (event.type === 'pointerdown' && event.target !== tooltip.button &&
        !tooltip.button.contains(event.target))) close();
    };
    window.addEventListener('keydown', dismiss);
    window.addEventListener('pointerdown', dismiss);
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    return () => {
      window.removeEventListener('keydown', dismiss);
      window.removeEventListener('pointerdown', dismiss);
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
    };
  }, [tooltip]);

  function showTooltip(button, id) {
    const rect = button.getBoundingClientRect();
    const width = Math.min(236, document.documentElement.clientWidth - 24);
    const left = Math.max(12, Math.min(rect.left + rect.width / 2 - width / 2,
      document.documentElement.clientWidth - width - 12));
    const position = window.innerHeight - rect.bottom >= 138
      ? { top: rect.bottom + 5 }
      : { bottom: window.innerHeight - rect.top + 5 };
    setTooltip({ id, code, button, style: { width, left, ...position } });
  }

  function medalStatus(medal) {
    if (!Object.hasOwn(unlocked, medal.id)) return `Chưa đạt · ${medal.current}/${medal.target}`;
    const date = unlocked[medal.id];
    return date ? `Đã đạt · ${dateFormat.format(new Date(date))}` : 'Đã đạt';
  }

  return <section className="surface achievements" aria-labelledby="achievements-title">
    <div className="achievement-heading">
      <div>
        <div className="achievement-title-row">
          <h2 id="achievements-title">Thành tích học tập</h2>
          <button className="achievement-info" type="button" aria-label="Xem danh sách thành tích" aria-haspopup="dialog"
            onClick={() => {
              setTooltip(null);
              listDialog.current.showModal();
            }}>
            <span aria-hidden="true">ⓘ</span>
          </button>
        </div>
        <p>{earned}/{medals.length} huy chương đã mở khóa</p>
      </div>
      <label className="profile">Hạng huy chương <select value={code} onChange={event => setSelection(event.target.value)}>
        {Object.keys(profiles).map(profile => <option key={profile} value={profile}>{profile}</option>)}
      </select></label>
    </div>
    <ul className="achievement-medals" aria-label={`Huy chương hạng ${code}`} key={code}>
      {medals.map(medal => {
        const isEarned = Object.hasOwn(unlocked, medal.id);
        return <li key={medal.id} className={medal.startsGroup ? 'medal-group-start' : undefined}>
          <button type="button" className={`medal-button medal-${medal.tier}${isEarned ? ' medal-earned' : ''}`}
            aria-label={`${medal.name}, ${medalStatus(medal)}`}
            aria-describedby={active?.id === medal.id ? 'achievement-tooltip' : undefined}
            onPointerEnter={event => { if (event.pointerType === 'mouse') showTooltip(event.currentTarget, medal.id); }}
            onPointerLeave={event => { if (event.pointerType === 'mouse' && document.activeElement !== event.currentTarget) setTooltip(null); }}
            onFocus={event => showTooltip(event.currentTarget, medal.id)}
            onBlur={() => setTooltip(null)}
            onClick={event => showTooltip(event.currentTarget, medal.id)}>
            <MedalEmblem icon={medal.icon} />
          </button>
        </li>;
      })}
    </ul>
    {active && <div id="achievement-tooltip" className="achievement-tooltip" role="tooltip" style={tooltip.style}>
      <strong>{active.name}</strong>
      {active.description && <span>{active.description}</span>}
      <span>{tiers[active.tier]} · {active.target} {active.unit}</span>
      <span>{medalStatus(active)}</span>
    </div>}
    <dialog ref={listDialog} className="achievement-dialog" aria-labelledby="achievement-list-title">
      <div className="achievement-dialog-header">
        <div>
          <h2 id="achievement-list-title">Thành tích hạng {code}</h2>
          <p>{earned}/{medals.length} huy chương đã mở khóa</p>
        </div>
        <form method="dialog">
          <button className="secondary" type="submit" autoFocus>Đóng</button>
        </form>
      </div>
      <div className="achievement-list">
        {groups.map(group => <section key={group.id} className="achievement-list-group">
          <h3>{group.title}</h3>
          <ul>
            {group.medals.map(medal => {
              const isEarned = Object.hasOwn(unlocked, medal.id);
              return <li key={medal.id} className={`medal-${medal.tier}${isEarned ? ' medal-earned' : ''}`}>
                <MedalEmblem icon={medal.icon} />
                <div>
                  <strong>{medal.label}</strong>
                  <small>{tiers[medal.tier]} · {medal.description ?? `${medal.target} ${medal.unit}`}</small>
                </div>
                <span className="achievement-list-status">{medalStatus(medal)}</span>
              </li>;
            })}
          </ul>
        </section>)}
      </div>
    </dialog>
  </section>;
}
