import { ROYAL, COTTAGE, iconSvg } from '../lib/logo.js';
import { HOTEL } from '../../../shared/hotel.js';

// The logo's charcoal parts turn ivory so they read on the dark site; the orange is unchanged.
const ICON = iconSvg('var(--ivory)', '#a9abad', '#2f2f30', 'var(--ivory)');
export const Icon = ({ className, ...p }) => <svg className={className} viewBox="50 40 1100 1370" aria-hidden="true" dangerouslySetInnerHTML={{ __html: ICON }} {...p} />;

// the whole lockup on one line: nav, loader and footer
export default function Logo({ className = '' }) {
  return (
    <svg className={'brand ' + className} viewBox="18 14 424 120" role="img" aria-label={HOTEL.name}>
      <Icon x="20" y="20" width="100" height="112" />
      {[[ROYAL, 45], [COTTAGE, 106]].map(([word, y]) => <g key={y} transform={`translate(130 ${y}) scale(.125)`} fill="#ff8a0e">{word.map(([l, , d]) => <path key={l} d={d} />)}</g>)}
      <text x="131" y="97.5" textLength="297" lengthAdjust="spacingAndGlyphs" fill="var(--ivory)">BlacK PEPPER</text>
    </svg>
  );
}

// the stacked title for the opening shot; every .ch rises in on its own
const Line = ({ className, children }) => <span className={'line ' + className} aria-hidden="true">{children}</span>;
const Traced = ({ word }) => word.map(([l, r, d]) => <span className="ch" key={l}><svg viewBox={`${l} 6 ${r - l} 176`} style={{ width: `${((r - l) / 176) * 0.6}em` }}><path d={d} /></svg></span>);
export const Title = () => <h1 aria-label={HOTEL.name}>
  <Line className="mark"><span className="ch"><Icon /></span></Line>
  <Line className="tech royal"><Traced word={ROYAL} /></Line>
  <Line className="serif">{[...'BlacK PEPPER'].map((c, i) => <span className="ch" key={i}>{c === ' ' ? '\u00a0' : c}</span>)}</Line>
  <Line className="tech cottage"><Traced word={COTTAGE} /></Line>
</h1>;
