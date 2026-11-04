import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { PostService } from '../../core/service/post.service';
import { TopicService } from '../../core/service/topic.service';
import { Topic } from '../../core/model/topic.interface';

@Component({
  imports: [ReactiveFormsModule, MatButtonModule, MatFormFieldModule, MatIconModule, MatInputModule, MatSelectModule, RouterLink],
  selector: 'app-createpost',
  styleUrl: './createpost.component.scss',
  templateUrl: './createpost.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CreatepostComponent {

  private formBuilder = inject(FormBuilder);
  private postService = inject(PostService);
  private topicService = inject(TopicService);
  private router = inject(Router);

  protected readonly topics = toSignal(this.topicService.all(), { initialValue: [] as Topic[] });

  protected readonly onError = signal(false);

  protected form = this.formBuilder.nonNullable.group({
    title: ['', [Validators.required]],
    content: ['', [Validators.required]],
    topicId: [0, [Validators.required, Validators.min(1)]]
  });

  protected onSubmit(): void {
    this.onError.set(false);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.postService.create(this.form.getRawValue()).subscribe({
      next: post => this.router.navigate(['/posts', post.id]),
      error: () => this.onError.set(true)
    });
  }
}
