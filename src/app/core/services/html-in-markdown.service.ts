import { Inject, Injectable, PLATFORM_ID, DOCUMENT } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

// Must match the message type posted by src/assets/embed-resize.js.
const HEIGHT_MESSAGE_TYPE = 'blog-embed-height';

// Without allow-same-origin the frame gets an opaque origin, so embedded HTML
// cannot reach the parent document, its cookies or its storage.
const FRAME_SANDBOX = [
  'allow-scripts',
  'allow-popups',
  'allow-popups-to-escape-sandbox',
  'allow-top-navigation-by-user-activation',
].join(' ');

@Injectable({
  providedIn: 'root',
})
export class HtmlInMarkdownService {
  private readonly isBrowser: boolean;

  constructor(
    @Inject(DOCUMENT) private document: Document,
    @Inject(PLATFORM_ID) platformId: object
  ) {
    this.isBrowser = isPlatformBrowser(platformId);
    if (this.isBrowser) {
      this.document.defaultView?.addEventListener('message', event =>
        this.resizeFrame(event)
      );
    }
  }

  add(html: string) {
    if (html.startsWith('<br') || html.startsWith('<!--')) {
      return html;
    }

    return `<iframe sandbox="${FRAME_SANDBOX}" data-content="${this.document.defaultView?.window.btoa?.(html)}"></iframe>`;
  }

  parseAll() {
    if (!this.isBrowser) {
      return;
    }

    const frames = this.document.querySelectorAll<HTMLIFrameElement>(
      'iframe[data-content]'
    );
    frames.forEach(iframe => {
      const content = this.document.defaultView?.window.atob?.(
        iframe.getAttribute('data-content') ?? ''
      );
      iframe.removeAttribute('data-content');
      iframe.setAttribute('data-embed', '');
      iframe.srcdoc = `
      <html>
        <head>
          <base target="_parent">
        </head>
        <body style="margin: 0">
          <script src="/assets/embed-resize.js"></script>
          ${content}
        </body>
      </html>
    `;
    });
  }

  private resizeFrame({ source, data }: MessageEvent) {
    if (data?.type !== HEIGHT_MESSAGE_TYPE || !Number.isFinite(data.height)) {
      return;
    }
    const frames =
      this.document.querySelectorAll<HTMLIFrameElement>('iframe[data-embed]');
    const iframe = Array.from(frames).find(
      frame => frame.contentWindow === source
    );
    if (iframe) {
      iframe.style.height = `${Math.max(0, data.height)}px`;
    }
  }
}
