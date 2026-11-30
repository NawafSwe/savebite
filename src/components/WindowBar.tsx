import { useT } from '../i18n';
import { CLOSING_SOON_MS } from '../domain/listing';
import { ms } from '../domain/util';

/**
 * Signature element (DESIGN §4.2): the pickup window drawn on an evening track with a live "now" marker.
 * Track spans 17:00–23:00 of the window's day, widened if the window falls outside it.
 */
export function WindowBar({ start, end, now, large }: { start: string; end: string; now: Date; large?: boolean }) {
  const { t, time, dur } = useT();
  const s = ms(start);
  const e = ms(end);
  const day = new Date(s);
  const trackStart = Math.min(new Date(day).setHours(17, 0, 0, 0), s - 30 * 60000);
  const trackEnd = Math.max(new Date(day).setHours(23, 0, 0, 0), e + 30 * 60000);
  const span = trackEnd - trackStart;
  const pct = (x: number) => Math.max(0, Math.min(100, ((x - trackStart) / span) * 100));
  const n = now.getTime();

  let state: 'upcoming' | 'live' | 'closing' | 'ended';
  if (n >= e) state = 'ended';
  else if (n < s) state = 'upcoming';
  else if (e - n <= CLOSING_SOON_MS) state = 'closing';
  else state = 'live';

  const caption =
    state === 'ended'
      ? t('window.ended')
      : state === 'upcoming'
        ? t('window.opensIn', { t: dur(s - n) })
        : state === 'closing'
          ? t('window.closing', { t: dur(e - n) })
          : t('window.open', { t: dur(e - n) });

  const showNow = n >= trackStart && n <= trackEnd;
  const startPct = pct(s);
  const endPct = pct(e);

  return (
    <div className={`window${large ? ' lg' : ''}`} role="img" aria-label={t('window.aria', { start: time(start), end: time(end), status: caption })}>
      <div className="wtrack">
        <div className="rail" />
        <div className={`seg ${state === 'closing' ? 'closing' : state === 'ended' ? 'ended' : ''}`} style={{ insetInlineStart: `${startPct}%`, width: `${endPct - startPct}%` }} />
        {showNow && <div className="now" style={{ insetInlineStart: `${pct(n)}%` }} />}
      </div>
      <div className="wlabels" aria-hidden="true">
        {/* One combined label, anchored to whichever side of the segment has room, so short windows never overlap. */}
        <span style={startPct < 55 ? { insetInlineStart: `${startPct}%` } : { insetInlineEnd: `${100 - endPct}%` }}>
          <bdi dir="ltr">{time(start)}–{time(end)}</bdi>
        </span>
      </div>
      <div className={`wcaption ${state}`} aria-hidden="true">
        {(state === 'live' || state === 'closing') && <span className="pulse" />}
        {caption}
      </div>
    </div>
  );
}
