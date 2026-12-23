import { useState, useEffect } from 'react';
import { AR_DAYS, AR_MONTHS } from '../utils/dateUtils';

function Clock() {
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  let hours = now.getHours();
  const minutes = now.getMinutes().toString().padStart(2, '0');
  hours = hours % 12;
  hours = hours ? hours : 12;
  const timeString = `${hours}:${minutes}`;

  const dateString = `${AR_DAYS[now.getDay()]} ${now.getDate()} ${AR_MONTHS[now.getMonth()]}`;

  return (
    <>
      <div className="tile-time">{timeString}</div>
      <div className="tile-date">{dateString}</div>
    </>
  );
}

export default Clock;
