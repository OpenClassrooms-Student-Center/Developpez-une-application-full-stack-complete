import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { of } from 'rxjs';
import { PostsComponent } from './posts.component';
import { PostService } from '../../core/service/post.service';
import { Post } from '../../core/model/post.interface';

describe('PostsComponent', () => {
  let component: PostsComponent;
  let fixture: ComponentFixture<PostsComponent>;
  const postServiceMock = { all: vi.fn() };

  const postList: Post[] = [
    { id: 1, title: 'AwsomeOne', content: 'Content One', date: '2026-01-15T10:00:00Z', author: 'authorOne', topicId: 10 },
    { id: 2, title: 'AwsomeTwo', content: 'Content Two', date: '2026-01-16T10:00:00Z', author: 'authorTwo', topicId: 20 }
  ];

  beforeEach(async () => {
    postServiceMock.all.mockReturnValue(of(postList));

    await TestBed.configureTestingModule({
      imports: [PostsComponent],
      providers: [
        provideRouter([]),
        { provide: PostService, useValue: postServiceMock }
      ]
    })
      .compileComponents();

    fixture = TestBed.createComponent(PostsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('template', () => {
    it('should display the posts with their author', () => {
      const text = fixture.nativeElement.textContent as string;

      expect(text).toContain('AwsomeOne');
      expect(text).toContain('AwsomeTwo');
      expect(text).toContain('authorOne');
      expect(text).toContain('authorTwo');
    });

    it('should link post titles to their detail page without a detail button', () => {
      const element = fixture.nativeElement as HTMLElement;
      const links = element.querySelectorAll<HTMLAnchorElement>('[data-cy="post-title"]');

      expect(links).toHaveLength(2);
      expect(links[0].getAttribute('href')).toBe('/posts/1');
      expect(links[1].getAttribute('href')).toBe('/posts/2');
      expect(element.querySelector('[data-cy="detail-button"]')).toBeNull();
    });
  });

  describe('order', () => {
    it('should query the posts with the default desc order', () => {
      expect(postServiceMock.all).toHaveBeenCalledWith('desc');
    });

    it('should query the posts with asc order after toggling', () => {
      postServiceMock.all.mockClear();

      component['toggleOrder']();

      expect(component['order']()).toBe('asc');
      expect(postServiceMock.all).toHaveBeenCalledWith('asc');
    });
  });
});
