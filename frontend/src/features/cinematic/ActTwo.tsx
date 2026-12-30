import React from 'react';
import { Link } from 'react-router-dom';
import { StarIcon } from '../../components/TitleArt';
import { ASSET_PATHS } from '../../config';
import type { ModalPayload } from '../cart/cartStore';

interface ActTwoProps {
  active: boolean;
  onOpenModal: (payload: ModalPayload) => void;
}

export const ActTwo: React.FC<ActTwoProps> = ({ active, onOpenModal }) => (
  <section
    className={`gang sceneLayer ${active ? 'is-active' : ''}`}
    aria-label="Adavadi gang"
    inert={!active ? true : undefined}
  >
    <div className="gangBackdrop" aria-hidden="true">
      <img src={ASSET_PATHS.first} alt="" decoding="async" />
    </div>
    <div className="gangBeams" aria-hidden="true" />
    <div className="gangWall" aria-hidden="true">
      ADAVADI
    </div>
    <div className="gangCopy">
      <div className="sceneSlate">
        <i />
        <span>SCENE 02 · CHENNAI · TAKE 01</span>
      </div>
      <div className="eyebrow">
        <StarIcon /> A VJ Siddhu film
      </div>
      <h2>
        Adavadi <em>gang.</em>
      </h2>
      <p className="gangEmotionLine">
        Loud laughs, loyal friends, and raw Chennai street energy — the brotherhood at the heart of
        Dayangaram.
      </p>
      <div className="actions">
        <button
          type="button"
          className="watch"
          onClick={() =>
            onOpenModal({
              title: 'Official teaser',
              className: 'video',
              kind: 'video',
              videoId: 'WClCQbWnnvQ',
              videoTitle: 'Official teaser',
            })
          }
        >
          <span className="play" aria-hidden="true" />
          Official teaser
        </button>
        <Link to="/film" className="under">
          Film credits
        </Link>
      </div>
    </div>
    <div className="stillFrame gangStage">
      <button
        type="button"
        className="gangCard backA"
        aria-label="View title poster"
        onClick={() =>
          onOpenModal({
            title: 'Title artwork',
            className: 'zoom',
            kind: 'art',
            imageSrc: ASSET_PATHS.poster,
          })
        }
      >
        <img src={ASSET_PATHS.poster} alt="Red watch title poster" loading="lazy" />
        <span>Title Art</span>
      </button>
      <div className="depthRig">
        <div className="edge">
          <span>Dayangaram</span>
          <i />
          <span>35MM · FIRST LOOK</span>
        </div>
        <button
          className="stillImage"
          type="button"
          aria-label="See the full first-look poster"
          onClick={() =>
            onOpenModal({
              title: 'First look',
              className: 'zoom',
              kind: 'art',
              imageSrc: ASSET_PATHS.first,
            })
          }
        >
          <img
            src={ASSET_PATHS.first}
            alt="Siddhu in sunglasses with the Adavadi gang"
            decoding="async"
          />
          <span aria-hidden="true">↗</span>
        </button>
        <div className="edge">
          <span>Adavadi Gang</span>
          <i />
          <span>Vels Film International</span>
        </div>
      </div>
      <button
        type="button"
        className="gangCard backB"
        aria-label="View behind the scenes"
        onClick={() =>
          onOpenModal({
            title: 'Behind the scenes',
            className: 'zoom',
            kind: 'art',
            imageSrc: ASSET_PATHS.crew,
          })
        }
      >
        <img src={ASSET_PATHS.crew} alt="Behind the scenes launch" loading="lazy" />
        <span>On Set</span>
      </button>
    </div>
  </section>
);
