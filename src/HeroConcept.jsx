import React, { useEffect, useRef, useState } from 'react';
import glossary from './glossary.json';
import './hero-concept.css';

const concepts = glossary.filter(item => item.category === 'basic' && item.references?.length);
const rotationInterval = 10_000;
const scrambleInterval = 45;
const scrambleFrames = 18;
const scrambleCharacters = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnoprstuvwxyz0123456789$#@%';
const typingInterval = 22;

function ConceptText({ title, detail }) {
  const visualTitle = useRef(null);
  const visualDefinition = useRef(null);

  useEffect(() => {
    const titleOutput = visualTitle.current;
    const definitionOutput = visualDefinition.current;
    const titleLetters = Array.from(title);
    const definitionLetters = Array.from(detail);
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let timer;

    function typeDefinition() {
      let shown = 0;
      definitionOutput.setAttribute('data-typing', '');
      timer = window.setInterval(() => {
        definitionOutput.textContent += definitionLetters[shown++];
        if (shown === definitionLetters.length) {
          window.clearInterval(timer);
          definitionOutput.removeAttribute('data-typing');
        }
      }, typingInterval);
    }

    function renderConcept() {
      window.clearInterval(timer);
      definitionOutput.removeAttribute('data-typing');
      definitionOutput.textContent = motion.matches ? detail : '';
      if (motion.matches) {
        titleOutput.textContent = title;
        return;
      }

      let frame = 0;
      function scrambleTitle() {
        const revealed = Math.floor(titleLetters.length * frame / scrambleFrames);
        titleOutput.textContent = titleLetters.map((letter, index) => {
          if (index < revealed || !/[\p{L}\p{N}]/u.test(letter)) return letter;
          return scrambleCharacters[Math.floor(Math.random() * scrambleCharacters.length)];
        }).join('');
        if (frame === scrambleFrames) {
          window.clearInterval(timer);
          typeDefinition();
        }
        frame++;
      }

      scrambleTitle();
      timer = window.setInterval(scrambleTitle, scrambleInterval);
    }

    renderConcept();
    motion.addEventListener('change', renderConcept);
    return () => {
      window.clearInterval(timer);
      motion.removeEventListener('change', renderConcept);
    };
  }, [title, detail]);

  return <>
    <h2 aria-label={title}>
      <span className="hero-concept-title" aria-hidden="true">
        <span className="hero-concept-title-text">{title}</span>
        <span ref={visualTitle} className="hero-concept-scrambled" />
      </span>
    </h2>
    <p>
      <span className="sr-only">{detail}</span>
      <span ref={visualDefinition} className="hero-concept-typed" aria-hidden="true" />
    </p>
  </>;
}

export default function HeroConcept() {
  const [index, setIndex] = useState(() => Math.floor(Math.random() * concepts.length));
  const [paused, setPaused] = useState(false);
  const concept = concepts[index];

  useEffect(() => {
    if (paused || concepts.length < 2) return;
    const timer = window.setInterval(() => {
      const offset = 1 + Math.floor(Math.random() * (concepts.length - 1));
      setIndex(current => (current + offset) % concepts.length);
    }, rotationInterval);
    return () => window.clearInterval(timer);
  }, [paused]);

  return <aside className="hero-concept" aria-label="Khái niệm lái xe">
    <button className="concept-toggle" type="button"
      aria-label={paused ? 'Tiếp tục đổi khái niệm' : 'Tạm dừng đổi khái niệm'}
      onClick={() => setPaused(current => !current)}>
      <span className={paused ? 'concept-play-icon' : 'concept-pause-icon'} aria-hidden="true" />
    </button>
    <div className="hero-concept-stack">
      {concepts.map(item => <div key={item.title} className="hero-concept-measure" aria-hidden="true">
        <h2>{item.title}</h2><p>{item.detail}</p>
      </div>)}
      <div className="hero-concept-current view-enter" key={concept.title}>
        <ConceptText title={concept.title} detail={concept.detail} />
      </div>
    </div>
  </aside>;
}
