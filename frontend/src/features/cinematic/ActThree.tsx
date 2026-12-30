import React from 'react';
import { Link } from 'react-router-dom';
import { RotateCw } from 'lucide-react';
import { StarIcon } from '../../components/TitleArt';
import { ASSET_PATHS, formatMoney } from '../../config';
import type { ProductMeta } from '../../types/domain';
import type { ModalPayload } from '../cart/cartStore';

interface ActThreeProps {
  active: boolean;
  ratio: number;
  isLimited: boolean;
  spinning: boolean;
  showBack: boolean;
  activeProduct: ProductMeta;
  dressRef: React.RefObject<HTMLDivElement | null>;
  spinRigRef: React.RefObject<HTMLDivElement | null>;
  flavorWheelRef: React.RefObject<HTMLDivElement | null>;
  flavorWordRef: React.RefObject<HTMLDivElement | null>;
  onTriggerSpin: (target: number) => void;
  onSlideRatio: (nextRatio: number) => void;
  onToggleBack: () => void;
  onShop: () => void;
  onOpenModal: (payload: ModalPayload) => void;
}

export const ActThree: React.FC<ActThreeProps> = ({
  active,
  ratio,
  isLimited,
  spinning,
  showBack,
  activeProduct,
  dressRef,
  spinRigRef,
  flavorWheelRef,
  flavorWordRef,
  onTriggerSpin,
  onSlideRatio,
  onToggleBack,
  onShop,
  onOpenModal,
}) => {
  const percentLeft = (100 * (1 - ratio)).toFixed(2);
  const percentRight = (100 * ratio).toFixed(2);

  return (
    <section
      className={`finale sceneLayer ${active ? 'is-active' : ''} ${isLimited ? 'is-white' : ''}`}
      aria-label="Compare the shirts"
      inert={!active ? true : undefined}
    >
      <div className="studio" style={{ opacity: ratio }} />
      <div ref={flavorWordRef} className="flavorBackdropWord" aria-hidden="true">
        {isLimited ? 'LIMITED' : 'OBSIDIAN'}
      </div>
      <div className="campaign">
        <div className="eyebrow">
          <StarIcon /> Dayangaram
        </div>
        <h2>
          Wear <br />
          the <br />
          <em>film.</em>
        </h2>
      </div>
      <div
        ref={dressRef}
        className={`dress ${isLimited ? 'is-white' : ''} ${spinning ? 'spinning burst' : ''} ${showBack ? 'flipped' : ''}`}
      >
        <div className="flavorAura" aria-hidden="true" />
        <div ref={flavorWheelRef} className="flavorWheel" aria-hidden="true" />
        <div className="flavorShock" aria-hidden="true" />
        <div className="flavorTag" aria-live="polite">
          <i />
          <span className="flavorLabel">
            {isLimited ? '02 · Signature Ivory' : '01 · Obsidian Black'}
          </span>
        </div>
        <div className="ground" />
        <div className="garment">
          <div ref={spinRigRef} className="spinRig">
            <div className="plane">
              <div className="baseCut" style={{ transform: `translate3d(${percentRight}%,0,0)` }}>
                <div className="cloth ebony" style={{ transform: `translate3d(-${percentRight}%,0,0)` }}>
                  <img
                    src={ASSET_PATHS.pair}
                    alt="Black Fan Tee, front view"
                    decoding="async"
                    draggable={false}
                  />
                </div>
              </div>
              <div className="reveal" style={{ transform: `translate3d(-${percentLeft}%,0,0)` }}>
                <div className="cloth ivory" style={{ transform: `translate3d(${percentLeft}%,0,0)` }}>
                  <img
                    src={ASSET_PATHS.pair}
                    alt="White Limited Edition with printed signature and numbered patch"
                    decoding="async"
                    draggable={false}
                  />
                </div>
              </div>
              <div
                className="divider"
                style={{
                  transform: `translate3d(${percentRight}%,0,0)`,
                  opacity: Math.min(1, ratio * 12, (1 - ratio) * 12),
                }}
              />
              <div className="backFace">
                <img className="backImg" src={ASSET_PATHS.back} alt="Fan tee, back" draggable={false} />
              </div>
              <div className="specularSweep" aria-hidden="true" />
              <button
                type="button"
                className="pinpoint atWatch"
                aria-label="Inspect the halftone watch print"
                onClick={() =>
                  onOpenModal({
                    title: 'The watch',
                    className: 'zoom',
                    kind: 'art',
                    imageSrc: ASSET_PATHS.weave,
                  })
                }
              >
                <span>+</span>
              </button>
              <button
                type="button"
                className="pinpoint atPatch"
                aria-label={
                  isLimited ? 'Inspect the signature and number' : 'Inspect the partner marks'
                }
                onClick={() =>
                  onOpenModal({
                    title: isLimited ? 'The numbered edition' : 'At the hem',
                    className: 'zoom',
                    kind: 'art',
                    imageSrc: isLimited ? ASSET_PATHS.limited : ASSET_PATHS.fan,
                  })
                }
              >
                <span>+</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="edition">
        <div className="spec" aria-live="polite">
          <div className="series">{isLimited ? '02 / 02' : '01 / 02'}</div>
          <h3 className="teeName">{activeProduct.name}</h3>
          <strong className="teePrice">{formatMoney(activeProduct.pricePaise)}</strong>
          <p className="teeDesc">
            {isLimited
              ? 'White cotton with a printed signature. Just 1,000 numbered pieces.'
              : 'Black cotton with the hand and watch printed in white.'}
          </p>
        </div>
        <Link
          to={`/products/${activeProduct.id}`}
          className="cta dark selectTee"
          aria-label={`Choose size for ${activeProduct.name}`}
        >
          Choose size <span aria-hidden="true">↗</span>
        </Link>
        <a
          href="#shop"
          className="under"
          onClick={(e) => {
            e.preventDefault();
            onShop();
          }}
        >
          See both tees
        </a>
      </div>

      <div className="switcher">
        <button
          type="button"
          className="swatch"
          aria-pressed={!isLimited}
          onClick={() => onTriggerSpin(0)}
        >
          <i />
          Obsidian
        </button>
        <div className="track">
          <input
            type="range"
            aria-label="Compare black and white tees"
            min={0}
            max={100}
            value={Math.round(ratio * 100)}
            step={1}
            className="compare"
            onChange={(e) => onSlideRatio(Number(e.target.value) / 100)}
          />
          <small>Drag tee or slide to morph</small>
        </div>
        <button
          type="button"
          className="swatch"
          aria-pressed={isLimited}
          onClick={() => onTriggerSpin(1)}
        >
          <i />
          Ivory
        </button>
        <button
          type="button"
          className={`spinTrigger ${spinning ? 'busy' : ''}`}
          aria-label="Switch shirt edition"
          onClick={() => onTriggerSpin(isLimited ? 0 : 1)}
        >
          <RotateCw size={15} strokeWidth={2.2} aria-hidden="true" />
          Switch Edition
        </button>
        <button
          type="button"
          className="flipBtn"
          aria-pressed={showBack}
          aria-label="Flip between front and back view"
          onClick={onToggleBack}
        >
          {showBack ? 'Front View' : 'Back View'}
        </button>
      </div>
    </section>
  );
};
