import { chapters, profiles } from './drive';

const medalTiers = ['bronze', 'silver', 'gold'];
const coverage = (thresholds, total) => thresholds.map(percent => [`${percent}%`, Math.ceil(total * percent / 100)]);
const counts = thresholds => thresholds.map(value => [String(value), value]);

function milestones(id, title, icon, current, unit, targets, tiers) {
  return {
    id, title,
    medals: targets.map(([label, target, description], index) => ({
      id: `${id}-${index + 1}`,
      label,
      target,
      description,
      icon,
      current,
      unit,
      tier: tiers?.[index] ?? medalTiers[Math.floor(index * 3 / targets.length)],
      name: label === title ? title : `${title} · ${label}`,
    })),
  };
}

const correctCount = history => history?.correctCount ?? Number(Boolean(history?.everCorrect));

export function achievementGroups(progress, code) {
  const { pool } = profiles[code];
  const record = progress.achievements?.[code] ?? {};
  const history = record.questions ?? {};
  const critical = pool.filter(question => question.critical);
  const everCorrect = pool.filter(q => history[q.id]?.everCorrect).length;
  const correctNow = items => items.filter(question => history[question.id]?.lastCorrect === true).length;
  const topics = chapters.flatMap((chapter, index) => {
    const items = pool.filter(question => question.chapter === index);
    if (!items.length) return [];
    const topic = milestones(`topic-${index}`, chapter.title, 'topic', correctNow(items), 'câu đang đúng',
      coverage([25, 60, 100], items.length));
    const mastered = items.filter(q => history[q.id]?.lastCorrect === true && correctCount(history[q.id]) >= 2).length;
    topic.medals.push({
      id: `topic-${index}-4`,
      label: 'Thành thạo',
      name: `${chapter.title} · Thành thạo`,
      description: 'Trả lời đúng mỗi câu ít nhất hai lần và lần gần nhất của tất cả các câu đều đúng.',
      tier: 'diamond',
      icon: 'diamond',
      current: mastered,
      target: items.length,
      unit: 'câu thành thạo',
    });
    return [topic];
  });
  return [
    milestones('quick', 'Học nhanh', 'quick', record.quickCompleted ?? 0, 'lượt hoàn thành', counts([1, 5, 10, 25])),
    milestones('bank', 'Chinh phục bộ câu hỏi', 'bank', everCorrect,
      'câu từng trả lời đúng', [['Câu đầu tiên', 1], ...coverage([10, 25, 50, 75, 90, 100], pool.length)]),
    ...topics,
    milestones('critical', 'Vững câu điểm liệt', 'critical', correctNow(critical), 'câu điểm liệt đang đúng',
      coverage([25, 50, 75, 100], critical.length)),
    milestones('repair', 'Sửa sai', 'repair', pool.filter(q => history[q.id]?.corrected).length, 'câu đã sửa đúng',
      counts([1, 5, 15, 30])),
    milestones('exam', 'Đạt đề thi thử', 'exam', progress.exams[code]?.passed ?? 0, 'đề đạt', counts([1, 3, 5, 10])),
    milestones('streak', 'Phong độ ổn định', 'streak', record.bestExamStreak ?? 0, 'đề đạt liên tiếp tốt nhất',
      counts([3, 5]), ['silver', 'gold']),
    milestones('perfect', 'Điểm tuyệt đối', 'exam', Number(Boolean(record.perfectExam)), 'đề đúng toàn bộ',
      [['Toàn bộ câu đúng', 1]], ['gold']),
    milestones('diamond', 'Vua lý thuyết', 'crown',
      Number(everCorrect === pool.length) + Number((record.bestExamStreak ?? 0) >= 5) + Number(Boolean(record.perfectExam)),
      'điều kiện', [['Vua lý thuyết', 3, 'Từng trả lời đúng 100% bộ câu hỏi, đạt 5 đề liên tiếp và có 1 đề điểm tuyệt đối.']], ['crown']),
  ];
}

function award(progress, code, date) {
  const record = progress.achievements[code];
  const unlocked = { ...record.unlocked };
  for (const group of achievementGroups(progress, code)) {
    for (const medal of group.medals) {
      if (medal.current >= medal.target && !Object.hasOwn(unlocked, medal.id)) unlocked[medal.id] = date;
    }
  }
  return { ...progress, achievements: { ...progress.achievements, [code]: { ...record, unlocked } } };
}

export function initializeAchievements(progress) {
  if (progress.achievements) {
    return Object.keys(profiles).filter(code => progress.achievements[code])
      .reduce((current, code) => award(current, code, null), progress);
  }
  const achievements = Object.fromEntries(Object.entries(profiles).map(([code, { pool }]) => [
    code, { questions: Object.fromEntries(pool.flatMap(({ id }) => {
      const history = progress.questions[id];
      if (!history) return [];
      const lastCorrect = history.lastCorrect ?? (history.right > 0 && history.wrong === 0
        ? true : history.right === 0 && history.wrong > 0 ? false : null);
      return [[id, { everCorrect: history.right > 0, correctCount: history.right, lastCorrect }]];
    })) },
  ]));
  return Object.keys(profiles).reduce((current, code) => award(current, code, null), { ...progress, achievements });
}

export function recordAchievementActivity(progress, code, { items = [], answers = {}, completedQuick, exam, date }) {
  const record = { ...progress.achievements?.[code] };
  const questions = { ...record.questions };
  for (const question of items) {
    const answer = answers[question.id];
    if (answer === undefined) continue;
    const previous = questions[question.id];
    const correct = answer === question.answer;
    questions[question.id] = {
      everCorrect: correct || Boolean(previous?.everCorrect),
      correctCount: correctCount(previous) + Number(correct),
      lastCorrect: correct,
      corrected: Boolean(previous?.corrected || (correct && previous?.lastCorrect === false)),
    };
  }
  if (completedQuick) record.quickCompleted = (record.quickCompleted ?? 0) + 1;
  if (exam) {
    record.examStreak = exam.passed ? (record.examStreak ?? 0) + 1 : 0;
    record.bestExamStreak = Math.max(record.bestExamStreak ?? 0, record.examStreak);
    record.perfectExam = Boolean(record.perfectExam || exam.perfect);
  }
  return award({ ...progress, achievements: { ...progress.achievements, [code]: { ...record, questions } } }, code, date);
}
