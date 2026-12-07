import bank from './questions.json';

export const chapters = [
  { end: 180, title: 'Quy tắc giao thông', summary: 'Làn đường, chuyển hướng, vượt xe và nhường đường.', points: ['Quan sát, báo hiệu và chỉ chuyển làn khi bảo đảm an toàn. Mỗi lần chuyển sang một làn liền kề.', 'Khi rẽ, giảm tốc độ, báo hướng rẽ và nhường người đi bộ, xe thô sơ đang qua đường.', 'Tại nơi giao nhau, đọc biển và tín hiệu trước khi áp dụng quy tắc nhường đường.'] },
  { end: 205, title: 'Văn hóa và an toàn', summary: 'Ứng xử, phòng cháy và xử lý khi có tai nạn.', points: ['Giữ bình tĩnh và tránh hành vi gây nguy hiểm cho người khác.', 'Khi gặp tai nạn, bảo đảm an toàn hiện trường, gọi hỗ trợ và giúp người bị nạn trong khả năng của mình.', 'Ghi nhớ 114 liên quan đến chữa cháy, cứu nạn và 115 liên quan đến cấp cứu y tế.'] },
  { end: 263, title: 'Kỹ thuật lái xe', summary: 'Quan sát, phanh, giữ khoảng cách và xử lý điều kiện bất lợi.', points: ['Chỉnh ghế, gương và thắt dây an toàn trước khi khởi hành.', 'Tăng khoảng cách khi đường trơn hoặc tầm nhìn hạn chế. Giảm tốc trước khi vào cua.', 'Quan sát gương và kiểm tra điểm mù trước khi chuyển hướng hoặc đổi làn.'] },
  { end: 300, title: 'Cấu tạo và sửa chữa', summary: 'Nhận biết hệ thống phanh, lốp và đèn cảnh báo.', points: ['Kiểm tra lốp, đèn và phanh trước khi đi nếu có dấu hiệu bất thường.', 'Khi xuất hiện cảnh báo nghiêm trọng, tìm nơi dừng an toàn và tham khảo hướng dẫn của xe.', 'Hệ thống ABS hỗ trợ hạn chế bó cứng bánh xe khi phanh. Khoảng cách an toàn vẫn cần được duy trì.'] },
  { end: 485, title: 'Biển báo đường bộ', summary: 'Phân biệt biển cấm, nguy hiểm, hiệu lệnh và chỉ dẫn.', points: ['Biển cấm thường hình tròn viền đỏ. Biển cảnh báo nguy hiểm thường hình tam giác viền đỏ.', 'Biển hiệu lệnh thường tròn nền xanh. Biển chỉ dẫn thường có dạng vuông hoặc chữ nhật.', 'Đọc biển phụ để xác định phạm vi, đối tượng hoặc hướng áp dụng.'] },
  { end: 600, title: 'Sa hình và tình huống', summary: 'Xác định xe đi trước và xử lý tình huống qua hình.', points: ['Kiểm tra hiệu lệnh, đèn tín hiệu, biển báo và vạch đường trong hình.', 'Xác định đường ưu tiên và xe ưu tiên theo tình huống trước khi xét hướng đi của từng xe.', 'Ở câu hỏi xử lý tình huống, chú ý người đi bộ, điểm mù và khoảng trống có thể dùng an toàn.'] },
];

export const questions = bank.questions.map(question => ({
  ...question, chapter: chapters.findIndex(chapter => question.id <= chapter.end),
}));

function selectPool(ids, criticalIds) {
  const included = new Set(ids);
  const critical = new Set(criticalIds);
  return questions.filter(q => included.has(q.id)).map(q => ({ ...q, critical: critical.has(q.id) }));
}

const motorcycle = selectPool(bank.motorcycle, bank.motorcycleCritical);
const threeWheel = selectPool(bank.threeWheel, bank.threeWheelCritical);
export const profiles = {
  A1: { label: 'A1 · Xe máy', minutes: 19, pass: 21, quotas: [8, 1, 1, 0, 8, 6], pool: motorcycle },
  A: { label: 'A · Mô tô', minutes: 19, pass: 23, quotas: [8, 1, 1, 0, 8, 6], pool: motorcycle },
  B1: { label: 'B1 · Mô tô ba bánh', minutes: 19, pass: 23, quotas: [8, 1, 1, 0, 8, 6], combineTechnical: true, pool: threeWheel },
  B: { label: 'B · Ô tô', minutes: 20, pass: 27, quotas: [8, 1, 1, 1, 9, 9], pool: questions },
};

export const examSize = profile => profile.quotas.reduce((total, quota) => total + quota, 1);

export function shuffled(items, random = Math.random) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export const practiceExamCount = 10;

export function randomPracticeStart(previous) {
  const first = practiceExamCount + 1 + Math.floor(Math.random() * 0x7fffffff);
  return Math.abs(first - previous) < practiceExamCount ? previous + practiceExamCount : first;
}

export function makeExam(profile, number) {
  let seed = number;
  const random = number ? () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  } : Math.random;
  const practice = profile.pool.filter(q => !q.critical);
  const critical = shuffled(profile.pool.filter(q => q.critical), random)[0];
  const selected = profile.quotas.flatMap((quota, chapter) => {
    const pool = practice.filter(q => q.chapter === chapter || (profile.combineTechnical && chapter === 2 && q.chapter === 3));
    return shuffled(pool, random).slice(0, quota);
  });
  return shuffled([critical, ...selected], random);
}

export function grade(items, answers) {
  const correct = items.filter(q => answers[q.id] === q.answer).length;
  const criticalMiss = items.some(q => q.critical && answers[q.id] !== q.answer);
  return { correct, criticalMiss, blank: items.length - Object.keys(answers).length };
}

const storageKey = 'on-lai-viet-nam.progress.v1';

export function loadProgress() {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey));
    if (data?.questions && data?.exams && profiles[data?.profile]) return data;
  } catch {
    // Private browsing and cleared storage can start with an empty history.
  }
  return { questions: {}, exams: {}, profile: 'B' };
}

export function saveProgress(progress) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(progress));
  } catch {
    // Current-session progress is still available.
  }
}

export function recordAnswers(progress, items, answers) {
  const history = { ...progress.questions };
  for (const q of items) {
    if (answers[q.id] === undefined) continue;
    const previous = history[q.id] ?? { right: 0, wrong: 0 };
    const correct = answers[q.id] === q.answer;
    history[q.id] = {
      right: previous.right + Number(correct),
      wrong: previous.wrong + Number(!correct),
      lastCorrect: correct,
    };
  }
  return { ...progress, questions: history };
}
