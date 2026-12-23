import { useEffect } from 'react';
import TimePicker from './TimePicker';

function baseName(p) {
  return p.split(/[\\/]/).pop() || p;
}

function SettingsPanel({
  open,
  soundPath,
  onSoundChange,
  onTestAlarm,
  onClose,
  wrapRef,
  wakeUpTime,
  onWakeUpTimeChange,
  taskMinutes,
  onTaskMinutesChange,
}) {
  useEffect(() => {
    if (!open) return;
    const handleMouseDown = (e) => {
      if (wrapRef && wrapRef.current && !wrapRef.current.contains(e.target)) onClose();
    };
    document.addEventListener('mousedown', handleMouseDown);
    return () => document.removeEventListener('mousedown', handleMouseDown);
  }, [open, onClose, wrapRef]);

  if (!open) return null;

  const hasCustom = Boolean(soundPath);

  const handleChoose = async () => {
    if (!window.electronAPI || typeof window.electronAPI.pickSound !== 'function') return;
    const chosen = await window.electronAPI.pickSound();
    if (chosen) onSoundChange(chosen);
  };

  const handlePreview = () => {
    if (!hasCustom || !window.electronAPI || typeof window.electronAPI.previewSound !== 'function') return;
    window.electronAPI.previewSound(soundPath);
  };

  return (
    <div className="settings-panel">
      <div className="settings-panel-title">الإعدادات</div>
      <div className="settings-row">
        <span className="settings-row-label">وقت الصحيان</span>
        <div className="settings-field">
          <TimePicker
            value={wakeUpTime}
            onChange={onWakeUpTimeChange}
            onCancel={() => {}}
            autoFocusInput={false}
          />
        </div>
      </div>
      <div className="settings-row">
        <span className="settings-row-label">دقايق المهمة</span>
        <div className="settings-field">
          <input
            className="settings-input"
            type="text"
            inputMode="numeric"
            value={taskMinutes}
            maxLength={3}
            onChange={(e) => {
              const digits = e.target.value.replace(/\D/g, '').slice(0, 3);
              onTaskMinutesChange(digits === '' ? '' : Math.min(600, Math.max(1, parseInt(digits, 10))));
            }}
            onBlur={() => {
              if (taskMinutes === '' || Number.isNaN(Number(taskMinutes))) onTaskMinutesChange(30);
            }}
            aria-label="دقايق المهمة"
          />
          <span className="settings-unit">دقيقة</span>
        </div>
      </div>
      <div className="settings-row">
        <span className="settings-row-label">صوت المنبه</span>
        <span
          className={`alarm-sound-name ${hasCustom ? '' : 'default'}`}
          title={hasCustom ? soundPath : 'النغمة الافتراضية'}
        >
          {hasCustom ? baseName(soundPath) : 'النغمة الافتراضية'}
        </span>
        <div className="settings-row-buttons">
          <button className="settings-btn" type="button" onClick={handleChoose}>
            اختار ملف
          </button>
          <button className="settings-btn" type="button" onClick={handlePreview} disabled={!hasCustom}>
            تجربة
          </button>
          <button className="settings-btn" type="button" onClick={() => onSoundChange(null)} disabled={!hasCustom}>
            الافتراضي
          </button>
        </div>
      </div>
      <div className="settings-row">
        <span className="settings-row-label">المنبه</span>
        <div className="settings-row-buttons">
          <button className="settings-btn" type="button" onClick={onTestAlarm}>
            جرّب المنبه
          </button>
        </div>
      </div>
    </div>
  );
}

export default SettingsPanel;
