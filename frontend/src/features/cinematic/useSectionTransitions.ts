import { useEffect, type RefObject } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SECTION_TRANSITIONS } from './motionConfig';

gsap.registerPlugin(ScrollTrigger);

/**
 * Orchestrates GPU-composited section transitions below the pinned StoryStage:
 * 1. Marquee reel ribbon skew-snap (scrubbed forward & reverse)
 * 2. The Drop heading + staggered screen-print curtain wipe across product cards
 * 3. Pre-booking FAQ ink-stroke divider draw + staggered row entrance
 * 4. Partners staggered mark reveal
 *
 * Uses a single gsap.context() with full revert() cleanup and respects reducedMotion.
 */
export function useSectionTransitions(
  scopeRef: RefObject<HTMLElement | null>,
  reducedMotion: boolean
) {
  useEffect(() => {
    const scope = scopeRef.current;
    if (!scope || reducedMotion) return;

    const ctx = gsap.context(() => {
      // 1. Marquee reel ribbon snaps from angled skew to razor-flat on scroll
      const marqueeBand = scope.querySelector<HTMLElement>('.marqueeBand');
      if (marqueeBand) {
        gsap.fromTo(
          marqueeBand,
          {
            skewY: SECTION_TRANSITIONS.marqueeSkewStart,
            scaleX: 1.035,
            transformOrigin: '50% 50%',
          },
          {
            skewY: 0,
            scaleX: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: marqueeBand,
              start: 'top 98%',
              end: 'top 42%',
              scrub: SECTION_TRANSITIONS.marqueeScrub,
            },
          }
        );
      }

      // 2. "The drop" header masked rise + staggered screen-print curtain wipe on cards
      const shop = scope.querySelector<HTMLElement>('#shop');
      if (shop) {
        const headerLine = shop.querySelector<HTMLElement>('.line');
        if (headerLine) {
          gsap.fromTo(
            headerLine,
            { y: 26, clipPath: 'inset(0 0 100% 0)' },
            {
              y: 0,
              clipPath: 'inset(0 0 0% 0)',
              duration: 0.68,
              ease: SECTION_TRANSITIONS.revealEase,
              clearProps: 'transform,clipPath',
              scrollTrigger: { trigger: shop, start: 'top 88%', once: true },
            }
          );
        }

        const cards = gsap.utils.toArray<HTMLElement>(shop.querySelectorAll('.product, .dg-ticket'));
        if (cards.length > 0) {
          const curtains = cards
            .map((c) => c.querySelector<HTMLElement>('.dg-print-curtain'))
            .filter((el): el is HTMLElement => Boolean(el));
          const imgs = cards
            .map((c) => c.querySelector<HTMLElement>('.productImg img, .dg-ticket-media img'))
            .filter((el): el is HTMLElement => Boolean(el));
          const badges = cards
            .map((c) => c.querySelector<HTMLElement>('.badge'))
            .filter((el): el is HTMLElement => Boolean(el));

          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: shop.querySelector('.grid, .dg-px-grid') ?? shop,
              start: 'top 86%',
              once: true,
            },
          });

          if (curtains.length > 0) {
            tl.fromTo(
              curtains,
              { scaleY: 1, transformOrigin: 'top center' },
              {
                scaleY: 0,
                duration: SECTION_TRANSITIONS.curtainDuration,
                stagger: SECTION_TRANSITIONS.curtainStagger,
                ease: SECTION_TRANSITIONS.curtainEase,
                clearProps: 'transform',
              },
              0
            );
          }

          if (imgs.length > 0) {
            tl.fromTo(
              imgs,
              { scale: 1.09 },
              {
                scale: 1,
                duration: SECTION_TRANSITIONS.curtainDuration + 0.22,
                stagger: SECTION_TRANSITIONS.curtainStagger,
                ease: SECTION_TRANSITIONS.revealEase,
                clearProps: 'transform',
              },
              0
            );
          }

          if (badges.length > 0) {
            tl.fromTo(
              badges,
              { y: 12, opacity: 0 },
              {
                y: 0,
                opacity: 1,
                duration: 0.42,
                stagger: SECTION_TRANSITIONS.curtainStagger,
                ease: 'back.out(1.6)',
                clearProps: 'transform,opacity',
              },
              0.38
            );
          }

          tl.fromTo(
            cards,
            { y: 28 },
            {
              y: 0,
              duration: 0.72,
              stagger: SECTION_TRANSITIONS.curtainStagger,
              ease: SECTION_TRANSITIONS.revealEase,
              clearProps: 'transform',
            },
            0
          );
        }

        const fine = shop.querySelector<HTMLElement>('.fine');
        if (fine) {
          gsap.fromTo(
            fine,
            { y: 14, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.55,
              ease: SECTION_TRANSITIONS.revealEase,
              clearProps: 'transform,opacity',
              scrollTrigger: { trigger: fine, start: 'top 95%', once: true },
            }
          );
        }
      }

      // 3. FAQ heading + staggered ink-rule draw & row entrance
      const faq = scope.querySelector<HTMLElement>('.faq');
      if (faq) {
        const faqTitle = faq.querySelector<HTMLElement>('h2');
        const faqRows = gsap.utils.toArray<HTMLElement>(faq.querySelectorAll('.dg-faq-row'));
        const faqRules = gsap.utils.toArray<HTMLElement>(faq.querySelectorAll('.dg-faq-rule'));

        const faqTl = gsap.timeline({
          scrollTrigger: { trigger: faq, start: 'top 86%', once: true },
        });

        if (faqTitle) {
          faqTl.fromTo(
            faqTitle,
            { y: 26, clipPath: 'inset(0 0 100% 0)' },
            {
              y: 0,
              clipPath: 'inset(0 0 0% 0)',
              duration: 0.62,
              ease: SECTION_TRANSITIONS.revealEase,
              clearProps: 'transform,clipPath',
            },
            0
          );
        }

        if (faqRows.length > 0) {
          faqTl.fromTo(
            faqRows,
            { y: 20, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: SECTION_TRANSITIONS.faqDuration,
              stagger: SECTION_TRANSITIONS.faqStagger,
              ease: SECTION_TRANSITIONS.revealEase,
              clearProps: 'transform,opacity',
            },
            0.08
          );
        }

        if (faqRules.length > 0) {
          faqTl.fromTo(
            faqRules,
            { scaleX: 0, transformOrigin: 'left center' },
            {
              scaleX: 1,
              duration: 0.65,
              stagger: SECTION_TRANSITIONS.faqStagger,
              ease: 'power2.out',
              clearProps: 'transform',
            },
            0.14
          );
        }
      }

      // 4. Partners staggered mark entrance
      const partners = scope.querySelector<HTMLElement>('.partners');
      if (partners) {
        const logos = gsap.utils.toArray<HTMLElement>(partners.querySelectorAll('img'));
        if (logos.length > 0) {
          gsap.fromTo(
            logos,
            { y: 18, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: SECTION_TRANSITIONS.partnerDuration,
              stagger: SECTION_TRANSITIONS.partnerStagger,
              ease: SECTION_TRANSITIONS.revealEase,
              clearProps: 'transform,opacity',
              scrollTrigger: { trigger: partners, start: 'top 90%', once: true },
            }
          );
        }
      }
    }, scope);

    return () => ctx.revert();
  }, [scopeRef, reducedMotion]);
}
