import React, { useRef, useState } from 'react';
import { ASSET_PATHS } from '../../config';

const THUMB_SRCSET: Record<string, { src: string; srcSet: string }> = {
  [ASSET_PATHS.weave]: {
    src: ASSET_PATHS.weaveThumb,
    srcSet: `${ASSET_PATHS.weaveThumb} 256w, ${ASSET_PATHS.weave} 1280w`,
  },
};

export const ProductGallery: React.FC<{
  slug: string;
  name: string;
  images: string[];
  isLimited: boolean;
  thumbIdx: number;
  onSelectThumb: (index: number) => void;
  onEnlarge: (src: string) => void;
}> = ({ slug, name, images, isLimited, thumbIdx, onSelectThumb, onEnlarge }) => {
  const [zooming, setZooming] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState('50% 50%');
  const touchStartX = useRef<number | null>(null);

  const activeSrc = images[thumbIdx] ?? images[0];
  const getViewLabel = (index: number) => {
    if (index === 0) return 'Front view';
    if (index === 1) return isLimited ? 'Signature & number close-up' : 'Back view';
    return 'Halftone print detail';
  };
  const activeLabel = getViewLabel(thumbIdx);

  return (
    <div className="shoot">
      <button
        type="button"
        className={`big view${thumbIdx} ${zooming ? 'zooming' : ''}`}
        aria-label={`Enlarge ${name} — ${activeLabel}`}
        onMouseEnter={() => setZooming(true)}
        onMouseLeave={() => {
          setZooming(false);
          setZoomOrigin('50% 50%');
        }}
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const x = ((e.clientX - rect.left) / rect.width) * 100;
          const y = ((e.clientY - rect.top) / rect.height) * 100;
          setZoomOrigin(`${x.toFixed(1)}% ${y.toFixed(1)}%`);
        }}
        onTouchStart={(e) => {
          touchStartX.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(e) => {
          if (touchStartX.current === null) return;
          const dx = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
          touchStartX.current = null;
          if (Math.abs(dx) > 40) {
            onSelectThumb(
              dx < 0 ? (thumbIdx + 1) % images.length : (thumbIdx - 1 + images.length) % images.length
            );
          }
        }}
        onClick={() => onEnlarge(activeSrc)}
      >
        <img
          key={`${slug}-${thumbIdx}`}
          className="dg-img-reveal"
          src={activeSrc}
          alt={`${name} — ${activeLabel}`}
          fetchPriority={thumbIdx === 0 ? 'high' : undefined}
          decoding="async"
          style={{
            viewTransitionName: thumbIdx === 0 ? `dg-product-${slug}` : undefined,
            ...(zooming && !(isLimited && thumbIdx === 1) ? { transformOrigin: zoomOrigin } : {}),
          }}
        />
        <span className="dg-view-caption" aria-hidden="true">
          {activeLabel}
        </span>
      </button>

      <div className="thumbs">
        {images.map((src, i) => {
          const label = getViewLabel(i);
          const thumbMedia = THUMB_SRCSET[src];
          return (
            <button
              key={`${src}-${i}`}
              type="button"
              className={`thumb ${thumbIdx === i ? 'chosen' : ''}`}
              aria-pressed={thumbIdx === i}
              aria-label={label}
              title={label}
              onClick={() => onSelectThumb(i)}
            >
              <img
                src={thumbMedia ? thumbMedia.src : src}
                srcSet={thumbMedia?.srcSet}
                sizes={thumbMedia ? '(max-width: 860px) 100px, 120px' : undefined}
                loading="lazy"
                decoding="async"
                alt=""
              />
            </button>
          );
        })}
      </div>
    </div>
  );
};
