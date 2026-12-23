function DayInsights({ insights }) {
  const { warning, sleepNowLabel, wakeLabel, bedtimeLabel, deadline } = insights;

  return (
    <>
      {warning && (
        <div className="warn-line">
          مهام النهاردة محتاجة {warning.neededLabel}، وعندك {warning.availableLabel}
        </div>
      )}

      <div className="smart-block">
        <div className="smart-line">
          <span>لو نمتي الآن</span>
          <b>{sleepNowLabel}</b>
        </div>
        <div className="smart-line">
          <span>آخر ميعاد للنوم عشان تصحي {wakeLabel}</span>
          <b>{bedtimeLabel}</b>
        </div>
        {deadline && (
          <div className="smart-line">
            <span>أقرب ديدلاين</span>
            <b>
              {deadline.title} — {deadline.daysLabel}
            </b>
          </div>
        )}
      </div>
    </>
  );
}

export default DayInsights;
