import React from 'react';
import { TitleArt } from '../../components/TitleArt';
import { ASSET_PATHS } from '../../config';
import type { ModalPayload } from '../cart/cartStore';

interface ActOneProps {
  active: boolean;
  onExplore: () => void;
  onShop: () => void;
  onOpenModal: (payload: ModalPayload) => void;
}

export const ActOne: React.FC<ActOneProps> = ({ active, onExplore, onShop, onOpenModal }) => {
  const openFirstLook = () =>
    onOpenModal({
      title: 'First look',
      className: 'zoom',
      kind: 'art',
      imageSrc: ASSET_PATHS.first,
      imageAlt: 'Dayangaram first look',
    });

  return (
    <section
      className={`lead sceneLayer ${active ? 'is-active' : ''}`}
      aria-label="VJ Siddhu"
      inert={!active ? true : undefined}
    >
      <div className="wall" aria-hidden="true">
        <svg viewBox="0 0 1200 680" preserveAspectRatio="none">
          <text x="0" y="330" textLength="1200" lengthAdjust="spacingAndGlyphs">
            SIDDHU
          </text>
          <text x="0" y="680" textLength="1200" lengthAdjust="spacingAndGlyphs">
            SIDDHU
          </text>
        </svg>
      </div>
      <div className="sunHalo" aria-hidden="true" />
      <div className="sun" aria-hidden="true" />
      <div className="skyDots" aria-hidden="true" />
      <div className="portrait">
        <picture>
          <source media="(max-width:860px)" srcSet={ASSET_PATHS.lead} />
          <img src={ASSET_PATHS.vjlight} alt="VJ Siddhu" fetchPriority="high" />
        </picture>
      </div>
      <div className="mast">
        <TitleArt />
      </div>
      <div className="rightNote">
        <h1>
          <span>VJ</span> Siddhu
        </h1>
        <svg className="stroke" viewBox="0 0 250 23" aria-hidden="true">
          <path
            fill="currentColor"
            d="M1 14Q93 2 245 1L229 5L250 6Q103 11 38 22L29 19L62 12L6 19Z"
          />
        </svg>
        <a
          href="#shop"
          className="under"
          onClick={(e) => {
            e.preventDefault();
            onShop();
          }}
        >
          Shop the drop <span aria-hidden="true">↗</span>
        </a>
      </div>
      <button type="button" className="scrollcue" onClick={onExplore}>
        <i />
        Scroll to explore
      </button>
      <div className="leadDim" aria-hidden="true" />
      <div className="ticket">
        <button
          type="button"
          className="hinge"
          aria-label="Open the full first-look poster"
          onClick={openFirstLook}
        >
          <span className="card-stock">
            <span className="front">
              <img
                src={ASSET_PATHS.firstThumb}
                srcSet={`${ASSET_PATHS.firstThumb} 240w, ${ASSET_PATHS.firstThumb3x} 360w, ${ASSET_PATHS.firstSmall} 640w`}
                sizes="(max-width: 860px) 120px, 180px"
                alt="Dayangaram first look"
                decoding="async"
              />
            </span>
            <span className="reverse">
              <img src={ASSET_PATHS.poster} alt="Title artwork" loading="lazy" />
            </span>
          </span>
        </button>
        <button type="button" className="leftNote" onClick={openFirstLook}>
          First look <span aria-hidden="true">↗</span>
        </button>
      </div>
    </section>
  );
};
