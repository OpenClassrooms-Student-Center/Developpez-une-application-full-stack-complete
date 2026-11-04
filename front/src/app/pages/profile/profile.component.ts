import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { ShowOnDirtyErrorStateMatcher } from '@angular/material/core';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { toSignal } from '@angular/core/rxjs-interop';
import { Subject, startWith, switchMap } from 'rxjs';
import { TopicService } from '../../core/service/topic.service';
import { UserService } from '../../core/service/user.service';
import { AuthService } from '../../core/service/auth.service';
import { Topic } from '../../core/model/topic.interface';
import { UserProfile } from '../../core/model/user.interface';
import { passwordStrengthValidator } from '../../core/validators/password-strength.validator';

@Component({
  imports: [ReactiveFormsModule, MatButtonModule, MatCardModule, MatDividerModule, MatFormFieldModule, MatInputModule],
  selector: 'app-profile',
  styleUrl: './profile.component.scss',
  templateUrl: './profile.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProfileComponent {
  private formBuilder = inject(FormBuilder);
  private topicService = inject(TopicService);
  private userService = inject(UserService);
  private authService = inject(AuthService);
  private refresh$ = new Subject<void>();

  protected readonly topicsList = toSignal(
    this.refresh$.pipe(startWith(void 0), switchMap(() => this.topicService.all())),
    { initialValue: [] as Topic[] }
  );
  protected readonly subscribedTopics = computed(() => this.topicsList().filter(topic => topic.isSubscribed));
  protected readonly user = signal<UserProfile | null>(null);
  protected readonly passwordErrorStateMatcher = new ShowOnDirtyErrorStateMatcher();
  protected readonly onError = signal(false);

  protected form = this.formBuilder.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    username: ['', [Validators.required]],
    password: ['', [passwordStrengthValidator()]]
  });

  constructor() {
    this.userService.profile().subscribe({
      next: user => {
        this.user.set(user);
        this.form.patchValue({ email: user.email, username: user.username });
      },
      error: () => this.onError.set(true)
    });
  }

  protected unsubscribe(topic: Topic): void {
    this.topicService.unsubscribe(topic.id).subscribe(() => this.refresh$.next());
  }

  protected onSubmit(): void {
    this.onError.set(false);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.onError.set(true);
      return;
    }

    const { email, username, password } = this.form.getRawValue();
    this.userService.update({
      email,
      username,
      ...(password ? { password } : {})
    }).subscribe({
      next: updated => {
        this.user.set({ id: updated.id, email: updated.email, username: updated.username });
        this.authService.updateToken(updated.token);
        this.form.patchValue({ password: '' });
      },
      error: () => this.onError.set(true)
    });
  }
}
