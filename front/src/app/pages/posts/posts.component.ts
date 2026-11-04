import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { PostService } from '../../core/service/post.service';
import { Post, PostOrder } from '../../core/model/post.interface';

@Component({
  imports: [MatButtonModule, MatCardModule, MatIconModule, RouterLink, DatePipe],
  selector: 'app-posts',
  styleUrl: './posts.component.scss',
  templateUrl: './posts.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PostsComponent {

  private postService = inject(PostService);

  protected readonly order = signal<PostOrder>('desc');
  protected readonly posts = signal<Post[]>([]);

  constructor() {
    this.load();
  }

  protected toggleOrder(): void {
    this.order.update(current => (current === 'desc' ? 'asc' : 'desc'));
    this.load();
  }

  private load(): void {
    this.postService.all(this.order()).subscribe(posts => this.posts.set(posts));
  }
}
