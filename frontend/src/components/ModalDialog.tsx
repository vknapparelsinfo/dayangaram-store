import React, { useEffect, useRef } from 'react';
import { useCartStore } from '../features/cart/cartStore';

const YOUTUBE_VIDEO_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;

export const ModalDialog: React.FC = () => {
  const modal = useCartStore((s) => s.modal);
  const closeModal = useCartStore((s) => s.closeModal);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (modal && !el.open) {
      el.showModal();
    } else if (!modal && el.open) {
      el.close();
    }
  }, [modal]);

  const safeVideoId =
    modal?.kind === 'video' && modal.videoId && YOUTUBE_VIDEO_ID_PATTERN.test(modal.videoId)
      ? modal.videoId
      : null;

  return (
    <dialog
      ref={dialogRef}
      id="overlay"
      className={modal?.className ?? ''}
      aria-labelledby="dialog-title"
      onClose={() => closeModal()}
      onClick={(e) => {
        if (e.target === dialogRef.current) closeModal();
      }}
    >
      {modal && (
        <>
          <div className="line cap">
            <h3 id="dialog-title">{modal.title}</h3>
            <button
              type="button"
              className="x"
              aria-label="Close"
              onClick={() => closeModal()}
            >
              ×
            </button>
          </div>
          {modal.kind === 'art' && modal.imageSrc && (
            <img src={modal.imageSrc} alt={modal.imageAlt ?? modal.title} />
          )}
          {safeVideoId && (
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${safeVideoId}?autoplay=1`}
              title={modal.videoTitle ?? modal.title}
              referrerPolicy="strict-origin-when-cross-origin"
              allow="autoplay; encrypted-media; picture-in-picture"
              allowFullScreen
            />
          )}
        </>
      )}
    </dialog>
  );
};
