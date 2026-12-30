import React from 'react';
import { ASSET_PATHS } from '../../config';

const BOLT_PATHS = [
  'M560 410 L455 340 L488 308 L345 220 L382 195 L180 95',
  'M545 435 L405 425 L430 462 L255 480 L282 516 L60 565',
  'M645 395 L748 315 L720 285 L865 188 L835 162 L1035 72',
  'M655 430 L792 418 L765 456 L945 478 L915 516 L1145 572',
  'M595 350 L565 235 L605 215 L555 95 L590 78 L545 -20',
  'M625 470 L710 560 L675 585 L790 695 L758 722 L860 795',
];

export const StoryTransition: React.FC = () => (
  <div className="shakaBridge" aria-hidden="true">
    <div className="shakaAura" />
    <div className="shakaRing" />
    <svg className="shakaBolts" viewBox="0 0 1200 760" preserveAspectRatio="xMidYMid slice">
      <g className="boltGlow">
        {BOLT_PATHS.map((d) => (
          <path key={`g-${d}`} d={d} />
        ))}
      </g>
      <g className="boltCore">
        {BOLT_PATHS.map((d) => (
          <path key={`c-${d}`} d={d} />
        ))}
      </g>
    </svg>
    <div className="shakaHandWrap">
      <img
        src={ASSET_PATHS.shaka}
        alt=""
        width={360}
        height={532}
        loading="eager"
        fetchPriority="high"
        decoding="sync"
      />
      <div className="shakaWatchGlint" />
    </div>
  </div>
);
