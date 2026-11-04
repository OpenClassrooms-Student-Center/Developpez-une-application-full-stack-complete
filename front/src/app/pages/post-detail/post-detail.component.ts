import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { toSignal } from '@angular/core/rxjs-interop';
import { map, switchMap } from 'rxjs';
import { PostService } from '../../core/service/post.service';
import { CommentService } from '../../core/service/comment.service';
import { TopicService } from '../../core/service/topic.service';
import { Post } from '../../core/model/post.interface';
import { Comment } from '../../core/model/comment.interface';

@Component({
  imports: [ReactiveFormsModule, MatButtonModule, MatDividerModule, MatFormFieldModule, MatIconModule, MatInputModule, DatePipe, RouterLink],
  selector: 'app-post-detail',
  styleUrl: './post-detail.component.scss',
  templateUrl: './post-detail.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PostDetailComponent {

  private formBuilder = inject(FormBuilder);
  private postService = inject(PostService);
  private commentService = inject(CommentService);
  private topicService = inject(TopicService);
  private route = inject(ActivatedRoute);

  private readonly postId = toSignal(
    this.route.paramMap.pipe(map(params => Number(params.get('id')))),
    { initialValue: 0 }
  );

  protected readonly post = toSignal<Post | null>(
    this.route.paramMap.pipe(
      switchMap(params => this.postService.detail(Number(params.get('id'))))
    ),
    { initialValue: null }
  );

  protected readonly topics = toSignal(this.topicService.all(), { initialValue: [] });

  protected getTopicName(topicId: number | undefined): string {
    if (topicId === undefined || topicId === null) {
      return '';
    }
    const topic = this.topics().find(t => t.id === topicId);
    return topic ? topic.title : '';
  }

  protected readonly comments = signal<Comment[]>([]);
  protected readonly onError = signal(false);

  protected form = this.formBuilder.nonNullable.group({
    content: ['', [Validators.required]]
  });

  constructor() {
    this.loadComments();
  }

  protected onSubmit(): void {
    this.onError.set(false);
    this.commentService.create(this.postId(), this.form.getRawValue()).subscribe({
      next: () => {
        this.form.reset();
        this.loadComments();
      },
      error: () => this.onError.set(true)
    });
  }

  private loadComments(): void {
    this.commentService.all(this.postId()).subscribe(comments => this.comments.set(comments));
  }
}
