export const vehicles = [
  { id: 'underbone', name: 'Xe máy số', type: 'step', gears: ['N', '1', '2', '3', '4'], color: '#dc7048',
    description: 'Chọn số bằng chân, ly hợp tự động.', source: 'https://global.honda/en/Cub/history/stories/vol1/p1.html' },
  { id: 'motorcycle', name: 'Xe máy tay côn', type: 'manual', gears: ['1', 'N', '2', '3', '4', '5'], color: '#e1ac4b',
    description: 'Phối hợp tay côn, ga và cần số.', source: 'https://msf-usa.org/start-your-ride/basic-ridercourse/' },
  { id: 'scooter', name: 'Xe tay ga', type: 'scooter', gears: [], color: '#a7d8d2',
    description: 'Vặn ga để đi, hộp số tự thay đổi tỷ số truyền.', source: 'https://cdn.powersports.honda.com/documentum/MWOM/ml.remawmom.2020_31k97a10_pcx150.pdf#page=38' },
  { id: 'manual-car', name: 'Ô tô số sàn', type: 'manual', car: true, gears: ['N', '1', '2', '3', '4', '5', 'R'], color: '#64b8ec',
    description: 'Ba bàn đạp, cần số và phanh đỗ.', source: 'https://www.fordservicecontent.com/Ford_Content/vdirsnet/OwnerManual/Home/Content?ProcUid=G2021175&Uid=G2021173&buildtype=web&countryCode=USA&div=f&languageCode=en&userMarket=GBR&vFilteringEnabled=False&variantid=6184' },
  { id: 'automatic-car', name: 'Ô tô số tự động', type: 'auto', car: true, gears: ['P', 'R', 'N', 'D'], color: '#a5c778',
    description: 'Hai bàn đạp và cần số P, R, N, D.', source: 'https://www.fordservicecontent.com/Ford_Content/Catalog/owner_information/CG3833en-202007-20200724113102.pdf#page=219' },
];

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const stopped = state => Math.abs(state.speed) < 0.15;
const clutchWord = vehicle => vehicle.car ? 'Đạp hết côn' : 'Bóp hết côn';
const brakeWord = vehicle => vehicle.car ? 'Giữ phanh chân' : 'Giữ phanh';

export function initialDrive(vehicle) {
  return {
    vehicle, engine: 'off', gear: vehicle.type === 'auto' ? 'P' : vehicle.gears.length ? 'N' : 'D',
    throttle: 0, brake: 100, clutch: 0, steer: 0, parking: Boolean(vehicle.car),
    speed: 0, distance: 0, lateral: 0, pushed: 0, step: 0, feedback: '', stallReason: '',
  };
}

export function clutchContact(clutch) {
  return clamp((78 - clutch) / 58, 0, 1);
}

function startEngine(state) {
  const { vehicle } = state;
  if (state.engine === 'on') {
    return stopped(state) ? { ...state, engine: 'off' } : { ...state, feedback: 'Dừng xe hẳn trước khi tắt máy trong bài tập.' };
  }
  if (!stopped(state) || state.brake < 50 || state.throttle > 0) {
    return { ...state, feedback: 'Dừng hẳn, đưa ga về 0 và giữ phanh trước khi đề máy.' };
  }
  if (vehicle.type === 'auto' && !['P', 'N'].includes(state.gear)) return { ...state, feedback: 'Đưa cần số về P hoặc N trước khi đề máy.' };
  if (['manual', 'step'].includes(vehicle.type) && state.gear !== 'N') return { ...state, feedback: 'Về N trước khi đề lại trong bài tập.' };
  if (vehicle.type === 'manual' && state.clutch < 95) return { ...state, feedback: clutchWord(vehicle) + ' trước khi đề máy.' };
  return { ...state, engine: 'on', stallReason: '' };
}

function shiftGear(state, gear) {
  const { vehicle } = state;
  if (!vehicle.gears.includes(gear) || gear === state.gear) return state;
  if (vehicle.type === 'manual' && state.clutch < 95) return { ...state, feedback: clutchWord(vehicle) + ' rồi mới đổi số.' };
  if (vehicle.type === 'step' && state.throttle > 5) return { ...state, feedback: 'Trả ga trước khi đổi số.' };
  if (vehicle.type === 'auto' || gear === 'R' || state.gear === 'R') {
    if (!stopped(state) || state.brake < 50 || state.throttle > 0) {
      return { ...state, feedback: 'Dừng hẳn, trả ga và giữ phanh trước khi đổi vị trí cần số này.' };
    }
  }
  if (!vehicle.car && Math.abs(Number(gear) - Number(state.gear)) > 1) {
    return { ...state, feedback: 'Xe máy chuyển từng cấp số liền kề.' };
  }
  if (gear === '1' && state.speed > 6) return { ...state, feedback: 'Giảm tốc trước khi về số 1.' };
  return { ...state, gear };
}

function advancePhysics(state, dt) {
  const { vehicle, clutch, throttle, brake, gear, speed, parking } = state;
  const manual = vehicle.type === 'manual';
  const direction = gear === 'R' ? -1 : gear === 'N' || gear === 'P' ? 0 : 1;
  const gearNumber = Number(gear) || 1;
  const contact = manual ? clutchContact(clutch) : 1;
  let engine = state.engine;
  let stallReason = state.stallReason;
  if (engine === 'on' && manual && direction && contact >= 0.82 &&
    Math.abs(speed) < (gearNumber > 1 ? 1.25 : 0.48) &&
    (brake > 50 || parking || throttle < (gearNumber > 1 ? 36 : 17))) {
    engine = 'stalled';
    if (parking) stallReason = 'Côn đang truyền lực lúc xe còn chậm và phanh đỗ vẫn đang gài.';
    else if (brake > 50) stallReason = 'Côn đang truyền lực lúc xe còn chậm và phanh đang ghìm xe.';
    else stallReason = `Xe còn chậm ở số ${gear}, côn đang truyền lực và ga ${throttle}% không đủ giữ máy nổ.`;
  }

  const maxSpeed = direction === -1 ? 3 : vehicle.gears.length && !['D', 'P', 'N'].includes(gear)
    ? Math.min(14, 4.9 + (gearNumber - 1) * 2.65) : 14;
  const gas = vehicle.type === 'auto' ? throttle / 100 : Math.max(0, throttle - 4) / 96;
  const creep = vehicle.type === 'auto' ? 0.95 * Math.max(0, 1 - Math.abs(speed) / 2) : 0;
  const drive = engine === 'on' && !parking && brake < 20
    ? direction * contact * (creep + gas * (4.8 / (1 + (gearNumber - 1) * 0.22))) : 0;
  const resistance = 0.15 + Math.abs(speed) * 0.12 + brake * 0.075;
  let nextSpeed = speed + drive * dt;
  nextSpeed = Math.sign(nextSpeed) * Math.max(0, Math.abs(nextSpeed) - resistance * dt);
  if (direction && Math.sign(nextSpeed) === direction && Math.abs(nextSpeed) > maxSpeed && drive) {
    nextSpeed = direction * Math.max(maxSpeed, Math.abs(speed) - dt * 0.9);
  }
  const parkingDrag = parking ? 5 * dt : 0;
  nextSpeed = Math.sign(nextSpeed) * Math.max(0, Math.abs(nextSpeed) - parkingDrag);
  return {
    ...state, engine, stallReason, speed: nextSpeed, distance: state.distance + nextSpeed * dt,
    lateral: clamp(state.lateral + state.steer / 100 * nextSpeed * dt * 0.18, -1.25, 1.25),
    feedback: engine !== state.engine ? '' : state.feedback,
  };
}

export function drivingLessons(vehicle) {
  const manual = vehicle.type === 'manual';
  const automatic = vehicle.type === 'auto';
  const scooter = vehicle.type === 'scooter';
  const stepGear = vehicle.type === 'step';
  const driveGear = automatic ? 'D' : '1';
  const parkedGear = automatic ? 'P' : 'N';
  const engineOn = ['Động cơ đang nổ', state => state.engine === 'on'];
  const engineOff = ['Động cơ đã tắt', state => state.engine !== 'on'];
  const stop = ['Xe đứng yên', stopped];
  const noThrottle = ['Ga về 0%', state => state.throttle === 0];
  const holdBrake = (minimum = 50) => [`${brakeWord(vehicle)} từ ${minimum}%`, state => state.brake >= minimum];
  const releaseBrake = ['Nhả phanh xuống dưới 20%', state => state.brake < 20];
  const holdClutch = [`${clutchWord(vehicle)} (ít nhất 95%)`, state => state.clutch >= 95];
  const releaseParking = ['Đã nhả phanh đỗ', state => !state.parking];
  const select = (gear, label = `Đã chọn số ${gear}`) => [label, state => state.gear === gear];
  const neutral = select('N', 'Cần số ở N');
  const manualChecks = check => manual ? [check] : [];
  const carChecks = check => vehicle.car ? [check] : [];
  return [
    { title: 'Khởi động', help: `${brakeWord(vehicle)}, ga về 0. ${manual ? clutchWord(vehicle) + ', kiểm tra N rồi ' : ''}Bấm Đề máy${automatic ? ' khi cần số ở P' : ''}.`,
      checks: [stop, noThrottle, holdBrake(), ...(automatic ? [['Cần số ở P hoặc N', state => ['P', 'N'].includes(state.gear)]]
        : scooter ? [] : [neutral]), ...manualChecks(holdClutch), engineOn] },
    ...(!scooter ? [{ title: 'Chọn số tiến', help: manual ? `${clutchWord(vehicle)} và chọn số 1.`
      : automatic ? 'Giữ phanh chân và chuyển cần số từ P sang D.' : 'Trả ga rồi chọn số 1. Xe số trong bài có ly hợp tự động.',
      checks: [engineOn, ...(automatic ? [stop, noThrottle, holdBrake()] : manual ? [holdClutch]
        : [['Ga ở 5% trở xuống', state => state.throttle <= 5]]), select(driveGear)] }] : []),
    { title: 'Cho xe tiến', help: manual
      ? `${vehicle.car ? 'Nhả phanh đỗ, rồi nhả phanh chân.' : 'Nhả phanh.'} Thêm ga nhẹ, nhả côn từ từ và giữ ở mức đồng hồ báo “Vùng bắt côn” cho đến khi xe lăn bánh.`
      : automatic ? 'Nhả phanh đỗ rồi nhả dần phanh chân. Quan sát xe tự bò chậm khi đang ở D.'
        : 'Nhả phanh rồi tăng ga từ từ để xe lăn bánh.',
      checks: [engineOn, ...(!scooter ? [select(driveGear)] : []), ...carChecks(releaseParking), releaseBrake,
        ...(!automatic ? [['Đã mở ga', state => state.throttle > 4]] : []),
        ...manualChecks(['Côn ở vùng bắt', state => state.clutch > 20 && state.clutch < 78]),
        ['Xe đã lăn bánh về phía trước', state => state.speed >= 0.6]] },
    { title: 'Tăng tốc', help: manual
      ? 'Khi xe đã lăn ổn định, nhả hết côn, tăng ga từ từ và đạt 10 km/h trong bài.'
      : 'Tăng ga từ từ và quan sát đồng hồ tiến đến 10 km/h trong bài.',
      checks: [engineOn, ...manualChecks(['Côn đã nhả hết (0–5%)', state => state.clutch <= 5]),
        ['Tốc độ tiến ít nhất 10 km/h', state => state.speed >= 10 / 3.6]] },
    ...(manual || stepGear ? [{ title: 'Lên số 2', help: manual
      ? `Trả ga, ${clutchWord(vehicle).toLowerCase()}, chọn số 2 rồi nhả côn từ từ và thêm ga trở lại.`
      : 'Trả ga, chọn số 2 rồi tăng ga nhẹ trở lại.',
      checks: [engineOn, select('2'), ...manualChecks(['Côn đã nhả (0–8%)', state => state.clutch <= 8]),
        ['Ga đã mở lại trên 5%', state => state.throttle > 5],
        ['Xe đang tiến ít nhất 5 km/h', state => state.speed >= 5 / 3.6]] }] : []),
    { title: 'Dừng xe', help: `Trả ga và tăng lực phanh từ từ. ${manual ? clutchWord(vehicle) + ' khi xe gần dừng để tránh tắt máy.' : 'Giữ phanh khi xe đã dừng.'}`,
      checks: [noThrottle, holdBrake(55), ...manualChecks(holdClutch), stop] },
    vehicle.car ? { title: 'Chọn số lùi', help: `Khi xe đã dừng hẳn, giữ phanh chân. ${manual ? clutchWord(vehicle) + ' và chọn R. Nếu xe chết máy, về N rồi đề lại trước.' : 'Chọn R.'}`,
      checks: [engineOn, stop, noThrottle, holdBrake(), ...manualChecks(holdClutch), select('R')] }
      : { title: 'Chuẩn bị dắt lùi', help: `Xe này không có số lùi. ${manual ? clutchWord(vehicle) + ', về N rồi tắt máy.' : scooter ? 'Tắt máy sau khi xe dừng.' : 'Về N rồi tắt máy.'}`,
        checks: [stop, ...(!scooter ? [neutral] : []), engineOff] },
    vehicle.car ? { title: 'Lùi chậm', help: manual
      ? 'Nhả phanh, nhả côn từ từ tới vùng bắt và thêm ga nhẹ để xe lùi. Phanh lại khi cần.'
      : 'Nhả phanh chân từ từ để xe tự bò lùi trong bài. Phanh lại khi cần.',
      checks: [engineOn, select('R'), releaseParking, releaseBrake,
        ...manualChecks(['Côn đã bắt', state => clutchContact(state.clutch) > 0]),
        ['Xe đã lăn bánh về phía sau', state => state.speed <= -0.45]] }
      : { title: 'Dắt lùi', help: 'Nhả phanh và bấm Dắt lùi để mô phỏng dắt xe một bước khi máy đã tắt.',
        checks: [stop, ...(!scooter ? [neutral] : []), engineOff,
          ['Nhả phanh xuống 10% hoặc thấp hơn', state => state.brake <= 10],
          ['Đã bấm Dắt lùi để xe lùi một bước', state => state.pushed > 0]] },
    vehicle.car ? { title: 'Đỗ xe', help: `Dừng hẳn bằng phanh chân, gài phanh đỗ, chọn ${automatic ? 'P' : 'N (để kết thúc bài trên sân phẳng)'} và tắt máy.`,
      checks: [stop, ['Đã gài phanh đỗ', state => state.parking], select(parkedGear), engineOff] }
      : { title: 'Giữ xe đứng yên', help: 'Giữ phanh để kết thúc bài tập.',
        checks: [engineOff, stop, holdBrake(55)] },
  ];
}

export function driveReducer(state, action) {
  let next = { ...state, feedback: '' };
  switch (action.type) {
    case 'reset': return initialDrive(state.vehicle);
    case 'step': next = advancePhysics(state, action.dt); break;
    case 'pedal': next[action.control] = action.value; break;
    case 'engine': next = startEngine(next); break;
    case 'gear': next = shiftGear(next, action.gear); break;
    case 'parking':
      if (!stopped(state) || state.brake < 50) next.feedback = 'Dừng hẳn và giữ phanh chân trước khi thao tác phanh đỗ.';
      else next.parking = !state.parking;
      break;
    case 'push':
      if (state.vehicle.car || state.engine === 'on' || !stopped(state) || state.brake > 10 ||
        (state.vehicle.gears.length && state.gear !== 'N')) next.feedback = 'Dừng hẳn, về N nếu có cần số, tắt máy và nhả phanh để dắt lùi.';
      else next = { ...next, distance: state.distance - 0.65, pushed: state.pushed + 1 };
      break;
    default: return state;
  }
  if (action.lessons?.[state.step]?.checks.every(([, check]) => check(next))) next.step += 1;
  return next;
}
