import React, { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import DrivingControlDiagram from './DrivingControlDiagram';
import { clutchContact, driveReducer, drivingLessons, initialDrive, vehicles } from './driving-simulation';
import './driving-practice.css';

function VehicleDrawing({ vehicle, braking = false, reversing = false }) {
  return <span className={`sim-vehicle vehicle-${vehicle.id}`} aria-hidden="true" style={{ '--vehicle-color': vehicle.color }}>
    <span className="sim-vehicle-body" />
    <span className="sim-vehicle-cabin" />
    <span className="sim-vehicle-front" />
    <span className={`sim-vehicle-tail${braking ? ' sim-brake-light' : ''}${reversing ? ' sim-reverse-light' : ''}`} />
  </span>;
}

function ControlSlider({ label, control, value, onChange, min = 0, unit = '%', hint }) {
  return <label className="sim-slider">
    <span><strong>{label}</strong><output>{value}{unit}</output></span>
    <input type="range" min={min} max="100" value={value} aria-label={label}
      onChange={event => onChange(control, Number(event.target.value))} />
    {hint && <small>{hint}</small>}
  </label>;
}

const gearNames = { N: 'N · Mo', D: 'D · Tiến', R: 'R · Lùi', P: 'P · Đỗ' };
const engineNames = { off: 'Tắt máy', on: 'Đang nổ máy', stalled: 'Chết máy' };

function restartHint(vehicle) {
  return `Dừng hẳn, giữ phanh, trả ga về 0%, ${vehicle.car ? 'đạp' : 'bóp'} hết côn, về N rồi bấm Đề máy.`;
}

function DrivingHandbook({ dialogRef, vehicle, stallReason, onClose }) {
  const manual = vehicle.type === 'manual';
  const notes = [
    ...(manual ? [
      ['Chết máy do thiếu ga', 'Khi xe còn chậm và côn đã truyền nhiều lực, giảm ga quá thấp có thể làm chết máy dù bạn giữ nguyên mức côn. Nhả côn nhanh trong lúc ga còn thấp cũng có thể gây ra tình trạng này.'],
      ['Chết máy khi xe bị ghìm hoặc đi số cao', 'Trong bài, xe dễ chết máy nếu côn đã bắt mạnh mà bạn còn giữ phanh hoặc gài phanh đỗ. Ở số cao, ga đủ để đi số 1 có thể vẫn quá ít khi xe đang chạy chậm.'],
      ['Đề lại sau khi chết máy', restartHint(vehicle)],
      ['Ngắt truyền lực · Vùng bắt côn · Đóng côn', 'Giữ hết côn để ngắt lực truyền. Nhả từ từ, cảm nhận lúc xe bắt đầu lăn ở vùng bắt. Khi xe chạy ổn định, nhả hết côn.'],
    ] : []),
    ['Động cơ đang nổ nhưng xe đứng yên', vehicle.type === 'scooter'
      ? 'Xe tay ga bắt đầu lăn khi nhả phanh và mở ga nhẹ.'
      : `Kiểm tra số tiến và phanh${vehicle.car ? ' chân, phanh đỗ' : ''}. ${manual ? 'Xe cần côn ở vùng bắt và một ít ga để khởi hành.' : vehicle.type === 'auto' ? 'Xe trong bài có thể tự bò khi ở D và nhả phanh.' : 'Xe máy số trong bài dùng ly hợp tự động. Trả ga khi đổi số.'}`],
    ...(vehicle.gears.length ? [['N · Số mo', 'Động cơ không truyền lực kéo tới bánh xe. Giữ phanh khi cần giữ xe đứng yên.']] : []),
    vehicle.car ? ['Lùi xe và đỗ xe', `Dừng hẳn, trả ga và giữ phanh trước khi chọn R. ${manual ? 'Đạp hết côn khi đổi số.' : 'D để tiến, R để lùi, P để đỗ.'} Gài phanh đỗ khi kết thúc bài.`]
      : ['Dắt lùi', `Dừng hẳn${vehicle.gears.length ? ', về N' : ''}, tắt máy và nhả phanh để dùng nút Dắt lùi trong bài.`],
  ];

  return <dialog ref={dialogRef} className="sim-handbook" aria-labelledby="sim-handbook-title" onClose={onClose}>
    <div className="sim-handbook-header">
      <div>
        <h2 id="sim-handbook-title">Cẩm nang Lái thử</h2>
        <p>{vehicle.name} · Mô phỏng đang tạm dừng</p>
      </div>
      <form method="dialog"><button type="submit" className="secondary" autoFocus>Đóng</button></form>
    </div>
    <div className="sim-handbook-content">
      {stallReason && <p className="sim-handbook-alert"><strong>Vì sao xe vừa chết máy?</strong> {stallReason}</p>}
      <dl>{notes.map(([title, detail]) => <div key={title}>
        <dt>{title}</dt><dd>{detail}</dd>
      </div>)}</dl>
      <p className="footnote">Với xe thật, tập cùng người hướng dẫn và xem hướng dẫn của đúng mẫu xe. <a href={vehicle.source} target="_blank" rel="noreferrer">Tài liệu tham khảo</a></p>
    </div>
  </dialog>;
}

function Simulator({ vehicle, onBack, realistic, onLayoutChange }) {
  const [state, dispatch] = useReducer(driveReducer, vehicle, initialDrive);
  const [readingHandbook, setReadingHandbook] = useState(false);
  const lessons = useMemo(() => drivingLessons(vehicle), [vehicle]);
  const heading = useRef(null);
  const handbook = useRef(null);
  const simulating = !readingHandbook && (state.engine === 'on' || state.speed !== 0);

  useEffect(() => { heading.current?.focus({ preventScroll: true }); }, []);
  useEffect(() => {
    if (!simulating) return;
    let previous = performance.now();
    const clock = window.setInterval(() => {
      const now = performance.now();
      dispatch({ type: 'step', dt: Math.min(0.1, (now - previous) / 1000), lessons });
      previous = now;
    }, 50);
    return () => window.clearInterval(clock);
  }, [lessons, simulating]);

  const action = change => dispatch({ ...change, lessons });
  const pedal = (control, value) => action({ type: 'pedal', control, value });
  const lesson = lessons[state.step];
  const checklist = lesson?.checks.map(([label, check]) => ({ label, done: check(state) })) ?? [];
  const speed = Math.floor(Math.abs(state.speed) * 3.6 + 0.02);
  const motion = Math.abs(state.speed) < 0.15 ? 'Đứng yên' : state.speed < 0 ? 'Đang lùi' : 'Đang tiến';
  const manual = vehicle.type === 'manual';
  const clutch = clutchContact(state.clutch);
  const clutchLabel = clutch === 0 ? 'Ngắt truyền lực' : clutch === 1 ? 'Đóng côn' : 'Vùng bắt côn';
  const gearLabel = vehicle.gears.length ? gearNames[state.gear] ?? state.gear : 'Tự động';
  const controls = {
    engine: <button type="button" className="primary" onClick={() => action({ type: 'engine' })}>
      {state.engine === 'on' ? 'Tắt máy' : 'Đề máy'}
    </button>,
    parking: vehicle.car && <button type="button" className="secondary" aria-pressed={state.parking}
      onClick={() => action({ type: 'parking' })}>Phanh đỗ · {state.parking ? 'Đang gài' : 'Đã nhả'}</button>,
    push: !vehicle.car && <button type="button" className="secondary" onClick={() => action({ type: 'push' })}>Dắt lùi</button>,
    gears: vehicle.gears.length > 0 && <div className="sim-gears" role="group" aria-label="Cần số">
      {vehicle.gears.map(gear => <button key={gear} type="button" aria-pressed={state.gear === gear}
        aria-label={gearNames[gear] ?? `Số ${gear}`} onClick={() => action({ type: 'gear', gear })}>{gear}</button>)}
    </div>,
    throttle: <ControlSlider label={vehicle.car ? 'Chân ga' : 'Tay ga'} control="throttle" value={state.throttle} onChange={pedal} />,
    brake: <ControlSlider label={vehicle.car ? 'Phanh chân' : 'Phanh'} control="brake" value={state.brake} onChange={pedal} />,
    clutch: manual && <ControlSlider label={vehicle.car ? 'Chân côn' : 'Tay côn'} control="clutch" value={state.clutch} onChange={pedal}
      hint={`0% nhả hết · 100% ${vehicle.car ? 'đạp' : 'bóp'} hết`} />,
    steer: <ControlSlider label={vehicle.car ? 'Vô lăng' : 'Tay lái'} control="steer" value={state.steer} onChange={pedal}
      min={-100} unit="" hint="Âm: trái · 0: thẳng · Dương: phải" />,
  };

  return <section className="driving-sim" aria-labelledby="sim-heading">
    <div className="sim-page-actions">
      <button type="button" className="quiet back-control" onClick={onBack}>Chọn xe khác</button>
      <div className="sim-page-tools">
        <button type="button" className="secondary sim-handbook-button" aria-label="Mở cẩm nang lái thử"
          title="Cẩm nang lái thử" aria-haspopup="dialog" onClick={() => {
            handbook.current.showModal();
            setReadingHandbook(true);
          }}>
          <span className="nav-icon nav-icon-study" aria-hidden="true" />
        </button>
        <button type="button" className="secondary" onClick={() => action({ type: 'reset' })}>Làm lại</button>
      </div>
    </div>
    <h1 id="sim-heading" tabIndex={-1}>{vehicle.name}</h1>
    <div className="sim-dashboard" aria-label="Thông số xe">
      <div className="sim-speed"><strong>{speed}</strong> km/h<span>{motion}</span></div>
      <div><span>Động cơ</span><strong className={state.engine === 'stalled' ? 'sim-stalled' : undefined}>{engineNames[state.engine]}</strong></div>
      <div><span>Hộp số</span><strong>{gearLabel}</strong></div>
      {manual && <div><span>Ly hợp</span><strong>{clutchLabel}</strong></div>}
    </div>
    <div className="sim-road" role="img" aria-label={`Sân tập nhìn từ trên xuống. ${vehicle.name} · ${motion}.`}
      style={{ '--road-scroll': `${(state.distance * 18) % 120}px` }}>
      <div className="sim-curb" />
      <div className="sim-lane" />
      <div className="sim-car-position" style={{
        left: `${66 + state.lateral * 12}%`,
        transform: `translate(-50%, -50%) rotate(${state.steer * (state.speed < -0.15 ? -0.12 : 0.12)}deg)`,
      }}>
        <VehicleDrawing vehicle={vehicle} braking={state.brake > 25} reversing={state.gear === 'R'} />
      </div>
      <span className="sim-track-label" aria-hidden="true">SÂN TẬP</span>
    </div>
    <div className="sim-lesson surface">
      <label className="sim-lesson-progress">
        <span>{lesson ? `Bước ${state.step + 1}/${lessons.length}` : 'Hoàn thành bài tập'}</span>
        <progress max={lessons.length} value={state.step} />
      </label>
      <h2 aria-live="polite">{lesson?.title ?? 'Bạn đã hoàn thành bài lái thử'}</h2>
      <p>{lesson?.help ?? 'Bạn có thể tiếp tục thử các điều khiển, làm lại bài hoặc đổi loại xe.'}</p>
      {lesson && <ul className="sim-checklist" aria-label="Điều kiện của bước hiện tại">
        {checklist.map(({ label, done }) => <li key={label} className={done ? 'sim-check-done' : undefined}>
          <span className="sim-check-icon" aria-hidden="true">{done ? '✓' : '○'}</span>
          <span><span className="sr-only">{done ? 'Đã đạt. ' : 'Chưa đạt. '}</span>{label}</span>
        </li>)}
      </ul>}
      {state.step > 0 && <details className="sim-completed">
        <summary>Đã hoàn thành {state.step}/{lessons.length} bước</summary>
        <ol>{lessons.slice(0, state.step).map(item => <li key={item.title}>{item.title}</li>)}</ol>
      </details>}
    </div>
    <section className="sim-controls surface" aria-labelledby="sim-controls-title">
      <div className="sim-controls-header">
        <h2 id="sim-controls-title">Bảng điều khiển</h2>
        <button type="button" className="sim-layout-switch" role="switch" aria-label="Giao diện thực tế"
          aria-checked={realistic} onClick={() => onLayoutChange(!realistic)}>
          <span aria-hidden="true" className={!realistic ? 'sim-layout-current' : undefined}>Tinh gọn</span>
          <span aria-hidden="true" className="sim-layout-track" />
          <span aria-hidden="true" className={realistic ? 'sim-layout-current' : undefined}>Thực tế</span>
        </button>
      </div>
      {realistic ? <DrivingControlDiagram vehicle={vehicle} controls={controls} /> : <>
        <div className="sim-switches">{controls.engine}{controls.parking}{controls.push}</div>
        {controls.gears}
        <div className="sim-sliders">{controls.throttle}{controls.brake}{controls.clutch}{controls.steer}</div>
      </>}
      <p className="sim-feedback" role="status">{state.feedback || (state.engine === 'stalled' ? `${state.stallReason} ${restartHint(vehicle)}`
        : manual ? 'Quan sát trạng thái ly hợp khi thay đổi mức côn.' : 'Kéo các thanh điều khiển để thay đổi lực ga và phanh.')}</p>
    </section>
    <DrivingHandbook dialogRef={handbook} vehicle={vehicle} stallReason={state.stallReason} onClose={() => setReadingHandbook(false)} />
    <p className="footnote">Mô phỏng cơ chế trên sân phẳng. Vùng bắt côn và điều khiển có thể khác trên xe thật. <a href={vehicle.source} target="_blank" rel="noreferrer">Tài liệu tham khảo</a></p>
  </section>;
}

export default function DrivingPractice() {
  const [vehicle, setVehicle] = useState(null);
  const [realistic, setRealistic] = useState(false);
  const heading = useRef(null);

  if (vehicle) return <Simulator key={vehicle.id} vehicle={vehicle} realistic={realistic} onLayoutChange={setRealistic} onBack={() => {
    setVehicle(null);
    window.scrollTo(0, 0);
    window.requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }));
  }} />;

  return <section className="driving-pick" aria-labelledby="driving-heading">
    <header className="sim-intro">
      <h1 id="driving-heading" ref={heading} tabIndex={-1}>Lái thử <span className="nav-beta">Thử nghiệm</span></h1>
      <p>Chọn một loại xe để tập khởi động, tăng tốc, dừng và lùi trên sân tập 2D.</p>
    </header>
    <ul className="sim-vehicle-list">
      {vehicles.map(item => <li key={item.id}>
        <button className="card sim-pick-card" onClick={() => { setVehicle(item); window.scrollTo(0, 0); }}>
          <span className="sim-pick-art"><VehicleDrawing vehicle={item} /></span>
          <span><strong>{item.name}</strong><small>{item.description}</small></span>
        </button>
      </li>)}
    </ul>
  </section>;
}
