"use client";

import Image from "next/image";
import { useRef } from "react";

type Props = { src: string; alt: string; credit: string; priority?: boolean };

/** The headshot as a button: clicking it opens the full photo with the photographer's credit. */
export default function HeadshotExpand({ src, alt, credit, priority }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);

  return (
    <>
      <button
        type="button"
        className="headshot-open"
        aria-label="Expand the photo"
        onClick={() => dialog.current?.showModal()}
      >
        <Image src={src} alt={alt} width={800} height={1200} priority={priority} />
      </button>

      {/* A native dialog, so Escape closes it and focus returns to the photo */}
      <dialog
        ref={dialog}
        className="headshot-dialog"
        aria-label="Photo of Obadiah Bernstein"
        onClick={(e) => {
          // A click on the dark surround (the dialog itself, not its contents) closes it
          if (e.target === dialog.current) dialog.current?.close();
        }}
      >
        <div className="headshot-full">
          <Image src={src} alt={alt} width={800} height={1200} sizes="(max-width: 760px) 92vw, 56vh" />
          <p className="headshot-credit">
            <span>{credit}</span>
            <button type="button" onClick={() => dialog.current?.close()}>
              Close
            </button>
          </p>
        </div>
      </dialog>
    </>
  );
}
