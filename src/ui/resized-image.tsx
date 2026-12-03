'use client';

// An image that the server may have offered in smaller copies. The image optimizer can refuse one
// (a format it does not know, the hosting plan's limit); then the original is shown instead, and
// only when that fails too is the caller told.

import { useCallback, useState, type ComponentPropsWithoutRef } from 'react';

export interface ImageSource {
  src: string;
  /** Resized copies, as an <img> takes them. */
  srcSet?: string;
}

type Props = Omit<ComponentPropsWithoutRef<'img'>, 'src' | 'srcSet'> & { source: ImageSource };

function Attempt({ source, onError, sizes, alt = '', ...rest }: Props) {
  const [resized, setResized] = useState(Boolean(source.srcSet));
  // An error from before the page's script ran fired no handler; a broken image has no size.
  const check = useCallback((el: HTMLImageElement | null) => {
    if (el?.complete && el.naturalWidth === 0) setResized(false);
  }, []);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      {...rest}
      ref={check}
      key={resized ? 'resized' : 'original'}
      alt={alt}
      srcSet={resized ? source.srcSet : undefined}
      sizes={resized ? sizes : undefined}
      src={source.src}
      onError={(e) => (resized ? setResized(false) : onError?.(e))}
    />
  );
}

/** Starts over with the copies when the image itself changes. */
export const ResizedImage = (props: Props) => <Attempt key={props.source.src} {...props} />;
