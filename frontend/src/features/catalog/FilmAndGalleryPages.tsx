import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ASSET_PATHS, FILMS, GALLERY_FRAMES } from '../../config';
import {
  PUBLIC_SEO_ROUTES,
  buildBreadcrumbJsonLd,
  buildFilmVideosJsonLd,
  buildGraphJsonLd,
  normalizeSiteOrigin,
} from '../../config/seo';
import { StarIcon } from '../../components/TitleArt';
import { usePageMeta } from '../../hooks/usePageMeta';
import { useCartStore } from '../cart/cartStore';
import { CollectionSection } from './CollectionSection';

export const FilmPage: React.FC = () => {
  const openModal = useCartStore((s) => s.openModal);
  const seoOrigin = normalizeSiteOrigin(import.meta.env.VITE_SITE_ORIGIN);
  const filmJsonLd = useMemo(
    () =>
      buildGraphJsonLd([
        buildBreadcrumbJsonLd(seoOrigin, [
          { name: 'Home', path: '/' },
          { name: 'The Film', path: '/film' },
        ]),
        ...buildFilmVideosJsonLd(),
      ]),
    [seoOrigin]
  );

  usePageMeta({
    title: PUBLIC_SEO_ROUTES.film.title,
    description: PUBLIC_SEO_ROUTES.film.description,
    image: PUBLIC_SEO_ROUTES.film.image,
    imageAlt: PUBLIC_SEO_ROUTES.film.imageAlt,
    path: PUBLIC_SEO_ROUTES.film.path,
    type: PUBLIC_SEO_ROUTES.film.type,
    jsonLd: filmJsonLd,
  });

  const credits = [
    ['Written & directed by', 'VJ Siddhu'],
    ['Starring', 'VJ Siddhu, Natty, Nithin Sathya, Whatsaap Mani, Harshath Khan and more'],
    ['Music', 'Siddhu Kumar'],
    ['Cinematography', 'Dinesh Krishnan B'],
    ['Producer', 'Dr. Ishari K. Ganesh'],
  ];

  return (
    <>
      <section className="feature film">
        <img src={ASSET_PATHS.sid} alt="VJ Siddhu" />
        <div>
          <div className="eyebrow">
            <StarIcon /> Vels Film International
          </div>
          <h1>The film</h1>
          <button
            type="button"
            className="watch"
            onClick={() =>
              openModal({
                title: FILMS[0].title,
                className: 'video',
                kind: 'video',
                videoId: FILMS[0].id,
                videoTitle: FILMS[0].title,
              })
            }
          >
            <span className="play" aria-hidden="true" />
            Watch teaser
          </button>
        </div>
      </section>

      <section className="pad credits">
        <img src={ASSET_PATHS.first} alt="Dayangaram first-look poster" loading="lazy" />
        <div>
          <h2>Dayangaram</h2>
          <p>VJ Siddhu steps behind the camera and leads the Adavadi gang in this Tamil comedy.</p>
          {credits.map(([role, name]) => (
            <div className="credit" key={role}>
              <span>{role}</span>
              {name}
            </div>
          ))}
          <button
            type="button"
            className="watch"
            onClick={() =>
              openModal({
                title: FILMS[1].title,
                className: 'video',
                kind: 'video',
                videoId: FILMS[1].id,
                videoTitle: FILMS[1].title,
              })
            }
          >
            <span className="play" aria-hidden="true" />
            Title announcement
          </button>{' '}
          <Link to="/gallery" className="under">
            Open gallery
          </Link>
        </div>
      </section>

      <CollectionSection />
    </>
  );
};

export const GalleryPage: React.FC = () => {
  const [photo, setPhoto] = useState(0);
  const openModal = useCartStore((s) => s.openModal);
  const frame = GALLERY_FRAMES[photo];
  const src = ASSET_PATHS[frame.key];
  const seoOrigin = normalizeSiteOrigin(import.meta.env.VITE_SITE_ORIGIN);
  const galleryJsonLd = useMemo(
    () =>
      buildGraphJsonLd([
        buildBreadcrumbJsonLd(seoOrigin, [
          { name: 'Home', path: '/' },
          { name: 'Gallery', path: '/gallery' },
        ]),
      ]),
    [seoOrigin]
  );

  usePageMeta({
    title: PUBLIC_SEO_ROUTES.gallery.title,
    description: PUBLIC_SEO_ROUTES.gallery.description,
    image: PUBLIC_SEO_ROUTES.gallery.image,
    imageAlt: PUBLIC_SEO_ROUTES.gallery.imageAlt,
    path: PUBLIC_SEO_ROUTES.gallery.path,
    type: PUBLIC_SEO_ROUTES.gallery.type,
    jsonLd: galleryJsonLd,
  });

  const move = (delta: number) => {
    setPhoto((p) => (p + delta + GALLERY_FRAMES.length) % GALLERY_FRAMES.length);
  };

  return (
    <section className="gallery">
      <div className="blur" style={{ backgroundImage: `url(${src})` }} />
      <button
        type="button"
        className="art"
        aria-label={`Enlarge ${frame.name}`}
        onClick={() =>
          openModal({
            title: frame.name,
            className: 'zoom',
            kind: 'art',
            imageSrc: src,
            imageAlt: frame.name,
          })
        }
      >
        <img src={src} alt={frame.name} />
      </button>

      <div className="legend">
        <div>
          <h3>{frame.name}</h3>
          <p>{frame.desc}</p>
        </div>
        <div className="controls">
          <span className="folio">
            0{photo + 1} <em>/</em> 0{GALLERY_FRAMES.length}
          </span>
          <button
            type="button"
            className="circle prev"
            aria-label="Previous slide"
            onClick={() => move(-1)}
          >
            <i />
          </button>
          <button
            type="button"
            className="circle next"
            aria-label="Next slide"
            onClick={() => move(1)}
          >
            <i />
          </button>
        </div>
      </div>

      <div className="filmstrip" role="tablist" aria-label="Gallery frames">
        {GALLERY_FRAMES.map((g, i) => (
          <button
            key={g.name}
            type="button"
            aria-label={`View ${g.name}`}
            aria-current={i === photo ? 'true' : 'false'}
            onClick={() => setPhoto(i)}
          >
            <img src={ASSET_PATHS[g.key]} alt={g.name} loading="lazy" />
          </button>
        ))}
      </div>
    </section>
  );
};
