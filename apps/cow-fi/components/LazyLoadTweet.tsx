import React, { useEffect, useRef } from 'react'

interface LazyLoadTweetProps {
  tweetUrl: string
}

declare global {
  interface Window {
    twttr: {
      widgets: {
        load: (el?: HTMLElement) => void
      }
    }
  }
}

/**
 * Returns a safe https Twitter/X permalink, or undefined when the input is not
 * a valid Twitter/X URL. Validating the protocol and host *before* interpolating
 * the value into the DOM prevents markup/script injection via `tweetUrl`.
 */
function parseTweetUrl(raw: string | undefined): string | undefined {
  if (!raw) {
    return undefined;
  }
  try {
    const url = new URL(raw);
    if (url.protocol !== 'https:') {
      return undefined;
    }
    const host = url.hostname.replace(/^www\./u, '');
    if (host !== 'twitter.com' && host !== 'x.com') {
      return undefined;
    }
    return url.toString();
  } catch {
    return undefined;
  }
}

const LazyLoadTweet: React.FC<LazyLoadTweetProps> = ({ tweetUrl }) => {
  const tweetRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && tweetRef.current) {
          // Resolve a validated permalink; if tweetUrl is not a https Twitter/X
          // link it is ignored rather than injected into the DOM, preventing
          // markup/script injection through an untrusted URL.
          const safeUrl = parseTweetUrl(tweetUrl);
          if (safeUrl) {
            tweetRef.current.replaceChildren();
            const blockquote = document.createElement('blockquote');
            blockquote.className = 'twitter-tweet';
            blockquote.setAttribute('data-dnt', 'true');
            blockquote.setAttribute('data-theme', 'light');
            const anchor = document.createElement('a');
            // Set the href as an attribute (never via innerHTML) so the value
            // cannot be interpreted as markup. rel="noopener noreferrer"
            // prevents reverse-tabnabbing and referer leakage.
            anchor.setAttribute('href', safeUrl);
            anchor.setAttribute('target', '_blank');
            anchor.setAttribute('rel', 'noopener noreferrer');
            anchor.textContent = 'Loading X...';
            blockquote.appendChild(anchor);
            tweetRef.current.appendChild(blockquote);
          }
          if (window.twttr && window.twttr.widgets) {
            window.twttr.widgets.load(tweetRef.current);
          }
          observer.disconnect();
        }
      },
      {
        threshold: 0.1, // Load the tweet when 10% of it is visible
      },
    )

    if (tweetRef.current) {
      observer.observe(tweetRef.current)
    }

    return () => {
      if (tweetRef.current) {
        observer.unobserve(tweetRef.current)
      }
    }
  }, [tweetUrl])

  useEffect(() => {
    if (window.twttr && window.twttr.widgets) {
      window.twttr.widgets.load()
    }
  }, [])

  return <div ref={tweetRef} style={{ width: '100%' }} />
}

export default LazyLoadTweet
