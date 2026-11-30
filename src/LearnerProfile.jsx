import React, { useEffect, useRef, useState } from 'react';
import './learner-profile.css';

export default function LearnerProfile({ learner, license, profiles, questionCount, hasLearningData, onSave, onReset }) {
  const [name, setName] = useState(learner?.name ?? '');
  const [selectedLicense, setSelectedLicense] = useState(license);
  const [message, setMessage] = useState('');
  const [nameError, setNameError] = useState('');
  const confirmation = useRef(null);
  const nameInput = useRef(null);
  const cancelButton = useRef(null);

  useEffect(() => setSelectedLicense(license), [license]);

  function save(event) {
    event.preventDefault();
    const displayName = name.trim();
    if (!displayName) {
      setNameError('Nhập tên hiển thị để lưu hồ sơ.');
      nameInput.current.focus();
      return;
    }
    onSave(displayName, selectedLicense);
    setName(displayName);
    setMessage('Đã lưu hồ sơ.');
  }

  function reset() {
    confirmation.current.close();
    onReset();
    setMessage('Đã xóa toàn bộ dữ liệu học tập.');
  }

  return (
    <section className="personal" aria-labelledby="learner-heading">
      <div className="surface personal-card">
        <h2 id="learner-heading">{learner?.name ? 'Hồ sơ của bạn' : 'Tạo hồ sơ'}</h2>
        <form onSubmit={save}>
          <div className="personal-fields">
            <label htmlFor="learner-name">Tên hiển thị</label>
            <input id="learner-name" ref={nameInput} value={name} maxLength={40} placeholder="Ví dụ: Minh"
              aria-invalid={Boolean(nameError)} aria-describedby={nameError ? 'learner-name-error' : undefined}
              onChange={event => { setName(event.target.value); setNameError(''); setMessage(''); }} />
            {nameError && <p className="personal-error" id="learner-name-error">{nameError}</p>}

            <label htmlFor="learner-license">Hạng GPLX dùng để ôn</label>
            <select id="learner-license" value={selectedLicense}
              onChange={event => { setSelectedLicense(event.target.value); setMessage(''); }}>
              {Object.entries(profiles).map(([code, item]) => <option key={code} value={code}>{item.label}</option>)}
            </select>
          </div>
          <button className="primary" type="submit">Lưu hồ sơ</button>
        </form>
      </div>

      <section className="surface personal-card reset-card" aria-labelledby="reset-heading">
        <h2 id="reset-heading">Dữ liệu học tập</h2>
        <p>{hasLearningData ? `${questionCount ? `Bạn đã trả lời ${questionCount} câu khác nhau. ` : ''}Xóa dữ liệu sẽ đặt lại thống kê, mảnh ghép và bộ đề luyện tập của mọi hạng GPLX.` : 'Chưa có dữ liệu học tập trên thiết bị này.'}</p>
        <button className="reset-action" type="button" disabled={!hasLearningData} onClick={() => {
          confirmation.current.showModal();
          cancelButton.current.focus();
        }}>Xóa toàn bộ dữ liệu học tập</button>
      </section>

      <p className="personal-status" role="status">{message}</p>

      <dialog ref={confirmation} className="reset-dialog" aria-labelledby="reset-title" aria-describedby="reset-summary">
        <h2 id="reset-title">Xóa toàn bộ dữ liệu học tập?</h2>
        <p id="reset-summary">Lịch sử câu hỏi, kết quả thi thử và tiến độ mảnh ghép của mọi hạng GPLX sẽ bị xóa vĩnh viễn. Bộ đề luyện tập của mọi hạng sẽ trở về mặc định. Hồ sơ và hạng GPLX bạn đã chọn vẫn được giữ.</p>
        <div className="reset-actions">
          <button ref={cancelButton} className="secondary" type="button" onClick={() => confirmation.current.close()}>Hủy</button>
          <button className="reset-action reset-confirm" type="button" onClick={reset}>Xóa dữ liệu</button>
        </div>
      </dialog>
    </section>
  );
}
