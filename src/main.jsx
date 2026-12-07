import React, { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { chapters, examSize, grade, loadProgress, makeExam, practiceExamCount, profiles, randomPracticeStart, recordAnswers, saveProgress } from './drive';
import { achievementGroups, initializeAchievements, recordAchievementActivity } from './achievements';
import './style.css';

const LearnerProfile = lazy(() => import('./LearnerProfile'));
const ProgressPreview = lazy(() => import('./ProgressPreview'));
const TheoryLibrary = lazy(() => import('./TheoryLibrary'));
const HeroConcept = lazy(() => import('./HeroConcept'));
const LearningAchievements = lazy(() => import('./LearningAchievements'));
const DrivingPractice = lazy(() => import('./DrivingPractice'));
const lawUrl = 'https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/3/55-vbhn-vpqh.pdf';
const signStandardUrl = 'https://congbao.chinhphu.vn/van-ban/thong-tu-so-51-2024-tt-bgtvt-43387/53155.htm';

const tabs = [['study', 'Ôn tập'], ['exam', 'Thi thử'], ['driving', 'Lái thử'], ['personal', 'Cá nhân']];
const studyBatchSize = 10;
const wrongListPageSize = 10;
const source = 'https://csgt.bocongan.gov.vn/van-ban/bo-600-cau-hoi-dung-cho-sat-hach-lai-xe-co-gioi-duong-bo';
const regulations = 'https://csgt.bocongan.gov.vn/van-ban/thong-tu-108-2026';
const numberFormat = new Intl.NumberFormat('vi-VN');

function App() {
  const [progress, setProgress] = useState(() => initializeAchievements(loadProgress()));
  const [tab, setTab] = useState('study');
  const [hasNavigated, setHasNavigated] = useState(false);
  const [lesson, setLesson] = useState(null);
  const [preview, setPreview] = useState(null);
  const [session, setSession] = useState(null);
  const [result, setResult] = useState(null);
  const [shuffleNotice, setShuffleNotice] = useState(null);
  const [achievementNotice, setAchievementNotice] = useState(null);
  const previousAchievements = useRef(progress.achievements);
  const profile = profiles[progress.profile];
  const profileCode = progress.profile;
  const savedStudy = progress.guidedStudy?.[profileCode];
  const studyOffset = savedStudy?.offset ?? 0;
  const studyItems = profile.pool.slice(studyOffset, studyOffset + studyBatchSize);
  const resumeStudy = Boolean(studyItems[savedStudy?.index]);
  const count = examSize(profile);
  const practiceStart = progress.practiceStarts?.[profileCode] ?? 1;
  const questionCount = Object.keys(progress.questions).length;
  const hasLearningData = questionCount > 0 || Object.keys(progress.exams).length > 0
    || Object.keys(progress.practiceStarts ?? {}).length > 0 || Object.keys(progress.guidedStudy ?? {}).length > 0;
  const finishedSession = useRef(null);

  useEffect(() => saveProgress(progress), [progress]);

  useEffect(() => {
    const previous = previousAchievements.current;
    previousAchievements.current = progress.achievements;
    const before = previous[profileCode]?.unlocked ?? {};
    const now = progress.achievements[profileCode]?.unlocked ?? {};
    if (!Object.keys(now).some(id => !Object.hasOwn(before, id))) return;
    const medals = achievementGroups(progress, profileCode).flatMap(group => group.medals)
      .filter(medal => Object.hasOwn(now, medal.id) && !Object.hasOwn(before, medal.id));
    if (medals.length) setAchievementNotice({ name: medals.at(-1).name, count: medals.length });
  }, [progress, profileCode]);

  useEffect(() => {
    if (!achievementNotice) return;
    const timeout = window.setTimeout(() => setAchievementNotice(null), 4200);
    return () => window.clearTimeout(timeout);
  }, [achievementNotice]);

  useEffect(() => {
    if (!shuffleNotice) return;
    const timeout = window.setTimeout(() => setShuffleNotice(null), 2400);
    return () => window.clearTimeout(timeout);
  }, [shuffleNotice]);

  function navigate(next) {
    if (session?.deadline && !result && !window.confirm('Rời bài thi? Bài đang làm sẽ bị hủy.')) return;
    if (next !== tab || session || preview || lesson !== null) setHasNavigated(true);
    setTab(next);
    setPreview(null);
    setLesson(null);
    setSession(null);
    setResult(null);
    window.scrollTo(0, 0);
  }

  function setPracticeStart(first) {
    setProgress(current => {
      const practiceStarts = { ...current.practiceStarts };
      if (first === 1) delete practiceStarts[profileCode];
      else practiceStarts[profileCode] = first;
      return { ...current, practiceStarts };
    });
  }

  function regeneratePracticeExams() {
    const first = randomPracticeStart(practiceStart);
    setPracticeStart(first);
    setShuffleNotice({ profileCode, first });
  }

  function start(items, title, options = {}) {
    setHasNavigated(true);
    finishedSession.current = null;
    setLesson(null);
    setResult(null);
    setSession({ items, title, index: options.index ?? 0, answers: options.answers ?? {},
      studyOffset: options.studyOffset, deadline: options.timed ? Date.now() + profile.minutes * 60_000 : null });
    window.scrollTo(0, 0);
  }

  function saveStudy(current, bookmark) {
    return { ...current, guidedStudy: { ...current.guidedStudy, [profileCode]: bookmark } };
  }

  function startStudy() {
    const offset = studyItems.length ? studyOffset : 0;
    const items = studyItems.length ? studyItems : profile.pool.slice(0, studyBatchSize);
    const bookmark = resumeStudy ? savedStudy : { offset, index: 0, answers: {} };
    setProgress(current => saveStudy(current, bookmark));
    start(items, 'Học nhanh', { ...bookmark, studyOffset: offset });
  }

  function cancelStudy() {
    setProgress(current => saveStudy(current, { offset: studyOffset }));
    navigate('study');
  }

  function finishStudy() {
    const date = Date.now();
    setProgress(current => recordAchievementActivity(
      saveStudy(current, { offset: session.studyOffset + session.items.length }),
      profileCode, { completedQuick: true, date },
    ));
    setSession(current => ({ ...current, studyComplete: true }));
    window.scrollTo(0, 0);
  }

  function choose(option) {
    const q = session.items[session.index];
    if (result || (session.deadline ? Date.now() >= session.deadline : session.answers[q.id] !== undefined)) return;
    setSession(current => ({ ...current, answers: { ...current.answers, [q.id]: option } }));
    if (!session.deadline) {
      const answers = { [q.id]: option };
      const date = Date.now();
      setProgress(current => {
        const updated = recordAchievementActivity(recordAnswers(current, [q], answers), profileCode, {
          items: [q], answers, date,
        });
        return session.studyOffset === undefined ? updated : saveStudy(updated, {
          offset: session.studyOffset, index: session.index, answers: { ...session.answers, ...answers },
        });
      });
    }
  }

  function submit() {
    if (finishedSession.current === session.deadline) return;
    finishedSession.current = session.deadline;
    const scored = grade(session.items, session.answers);
    const passed = scored.correct >= profile.pass && !scored.criticalMiss;
    const date = Date.now();
    setResult({ ...scored, passed });
    setProgress(current => {
      const updated = recordAnswers(current, session.items, session.answers);
      const previous = current.exams[profileCode] ?? { total: 0, passed: 0 };
      const scoredProgress = { ...updated, exams: { ...updated.exams,
        [profileCode]: { total: previous.total + 1, passed: previous.passed + Number(passed) } } };
      return recordAchievementActivity(scoredProgress, profileCode, {
        items: session.items, answers: session.answers, exam: { passed, perfect: scored.correct === session.items.length }, date,
      });
    });
    window.scrollTo(0, 0);
  }

  function changeQuestion(index) {
    setSession(current => ({ ...current, index }));
    if (session.studyOffset !== undefined) setProgress(current => saveStudy(current, {
      offset: session.studyOffset, index, answers: session.answers,
    }));
  }

  const history = profile.pool.map(q => [q, progress.questions[q.id]]).filter(([, counts]) => counts);
  const previouslyWrong = history.filter(([, counts]) => counts.wrong > 0).sort(([a, x], [b, y]) =>
    y.wrong - x.wrong || x.right - y.right || Number(b.critical) - Number(a.critical) || a.id - b.id,
  );
  const needsReview = previouslyWrong.filter(([, counts]) => counts.lastCorrect !== true);
  const corrected = previouslyWrong.filter(([, counts]) => counts.lastCorrect === true);
  const critical = profile.pool.filter(q => q.critical);
  const examHistory = progress.exams[profileCode] ?? { total: 0, passed: 0 };
  const right = history.reduce((total, [, item]) => total + item.right, 0);
  const attempts = history.reduce((total, [, item]) => total + item.right + item.wrong, 0);
  const selectedChapter = lesson === null ? null : chapters[lesson];
  const studyHome = tab === 'study' && !session && !preview && !selectedChapter;
  const profilePicker = <label className="profile"><span>Hạng GPLX</span><select value={profileCode} disabled={Boolean(session)} onChange={event => {
    const next = event.target.value;
    setLesson(null);
    setPreview(current => current ? { chapter: null } : null);
    setProgress(current => ({ ...current, profile: next }));
  }}>{Object.entries(profiles).map(([code, item]) => <option key={code} value={code}>{item.label}</option>)}</select></label>;
  const pageKey = session ? (session.studyComplete ? 'study-result' : result ? 'exam-result' : 'questions')
    : preview ? `preview-${preview.chapter ?? 'overview'}`
      : selectedChapter ? `lesson-${lesson}` : tab;

  return (
    <>
      <header className="bar"><div className="wrap masthead">
        <a className="brand" href="#" onClick={event => { event.preventDefault(); navigate('study'); }}><span className="brand-mark" aria-hidden="true">↗</span><span>Đường Việt<small className="brand-subtitle">{progress.learner?.name ? `Xin chào, ${progress.learner.name}` : 'Ôn lý thuyết lái xe'}</small></span></a>
        {!studyHome && tab !== 'driving' && profilePicker}
      </div></header>

      <nav className="wrap nav" aria-label="Mục chính">
        <div className="nav-items">
          {tabs.map(([id, name]) => (
            <button key={id} type="button" aria-current={id === tab ? 'page' : undefined} onClick={() => navigate(id)}>
              <span className={`nav-icon nav-icon-${id}`} aria-hidden="true" />
              <span>{name}{id === 'driving' && <small className="nav-beta">Thử nghiệm</small>}</span>
            </button>
          ))}
        </div>
      </nav>

      <main key={pageKey} className={hasNavigated ? "wrap main view-enter" : "wrap main"}>
        {session?.studyComplete ? (
          <section className="surface result">
            <h1>Đã hoàn thành lượt ôn</h1>
            <p>Đúng {grade(session.items, session.answers).correct}/{session.items.length} câu.</p>
            <div className="study-practice-actions">
              {studyItems.length > 0 && <button className="primary" onClick={startStudy}>Học nhanh</button>}
              {session.items.some(q => session.answers[q.id] !== q.answer) && <button className="secondary" onClick={() =>
                start(session.items.filter(q => session.answers[q.id] !== q.answer), 'Ôn lại câu sai')}>Ôn lại câu sai</button>}
              <button className="quiet" onClick={() => navigate('study')}>Về ôn tập</button>
            </div>
          </section>
        ) : session ? (
          <Session session={session} result={result} profile={profile} onChoose={choose} onChange={changeQuestion} onSubmit={submit}
            onFinishStudy={finishStudy} onCancelStudy={cancelStudy} onExit={() => {
            if (preview) { setSession(null); window.scrollTo(0, 0); }
            else navigate(tab);
          }} exitLabel={preview ? `Danh sách câu hỏi – ${session.title}` : undefined} />
        ) : preview ? (
          <Suspense fallback={<p role="status">Đang mở mảnh ghép…</p>}>
            <ProgressPreview profile={profile} profileCode={profileCode} history={progress.questions}
              chapter={preview.chapter} onBack={() => { setPreview(null); window.scrollTo(0, 0); }}
              onSelect={chapter => { setPreview({ chapter }); window.scrollTo(0, 0); }}
              onPractice={(items, title, index) => start(items, title, { index })} />
          </Suspense>
        ) : tab === 'study' ? selectedChapter ? (
          <>
            <button className="quiet back-control" onClick={() => setLesson(null)}>Các chủ đề</button>
            <section className="surface lesson">
              <h1>{selectedChapter.title}</h1><p>{selectedChapter.summary}</p>
              <ul>{selectedChapter.points.map(point => <li key={point}>{point}</li>)}</ul>
              <button className="primary" onClick={() => start(profile.pool.filter(q => q.chapter === lesson), selectedChapter.title)}>Luyện câu theo chủ đề</button>
            </section>
          </>
        ) : (
          <>
            <section className="hero">
              <div className="road-art" aria-hidden="true"><span></span><span></span><span></span></div>
              <div className="hero-copy">
                <h1>Ôn lý thuyết<br />lái xe Việt Nam</h1>
                <p>Tra cứu khái niệm, phương tiện, hạng bằng và biển báo trước khi làm đề.</p>
              </div>
              <div className="hero-visual">
                <Suspense fallback={null}><HeroConcept /></Suspense>
              </div>
            </section>
            <section className="study-start surface">
              <div className="study-start-heading">
                <h2>Lượt ôn của bạn</h2>
                {profilePicker}
              </div>
              <p>{resumeStudy
                ? `${chapters[studyItems[savedStudy.index].chapter].title} · Câu ${savedStudy.index + 1}/${studyItems.length}`
                : studyItems.length ? `${studyItems.length} câu mỗi lượt · Xem đáp án ngay` : 'Bạn đã hoàn thành các lượt ôn của hạng này.'}</p>
              <div className="study-start-actions">
                <button className="primary" onClick={startStudy}>{resumeStudy ? 'Tiếp tục học'
                  : !studyItems.length ? 'Luyện lại từ đầu' : 'Học nhanh'}</button>
                {resumeStudy && <button className="quiet" onClick={cancelStudy}>Hủy</button>}
                {needsReview.length > 0 && <button className="secondary" onClick={() => start(needsReview.map(([q]) => q), 'Ôn câu sai')}>Ôn câu sai</button>}
                <button className="secondary" onClick={() => navigate('exam')}>Thi thử</button>
                <a className="secondary" href="#tu-dien">Tra từ điển</a>
              </div>
            </section>
            <div className="section-heading">
              <h2 className="study-section-title" id="luyen-cau-hoi" tabIndex={-1}>Luyện câu hỏi theo chủ đề</h2>
            </div>
            <div className="study-practice-actions">
              <button className="secondary" onClick={() => start(profile.pool, 'Toàn bộ câu hỏi')}>Luyện toàn bộ {profile.pool.length} câu</button>
              <button className="critical-button" onClick={() => start(critical, 'Câu điểm liệt')}>{critical.length} câu điểm liệt</button>
            </div>
            <div className="grid">
              {chapters.map((chapter, index) => {
                const items = profile.pool.filter(q => q.chapter === index);
                return items.length > 0 && <button key={chapter.end} className="card topic" onClick={() => { setHasNavigated(true); setLesson(index); }}>
                  <span className="meta">Đã làm {items.filter(q => progress.questions[q.id]).length}/{items.length} câu</span><strong>{chapter.title}</strong><span>{chapter.summary}</span>
                </button>;
              })}
            </div>
            <div className="study-dictionary" id="tu-dien" tabIndex={-1}>
              <Suspense fallback={<p role="status">Đang mở từ điển…</p>}><TheoryLibrary lawUrl={lawUrl} signStandardUrl={signStandardUrl} /></Suspense>
            </div>
          </>
        ) : tab === 'driving' ? (
          <Suspense fallback={<p role="status">Đang mở sân tập…</p>}><DrivingPractice /></Suspense>
        ) : tab === 'exam' ? (
          <>
            <section className="surface exam-intro">
              <h1>Thi thử hạng {profileCode}</h1>
              <p>{count} câu · {profile.minutes} phút · Đạt từ {profile.pass}/{count}. Sai hoặc bỏ trống câu điểm liệt sẽ không đạt.</p>
              <button className="primary" onClick={() => start(makeExam(profile), 'Đề ngẫu nhiên', { timed: true })}>Làm đề ngẫu nhiên</button>
            </section>
            <div className="section-heading">
              <h2>Bộ đề luyện tập</h2>
              <div className="practice-actions">
                <button type="button" className="secondary practice-shuffle"
                  aria-label={`Tạo lại ${practiceExamCount} đề ngẫu nhiên`} title={`Tạo lại ${practiceExamCount} đề ngẫu nhiên`}
                  onClick={regeneratePracticeExams}>
                  <span className="practice-shuffle-icon" aria-hidden="true" />
                </button>
                <button type="button" className="secondary" disabled={practiceStart === 1}
                  title="Khôi phục đề mặc định" onClick={() => setPracticeStart(1)}>Đặt lại</button>
              </div>
            </div>
            <p className="practice-status">{practiceStart === 1
              ? `${practiceExamCount} đề mặc định`
              : `Đã tạo lại ${practiceExamCount} đề ngẫu nhiên`}</p>
            <div className="grid exams">{Array.from({ length: practiceExamCount }, (_, i) =>
              <button key={i} className="card topic" onClick={() => start(makeExam(profile, practiceStart + i), `Đề ${i + 1}`, { timed: true })}>
                <strong>Đề {String(i + 1).padStart(2, '0')}</strong><span>{count} câu · {profile.minutes} phút</span>
              </button>,
            )}</div>
            <p className="footnote">Đề luyện được tạo từ ngân hàng câu hỏi CSGT theo cấu trúc trước 01/03/2027.</p>
          </>
        ) : (
          <>
            <h1>Cá nhân</h1>
            <details className="personal-fold">
              <summary className="surface personal-summary">
                <strong>Hồ sơ và dữ liệu</strong>
                {progress.learner?.name && <span>{progress.learner.name}</span>}
              </summary>
              <Suspense fallback={<p role="status">Đang mở hồ sơ…</p>}>
                <LearnerProfile learner={progress.learner} license={profileCode} profiles={profiles}
                  questionCount={questionCount}
                  hasLearningData={hasLearningData}
                  onSave={(name, license) => setProgress(current => ({ ...current, learner: { name }, profile: license }))}
                  onReset={() => {
                    setAchievementNotice(null);
                    setProgress(current => ({ ...current, questions: {}, exams: {}, practiceStarts: {}, guidedStudy: {}, achievements: {} }));
                  }} />
              </Suspense>
            </details>
            <h2 className="personal-stats-heading">Thống kê ôn tập</h2>
            <div className="metrics">
              <div className="surface metric"><span>Đã trả lời</span><strong>{history.length}/{profile.pool.length}</strong></div>
              <div className="surface metric"><span>Tỷ lệ đúng</span><strong>{attempts ? numberFormat.format(Math.round(right / attempts * 100)) + '%' : '—'}</strong></div>
              <div className="surface metric"><span>Đề thi đạt</span><strong>{examHistory.passed}/{examHistory.total}</strong></div>
            </div>
            <Suspense fallback={<p role="status">Đang mở thành tích…</p>}>
              <LearningAchievements progress={progress} profileCode={profileCode} />
            </Suspense>
            <button className="card preview-launch" onClick={() => { setPreview({ chapter: null }); window.scrollTo(0, 0); }}>
              <span className="preview-launch-mark" aria-hidden="true">🧩</span>
              <span><strong>Tiến độ học</strong><small>Xem phần đã học và phần còn thiếu bằng mảnh ghép.</small></span>
            </button>
            <div className="section-heading"><h2>Câu hay sai nhất</h2></div>
            {previouslyWrong.length === 0 ? <p className="surface empty">Các câu bạn trả lời sai sẽ xuất hiện ở đây.</p> : <>
              <section aria-labelledby="needs-review-heading" className="wrong-group">
                <div className="wrong-group-heading">
                  <h3 id="needs-review-heading">Cần ôn lại <span>{needsReview.length}</span></h3>
                  {needsReview.length > 0 && <button className="primary" onClick={() =>
                    start(needsReview.map(([q]) => q), 'Ôn câu sai')}>Ôn lại {needsReview.length} câu</button>}
                </div>
                {needsReview.length > 0
                  ? <WrongQuestionList key={profileCode} entries={needsReview} title="Ôn câu sai" onPractice={start} />
                  : <p className="surface empty">Bạn đã sửa đúng tất cả các câu từng làm sai.</p>}
              </section>
              <section aria-labelledby="corrected-heading" className="wrong-group">
                <div className="wrong-group-heading">
                  <h3 id="corrected-heading">Đã sửa đúng <span>{corrected.length}</span></h3>
                </div>
                {corrected.length > 0
                  ? <WrongQuestionList key={profileCode} entries={corrected} title="Câu đã sửa đúng" onPractice={start} />
                  : <p className="surface empty">Câu từng sai sẽ chuyển đến đây khi bạn trả lời đúng.</p>}
              </section>
            </>}
          </>
        )}
      </main>
      <div className="toast-region" role="status">
        {achievementNotice ? <p className="practice-toast">
          <span aria-hidden="true">★</span>
          {achievementNotice.count === 1 ? `Đã mở khóa: ${achievementNotice.name}` : `Đã mở khóa ${achievementNotice.count} huy chương`}
        </p> : tab === 'exam' && !session && shuffleNotice?.profileCode === profileCode && shuffleNotice.first === practiceStart && (
          <p key={shuffleNotice.first} className="practice-toast">
            <span aria-hidden="true">✓</span> Đã tạo lại {practiceExamCount} đề ngẫu nhiên
          </p>
        )}
      </div>
      <footer className="wrap footer"><a href={source} target="_blank" rel="noreferrer">Bộ 600 câu Cục CSGT</a><a href={regulations} target="_blank" rel="noreferrer">Quy định sát hạch</a><a href={lawUrl} target="_blank" rel="noreferrer">Luật giao thông</a><a href={signStandardUrl} target="_blank" rel="noreferrer">Quy chuẩn biển báo</a></footer>
    </>
  );
}

function WrongQuestionList({ entries, title, onPractice }) {
  const [limit, setLimit] = useState(wrongListPageSize);
  const items = entries.map(([question]) => question);
  return <>
    <ul className="wrong-list">{entries.slice(0, limit).map(([q, stats], index) => <li key={q.id}>
      <button className="card wrong-row" onClick={() => onPractice(items, title, { index })}>
        <span><small>Câu {q.id}{q.critical ? ' · Điểm liệt' : ''}</small><strong>{q.text}</strong></span>
        <span className="miss">{stats.wrong} lần sai</span>
      </button>
    </li>)}</ul>
    {limit < entries.length && <button className="secondary wrong-more" onClick={() => setLimit(current => current + wrongListPageSize)}>
      Xem thêm
    </button>}
  </>;
}

function Timer({ deadline, onExpire }) {
  const [seconds, setSeconds] = useState(() => Math.max(0, Math.ceil((deadline - Date.now()) / 1000)));
  useEffect(() => {
    const tick = () => setSeconds(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)));
    tick();
    const interval = window.setInterval(tick, 250);
    return () => window.clearInterval(interval);
  }, [deadline]);
  useEffect(() => {
    if (seconds === 0) onExpire();
  }, [seconds, onExpire]);
  return <span role="timer" className={seconds < 60 ? 'timer urgent' : 'timer'}>{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}</span>;
}

function Session({ session, result, profile, onChoose, onChange, onSubmit, onFinishStudy, onCancelStudy, onExit, exitLabel }) {
  const { items, deadline, index, answers, title } = session;
  const heading = useRef(null);
  const q = items[index];
  const selected = answers[q.id];
  const reveal = Boolean(result) || (!deadline && selected !== undefined);
  const answered = Object.keys(answers).length;
  const guided = session.studyOffset !== undefined;
  const last = index === items.length - 1;

  useEffect(() => { heading.current?.focus({ preventScroll: true }); }, [index]);

  function handleMove(next) {
    onChange(next);
    window.scrollTo(0, 0);
  }

  return (
    <>
      <div className="session-head"><button className="quiet back-control" onClick={onExit}>{exitLabel ?? (deadline ? 'Thi thử' : 'Về ôn tập')}</button>
        {guided && <button className="quiet" onClick={onCancelStudy}>Hủy</button>}
        {deadline && !result && <Timer deadline={deadline} onExpire={onSubmit} />}</div>
      {result && <section className="surface result" aria-label="Kết quả">
        <h1>{result.passed ? 'Đạt' : 'Chưa đạt'} · {result.correct}/{items.length}</h1>
        <p>Mốc đạt {profile.pass}/{items.length} · Bỏ trống {result.blank}{result.criticalMiss ? ' · Chưa trả lời đúng câu điểm liệt' : ''}</p>
        <p>Chọn một câu bên dưới để xem đáp án.</p>
      </section>}
      <div className={guided ? 'session-grid guided-study' : 'session-grid'}>
        <section className="surface question">
          <div className="question-meta"><span>{title} · {index + 1}/{items.length}</span><span>Câu {q.id}{(!deadline || result) && q.critical ? ' · Điểm liệt' : ''}</span></div>
          <h2 ref={heading} tabIndex={-1}>{q.text}</h2>
          {q.figures?.map(name => <img key={name} src={import.meta.env.BASE_URL + 'figures/' + name} alt={`Hình minh họa câu ${q.id}`} />)}
          <div className="options" role="group" aria-label="Đáp án">
            {q.options.map((option, i) => {
              const style = reveal && i === q.answer ? 'correct' : reveal && i === selected ? 'incorrect' : i === selected ? 'chosen' : '';
              return <button key={i} className={`option ${style}`} onClick={() => onChoose(i)} aria-pressed={i === selected} disabled={reveal}><b>{String.fromCharCode(65 + i)}</b><span>{option}</span>{reveal && i === q.answer && <span className="answer-indicator">✓<span className="sr-only"> Đáp án đúng</span></span>}</button>;
            })}
          </div>
          {reveal && <p className={selected === q.answer ? 'notice ok' : 'notice'} role="status">{selected === q.answer ? 'Trả lời đúng' : selected === undefined ? 'Bạn chưa trả lời câu này' : 'Bạn trả lời sai'} · Đáp án {String.fromCharCode(65 + q.answer)}</p>}
          <div className="question-nav"><button className="secondary" disabled={index === 0} onClick={() => handleMove(index - 1)}>Câu trước</button>
            {guided && last
              ? <button className="primary" disabled={!reveal} onClick={onFinishStudy}>Xem kết quả</button>
              : <button className={guided ? 'primary' : 'secondary'} disabled={last || (guided && !reveal)} onClick={() => handleMove(index + 1)}>Câu sau</button>}
          </div>
        </section>
        {!guided && <aside className="surface palette">
          <div className="section-heading"><h2>Danh sách câu</h2><span>{answered}/{items.length}</span></div>
          {deadline ? <div className="numbers">{items.map((item, i) => {
            const picked = answers[item.id];
            const status = result ? picked === item.answer ? 'correct' : 'incorrect' : picked !== undefined ? 'chosen' : '';
            return <button key={item.id} aria-label={`Câu thứ ${i + 1}`} aria-current={i === index ? 'true' : undefined} className={status} onClick={() => handleMove(i)}>{i + 1}</button>;
          })}</div> : <label className="jump">Đến câu <select value={index} onChange={event => handleMove(Number(event.target.value))}>{items.map((item, i) => <option key={item.id} value={i}>{i + 1} · Câu {item.id}</option>)}</select></label>}
          {deadline && !result && <button className="primary submit" onClick={() => {
            if (answered === items.length || window.confirm(`Bạn còn ${items.length - answered} câu chưa trả lời. Nộp bài?`)) onSubmit();
          }}>Nộp bài</button>}
        </aside>}
      </div>
    </>
  );
}

createRoot(document.getElementById('root')).render(<App />);
