import React, { useEffect, useMemo, useReducer, useRef, useState } from 'react';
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

function Simulator({ vehicle, onBack }) {
  const [state, dispatch] = useReducer(driveReducer, vehicle, initialDrive);
  const lessons = useMemo(() => drivingLessons(vehicle), [vehicle]);
  const heading = useRef(null);
  const simulating = state.engine === 'on' || state.speed !== 0;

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
  const speed = Math.floor(Math.abs(state.speed) * 3.6 + 0.02);
  const motion = Math.abs(state.speed) < 0.15 ? 'Đứng yên' : state.speed < 0 ? 'Đang lùi' : 'Đang tiến';
  const manual = vehicle.type === 'manual';
  const clutch = clutchContact(state.clutch);
  const clutchLabel = clutch === 0 ? 'Ngắt truyền lực' : clutch === 1 ? 'Đóng côn' : 'Vùng bắt côn';
  const gearLabel = vehicle.gears.length ? gearNames[state.gear] ?? state.gear : 'Tự động';

  return <section className="driving-sim" aria-labelledby="sim-heading">
    <div className="sim-page-actions">
      <button type="button" className="quiet back-control" onClick={onBack}>Chọn xe khác</button>
      <button type="button" className="secondary" onClick={() => action({ type: 'reset' })}>Làm lại</button>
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
    <div className="sim-lesson surface" aria-live="polite">
      <label className="sim-lesson-progress">
        <span>{lesson ? `Bước ${state.step + 1}/${lessons.length}` : 'Hoàn thành bài tập'}</span>
        <progress max={lessons.length} value={state.step} />
      </label>
      <h2>{lesson?.title ?? 'Bạn đã hoàn thành bài lái thử'}</h2>
      <p>{lesson?.help ?? 'Bạn có thể tiếp tục thử các điều khiển, làm lại bài hoặc đổi loại xe.'}</p>
    </div>
    <section className="sim-controls surface" aria-label="Điều khiển xe">
      <div className="sim-switches">
        <button type="button" className="primary" onClick={() => action({ type: 'engine' })}>
          {state.engine === 'on' ? 'Tắt máy' : 'Đề máy'}
        </button>
        {vehicle.car ? <button type="button" className="secondary" aria-pressed={state.parking}
          onClick={() => action({ type: 'parking' })}>Phanh đỗ · {state.parking ? 'Đang gài' : 'Đã nhả'}</button>
          : <button type="button" className="secondary" onClick={() => action({ type: 'push' })}>Dắt lùi</button>}
      </div>
      {vehicle.gears.length > 0 && <div className="sim-gears" role="group" aria-label="Cần số">
        {vehicle.gears.map(gear => <button key={gear} type="button" aria-pressed={state.gear === gear}
          aria-label={gearNames[gear] ?? `Số ${gear}`} onClick={() => action({ type: 'gear', gear })}>{gear}</button>)}
      </div>}
      <div className="sim-sliders">
        <ControlSlider label={vehicle.car ? 'Chân ga' : 'Tay ga'} control="throttle" value={state.throttle} onChange={pedal} />
        <ControlSlider label={vehicle.car ? 'Phanh chân' : 'Phanh'} control="brake" value={state.brake} onChange={pedal} />
        {manual && <ControlSlider label={vehicle.car ? 'Chân côn' : 'Tay côn'} control="clutch" value={state.clutch} onChange={pedal}
          hint={`0% nhả hết · 100% ${vehicle.car ? 'đạp' : 'bóp'} hết`} />}
        <ControlSlider label={vehicle.car ? 'Vô lăng' : 'Tay lái'} control="steer" value={state.steer} onChange={pedal}
          min={-100} unit="" hint="Âm: trái · 0: thẳng · Dương: phải" />
      </div>
      <p className="sim-feedback" role="status">{state.feedback || (manual ? 'Quan sát trạng thái ly hợp khi thay đổi mức côn.' : 'Kéo các thanh điều khiển để thay đổi lực ga và phanh.')}</p>
    </section>
    <p className="footnote">Mô phỏng cơ chế trên sân phẳng. Vùng bắt côn và điều khiển có thể khác trên xe thật. <a href={vehicle.source} target="_blank" rel="noreferrer">Tài liệu tham khảo</a></p>
  </section>;
}

export default function DrivingPractice() {
  const [vehicle, setVehicle] = useState(null);
  const heading = useRef(null);

  if (vehicle) return <Simulator key={vehicle.id} vehicle={vehicle} onBack={() => {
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
