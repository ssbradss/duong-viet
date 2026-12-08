import React from 'react';

function cockpitLayout(vehicle) {
  if (vehicle.car) return {
    rows: 4,
    parts: [
      ['steer', 1, 1, 'Vô lăng', 'M0 45H24L77 99', [[77, 99]]],
      ['engine', 3, 1, 'Cạnh vô lăng', 'M240 45H203V111H123', [[123, 111]]],
      ['gears', 3, 2, 'Bệ trung tâm', 'M240 135H207L166 166', [[166, 166]]],
      ['clutch', 1, 3, 'Bàn đạp trái', 'M0 225H30V270H65', [[65, 270]]],
      ['parking', 3, 3, 'Bệ trung tâm', 'M240 225H199L169 218', [[169, 218]]],
      ['brake', 1, 4, vehicle.type === 'manual' ? 'Bàn đạp giữa' : 'Bàn đạp trái', 'M0 315H54L91 270', [[91, 270]]],
      ['throttle', 3, 4, 'Bàn đạp phải', 'M240 315H143L117 271', [[117, 271]]],
    ],
  };

  const scooter = vehicle.type === 'scooter';
  return {
    rows: 3,
    parts: [
      ['clutch', 1, 1, 'Tay trái', 'M0 60H36L63 86', [[63, 86]]],
      ['throttle', 3, 1, 'Tay phải', 'M240 60H221L198 106', [[198, 106]]],
      ['steer', 1, 2, 'Tay lái', 'M0 180H29V139H102L120 111', [[120, 111]]],
      ['brake', 3, 2, scooter ? 'Hai tay phanh' : 'Tay phải và chân phải',
        scooter ? 'M240 180H225V83H179 M225 83V50H91L63 86' : 'M240 180H225V83H179 M225 180V238H171',
        [[179, 83], scooter ? [63, 86] : [171, 238]]],
      ['gears', 1, 3, 'Chân trái', 'M0 300H37V233H69', [[69, 233]]],
      ['engine', 3, 3, 'Cụm công tắc phải', 'M240 300H207V134L171 114', [[171, 114]]],
    ],
  };
}

function BikeCockpit({ scooter }) {
  return <g className="cockpit-art">
    <rect x="106" y="18" width="28" height="63" rx="12" className="cockpit-dark" />
    <ellipse cx="43" cy="42" rx="24" ry="12" className="cockpit-glass" />
    <ellipse cx="197" cy="42" rx="24" ry="12" className="cockpit-glass" />
    <path d="M50 51l16 46m124-46-16 46" className="cockpit-detail" />
    <path d="M106 75q14-14 28 0l20 44 2 111-15 76q-21 30-42 0l-15-76 2-111z" className="cockpit-body" />
    <path d="M45 104h39l23 14h26l23-14h39" className="cockpit-bar" />
    <rect x="32" y="98" width="27" height="15" rx="5" className="cockpit-dark" />
    <rect x="181" y="98" width="27" height="15" rx="5" className="cockpit-dark" />
    <path d="M80 103Q68 76 46 86m114 17q12-27 34-17" className="cockpit-detail" />
    <circle cx="171" cy="114" r="5" className="cockpit-dark" />
    <rect x="104" y="88" width="32" height="23" rx="6" className="cockpit-glass" />
    <path d="M112 101h16" className="cockpit-detail" />
    {scooter ? <path d="M91 145h58v88H91z" className="cockpit-glass" />
      : <><path d="M100 137q20-15 40 0l4 49-24 23-24-23z" className="cockpit-glass" />
        <path d="M90 247H66m84 0h24M88 244l-19-11m83 11 19-6" className="cockpit-bar" /></>}
    <path d="M105 225q15-12 30 0l9 47-5 32q-19 14-38 0l-5-32z" className="cockpit-dark" />
    <rect x="111" y="316" width="18" height="24" rx="5" className="cockpit-dark" />
  </g>;
}

function CarCockpit({ manual }) {
  return <g className="cockpit-art">
    <path d="M25 52Q120 20 215 52l9 78q-47-16-104-16t-104 16z" className="cockpit-body" />
    <path d="M40 53q80-26 160 0" className="cockpit-detail" />
    <rect x="53" y="61" width="48" height="23" rx="7" className="cockpit-glass" />
    <path d="M63 72h28m57 2h40m-40 8h40" className="cockpit-detail" />
    <circle cx="77" cy="99" r="34" className="cockpit-glass" />
    <circle cx="77" cy="99" r="27" className="cockpit-wheel" />
    <path d="M51 99h52m-26 0v25" className="cockpit-bar" />
    <circle cx="77" cy="99" r="9" className="cockpit-dark" />
    <circle cx="123" cy="111" r="7" className="cockpit-dark" />
    <path d="M143 137h47l15 149h-64z" className="cockpit-body" />
    <rect x="153" y="149" width="26" height="42" rx="7" className="cockpit-glass" />
    <path d="M166 166v14" className="cockpit-bar" />
    <circle cx="166" cy="166" r="8" className="cockpit-dark" />
    <path d="M169 218l-8 30" className="cockpit-bar" />
    <path d="M46 236h81l8 55H41z" className="cockpit-body" />
    {manual && <rect x="56" y="258" width="18" height="21" rx="3" className="cockpit-dark" />}
    <rect x={manual ? 82 : 75} y="257" width={manual ? 18 : 26} height="23" rx="4" className="cockpit-dark" />
    <rect x="111" y="251" width="12" height="34" rx="4" className="cockpit-dark" />
    <path d="M46 310h79l7 22H37zm103 0h52l9 22h-61z" className="cockpit-glass" />
  </g>;
}

export default function DrivingControlDiagram({ vehicle, controls }) {
  const { rows, parts } = cockpitLayout(vehicle);
  const slots = parts.filter(([control]) => controls[control]);
  return <>
    <div className="sim-cockpit" style={{ '--cockpit-rows': rows, '--vehicle-color': vehicle.color }}>
      <div className="cockpit-diagram" style={{ gridRow: `1 / span ${rows}` }}>
        <svg viewBox="0 0 240 360" preserveAspectRatio="none" role="img"
          aria-label={`Sơ đồ ${vehicle.name.toLowerCase()} từ vị trí người lái`}>
          {vehicle.car ? <CarCockpit manual={vehicle.type === 'manual'} /> : <BikeCockpit scooter={vehicle.type === 'scooter'} />}
          {slots.map(([control, , , , line, points]) => <g key={control} className={`cockpit-wire cockpit-${control}`}>
            <path d={line} />
            {points.map(([x, y]) => <circle key={x + ':' + y} cx={x} cy={y} r="4" />)}
          </g>)}
        </svg>
      </div>
      {slots.map(([control, column, row, location]) => <div key={control}
        className={`cockpit-card cockpit-${control} cockpit-side-${column}`} style={{ gridColumn: column, gridRow: row }}>
        <small className="cockpit-location">{location}</small>
        {controls[control]}
      </div>)}
    </div>
    {controls.push && <div className="cockpit-extra">{controls.push}</div>}
    {!vehicle.car && <p className="cockpit-note">Các điểm phanh trên sơ đồ dùng chung thanh Phanh trong mô phỏng.</p>}
  </>;
}
