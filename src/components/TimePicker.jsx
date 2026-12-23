import { useState, useRef, useEffect, useCallback } from 'react';
import { ChevronUp, ChevronDown } from 'lucide-react';
import { parseTime, toTime24 } from '../utils/timeUtils';

function TimePicker({ value, onChange, onCancel, timeRef, autoFocusInput = true }) {
  const parsed = parseTime(value || '12:00');
  const [hour, setHour] = useState(String(parsed.hour));
  const [minute, setMinute] = useState(String(parsed.minute).padStart(2, '0'));
  const [period, setPeriod] = useState(parsed.period);
  const containerRef = useRef(null);
  const hourRef = useRef(null);
  const minuteRef = useRef(null);
  const closeTimeoutRef = useRef(null);
  const hourRefCurrent = useRef(String(parsed.hour));
  const minuteRefCurrent = useRef(String(parsed.minute).padStart(2, '0'));
  const periodRefCurrent = useRef(parsed.period);

  useEffect(() => {
    if (autoFocusInput && hourRef.current) {
      hourRef.current.focus();
      hourRef.current.select();
    }
  }, []);

  useEffect(() => {
    hourRefCurrent.current = hour;
  }, [hour]);

  useEffect(() => {
    minuteRefCurrent.current = minute;
  }, [minute]);

  useEffect(() => {
    periodRefCurrent.current = period;
  }, [period]);

  useEffect(() => {
    if (timeRef) {
      timeRef.current = toTime24(
        Math.max(1, Math.min(12, parseInt(hour) || 12)),
        Math.max(0, Math.min(59, parseInt(minute) || 0)),
        period
      );
    }
  }, [hour, minute, period, timeRef]);

  const confirmAndClose = useCallback(() => {
    const h = Math.max(1, Math.min(12, parseInt(hourRefCurrent.current) || 12));
    const m = Math.max(0, Math.min(59, parseInt(minuteRefCurrent.current) || 0));
    onChange(toTime24(h, m, periodRefCurrent.current));
  }, [onChange]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const handleFocusOut = () => {
      closeTimeoutRef.current = setTimeout(() => {
        if (!el.contains(document.activeElement)) {
          confirmAndClose();
        }
      }, 150);
    };

    const handleFocusIn = () => {
      if (closeTimeoutRef.current) {
        clearTimeout(closeTimeoutRef.current);
        closeTimeoutRef.current = null;
      }
    };

    el.addEventListener('focusout', handleFocusOut);
    el.addEventListener('focusin', handleFocusIn);

    return () => {
      el.removeEventListener('focusout', handleFocusOut);
      el.removeEventListener('focusin', handleFocusIn);
      if (closeTimeoutRef.current) {
        clearTimeout(closeTimeoutRef.current);
      }
    };
  }, [confirmAndClose]);

  const clampHour = (val) => {
    const n = parseInt(val);
    if (isNaN(n)) return '12';
    if (n < 1) return '12';
    if (n > 12) return '1';
    return String(n);
  };

  const clampMinute = (val) => {
    const n = parseInt(val);
    if (isNaN(n)) return '00';
    if (n < 0) return '59';
    if (n > 59) return '00';
    return String(n).padStart(2, '0');
  };

  const incrementHour = () => {
    const cur = parseInt(hour) || 12;
    setHour(String(cur >= 12 ? 1 : cur + 1));
  };

  const decrementHour = () => {
    const cur = parseInt(hour) || 12;
    setHour(String(cur <= 1 ? 12 : cur - 1));
  };

  const incrementMinute = () => {
    const cur = parseInt(minute) || 0;
    setMinute(String(cur >= 55 ? 0 : cur + 5).padStart(2, '0'));
  };

  const decrementMinute = () => {
    const cur = parseInt(minute) || 0;
    setMinute(String(cur <= 0 ? 55 : cur - 5).padStart(2, '0'));
  };

  const handleHourKeyDown = (e) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      incrementHour();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      decrementHour();
    } else if (e.key === 'Tab' && !e.shiftKey) {
      e.preventDefault();
      minuteRef.current?.focus();
      minuteRef.current?.select();
    } else if (e.key === 'Escape') {
      onCancel();
    }
  };

  const handleMinuteKeyDown = (e) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      incrementMinute();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      decrementMinute();
    } else if (e.key === 'Escape') {
      onCancel();
    }
  };

  const handleContainerKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      confirmAndClose();
    }
  };

  return (
    <div className="time-picker" ref={containerRef} onKeyDown={handleContainerKeyDown}>
      <div className="time-picker-column">
        <button className="time-picker-arrow" onMouseDown={(e) => { e.preventDefault(); incrementHour(); }} type="button" tabIndex={-1}>
          <ChevronUp size={14} strokeWidth={2.5} />
        </button>
        <input
          ref={hourRef}
          className="time-picker-input"
          type="text"
          inputMode="numeric"
          value={hour}
          onChange={(e) => {
            const v = e.target.value.replace(/\D/g, '').slice(0, 2);
            setHour(v);
          }}
          onBlur={() => setHour(clampHour(hour))}
          onKeyDown={handleHourKeyDown}
          maxLength={2}
        />
        <button className="time-picker-arrow" onMouseDown={(e) => { e.preventDefault(); decrementHour(); }} type="button" tabIndex={-1}>
          <ChevronDown size={14} strokeWidth={2.5} />
        </button>
      </div>

      <span className="time-picker-separator">:</span>

      <div className="time-picker-column">
        <button className="time-picker-arrow" onMouseDown={(e) => { e.preventDefault(); incrementMinute(); }} type="button" tabIndex={-1}>
          <ChevronUp size={14} strokeWidth={2.5} />
        </button>
        <input
          ref={minuteRef}
          className="time-picker-input"
          type="text"
          inputMode="numeric"
          value={minute}
          onChange={(e) => {
            const v = e.target.value.replace(/\D/g, '').slice(0, 2);
            setMinute(v);
          }}
          onBlur={() => setMinute(clampMinute(minute))}
          onKeyDown={handleMinuteKeyDown}
          maxLength={2}
        />
        <button className="time-picker-arrow" onMouseDown={(e) => { e.preventDefault(); decrementMinute(); }} type="button" tabIndex={-1}>
          <ChevronDown size={14} strokeWidth={2.5} />
        </button>
      </div>

      <div className="time-picker-period">
        <button
          className={`time-picker-period-btn ${period === 'AM' ? 'active' : ''}`}
          onMouseDown={(e) => { e.preventDefault(); setPeriod('AM'); }}
          type="button"
        >
          ص
        </button>
        <button
          className={`time-picker-period-btn ${period === 'PM' ? 'active' : ''}`}
          onMouseDown={(e) => { e.preventDefault(); setPeriod('PM'); }}
          type="button"
        >
          م
        </button>
      </div>
    </div>
  );
}

export default TimePicker;
