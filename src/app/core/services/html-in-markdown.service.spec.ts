import { TestBed } from '@angular/core/testing';

import { HtmlInMarkdownService } from './html-in-markdown.service';

describe('HtmlInMarkdownService', () => {
  let service: HtmlInMarkdownService;
  let container: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(HtmlInMarkdownService);
    container = document.createElement('div');
    document.body.appendChild(container);
  });

  afterEach(() => container.remove());

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('keeps line breaks and comments inline', () => {
    expect(service.add('<br/>')).toBe('<br/>');
    expect(service.add('<!-- note -->')).toBe('<!-- note -->');
  });

  it('wraps raw HTML in a sandboxed frame without same-origin access', () => {
    container.innerHTML = service.add('<p>hi</p>');
    const iframe = container.querySelector('iframe') as HTMLIFrameElement;

    expect(iframe.sandbox.contains('allow-scripts')).toBeTrue();
    expect(iframe.sandbox.contains('allow-same-origin')).toBeFalse();
  });

  it('renders the content through srcdoc', () => {
    container.innerHTML = service.add('<p>hi</p>');
    service.parseAll();
    const iframe = container.querySelector('iframe') as HTMLIFrameElement;

    expect(iframe.hasAttribute('data-content')).toBeFalse();
    expect(iframe.srcdoc).toContain('<p>hi</p>');
  });

  it('does not let embedded scripts reach the parent document', done => {
    container.innerHTML = service.add(
      `<script>
        let leaked = false;
        try { leaked = !!parent.document.body; } catch (e) {}
        parent.postMessage({ type: 'sandbox-probe', leaked }, '*');
      </script>`
    );
    const onMessage = ({ data }: MessageEvent) => {
      if (data?.type !== 'sandbox-probe') {
        return;
      }
      window.removeEventListener('message', onMessage);
      expect(data.leaked).toBeFalse();
      done();
    };
    window.addEventListener('message', onMessage);
    service.parseAll();
  });

  it('resizes the frame to the height reported by its content', done => {
    container.innerHTML = service.add('<div style="height: 400px"></div>');
    service.parseAll();
    const iframe = container.querySelector('iframe') as HTMLIFrameElement;

    const poll = setInterval(() => {
      if (iframe.style.height && iframe.style.height !== '150px') {
        clearInterval(poll);
        expect(iframe.style.height).toBe('400px');
        done();
      }
    }, 20);
  });
});
