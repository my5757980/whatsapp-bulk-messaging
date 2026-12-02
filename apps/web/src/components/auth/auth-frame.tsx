'use client';

import Image from 'next/image';
import { useRef, type ReactNode } from 'react';
import signInArt from '@/assets/art/signin-conversation.webp';
import { Logo } from '@/components/brand/logo';
import { useGsapMoment } from '@/lib/motion/gsap';

/**
 * Sign-in and invitations (feature 012 pattern A; feature 013, US4, DESIGN.md "Imagery"): on computers the
 * layered-paper art fills the left half — a conversation rising, read ticks on top, a paper plane leaving —
 * and the right half carries the line, the form and nothing else; on phones a short strip of the same art
 * sits above the form. One orchestrated moment: the art settles in, the line and the form rise, and on a
 * computer the art follows the pointer by a few pixels. Never with reduced motion; the final state renders
 * first, so nothing waits for the animation.
 */
export function AuthFrame({ appName, children }: { appName: string; children: ReactNode }) {
  const root = useRef<HTMLElement>(null);

  useGsapMoment(root, (gsap, scope) => {
    const art = scope.querySelector<HTMLElement>('[data-art]');
    const timeline = gsap.timeline({ defaults: { ease: 'power3.out' } });
    if (art) timeline.from(art, { scale: 1.045, autoAlpha: 0, duration: 1.1 }, 0);
    timeline.from(scope.querySelectorAll('[data-rise]'), { y: 16, autoAlpha: 0, duration: 0.7, stagger: 0.09 }, 0.15);

    const frame = scope.querySelector<HTMLElement>('[data-art-frame]');
    if (!art || !frame || !window.matchMedia('(pointer: fine)').matches) return;
    const moveX = gsap.quickTo(art, 'x', { duration: 0.8, ease: 'power3.out' });
    const moveY = gsap.quickTo(art, 'y', { duration: 0.8, ease: 'power3.out' });
    const follow = (event: PointerEvent) => {
      const box = frame.getBoundingClientRect();
      moveX(((event.clientX - box.left) / box.width - 0.5) * -10);
      moveY(((event.clientY - box.top) / box.height - 0.5) * -10);
    };
    frame.addEventListener('pointermove', follow);
    return () => frame.removeEventListener('pointermove', follow);
  });

  return (
    <main ref={root} id="main" className="grid min-h-dvh bg-background lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      <section aria-label={appName} data-art-frame className="relative hidden overflow-hidden bg-mist lg:block">
        <Image
          data-art
          src={signInArt}
          alt=""
          fill
          loading="eager"
          fetchPriority="high"
          placeholder="blur"
          sizes="(min-width: 1024px) 52vw, 1px"
          className="scale-[1.03] object-cover object-[35%_60%]"
        />
        <div className="absolute left-8 top-8 rounded-full bg-card/80 px-3.5 py-2 shadow-soft backdrop-blur-md xl:left-10 xl:top-10">
          <Logo name={appName} />
        </div>
      </section>

      <div className="flex min-w-0 flex-col items-center justify-center px-4 py-8 sm:px-8 lg:py-12">
        <div className="grid w-full max-w-md gap-6">
          <Logo name={appName} className="lg:hidden" />
          <div className="relative h-36 overflow-hidden rounded-2xl bg-mist sm:h-44 lg:hidden">
            <Image src={signInArt} alt="" fill loading="eager" fetchPriority="high" placeholder="blur" sizes="(max-width: 1023px) 100vw, 1px" className="object-cover object-[50%_22%]" />
          </div>
          <div data-rise className="grid gap-2">
            <p className="font-display text-[clamp(1.75rem,1.3rem+1.6vw,2.6rem)] font-semibold leading-[1.05] tracking-tight text-balance">
              Every customer conversation, in one calm place.
            </p>
            <p className="text-sm text-muted-foreground">Campaigns, live chat, bots and payments for the whole team.</p>
          </div>
          {/* The form never waits for the entrance: it is there and usable from the first frame. */}
          <div>{children}</div>
        </div>
      </div>
    </main>
  );
}
