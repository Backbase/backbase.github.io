import { TestBed } from '@angular/core/testing';
import { HttpClient } from '@angular/common/http';
import { MarkdownService } from 'ngx-markdown';
import { of } from 'rxjs';

import { PostsService } from './posts.service';
import { AuthorsService } from './authors.service';
import { AssetsService } from './assets.service';
import { SPECIAL_CATEGORIES } from '../config/configuration-tokens';

describe('PostsService', () => {
  let service: PostsService;
  let markdownService: jasmine.SpyObj<MarkdownService>;

  beforeEach(() => {
    markdownService = jasmine.createSpyObj('MarkdownService', ['getSource']);
    markdownService.getSource.and.returnValue(of(''));

    TestBed.configureTestingModule({
      providers: [
        { provide: HttpClient, useValue: { get: () => of([]) } },
        { provide: AuthorsService, useValue: { getAuthors: () => of({}) } },
        { provide: AssetsService, useValue: { getAssetPath: () => '' } },
        { provide: MarkdownService, useValue: markdownService },
        { provide: SPECIAL_CATEGORIES, useValue: [] },
      ],
    });
    service = TestBed.inject(PostsService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('getPost', () => {
    [
      '2026/04/10/centralizing-outbound-traffic-with-aws-private-nat-gateway',
      'unpublished/my-post',
      'principles/some-principle',
      'meetups/meetup-2024',
    ].forEach(path => {
      it(`fetches post.md for valid path "${path}"`, () => {
        service.getPost(path).subscribe({ error: () => {} });
        expect(markdownService.getSource).toHaveBeenCalledWith(
          `${path}/post.md`
        );
      });
    });

    [
      null,
      '',
      '//attacker.example/a/b/c',
      '/2026/04/10/post',
      '2026/04/10/',
      '../../etc',
      'unpublished/..',
      'https:/attacker.example',
      'unpublished/a\\b',
      'unpublished/a?b',
      'unpublished/a.md',
      'unpublished/A-Post',
    ].forEach(path => {
      it(`rejects invalid path ${JSON.stringify(path)}`, done => {
        service.getPost(path).subscribe({
          next: () => done.fail('expected an error'),
          error: () => {
            expect(markdownService.getSource).not.toHaveBeenCalled();
            done();
          },
        });
      });
    });
  });
});
